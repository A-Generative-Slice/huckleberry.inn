/**
 * Your Huckleberry (yourhuckleberry.in) — Hardened Cloudflare Worker Email Relay
 *
 * Keeps RESEND_API_KEY & OTP_HMAC_SECRET 100% server-side.
 *
 * Security controls:
 *  - Cryptographic Firebase Auth RS256 JWT verification (Google JWKS via WebCrypto)
 *    on /api/notify-order (signed-in customer matching order email + order exists)
 *    and /api/notify-status (verified Kitchen Admin via Firestore admins/{uid} check).
 *  - Edge rate limiting (Cloudflare Cache API) on all endpoints per IP / email / UID.
 *  - 6-digit CSPRNG OTP with constant-time HMAC verification & 5-attempt lockout.
 *  - Optional Cloudflare Turnstile verification on public endpoints when TURNSTILE_SECRET_KEY is set.
 *  - Honeypot field guard on /api/notify-consultation.
 *
 * Endpoints:
 *  - GET  /health                   -> [Public]         Worker health & sender configuration check
 *  - POST /api/notify-order         -> [Auth: Customer] Receipt (orders@) + Kitchen alert (corporate@)
 *  - POST /api/notify-status        -> [Auth: Admin]    Customer live status update & manual resend (orders@)
 *  - POST /api/notify-consultation  -> [Public+RL]      Customer confirmation + Chef Ridha alert
 *  - POST /api/send-otp             -> [Public+RL]      6-digit verification code (hello@) + signed token
 *  - POST /api/verify-otp           -> [Public+RL]      Verifies 6-digit code with max-5 attempt lockout
 *  - POST /api/notify-recovery      -> [Public+RL]      Branded password/login recovery notice (hello@)
 */

const FIREBASE_JWKS_URL = "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com";
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const TOKEN_RE = /^[A-Za-z0-9_-]{5,24}$/;

let cachedJwks = null;
let cachedJwksExp = 0;

function corsHeaders(origin, allowedOrigin) {
  const allowed = [
    allowedOrigin,
    "https://www.yourhuckleberry.in",
    "https://a-generative-slice.github.io",
    "http://localhost:3000",
    "http://127.0.0.1:5500"
  ];
  const matched = allowed.includes(origin) ? origin : allowedOrigin;
  return {
    "Access-Control-Allow-Origin": matched,
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Vary": "Origin",
    "Content-Type": "application/json",
    "X-Content-Type-Options": "nosniff"
  };
}

function jsonResp(payload, status, headers) {
  return new Response(JSON.stringify(payload), { status, headers });
}

function esc(str) {
  return String(str ?? "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[c]));
}

function cleanHeader(str, maxLen = 140) {
  return String(str ?? "")
    .replace(/[\r\n\t\x00-\x1F\x7F]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLen);
}

function getClientIp(request) {
  return (
    request.headers.get("CF-Connecting-IP") ||
    (request.headers.get("X-Forwarded-For") || "").split(",")[0].trim() ||
    "unknown"
  );
}

function timingSafeEqualStr(a, b) {
  const sa = String(a ?? "");
  const sb = String(b ?? "");
  const len = Math.max(sa.length, sb.length);
  let diff = sa.length ^ sb.length;
  for (let i = 0; i < len; i++) {
    diff |= (sa.charCodeAt(i) || 0) ^ (sb.charCodeAt(i) || 0);
  }
  return diff === 0;
}

async function sha256Hex(str) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(str));
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function signHmac(secret, data) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(data));
  return btoa(String.fromCharCode(...new Uint8Array(sig)));
}

// ============================================================================
// Edge Rate Limiter (Zero-Config Free Tier via Cloudflare Cache API)
// ============================================================================
async function checkRateLimit(bucketKey, maxHits, windowSec) {
  try {
    const cache = typeof caches !== "undefined" ? caches.default : null;
    if (!cache) return { allowed: true, remaining: maxHits };

    const keyHash = await sha256Hex(bucketKey);
    const cacheReq = new Request(`https://rl.yourhuckleberry.internal/${keyHash}`, { method: "GET" });
    const now = Math.floor(Date.now() / 1000);

    let count = 0;
    let resetAt = now + windowSec;
    const hit = await cache.match(cacheReq);
    if (hit) {
      const data = await hit.json().catch(() => null);
      if (data && typeof data.resetAt === "number" && data.resetAt > now) {
        count = Number(data.count || 0);
        resetAt = data.resetAt;
      }
    }

    if (count >= maxHits) {
      return { allowed: false, remaining: 0, retryAfter: Math.max(1, resetAt - now) };
    }

    const ttl = Math.max(1, resetAt - now);
    const nextCount = count + 1;
    await cache.put(
      cacheReq,
      new Response(JSON.stringify({ count: nextCount, resetAt }), {
        headers: {
          "Content-Type": "application/json",
          "Cache-Control": `public, max-age=${ttl}`
        }
      })
    );
    return { allowed: true, remaining: Math.max(0, maxHits - nextCount), retryAfter: 0 };
  } catch {
    return { allowed: true, remaining: maxHits, retryAfter: 0 };
  }
}

// ============================================================================
// Optional Cloudflare Turnstile Verification (Active when TURNSTILE_SECRET_KEY set)
// ============================================================================
async function verifyTurnstileIfConfigured(env, token, ip) {
  if (!env.TURNSTILE_SECRET_KEY) return true;
  if (!token) return false;
  try {
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        secret: env.TURNSTILE_SECRET_KEY,
        response: String(token),
        remoteip: ip
      })
    });
    const data = await res.json();
    return Boolean(data && data.success);
  } catch {
    return false;
  }
}

// ============================================================================
// Cryptographic Firebase Auth ID Token Verification (RS256 via Google JWKS)
// ============================================================================
function base64UrlToUint8Array(b64u) {
  const pad = "=".repeat((4 - (b64u.length % 4)) % 4);
  const b64 = (b64u + pad).replace(/-/g, "+").replace(/_/g, "/");
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function decodeJwtPart(b64u) {
  const bytes = base64UrlToUint8Array(b64u);
  return JSON.parse(new TextDecoder().decode(bytes));
}

async function getFirebaseJwks() {
  const now = Date.now();
  if (cachedJwks && now < cachedJwksExp) return cachedJwks;

  const res = await fetch(FIREBASE_JWKS_URL, {
    cf: { cacheTtl: 3600, cacheEverything: true }
  });
  if (!res.ok) throw new Error(`Unable to fetch Google JWKS (${res.status})`);
  const data = await res.json();
  const keys = Array.isArray(data.keys) ? data.keys : [];
  const cc = res.headers.get("Cache-Control") || "";
  const maxAgeMatch = cc.match(/max-age=(\d+)/i);
  const maxAgeMs = maxAgeMatch ? Math.min(21600, Math.max(300, Number(maxAgeMatch[1]))) * 1000 : 3600 * 1000;
  cachedJwks = keys;
  cachedJwksExp = now + maxAgeMs;
  return keys;
}

function extractIdToken(request, body) {
  const authHeader = request.headers.get("Authorization") || "";
  if (authHeader.startsWith("Bearer ")) {
    const t = authHeader.slice(7).trim();
    if (t) return t;
  }
  if (body && typeof body.idToken === "string" && body.idToken.trim()) {
    return body.idToken.trim();
  }
  return "";
}

async function verifyFirebaseIdToken(env, idToken) {
  if (!idToken || typeof idToken !== "string") return null;
  const parts = idToken.split(".");
  if (parts.length !== 3) return null;

  let header;
  let payload;
  try {
    header = decodeJwtPart(parts[0]);
    payload = decodeJwtPart(parts[1]);
  } catch {
    return null;
  }

  const projectId = env.FIREBASE_PROJECT_ID || "your-huckleberry";
  const nowSec = Math.floor(Date.now() / 1000);

  if (header.alg !== "RS256" || !header.kid) return null;
  if (payload.aud !== projectId) return null;
  if (payload.iss !== `https://securetoken.google.com/${projectId}`) return null;
  if (!payload.sub || typeof payload.sub !== "string" || payload.sub.length > 128) return null;
  if (typeof payload.exp !== "number" || payload.exp <= nowSec) return null;
  if (typeof payload.iat !== "number" || payload.iat > nowSec + 300) return null;

  let keys = await getFirebaseJwks();
  let jwk = keys.find((k) => k.kid === header.kid);
  if (!jwk) {
    // Key rotation: bust cache once and retry
    cachedJwks = null;
    cachedJwksExp = 0;
    keys = await getFirebaseJwks();
    jwk = keys.find((k) => k.kid === header.kid);
  }
  if (!jwk) return null;

  const cryptoKey = await crypto.subtle.importKey(
    "jwk",
    jwk,
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["verify"]
  );
  const sigBytes = base64UrlToUint8Array(parts[2]);
  const signingInput = new TextEncoder().encode(`${parts[0]}.${parts[1]}`);
  const valid = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", cryptoKey, sigBytes, signingInput);
  if (!valid) return null;

  return {
    uid: payload.sub,
    email: String(payload.email || "").trim().toLowerCase(),
    rawToken: idToken
  };
}

/**
 * Verifies Kitchen Admin membership using Firestore's `admins/{uid}` self-get rule.
 * Zero Firebase Admin SDK / Service Account key needed!
 */
async function isVerifiedKitchenAdmin(env, caller) {
  if (!caller || !caller.uid || !caller.rawToken) return false;
  const projectId = env.FIREBASE_PROJECT_ID || "your-huckleberry";
  const docUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/(default)/documents/admins/${encodeURIComponent(caller.uid)}`;
  try {
    const res = await fetch(docUrl, {
      method: "GET",
      headers: { Authorization: `Bearer ${caller.rawToken}` }
    });
    return res.status === 200;
  } catch {
    return false;
  }
}

/**
 * Verifies an order tracking token exists in Firestore before relaying order emails.
 */
async function orderTrackingExists(env, token) {
  if (!TOKEN_RE.test(token)) return false;
  const projectId = env.FIREBASE_PROJECT_ID || "your-huckleberry";
  const docUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/(default)/documents/order_tracking/${encodeURIComponent(token)}`;
  try {
    const res = await fetch(docUrl, { method: "GET" });
    return res.status === 200;
  } catch {
    return false;
  }
}

/**
 * Verifies an email is registered via zero-PII SHA-256 `email_registry/{hash}`.
 */
async function emailRegistryExists(env, email) {
  if (!EMAIL_RE.test(email)) return false;
  const hash = await sha256Hex(email);
  const projectId = env.FIREBASE_PROJECT_ID || "your-huckleberry";
  const docUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/(default)/documents/email_registry/${encodeURIComponent(hash)}`;
  try {
    const res = await fetch(docUrl, { method: "GET" });
    return res.status === 200;
  } catch {
    return false;
  }
}

async function sendResendEmail(env, { from, to, subject, html, replyTo }) {
  if (!env.RESEND_API_KEY) {
    throw new Error("RESEND_API_KEY secret is not configured in Cloudflare Worker.");
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.RESEND_API_KEY}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      from,
      to: Array.isArray(to) ? to : [to],
      subject,
      html,
      reply_to: replyTo || undefined
    })
  });
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Resend API error ${res.status}: ${errText.slice(0, 200)}`);
  }
  return res.json();
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const allowedOrigin = env.ALLOWED_ORIGIN || "https://yourhuckleberry.in";
    const headers = corsHeaders(origin, allowedOrigin);

    const url = new URL(request.url);
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers });
    }
    if (request.method === "GET" && (url.pathname === "/health" || url.pathname === "/")) {
      return jsonResp({
        ok: true,
        service: "huckleberry-mail-relay",
        projectId: env.FIREBASE_PROJECT_ID || "your-huckleberry",
        ordersFrom: env.ORDERS_FROM ? "configured" : "default",
        authFrom: env.AUTH_FROM ? "configured" : "default",
        resendConfigured: Boolean(env.RESEND_API_KEY)
      }, 200, headers);
    }
    if (request.method !== "POST") {
      return jsonResp({ ok: false, error: "Method not allowed" }, 405, headers);
    }

    const contentLength = Number(request.headers.get("Content-Length") || 0);
    if (contentLength > 64 * 1024) {
      return jsonResp({ ok: false, error: "Payload too large" }, 413, headers);
    }

    let body;
    try {
      body = await request.json();
    } catch {
      return jsonResp({ ok: false, error: "Invalid JSON payload" }, 400, headers);
    }

    if (!body || typeof body !== "object") {
      return jsonResp({ ok: false, error: "Invalid request payload" }, 400, headers);
    }

    const ip = getClientIp(request);
    const ordersFrom = env.ORDERS_FROM || "Your Huckleberry Orders <orders@yourhuckleberry.in>";
    const authFrom = env.AUTH_FROM || "Your Huckleberry <hello@yourhuckleberry.in>";
    const authReplyTo = env.AUTH_REPLY_TO || "hello@yourhuckleberry.in";
    const kitchenTo = env.KITCHEN_ALERT_TO || "corporate@yourhuckleberry.in";

    try {
      // ======================================================================
      // 1. Order Receipt + Instant Kitchen Alert [Auth: Verified Customer]
      // ======================================================================
      if (url.pathname === "/api/notify-order") {
        const caller = await verifyFirebaseIdToken(env, extractIdToken(request, body));
        if (!caller) {
          return jsonResp({ ok: false, error: "Authentication required" }, 401, headers);
        }

        const rl = await checkRateLimit(`order:${caller.uid}`, 6, 900);
        if (!rl.allowed) {
          return jsonResp({ ok: false, error: "Too many order notifications. Please wait a few minutes." }, 429, headers);
        }

        const {
          token, customerName, customerEmail, customerPhone, address,
          itemSummary, total, advanceAmount, deliveryDate, deliverySlot, utr, orderType
        } = body;

        const cleanToken = String(token || "").trim();
        const cleanEmail = String(customerEmail || "").trim().toLowerCase();
        if (!TOKEN_RE.test(cleanToken) || !EMAIL_RE.test(cleanEmail) || !String(customerName || "").trim()) {
          return jsonResp({ ok: false, error: "Missing or invalid required order fields" }, 400, headers);
        }

        // Prevent using an authenticated account to spam third-party email addresses
        if (caller.email && cleanEmail !== caller.email) {
          const adminOk = await isVerifiedKitchenAdmin(env, caller);
          if (!adminOk) {
            return jsonResp({ ok: false, error: "Customer email must match signed-in account" }, 403, headers);
          }
        }

        // Verify the order actually exists in Firestore before firing emails
        const exists = await orderTrackingExists(env, cleanToken);
        if (!exists) {
          return jsonResp({ ok: false, error: "Order token not found in kitchen board" }, 404, headers);
        }

        const trackUrl = `https://yourhuckleberry.in/pipeline.html?token=${encodeURIComponent(cleanToken)}`;
        const adminUrl = `https://yourhuckleberry.in/admin.html`;

        const [customerRes, kitchenRes] = await Promise.allSettled([
          sendResendEmail(env, {
            from: ordersFrom,
            to: cleanEmail,
            replyTo: kitchenTo,
            subject: `Order Received #${cleanHeader(cleanToken, 32)} | Your Huckleberry Chennai`,
            html: `
              <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; max-width: 560px; margin: 0 auto; color: #29222A; border: 1px solid #DFCBB7; border-radius: 14px; overflow: hidden;">
                <div style="background: #361E29; color: #FFF8ED; padding: 22px 24px;">
                  <div style="font-size: 11px; letter-spacing: 2px; text-transform: uppercase; color: #E9C88A;">Your Huckleberry • Nungambakkam, Chennai</div>
                  <h1 style="margin: 6px 0 0; font-size: 20px;">Thank You, ${esc(customerName)}!</h1>
                </div>
                <div style="padding: 22px 24px; background: #FFFFFF;">
                  <p style="margin: 0 0 14px; font-size: 14px; line-height: 1.6;">
                    We have received your booking slip and UPI payment proof for token <strong>#${esc(cleanToken)}</strong>. Chef Ridha's kitchen team will verify your transfer and begin baking!
                  </p>
                  <div style="background: #FFF8ED; border-radius: 10px; padding: 14px 16px; font-size: 13px; line-height: 1.7; margin-bottom: 16px;">
                    <div><strong>Order Token:</strong> #${esc(cleanToken)}</div>
                    <div><strong>Selection:</strong> ${esc(itemSummary)}</div>
                    <div><strong>Total:</strong> ₹${esc(total)} (Paid/Advance: ₹${esc(advanceAmount)})</div>
                    <div><strong>Delivery / Pickup:</strong> ${esc(deliveryDate || "Confirmed via WhatsApp")} • ${esc(deliverySlot || "")}</div>
                    <div><strong>Address:</strong> ${esc(address || "Shafee Mohammed Rd Studio Pickup")}</div>
                    ${utr ? `<div><strong>UPI Ref / UTR:</strong> ${esc(utr)}</div>` : ""}
                  </div>
                  <p style="text-align: center; margin: 18px 0;">
                    <a href="${trackUrl}" style="background: #361E29; color: #FFF8ED; padding: 12px 22px; border-radius: 8px; text-decoration: none; font-weight: 600; font-size: 13px;">Track Live Kitchen Status &rarr;</a>
                  </p>
                  <p style="font-size: 12px; color: #655157; margin-top: 16px;">
                    100% Pure Veg Eggless Bakery • Shafee Mohammed Road, Nungambakkam, Chennai 600006<br/>
                    WhatsApp Kitchen Desk: +91 733 877 7927
                  </p>
                </div>
              </div>`
          }),
          sendResendEmail(env, {
            from: ordersFrom,
            to: kitchenTo,
            replyTo: cleanEmail,
            subject: `NEW ORDER #${cleanHeader(cleanToken, 32)} (₹${cleanHeader(total, 16)}) | ${cleanHeader(customerName, 50)} [${cleanHeader(orderType || "web", 20)}]`,
            html: `
              <div style="font-family: -apple-system, sans-serif; max-width: 560px; color: #29222A;">
                <h2 style="color: #A43F28; margin-bottom: 10px;">New Paid Order Awaiting Verification</h2>
                <p><strong>Token:</strong> #${esc(cleanToken)} (${esc(orderType)})<br/>
                <strong>Customer:</strong> ${esc(customerName)} • ${esc(customerPhone)} • ${esc(cleanEmail)}<br/>
                <strong>Items:</strong> ${esc(itemSummary)}<br/>
                <strong>Total / Paid:</strong> ₹${esc(total)} / ₹${esc(advanceAmount)}<br/>
                <strong>UTR:</strong> ${esc(utr || "See attached screenshot in Admin")}<br/>
                <strong>Slot:</strong> ${esc(deliveryDate)} • ${esc(deliverySlot)}<br/>
                <strong>Address:</strong> ${esc(address)}</p>
                <p style="margin-top: 16px;">
                  <a href="${adminUrl}" style="background: #A43F28; color: #FFF8ED; padding: 12px 20px; border-radius: 8px; text-decoration: none; font-weight: 700;">Open Kitchen Command &amp; Verify Screenshot &rarr;</a>
                </p>
              </div>`
          })
        ]);

        const customerSent = customerRes.status === "fulfilled";
        const kitchenSent = kitchenRes.status === "fulfilled";
        const errParts = [];
        if (!customerSent) errParts.push(`Customer email: ${customerRes.reason?.message || "Failed"}`);
        if (!kitchenSent) errParts.push(`Kitchen alert: ${kitchenRes.reason?.message || "Failed"}`);

        return jsonResp(
          {
            ok: customerSent && kitchenSent,
            customerSent,
            kitchenSent,
            customerMessageId: customerSent ? customerRes.value?.id || null : null,
            kitchenMessageId: kitchenSent ? kitchenRes.value?.id || null : null,
            error: errParts.join(" | ")
          },
          customerSent || kitchenSent ? (customerSent && kitchenSent ? 200 : 207) : 502,
          headers
        );
      }

      // ======================================================================
      // 1b. Live Order Status Progress Update [Auth: Kitchen Admin ONLY]
      // ======================================================================
      if (url.pathname === "/api/notify-status") {
        const caller = await verifyFirebaseIdToken(env, extractIdToken(request, body));
        if (!caller) {
          return jsonResp({ ok: false, error: "Admin authentication required" }, 401, headers);
        }
        const adminOk = await isVerifiedKitchenAdmin(env, caller);
        if (!adminOk) {
          return jsonResp({ ok: false, error: "Kitchen Admin authorization required" }, 403, headers);
        }

        const rl = await checkRateLimit(`status:${caller.uid}`, 60, 900);
        if (!rl.allowed) {
          return jsonResp({ ok: false, error: "Rate limit exceeded" }, 429, headers);
        }

        const {
          token, customerName, customerEmail, customerPhone, address, itemSummary,
          total, advanceAmount, utr, orderType, status, deliveryDate, deliverySlot, sendKitchenCopy
        } = body;
        const cleanToken = String(token || "").trim();
        const cleanEmail = String(customerEmail || "").trim().toLowerCase();

        const STATUS_COPY = {
          pending: {
            subject: `Order Received #${cleanHeader(cleanToken, 32)} | Payment Audit in Progress`,
            heading: "We Received Your Order & Payment Slip!",
            body: "Thank you for ordering with Your Huckleberry! Chef Ridha's kitchen team has received your UPI payment slip and is verifying it right now before baking begins."
          },
          baking: {
            subject: `Payment Verified & Baking Started #${cleanHeader(cleanToken, 32)} | Your Huckleberry`,
            heading: "Your Payment Is Verified, Baking Has Begun!",
            body: "Chef Ridha's kitchen has verified your UPI payment and started freshly preparing your 100% Pure Veg Eggless creation."
          },
          delivery: {
            subject: `Out for Delivery #${cleanHeader(cleanToken, 32)} | Your Huckleberry Chennai`,
            heading: "Your Creation Is On Its Way!",
            body: "Your order has left our Nungambakkam kitchen in zero-melt cold packaging and is heading to your Chennai address."
          },
          delivered: {
            subject: `Order Delivered #${cleanHeader(cleanToken, 32)} | Enjoy Your Huckleberry!`,
            heading: "Delivered, Made to Be Savoured Slowly",
            body: "We hope your celebration is unforgettable! Keep chilled at 4°C to 8°C and bring to room temperature 15 minutes before slicing."
          },
          cancelled: {
            subject: `Order Update #${cleanHeader(cleanToken, 32)} | Your Huckleberry Chennai`,
            heading: "Order Status Update",
            body: "Your order has been marked cancelled. If you have any questions or need to reschedule your slot, reply directly to this email or WhatsApp us at +91 733 877 7927."
          }
        };
        const copy = STATUS_COPY[status];
        if (!TOKEN_RE.test(cleanToken) || !EMAIL_RE.test(cleanEmail) || !copy) {
          return jsonResp({ ok: false, error: "Invalid status notification payload" }, 400, headers);
        }

        const trackUrl = `https://yourhuckleberry.in/pipeline.html?token=${encodeURIComponent(cleanToken)}`;
        const adminUrl = `https://yourhuckleberry.in/admin.html`;
        const sendJobs = [
          sendResendEmail(env, {
            from: ordersFrom,
            to: cleanEmail,
            replyTo: kitchenTo,
            subject: copy.subject,
            html: `
              <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; max-width: 560px; margin: 0 auto; color: #29222A; border: 1px solid #DFCBB7; border-radius: 14px; overflow: hidden;">
                <div style="background: #361E29; color: #FFF8ED; padding: 22px 24px;">
                  <div style="font-size: 11px; letter-spacing: 2px; text-transform: uppercase; color: #E9C88A;">Your Huckleberry • Nungambakkam, Chennai</div>
                  <h1 style="margin: 6px 0 0; font-size: 19px;">${copy.heading}</h1>
                </div>
                <div style="padding: 22px 24px; background: #FFFFFF;">
                  <p style="margin: 0 0 14px; font-size: 14px; line-height: 1.6;">Hi ${esc(customerName || "there")},</p>
                  <p style="margin: 0 0 16px; font-size: 14px; line-height: 1.6;">${copy.body}</p>
                  <div style="background: #FFF8ED; border-radius: 10px; padding: 14px 16px; font-size: 13px; line-height: 1.7; margin-bottom: 16px;">
                    <div><strong>Order Token:</strong> #${esc(cleanToken)}</div>
                    ${itemSummary ? `<div><strong>Selection:</strong> ${esc(itemSummary)}</div>` : ""}
                    ${total ? `<div><strong>Total / Paid:</strong> ₹${esc(total)}${advanceAmount ? ` (Paid/Adv: ₹${esc(advanceAmount)})` : ""}</div>` : ""}
                    ${deliveryDate ? `<div><strong>Slot:</strong> ${esc(deliveryDate)} ${deliverySlot ? `• ${esc(deliverySlot)}` : ""}</div>` : ""}
                  </div>
                  <p style="text-align: center; margin: 18px 0;">
                    <a href="${trackUrl}" style="background: #361E29; color: #FFF8ED; padding: 12px 22px; border-radius: 8px; text-decoration: none; font-weight: 600; font-size: 13px;">View Live Order Tracker &rarr;</a>
                  </p>
                  <p style="font-size: 12px; color: #655157; margin-top: 16px;">
                    Your Huckleberry • Shafee Mohammed Road, Nungambakkam, Chennai 600006<br/>
                    WhatsApp Kitchen Desk: +91 733 877 7927
                  </p>
                </div>
              </div>`
          })
        ];

        if (sendKitchenCopy && status === "pending") {
          sendJobs.push(
            sendResendEmail(env, {
              from: ordersFrom,
              to: kitchenTo,
              replyTo: cleanEmail,
              subject: `ORDER COPY #${cleanHeader(cleanToken, 32)} (${total ? `₹${cleanHeader(total, 16)}` : "Review"}) | ${cleanHeader(customerName || "Buyer", 50)}`,
              html: `
                <div style="font-family: -apple-system, sans-serif; max-width: 560px; color: #29222A;">
                  <h2 style="color: #A43F28; margin-bottom: 10px;">Order Confirmation Copy Triggered From Admin</h2>
                  <p><strong>Token:</strong> #${esc(cleanToken)} (${esc(orderType || "web")})<br/>
                  <strong>Customer:</strong> ${esc(customerName)} • ${esc(customerPhone || "N/A")} • ${esc(cleanEmail)}<br/>
                  <strong>Items:</strong> ${esc(itemSummary)}<br/>
                  ${total ? `<strong>Total / Paid:</strong> ₹${esc(total)} / ₹${esc(advanceAmount || total)}<br/>` : ""}
                  ${utr ? `<strong>UTR:</strong> ${esc(utr)}<br/>` : ""}
                  <strong>Slot:</strong> ${esc(deliveryDate)} • ${esc(deliverySlot)}<br/>
                  <strong>Address:</strong> ${esc(address || "Studio Pickup")}</p>
                  <p style="margin-top: 16px;">
                    <a href="${adminUrl}" style="background: #A43F28; color: #FFF8ED; padding: 12px 20px; border-radius: 8px; text-decoration: none; font-weight: 700;">Open Kitchen Command &rarr;</a>
                  </p>
                </div>`
            })
          );
        }

        const results = await Promise.allSettled(sendJobs);
        const customerOk = results[0].status === "fulfilled";
        const kitchenOk = results.length > 1 ? results[1].status === "fulfilled" : true;
        if (!customerOk) {
          throw results[0].reason || new Error("Customer status email failed");
        }
        return jsonResp(
          {
            ok: true,
            status,
            recipient: cleanEmail,
            customerSent: customerOk,
            kitchenSent: kitchenOk,
            messageId: results[0].value?.id || null
          },
          200,
          headers
        );
      }

      // ======================================================================
      // 2. Wedding & Milestone Consultation Alert [Public + Rate Limit + Guard]
      // ======================================================================
      if (url.pathname === "/api/notify-consultation") {
        // Silent honeypot trap for automated spambots
        if (body.website && String(body.website).trim() !== "") {
          return jsonResp({ ok: true }, 200, headers);
        }
        const turnstileOk = await verifyTurnstileIfConfigured(env, body.turnstileToken, ip);
        if (!turnstileOk) {
          return jsonResp({ ok: false, error: "Security verification failed. Please retry." }, 403, headers);
        }

        const rlIp = await checkRateLimit(`consult:ip:${ip}`, 3, 1800);
        if (!rlIp.allowed) {
          return jsonResp({ ok: false, error: "Too many consultation requests. Please WhatsApp +91 733 877 7927." }, 429, headers);
        }

        const { name, phone, email, eventDate, guestCount, preferredCallSlot, notes, photoCount } = body;
        const cleanEmail = String(email || "").trim().toLowerCase();
        if (!String(name || "").trim() || !EMAIL_RE.test(cleanEmail)) {
          return jsonResp({ ok: false, error: "Missing consultation fields" }, 400, headers);
        }

        const rlEmail = await checkRateLimit(`consult:em:${cleanEmail}`, 2, 3600);
        if (!rlEmail.allowed) {
          return jsonResp({ ok: false, error: "We already received your request! Chef Ridha will call you shortly." }, 429, headers);
        }

        await sendResendEmail(env, {
          from: ordersFrom,
          to: kitchenTo,
          replyTo: cleanEmail,
          subject: `CUSTOM CAKE CONSULTATION: ${cleanHeader(name, 50)} | ${cleanHeader(eventDate, 24)} (${cleanHeader(guestCount, 24)} guests)`,
          html: `
            <div style="font-family: -apple-system, sans-serif; max-width: 560px; color: #29222A;">
              <h2 style="color: #A43F28;">New Wedding / Milestone Voice Call Request</h2>
              <p><strong>Client:</strong> ${esc(name)}<br/>
              <strong>Phone:</strong> ${esc(phone)}<br/>
              <strong>Email:</strong> ${esc(cleanEmail)}<br/>
              <strong>Event Date:</strong> ${esc(eventDate)}<br/>
              <strong>Guest Count:</strong> ${esc(guestCount)}<br/>
              <strong>Preferred 10-Min Call Slot:</strong> ${esc(preferredCallSlot)}<br/>
              <strong>Dream Cake Photos Attached:</strong> ${esc(photoCount || 0)}<br/>
              <strong>Notes:</strong> ${esc(notes)}</p>
              <p><a href="https://yourhuckleberry.in/admin.html" style="background: #361E29; color: #FFF8ED; padding: 10px 18px; border-radius: 8px; text-decoration: none; font-weight: 700;">View Reference Photos in Admin &rarr;</a></p>
            </div>`
        });

        await sendResendEmail(env, {
          from: ordersFrom,
          to: cleanEmail,
          replyTo: kitchenTo,
          subject: `Consultation Call Requested | Chef Ridha, Your Huckleberry`,
          html: `
            <div style="font-family: -apple-system, sans-serif; max-width: 560px; color: #29222A;">
              <h2 style="color: #361E29;">We've Received Your Custom Cake Request</h2>
              <p>Hi ${esc(name)}, thank you for reaching out to Your Huckleberry! Chef Ridha has received your event details (${esc(eventDate)} • ${esc(guestCount)} guests) and preferred 10-minute call window (${esc(preferredCallSlot)}).</p>
              <p>We will reach out to you on <strong>${esc(phone)}</strong> shortly. For immediate inspiration sharing, message us anytime on WhatsApp at <strong>+91 733 877 7927</strong>.</p>
            </div>`
        });

        return jsonResp({ ok: true }, 200, headers);
      }

      // ======================================================================
      // 3. Hardened 6-Digit Email OTP (hello@yourhuckleberry.in — NEVER orders@)
      // ======================================================================
      if (url.pathname === "/api/send-otp") {
        const turnstileOk = await verifyTurnstileIfConfigured(env, body.turnstileToken, ip);
        if (!turnstileOk) {
          return jsonResp({ ok: false, error: "Security verification failed. Please retry." }, 403, headers);
        }

        const email = String(body.email || "").trim().toLowerCase();
        if (!EMAIL_RE.test(email) || email.length > 160) {
          return jsonResp({ ok: false, error: "Invalid email" }, 400, headers);
        }

        const rlIp = await checkRateLimit(`otp-send:ip:${ip}`, 5, 900);
        if (!rlIp.allowed) {
          return jsonResp({ ok: false, error: "Too many OTP requests. Please wait a few minutes and try again." }, 429, headers);
        }
        const rlEmail = await checkRateLimit(`otp-send:em:${email}`, 3, 600);
        if (!rlEmail.allowed) {
          return jsonResp({ ok: false, error: "A verification code was recently sent to this email. Check your inbox or wait 10 minutes." }, 429, headers);
        }

        const secret = env.OTP_HMAC_SECRET || env.RESEND_API_KEY;
        const arr = new Uint32Array(1);
        crypto.getRandomValues(arr);
        const code = String(100000 + (arr[0] % 900000)); // 6-digit OTP
        const exp = Date.now() + 10 * 60 * 1000; // 10 minutes
        const sig = await signHmac(secret, `v2|${email}|${code}|${exp}`);

        await sendResendEmail(env, {
          from: authFrom,
          to: email,
          replyTo: authReplyTo,
          subject: `${code} is your Your Huckleberry verification code`,
          html: `
            <div style="font-family: -apple-system, sans-serif; max-width: 480px; color: #29222A; padding: 20px; border: 1px solid #DFCBB7; border-radius: 12px;">
              <div style="font-size: 11px; text-transform: uppercase; letter-spacing: 2px; color: #8F6429;">Your Huckleberry Chennai</div>
              <h2 style="margin: 8px 0; color: #361E29;">Your 6-Digit Verification Code</h2>
              <div style="font-size: 32px; font-weight: 800; letter-spacing: 8px; color: #361E29; background: #FFF8ED; padding: 14px; text-align: center; border-radius: 8px; margin: 14px 0;">${code}</div>
              <p style="font-size: 13px; color: #655157;">Valid for 10 minutes (max 5 attempts). If you did not request this code on yourhuckleberry.in, you can safely ignore this email.</p>
            </div>`
        });

        return jsonResp({ ok: true, challenge: `v2.${exp}.${sig}`, digits: 6 }, 200, headers);
      }

      if (url.pathname === "/api/verify-otp") {
        const email = String(body.email || "").trim().toLowerCase();
        const code = String(body.code || "").trim();
        const challenge = String(body.challenge || "");

        const rlIp = await checkRateLimit(`otp-verify:ip:${ip}`, 15, 600);
        if (!rlIp.allowed) {
          return jsonResp({ ok: false, error: "Too many verification attempts. Please request a fresh code." }, 429, headers);
        }

        let exp = 0;
        let sig = "";
        let isV2 = false;
        if (challenge.startsWith("v2.")) {
          const parts = challenge.split(".");
          exp = Number(parts[1]);
          sig = parts.slice(2).join(".");
          isV2 = true;
        } else {
          const parts = challenge.split(".");
          exp = Number(parts[0]);
          sig = parts.slice(1).join(".");
        }

        if (!EMAIL_RE.test(email) || !/^\d{4,6}$/.test(code) || !exp || !sig || Date.now() > exp) {
          return jsonResp({ ok: false, error: "Verification code expired or invalid." }, 400, headers);
        }

        // Enforce strict max 5 attempts per challenge token (prevents brute-force)
        const challengeAttempt = await checkRateLimit(`otp-try:${sig}`, 5, 660);
        if (!challengeAttempt.allowed) {
          return jsonResp({ ok: false, error: "Too many incorrect tries for this code. Tap Edit and request a new OTP." }, 429, headers);
        }

        const secret = env.OTP_HMAC_SECRET || env.RESEND_API_KEY;
        const expected = await signHmac(secret, isV2 ? `v2|${email}|${code}|${exp}` : `${email}|${code}|${exp}`);
        if (!timingSafeEqualStr(expected, sig)) {
          return jsonResp({ ok: false, error: isV2 ? "Incorrect 6-digit verification code." : "Incorrect verification code." }, 400, headers);
        }
        return jsonResp({ ok: true, verified: true }, 200, headers);
      }

      // ======================================================================
      // 4. Registered Customer Password Recovery Reminder [Public + Rate Limit]
      // ======================================================================
      if (url.pathname === "/api/notify-recovery") {
        const email = String(body.email || "").trim().toLowerCase();
        if (!EMAIL_RE.test(email) || email.length > 160) {
          return jsonResp({ ok: false, error: "Invalid email" }, 400, headers);
        }

        const rlIp = await checkRateLimit(`rec:ip:${ip}`, 4, 900);
        const rlEm = await checkRateLimit(`rec:em:${email}`, 2, 900);
        if (!rlIp.allowed || !rlEm.allowed) {
          return jsonResp({ ok: false, error: "Recovery email already sent recently. Check your inbox or Spam folder." }, 429, headers);
        }

        // Only send branded reminders to accounts registered in Firestore email_registry
        // (returns generic { ok: true } silently when absent to prevent email enumeration & third-party spam)
        const registered = await emailRegistryExists(env, email);
        if (!registered) {
          return jsonResp({ ok: true }, 200, headers);
        }

        await sendResendEmail(env, {
          from: authFrom,
          to: email,
          replyTo: authReplyTo,
          subject: "Your Huckleberry Account Login & Password Reset",
          html: `
            <div style="font-family: -apple-system, sans-serif; max-width: 520px; color: #29222A; padding: 22px; border: 1px solid #DFCBB7; border-radius: 14px;">
              <div style="font-size: 11px; text-transform: uppercase; letter-spacing: 2px; color: #8F6429;">Your Huckleberry Chennai</div>
              <h2 style="margin: 8px 0 12px; color: #361E29;">Account Access &amp; Password Recovery</h2>
              <p style="font-size: 14px; line-height: 1.6;">
                Hi there! A password reset was requested for your account on <strong>yourhuckleberry.in</strong> (<strong>${esc(email)}</strong>).
              </p>
              <p style="font-size: 14px; line-height: 1.6;">
                Please check your inbox for the secure <strong>Reset Password link</strong> so you can set a new password right away and sign in with your saved delivery address &amp; coupons.
              </p>
              <p style="font-size: 13px; color: #655157; margin-top: 14px;">
                Did not see the reset email? Check your Promotions/Spam folder for <em>noreply@your-huckleberry.firebaseapp.com</em>, or message us on WhatsApp at <strong>+91 733 877 7927</strong>.
              </p>
            </div>`
        });
        return jsonResp({ ok: true }, 200, headers);
      }

      return jsonResp({ ok: false, error: "Not found" }, 404, headers);
    } catch (err) {
      console.error("[huckleberry-mail-relay] Error:", err && err.message ? err.message : err);
      return jsonResp({ ok: false, error: "Email relay encountered an error. Please try again." }, 500, headers);
    }
  }
};
