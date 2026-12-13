/**
 * Your Huckleberry (yourhuckleberry.in) — Production Firebase Cloud & Analytics Service
 *
 * Uses Firebase v11 Modular Web SDK (CDN ESM) — zero build step required for GitHub Pages.
 * 100% Spark Free Tier compatible: compressed UPI proofs & consultation photos are stored
 * safely in isolated admin-only Firestore documents protected by `firestore.rules`.
 */

import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.0/firebase-app.js";
import {
  getFirestore,
  doc,
  getDoc,
  getDocs,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  collection,
  query,
  orderBy,
  limit,
  startAfter,
  onSnapshot,
  writeBatch,
  runTransaction,
  serverTimestamp,
  arrayUnion
} from "https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js";
import {
  getAuth,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js";

const cfg = window.HUCKLEBERRY_CONFIG || {};
let app = null;
let db = null;
let auth = null;
let cloudReady = false;

if (typeof cfg.isFirebaseConfigured === "function" && cfg.isFirebaseConfigured()) {
  try {
    app = initializeApp(cfg.firebase);
    db = getFirestore(app);
    auth = getAuth(app);
    cloudReady = true;
  } catch (err) {
    console.error("[HuckleberryCloud] Firebase initialization failed:", err);
  }
}

// ============================================================================
// Meta Pixel Auto-Loader (Activates automatically once metaPixelId is set)
// ============================================================================
function initMetaPixel() {
  const pixelId = (cfg.metaPixelId || "").trim();
  if (!pixelId || window.fbq) return;

  !(function (f, b, e, v, n, t, s) {
    if (f.fbq) return;
    n = f.fbq = function () {
      n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments);
    };
    if (!f._fbq) f._fbq = n;
    n.push = n;
    n.loaded = true;
    n.version = "2.0";
    n.queue = [];
    t = b.createElement(e);
    t.async = true;
    t.src = v;
    s = b.getElementsByTagName(e)[0];
    s.parentNode.insertBefore(t, s);
  })(window, document, "script", "https://connect.facebook.net/en_US/fbevents.js");

  window.fbq("init", pixelId);
  window.fbq("track", "PageView");
}

function trackPixelEvent(eventName, params = {}) {
  try {
    if (typeof window.fbq === "function") {
      window.fbq("track", eventName, params);
    }
  } catch (_) {
    // Non-blocking analytics
  }
}

initMetaPixel();

// ============================================================================
// Utilities: Non-Guessable Order Token, Phone Normalization, Image Compression
// ============================================================================
function generateOrderToken() {
  const alphabet = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
  const bytes = new Uint8Array(6);
  if (window.crypto && window.crypto.getRandomValues) {
    window.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
  }
  let code = "";
  for (let i = 0; i < bytes.length; i++) {
    code += alphabet[bytes[i] % alphabet.length];
  }
  return `HK-${code}`;
}

function normalizeIndianPhone(raw) {
  const digits = String(raw || "").replace(/\D/g, "");
  if (digits.length === 10) return "91" + digits;
  if (digits.length === 11 && digits.startsWith("0")) return "91" + digits.slice(1);
  return digits;
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || "").trim());
}

/**
 * Compresses any uploaded mobile photo/screenshot to a crisp JPEG data URL
 * guaranteed under maxChars (~220KB default) so Spark Firestore writes succeed fast on 4G.
 */
function compressImageToDataUrl(file, maxDim = 960, quality = 0.72, maxChars = 320000) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type || !file.type.startsWith("image/")) {
      reject(new Error("Please upload a valid image file (JPG, PNG, or WebP)."));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Unable to read image file."));
    reader.onload = (evt) => {
      const img = new Image();
      img.onerror = () => reject(new Error("Invalid or corrupted image file."));
      img.onload = () => {
        let width = img.naturalWidth || img.width;
        let height = img.naturalHeight || img.height;

        if (width > maxDim || height > maxDim) {
          if (width >= height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        ctx.fillStyle = "#FFFFFF";
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);

        let q = quality;
        let dataUrl = canvas.toDataURL("image/jpeg", q);
        while (dataUrl.length > maxChars && q > 0.32) {
          q -= 0.1;
          dataUrl = canvas.toDataURL("image/jpeg", q);
        }

        if (dataUrl.length > maxChars) {
          // Final resize fallback so complex images never exceed Firestore rule limits
          const scale = 0.65;
          canvas.width = Math.round(width * scale);
          canvas.height = Math.round(height * scale);
          ctx.fillStyle = "#FFFFFF";
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          dataUrl = canvas.toDataURL("image/jpeg", 0.55);
        }

        resolve(dataUrl);
      };
      img.src = evt.target.result;
    };
    reader.readAsDataURL(file);
  });
}

// ============================================================================
// Optional Cloudflare Email Relay (orders@ & corporate@)
// ============================================================================
async function notifyEmailRelay(endpointPath, payload, { requireAuth = false, timeoutMs = 9000 } = {}) {
  const baseUrl = (cfg.emailRelayUrl || "").trim().replace(/\/$/, "");
  if (!baseUrl) return { skipped: true, ok: false, error: "Email relay URL not configured." };
  const ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
  const timer = ctrl ? setTimeout(() => ctrl.abort(), timeoutMs) : null;
  try {
    const bodyPayload = { ...payload };
    const headers = { "Content-Type": "application/json" };
    if (requireAuth && auth && auth.currentUser) {
      try {
        const idToken = await auth.currentUser.getIdToken();
        if (idToken) {
          bodyPayload.idToken = idToken;
          headers.Authorization = `Bearer ${idToken}`;
        }
      } catch (_) {}
    }
    const fetchOpts = {
      method: "POST",
      headers,
      body: JSON.stringify(bodyPayload)
    };
    if (ctrl) fetchOpts.signal = ctrl.signal;
    const res = await fetch(`${baseUrl}${endpointPath}`, fetchOpts);
    let data = {};
    try {
      data = await res.json();
    } catch (_) {}
    if (!res.ok) {
      const errMsg = data?.error || `HTTP ${res.status}`;
      console.warn("[HuckleberryCloud] Email relay non-OK response:", res.status, errMsg);
      return { ok: false, status: res.status, error: errMsg, ...data };
    }
    return { ok: true, status: res.status, ...data };
  } catch (err) {
    const errMsg = err && err.name === "AbortError" ? "Email server timed out" : (err?.message || "Email relay unreachable");
    console.warn("[HuckleberryCloud] Email relay error (order still saved):", errMsg);
    return { ok: false, status: 0, error: errMsg };
  } finally {
    if (timer) clearTimeout(timer);
  }
}

// ============================================================================
// Customer Accounts, Pre-OTP Duplicate Check, Email OTP & Profile Persistence
// ============================================================================
function sha256PureJsHex(bytes) {
  const K = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
  ];
  const H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
  const len = bytes.length;
  const bitLen = len * 8;
  const paddedLen = ((len + 9 + 63) >> 6) << 6;
  const msg = new Uint8Array(paddedLen);
  msg.set(bytes);
  msg[len] = 0x80;
  const view = new DataView(msg.buffer);
  view.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false);
  view.setUint32(paddedLen - 4, bitLen >>> 0, false);

  const W = new Int32Array(64);
  for (let off = 0; off < paddedLen; off += 64) {
    for (let i = 0; i < 16; i++) W[i] = view.getInt32(off + i * 4, false);
    for (let i = 16; i < 64; i++) {
      const s0 = ((W[i - 15] >>> 7) | (W[i - 15] << 25)) ^ ((W[i - 15] >>> 18) | (W[i - 15] << 14)) ^ (W[i - 15] >>> 3);
      const s1 = ((W[i - 2] >>> 17) | (W[i - 2] << 15)) ^ ((W[i - 2] >>> 19) | (W[i - 2] << 13)) ^ (W[i - 2] >>> 10);
      W[i] = (W[i - 16] + s0 + W[i - 7] + s1) | 0;
    }
    let a = H[0], b = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7];
    for (let i = 0; i < 64; i++) {
      const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
      const ch = (e & f) ^ (~e & g);
      const t1 = (h + S1 + ch + K[i] + W[i]) | 0;
      const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const t2 = (S0 + maj) | 0;
      h = g; g = f; f = e; e = (d + t1) | 0;
      d = c; c = b; b = a; a = (t1 + t2) | 0;
    }
    H[0] = (H[0] + a) | 0; H[1] = (H[1] + b) | 0; H[2] = (H[2] + c) | 0; H[3] = (H[3] + d) | 0;
    H[4] = (H[4] + e) | 0; H[5] = (H[5] + f) | 0; H[6] = (H[6] + g) | 0; H[7] = (H[7] + h) | 0;
  }
  return H.map((x) => (x >>> 0).toString(16).padStart(8, "0")).join("");
}

async function sha256Hex(raw) {
  const normalized = String(raw || "").trim().toLowerCase();
  const buf = new TextEncoder().encode(normalized);
  if (globalThis.crypto && globalThis.crypto.subtle && typeof globalThis.crypto.subtle.digest === "function") {
    try {
      const hashBuf = await globalThis.crypto.subtle.digest("SHA-256", buf);
      return Array.from(new Uint8Array(hashBuf)).map((b) => b.toString(16).padStart(2, "0")).join("");
    } catch (_) {}
  }
  return sha256PureJsHex(buf);
}

function getRelayBaseUrl() {
  return (cfg.emailRelayUrl || "").trim().replace(/\/$/, "");
}

async function callRelayStrict(endpointPath, payload) {
  const baseUrl = getRelayBaseUrl();
  if (!baseUrl) {
    throw new Error("Email OTP relay (emailRelayUrl) is not connected yet in firebase-config.js.");
  }
  const res = await fetch(`${baseUrl}${endpointPath}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
  let data = {};
  try { data = await res.json(); } catch (_) {}
  if (!res.ok || data.ok === false) {
    throw new Error(data.error || `Email service returned ${res.status}`);
  }
  return data;
}

async function checkEmailExists(email) {
  const clean = String(email || "").trim().toLowerCase();
  if (!isValidEmail(clean)) throw new Error("Please enter a valid email address.");
  if (!cloudReady || !db) return false;
  const emailHash = await sha256Hex(clean);
  const snap = await getDoc(doc(db, "email_registry", emailHash));
  return snap.exists();
}

async function sendSignupOtp(email) {
  const clean = String(email || "").trim().toLowerCase();
  if (!isValidEmail(clean)) throw new Error("Please enter a valid email address.");
  return callRelayStrict("/api/send-otp", { email: clean });
}

async function verifySignupOtp(email, code, challenge) {
  const clean = String(email || "").trim().toLowerCase();
  return callRelayStrict("/api/verify-otp", { email: clean, code: String(code || "").trim(), challenge });
}

async function registerCustomerAccount({ fullName, email, password, phone, address, pincode, otpCode, otpChallenge }) {
  if (!cloudReady || !auth || !db) throw new Error("Cloud service is unavailable right now.");

  const cleanName = String(fullName || "").trim().slice(0, 120);
  const cleanEmail = String(email || "").trim().toLowerCase().slice(0, 160);
  const cleanPhone = String(phone || "").trim().slice(0, 24);
  const normPhone = normalizeIndianPhone(cleanPhone);
  const cleanAddr = String(address || "").trim().slice(0, 500);
  const cleanPin = String(pincode || "").replace(/\D/g, "").slice(0, 6);

  if (!cleanName) throw new Error("Please enter your full name.");
  if (!isValidEmail(cleanEmail)) throw new Error("Please enter a valid email address.");
  if (!password || String(password).length < 6) throw new Error("Please choose a password of at least 6 characters.");
  if (normPhone.length < 10) throw new Error("Please enter a valid 10-digit WhatsApp mobile number.");
  if (!/^\d{6}$/.test(cleanPin) || !cleanPin.startsWith("60")) throw new Error("Please enter a valid 6-digit Chennai pincode starting with 60.");
  if (cleanAddr.length < 3) throw new Error("Please enter your Chennai delivery address.");

  // Check duplicate BEFORE consuming OTP / creating user
  const exists = await checkEmailExists(cleanEmail);
  if (exists) {
    const dupErr = new Error("An account already exists with this email address.");
    dupErr.code = "EMAIL_EXISTS";
    throw dupErr;
  }

  // Verify 6-digit OTP issued by hello@yourhuckleberry.in
  await verifySignupOtp(cleanEmail, otpCode, otpChallenge);

  let cred;
  try {
    cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
  } catch (err) {
    if (err && err.code === "auth/email-already-in-use") {
      const dupErr = new Error("An account already exists with this email address.");
      dupErr.code = "EMAIL_EXISTS";
      throw dupErr;
    }
    throw err;
  }

  const uid = cred.user.uid;
  const emailHash = await sha256Hex(cleanEmail);
  const now = serverTimestamp();

  const profileData = {
    uid,
    fullName: cleanName,
    email: cleanEmail,
    phone: cleanPhone,
    normalizedPhone: normPhone,
    address: cleanAddr,
    pincode: cleanPin,
    usedCoupons: [],
    bagValue: 0,
    bagItemCount: 0,
    emailVerified: true,
    createdAt: now,
    updatedAt: now
  };

  const batch = writeBatch(db);
  batch.set(doc(db, "users", uid), profileData);
  batch.set(doc(db, "email_registry", emailHash), { uid, exists: true, createdAt: now });
  await batch.commit();

  return {
    user: cred.user,
    profile: { ...profileData, createdAt: null, updatedAt: null }
  };
}

async function signInCustomer(email, password) {
  if (!cloudReady || !auth || !db) throw new Error("Cloud service is unavailable right now.");
  const cleanEmail = String(email || "").trim().toLowerCase();
  const cred = await signInWithEmailAndPassword(auth, cleanEmail, password);
  const profile = await getCustomerProfile(cred.user.uid);
  return { user: cred.user, profile };
}

async function sendCustomerPasswordRecovery(email) {
  if (!cloudReady || !auth) throw new Error("Cloud service is unavailable right now.");
  const cleanEmail = String(email || "").trim().toLowerCase();
  if (!isValidEmail(cleanEmail)) throw new Error("Please enter a valid registered email address.");
  await sendPasswordResetEmail(auth, cleanEmail);
  // Also send branded reminder from hello@yourhuckleberry.in via Worker if configured (non-blocking)
  notifyEmailRelay("/api/notify-recovery", { email: cleanEmail });
  return { ok: true };
}

async function getCustomerProfile(uid) {
  if (!cloudReady || !db || !uid) return null;
  try {
    const snap = await getDoc(doc(db, "users", uid));
    return snap.exists() ? snap.data() : null;
  } catch (err) {
    console.warn("[HuckleberryCloud] Profile fetch warning:", err.code);
    return null;
  }
}

async function updateCustomerProfile({ fullName, phone, address, pincode }) {
  if (!cloudReady || !auth || !db || !auth.currentUser) {
    throw new Error("Please sign in to update your profile.");
  }
  const uid = auth.currentUser.uid;
  const cleanName = String(fullName || "").trim().slice(0, 120);
  const cleanPhone = String(phone || "").trim().slice(0, 24);
  const normPhone = normalizeIndianPhone(cleanPhone);
  const cleanAddr = String(address || "").trim().slice(0, 500);
  const cleanPin = String(pincode || "").replace(/\D/g, "").slice(0, 6);

  if (!cleanName || normPhone.length < 10 || cleanAddr.length < 3 || !/^\d{6}$/.test(cleanPin) || !cleanPin.startsWith("60")) {
    throw new Error("Please enter valid name, 10-digit WhatsApp number, Chennai pincode, and address.");
  }

  await updateDoc(doc(db, "users", uid), {
    fullName: cleanName,
    phone: cleanPhone,
    normalizedPhone: normPhone,
    address: cleanAddr,
    pincode: cleanPin,
    updatedAt: serverTimestamp()
  });
  return getCustomerProfile(uid);
}

/**
 * Recovers an authenticated Firebase Auth user whose `users/{uid}` profile doc
 * was missing (e.g. interrupted signup or admin testing storefront checkout).
 */
async function completeCustomerProfile({ fullName, phone, address, pincode }) {
  if (!cloudReady || !auth || !db || !auth.currentUser) {
    throw new Error("Please sign in first.");
  }
  const user = auth.currentUser;
  const uid = user.uid;
  const cleanEmail = String(user.email || "").trim().toLowerCase().slice(0, 160);
  const cleanName = String(fullName || "").trim().slice(0, 120);
  const cleanPhone = String(phone || "").trim().slice(0, 24);
  const normPhone = normalizeIndianPhone(cleanPhone);
  const cleanAddr = String(address || "").trim().slice(0, 500);
  const cleanPin = String(pincode || "").replace(/\D/g, "").slice(0, 6);

  if (!isValidEmail(cleanEmail)) {
    throw new Error("Account email is missing. Please sign out and sign in again.");
  }
  if (!cleanName || normPhone.length < 10 || cleanAddr.length < 3 || !/^\d{6}$/.test(cleanPin) || !cleanPin.startsWith("60")) {
    throw new Error("Please enter valid name, 10-digit WhatsApp number, Chennai pincode (60xxxx), and address.");
  }

  const now = serverTimestamp();
  const profileData = {
    uid,
    fullName: cleanName,
    email: cleanEmail,
    phone: cleanPhone,
    normalizedPhone: normPhone,
    address: cleanAddr,
    pincode: cleanPin,
    usedCoupons: [],
    bagValue: 0,
    bagItemCount: 0,
    emailVerified: true,
    createdAt: now,
    updatedAt: now
  };

  const emailHash = await sha256Hex(cleanEmail);
  let regExists = false;
  try {
    const regSnap = await getDoc(doc(db, "email_registry", emailHash));
    regExists = regSnap.exists();
  } catch (_) {}

  const batch = writeBatch(db);
  batch.set(doc(db, "users", uid), profileData);
  if (!regExists) {
    batch.set(doc(db, "email_registry", emailHash), { uid, exists: true, createdAt: now });
  }
  await batch.commit();

  return { ...profileData, createdAt: null, updatedAt: null };
}

/**
 * Persists the signed-in customer's live Order Bag subtotal and item count
 * on `users/{uid}` so Admin Buyers CSV shows current in-bag value.
 */
async function syncCustomerBagState({ bagValue, bagItemCount }) {
  if (!cloudReady || !auth || !db || !auth.currentUser) return false;
  const safeVal = Math.max(0, Math.min(500000, Math.round(Number(bagValue || 0) * 100) / 100));
  const safeCount = Math.max(0, Math.min(200, Math.floor(Number(bagItemCount || 0))));
  try {
    await updateDoc(doc(db, "users", auth.currentUser.uid), {
      bagValue: safeVal,
      bagItemCount: safeCount,
      updatedAt: serverTimestamp()
    });
    return true;
  } catch (err) {
    console.warn("[HuckleberryCloud] Bag state sync skipped:", err?.code || err?.message);
    return false;
  }
}

function getCurrentCustomerUser() {
  return auth ? auth.currentUser : null;
}

function onCustomerAuthChange(cb) {
  if (!cloudReady || !auth) {
    cb(null, null);
    return () => {};
  }
  return onAuthStateChanged(auth, async (user) => {
    if (!user) {
      cb(null, null);
      return;
    }
    const profile = await getCustomerProfile(user.uid);
    cb(user, profile);
  });
}

// ============================================================================
// Customer Storefront Cloud Operations
// ============================================================================
async function submitOrder({ order, proofDataUrl }) {
  if (!cloudReady || !auth || !db || !auth.currentUser) {
    throw new Error("Please sign in or create your Huckleberry account before placing an order.");
  }
  const uid = auth.currentUser.uid;
  const token = order.id || generateOrderToken();
  const normalizedPhone = normalizeIndianPhone(order.customerPhone);
  const couponCode = String(order.couponCode || "").trim().toUpperCase();

  if (!order.customerName || !isValidEmail(order.customerEmail) || normalizedPhone.length < 10) {
    throw new Error("Please enter a valid name, email address, and 10-digit WhatsApp number.");
  }
  if (!proofDataUrl || !proofDataUrl.startsWith("data:image/")) {
    throw new Error("Mandatory UPI payment screenshot is missing.");
  }

  const sanitizedItems = Array.isArray(order.items) && order.items.length
    ? order.items.slice(0, 20).map((it) => ({
        name: String(it.name || it.title || "Your Huckleberry Creation").slice(0, 140),
        qty: Math.max(1, Number(it.qty || 1)),
        price: Math.max(0, Number(it.price || 0)),
        image: String(it.image || "").startsWith("data:") ? "" : String(it.image || "").slice(0, 300)
      }))
    : [{ name: String(order.itemSummary || "Your Huckleberry Creation").slice(0, 140), qty: 1, price: Number(order.total || 0), image: "" }];

  const sanitizedOrder = {
    id: token,
    userId: uid,
    orderType: order.orderType || "custom",
    customerName: String(order.customerName).trim().slice(0, 120),
    customerEmail: String(order.customerEmail).trim().toLowerCase().slice(0, 160),
    customerPhone: String(order.customerPhone).trim().slice(0, 24),
    normalizedPhone: normalizedPhone.slice(0, 15),
    address: String(order.address || "").trim().slice(0, 500),
    pincode: String(order.pincode || "").trim().slice(0, 12),
    items: sanitizedItems,
    itemSummary: String(order.itemSummary || "Your Huckleberry Order").trim().slice(0, 300),
    subtotal: Math.max(1, Number(order.subtotal ?? order.total ?? 1)),
    deliveryFee: Math.max(0, Number(order.deliveryFee ?? 0)),
    discount: Math.max(0, Number(order.discount ?? 0)),
    couponCode: couponCode.slice(0, 30),
    total: Math.max(1, Number(order.total || 1)),
    advanceAmount: Math.max(1, Math.min(Number(order.advanceAmount ?? order.total ?? 1), Math.max(1, Number(order.total || 1)))),
    paymentMethod: order.paymentMethod === "upi_full" ? "upi_full" : "upi_advance",
    utr: String(order.utr || "").trim().slice(0, 64),
    hasProof: true,
    deliveryDate: String(order.deliveryDate || "").trim().slice(0, 30),
    deliverySlot: String(order.deliverySlot || "").trim().slice(0, 80),
    inscription: String(order.inscription || "").trim().slice(0, 80),
    isEggless: order.isEggless !== false,
    flashItemId: String(order.flashItemId || "").trim().slice(0, 80),
    flashQty: Math.max(0, Math.min(20, parseInt(order.flashQty || 0, 10) || 0)),
    status: "pending",
    statusLabel: "Payment Audit Required"
  };

  const buildOrderBatch = (includeDeliveryFee) => {
    const batch = writeBatch(db);
    const now = serverTimestamp();
    const orderDoc = { ...sanitizedOrder, createdAt: now, updatedAt: now };
    if (!includeDeliveryFee) delete orderDoc.deliveryFee;

    batch.set(doc(db, "orders", token), orderDoc);

    batch.set(doc(db, "order_proofs", token), {
      orderId: token,
      proofDataUrl,
      utr: sanitizedOrder.utr,
      createdAt: now
    });

    batch.set(doc(db, "order_tracking", token), {
      token,
      itemSummary: sanitizedOrder.itemSummary,
      orderType: sanitizedOrder.orderType,
      deliveryDate: sanitizedOrder.deliveryDate,
      deliverySlot: sanitizedOrder.deliverySlot,
      status: "pending",
      statusLabel: "Payment Audit Required",
      createdAt: now,
      updatedAt: now
    });

    if (["TASTE39", "FIRSTTRY", "DROPATDOOR"].includes(couponCode)) {
      const claimId = `${uid}_${couponCode}`;
      batch.set(doc(db, "coupon_claims", claimId), {
        uid,
        coupon: couponCode,
        orderId: token,
        createdAt: now
      });
      batch.update(doc(db, "users", uid), {
        usedCoupons: arrayUnion(couponCode),
        updatedAt: now
      });
    }
    return batch;
  };

  try {
    await buildOrderBatch(true).commit();
  } catch (err) {
    const isPerm = err && (err.code === "permission-denied" || String(err.message).includes("permission"));
    if (isPerm) {
      // Zero-downtime compatibility: if legacy firestore.rules (without `deliveryFee`) is still deployed,
      // retry once without `deliveryFee` before surfacing coupon-already-used or permission errors.
      try {
        await buildOrderBatch(false).commit();
      } catch (retryErr) {
        if (["TASTE39", "FIRSTTRY", "DROPATDOOR"].includes(couponCode) && retryErr && (retryErr.code === "permission-denied" || String(retryErr.message).includes("permission"))) {
          throw new Error(`Coupon ${couponCode} has already been redeemed on your account. Each account can claim one-time offers once.`);
        }
        throw retryErr;
      }
    } else {
      throw err;
    }
  }

  // Wait briefly for automated email receipt + instant kitchen alert so mobile browsers don't abort on navigation
  let emailResult = { skipped: true, ok: false };
  try {
    emailResult = await notifyEmailRelay(
      "/api/notify-order",
      {
        token,
        customerName: sanitizedOrder.customerName,
        customerEmail: sanitizedOrder.customerEmail,
        customerPhone: sanitizedOrder.customerPhone,
        address: sanitizedOrder.address,
        itemSummary: sanitizedOrder.itemSummary,
        total: sanitizedOrder.total,
        advanceAmount: sanitizedOrder.advanceAmount,
        deliveryDate: sanitizedOrder.deliveryDate,
        deliverySlot: sanitizedOrder.deliverySlot,
        utr: sanitizedOrder.utr,
        orderType: sanitizedOrder.orderType
      },
      { requireAuth: true, timeoutMs: 8500 }
    );
  } catch (_) {}

  trackPixelEvent("Purchase", {
    value: sanitizedOrder.total,
    currency: "INR",
    content_name: sanitizedOrder.itemSummary,
    content_type: sanitizedOrder.orderType
  });

  return {
    token,
    cloudSaved: cloudReady,
    order: sanitizedOrder,
    emailSent: Boolean(emailResult && (emailResult.customerSent || emailResult.ok)),
    emailResult
  };
}

async function lookupOrderTracking(rawToken) {
  const clean = String(rawToken || "").trim().toUpperCase().replace(/^#/, "");
  const token = clean.startsWith("HK-") ? clean : `HK-${clean}`;
  if (!cloudReady || !db) {
    return { configured: false, token, found: false };
  }
  const snap = await getDoc(doc(db, "order_tracking", token));
  if (!snap.exists()) {
    return { configured: true, token, found: false };
  }
  return { configured: true, token, found: true, data: snap.data() };
}

async function submitConsultation(payload) {
  const name = String(payload.name || "").trim().slice(0, 120);
  const phone = String(payload.phone || "").trim().slice(0, 24);
  const email = String(payload.email || "").trim().toLowerCase().slice(0, 160);
  const eventDate = String(payload.eventDate || "").trim().slice(0, 30);
  const guestCount = String(payload.guestCount || "Not specified").trim().slice(0, 40);
  const preferredCallSlot = String(payload.preferredCallSlot || "Anytime 11 AM – 7 PM").trim().slice(0, 80);
  const notes = String(payload.notes || "").trim().slice(0, 1000);
  const referencePhotos = Array.isArray(payload.referencePhotos) ? payload.referencePhotos.slice(0, 3) : [];

  if (!name || normalizeIndianPhone(phone).length < 10 || !isValidEmail(email) || !eventDate) {
    throw new Error("Please fill in your name, 10-digit phone number, valid email, and event date.");
  }

  let docId = "CONS-" + Math.floor(1000 + Math.random() * 9000);
  if (cloudReady && db) {
    const now = serverTimestamp();
    const ref = await addDoc(collection(db, "consultations"), {
      name,
      phone,
      email,
      eventDate,
      guestCount,
      preferredCallSlot,
      notes,
      referencePhotos,
      status: "scheduled",
      createdAt: now,
      updatedAt: now
    });
    docId = ref.id;
  }

  notifyEmailRelay("/api/notify-consultation", {
    id: docId,
    name,
    phone,
    email,
    eventDate,
    guestCount,
    preferredCallSlot,
    notes,
    website: String(payload.website || "").trim(),
    photoCount: referencePhotos.length
  });

  trackPixelEvent("Lead", {
    content_name: "Wedding & Milestone Voice Consultation",
    content_category: "bespoke_consultation"
  });

  return { id: docId, cloudSaved: cloudReady };
}

async function getLiveFlashAvailability(flashItemId) {
  if (!cloudReady || !db) return { ok: true, skipped: true };
  const [cfgSnap, itemSnap] = await Promise.all([
    getDoc(doc(db, "flash_config", "evening_saver")),
    flashItemId ? getDoc(doc(db, "flash_items", flashItemId)) : Promise.resolve(null)
  ]);
  const windowActive = cfgSnap.exists() && Boolean(cfgSnap.data().active);
  const itemData = itemSnap && itemSnap.exists() ? itemSnap.data() : null;
  const qtyRemaining = itemData ? Number(itemData.qtyRemaining || 0) : 0;
  const itemActive = Boolean(itemData && itemData.active !== false && qtyRemaining > 0);
  return {
    ok: windowActive && (!flashItemId || itemActive),
    windowActive,
    itemActive,
    qtyRemaining,
    item: itemData
  };
}

function subscribeFlashSale(callback, options = {}) {
  if (!cloudReady || !db) {
    callback({ configured: false, active: false, note: "", bannerImage: "", items: [] });
    return () => {};
  }

  const isAdmin = Boolean(options && options.isAdmin);
  let currentConfig = { active: false, note: "", bannerImage: "", windowStart: "19:00", windowEnd: "19:30", deliveryWindow: "8:00 PM – 9:00 PM (Central Chennai)" };
  let currentItems = [];
  let unsubItems = null;
  let fetchedStaticPreview = false;

  const emit = () => {
    callback({
      configured: true,
      active: Boolean(currentConfig.active),
      note: currentConfig.note || "",
      bannerImage: currentConfig.bannerImage || "",
      windowStart: currentConfig.windowStart || "19:00",
      windowEnd: currentConfig.windowEnd || "19:30",
      deliveryWindow: currentConfig.deliveryWindow || "8:00 PM – 9:00 PM (Central Chennai)",
      items: currentItems
    });
  };

  const attachLiveItems = () => {
    if (unsubItems) return;
    unsubItems = onSnapshot(
      query(collection(db, "flash_items"), orderBy("updatedAt", "desc"), limit(30)),
      (snap) => {
        currentItems = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        emit();
      },
      (err) => console.warn("[HuckleberryCloud] Flash items listener:", err.code)
    );
  };

  const detachLiveItems = () => {
    if (unsubItems) {
      try { unsubItems(); } catch (_) {}
      unsubItems = null;
    }
  };

  const loadStaticPreviewOnce = async () => {
    if (fetchedStaticPreview) return;
    fetchedStaticPreview = true;
    try {
      const snap = await getDocs(query(collection(db, "flash_items"), orderBy("updatedAt", "desc"), limit(30)));
      currentItems = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      emit();
    } catch (err) {
      console.warn("[HuckleberryCloud] Flash items preview fetch:", err.code);
    }
  };

  if (isAdmin) {
    attachLiveItems();
  }

  const unsubCfg = onSnapshot(
    doc(db, "flash_config", "evening_saver"),
    (snap) => {
      if (snap.exists()) currentConfig = { ...currentConfig, ...snap.data() };
      else currentConfig = { ...currentConfig, active: false };
      if (isAdmin || currentConfig.active) {
        attachLiveItems();
      } else {
        detachLiveItems();
        loadStaticPreviewOnce();
      }
      emit();
    },
    (err) => console.warn("[HuckleberryCloud] Flash config listener:", err.code)
  );

  return () => {
    unsubCfg();
    detachLiveItems();
  };
}

// ============================================================================
// Authenticated Kitchen Admin Operations (`admin.html`)
// ============================================================================
function onAdminAuthChange(cb) {
  if (!cloudReady || !auth) {
    cb(null);
    return () => {};
  }
  return onAuthStateChanged(auth, cb);
}

async function signInAdmin(email, password) {
  if (!cloudReady || !auth) throw new Error("Firebase is not configured yet in firebase-config.js.");
  const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
  return cred.user;
}

async function signOutAdmin() {
  if (!cloudReady || !auth) return;
  await signOut(auth);
}

async function checkIsAdmin(uid) {
  if (!cloudReady || !db || !uid) return false;
  try {
    const snap = await getDoc(doc(db, "admins", uid));
    return snap.exists();
  } catch (err) {
    console.warn("[HuckleberryCloud] Admin check error:", err.code);
    return false;
  }
}

function subscribeOrders(callback, onError, pageLimit = 250) {
  if (!cloudReady || !db) return () => {};
  const q = query(collection(db, "orders"), orderBy("createdAt", "desc"), limit(pageLimit));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      const lastDoc = snap.docs.length ? snap.docs[snap.docs.length - 1] : null;
      callback(list, { lastDoc, hasMore: snap.docs.length >= pageLimit });
    },
    (err) => onError && onError(err)
  );
}

async function fetchMoreOrders(lastDoc, pageLimit = 250) {
  if (!cloudReady || !db || !lastDoc) return { list: [], lastDoc: null, hasMore: false };
  const q = query(collection(db, "orders"), orderBy("createdAt", "desc"), startAfter(lastDoc), limit(pageLimit));
  const snap = await getDocs(q);
  const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  const nextLast = snap.docs.length ? snap.docs[snap.docs.length - 1] : null;
  return { list, lastDoc: nextLast, hasMore: snap.docs.length >= pageLimit };
}

async function getOrderProof(orderId) {
  if (!cloudReady || !db) return null;
  const snap = await getDoc(doc(db, "order_proofs", orderId));
  return snap.exists() ? snap.data() : null;
}

const ORDER_STATUS_LABELS = {
  pending: "Payment Audit Required",
  baking: "In Oven / Prep",
  delivery: "Out for Delivery",
  delivered: "Delivered",
  cancelled: "Cancelled"
};

async function updateOrderStatus(orderId, newStatus, extra = {}) {
  if (!cloudReady || !db) throw new Error("Firebase not configured.");
  const label = ORDER_STATUS_LABELS[newStatus] || newStatus;
  const verifiedStages = ["baking", "delivery", "delivered"];
  let updatedOrderData = null;

  const executeStatusTx = async (includeStockLatch) => {
    await runTransaction(db, async (tx) => {
      const orderRef = doc(db, "orders", orderId);
      const trackingRef = doc(db, "order_tracking", orderId);
      const orderSnap = await tx.get(orderRef);
      if (!orderSnap.exists()) throw new Error(`Order #${orderId} not found.`);
      const prevOrder = orderSnap.data();
      updatedOrderData = prevOrder;

      const trackingSnap = await tx.get(trackingRef);
      const isAdvancingToVerified = verifiedStages.includes(newStatus);
      const shouldDeductFlash =
        isAdvancingToVerified &&
        prevOrder.orderType === "flash" &&
        prevOrder.flashItemId &&
        prevOrder.stockDeducted !== true &&
        (includeStockLatch || !prevOrder.verifiedAt);

      let flashRef = null;
      let flashSnap = null;
      if (shouldDeductFlash) {
        flashRef = doc(db, "flash_items", prevOrder.flashItemId);
        flashSnap = await tx.get(flashRef);
      }

      const now = serverTimestamp();
      const orderUpdate = {
        status: newStatus,
        statusLabel: label,
        updatedAt: now
      };
      if (isAdvancingToVerified && !prevOrder.verifiedAt) {
        orderUpdate.verifiedAt = now;
      }
      if (includeStockLatch && shouldDeductFlash) {
        orderUpdate.stockDeducted = true;
      }

      tx.update(orderRef, orderUpdate);

      if (trackingSnap.exists()) {
        tx.update(trackingRef, {
          status: newStatus,
          statusLabel: label,
          updatedAt: now
        });
      }

      if (shouldDeductFlash && flashRef && flashSnap && flashSnap.exists()) {
        const cur = Number(flashSnap.data().qtyRemaining || 0);
        const decQty = Math.max(1, Number(prevOrder.flashQty || extra.decrementFlashQty || 1));
        const nextQty = Math.max(0, cur - decQty);
        tx.update(flashRef, {
          qtyRemaining: nextQty,
          active: nextQty > 0,
          updatedAt: now
        });
      }
    });
  };

  try {
    await executeStatusTx(true);
  } catch (err) {
    if (err && (err.code === "permission-denied" || String(err.message).includes("permission"))) {
      await executeStatusTx(false);
    } else {
      throw err;
    }
  }

  // Trigger & await authenticated customer status progress email (skipped on backwards stage rollback unless explicitly resent)
  let emailResult = extra.skipEmail
    ? { skipped: true, ok: false, reason: "skipped_regression", error: "" }
    : { skipped: true, ok: false, error: "Email relay not configured." };
  if (!extra.skipEmail && (cfg.emailRelayUrl || "").trim() && ["pending", "baking", "delivery", "delivered", "cancelled"].includes(newStatus)) {
    try {
      const ord = updatedOrderData || (await getDoc(doc(db, "orders", orderId))).data();
      if (ord && ord.customerEmail && isValidEmail(ord.customerEmail)) {
        emailResult = await notifyEmailRelay(
          "/api/notify-status",
          {
            token: ord.token || orderId,
            customerName: ord.customerName || "",
            customerEmail: ord.customerEmail,
            customerPhone: ord.customerPhone || "",
            address: ord.address || "",
            itemSummary: ord.itemSummary || "",
            total: ord.total || "",
            advanceAmount: ord.advanceAmount || "",
            utr: ord.utr || "",
            orderType: ord.orderType || "",
            status: newStatus,
            deliveryDate: ord.deliveryDate || "",
            deliverySlot: ord.deliverySlot || "",
            sendKitchenCopy: Boolean(extra.sendKitchenCopy && newStatus === "pending")
          },
          { requireAuth: true, timeoutMs: 9000 }
        );
      } else {
        emailResult = { ok: false, skipped: true, reason: "no_email", error: "No valid buyer email on order." };
      }
    } catch (err) {
      emailResult = { ok: false, error: err?.message || "Status email dispatch error." };
    }

    try {
      await updateDoc(doc(db, "orders", orderId), {
        emailLastStage: newStatus,
        emailLastStatus: emailResult.ok ? "sent" : (emailResult.reason === "no_email" ? "no_email" : "failed"),
        emailLastError: emailResult.ok ? "" : String(emailResult.error || "").slice(0, 220),
        emailLastAttemptAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
    } catch (auditErr) {
      console.warn("[HuckleberryCloud] Could not record email audit metadata (deploy updated firestore.rules):", auditErr?.code || auditErr);
    }
  }

  return { updated: true, status: newStatus, statusLabel: label, emailResult };
}

async function resendOrderEmail(orderId, { stageOverride = null, includeKitchenCopy = false } = {}) {
  if (!cloudReady || !db) throw new Error("Firebase is not connected.");
  const snap = await getDoc(doc(db, "orders", orderId));
  if (!snap.exists()) throw new Error(`Order #${orderId} not found.`);
  const ord = snap.data();
  const targetStage = stageOverride || ord.status || "pending";
  if (!ord.customerEmail || !isValidEmail(ord.customerEmail)) {
    const noEmailRes = { ok: false, skipped: true, reason: "no_email", error: "Buyer has no valid email on this order." };
    try {
      await updateDoc(doc(db, "orders", orderId), {
        emailLastStage: targetStage,
        emailLastStatus: "no_email",
        emailLastError: noEmailRes.error,
        emailLastAttemptAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
    } catch (_) {}
    return noEmailRes;
  }

  const res = await notifyEmailRelay(
    "/api/notify-status",
    {
      token: ord.token || orderId,
      customerName: ord.customerName || "",
      customerEmail: ord.customerEmail,
      customerPhone: ord.customerPhone || "",
      address: ord.address || "",
      itemSummary: ord.itemSummary || "",
      total: ord.total || "",
      advanceAmount: ord.advanceAmount || "",
      utr: ord.utr || "",
      orderType: ord.orderType || "",
      status: targetStage,
      deliveryDate: ord.deliveryDate || "",
      deliverySlot: ord.deliverySlot || "",
      sendKitchenCopy: Boolean(includeKitchenCopy && targetStage === "pending")
    },
    { requireAuth: true, timeoutMs: 9000 }
  );

  try {
    await updateDoc(doc(db, "orders", orderId), {
      emailLastStage: targetStage,
      emailLastStatus: res.ok ? "sent" : "failed",
      emailLastError: res.ok ? "" : String(res.error || "").slice(0, 220),
      emailLastAttemptAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
  } catch (auditErr) {
    console.warn("[HuckleberryCloud] Could not record email audit metadata:", auditErr?.code || auditErr);
  }

  return { ...res, stage: targetStage, recipient: ord.customerEmail };
}

function subscribeConsultations(callback, onError) {
  if (!cloudReady || !db) return () => {};
  const q = query(collection(db, "consultations"), orderBy("createdAt", "desc"), limit(100));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      callback(list);
    },
    (err) => onError && onError(err)
  );
}

async function updateConsultationStatus(consultationId, status) {
  if (!cloudReady || !db) throw new Error("Firebase not configured.");
  await updateDoc(doc(db, "consultations", consultationId), {
    status,
    updatedAt: serverTimestamp()
  });
}

function sanitizeFlashImage(image) {
  const raw = String(image || "").trim();
  if (!raw) return "";
  if (raw.startsWith("data:image/")) return raw.slice(0, 350000);
  return raw.slice(0, 300);
}

async function setFlashConfig(active, note = "") {
  if (!cloudReady || !db) throw new Error("Firebase not configured.");
  await setDoc(
    doc(db, "flash_config", "evening_saver"),
    {
      active: Boolean(active),
      windowStart: "19:00",
      windowEnd: "19:30",
      deliveryWindow: "8:00 PM – 9:00 PM (Central Chennai)",
      note: String(note || "").trim().slice(0, 300),
      updatedAt: serverTimestamp()
    },
    { merge: true }
  );
}

async function setFlashBannerImage(bannerImage = "", fallbackActive = false) {
  if (!cloudReady || !db) throw new Error("Firebase not configured.");
  const ref = doc(db, "flash_config", "evening_saver");
  const snap = await getDoc(ref);
  const currentActive = snap.exists() ? Boolean(snap.data().active) : Boolean(fallbackActive);
  await setDoc(
    ref,
    {
      active: currentActive,
      bannerImage: sanitizeFlashImage(bannerImage),
      updatedAt: serverTimestamp()
    },
    { merge: true }
  );
}

async function addFlashItem({ name, originalPrice, flashPrice, qtyRemaining, image = "" }) {
  if (!cloudReady || !db) throw new Error("Firebase not configured.");
  const cleanName = String(name || "").trim().slice(0, 120);
  if (!cleanName) throw new Error("Surplus item name is required.");
  const qty = Math.max(1, Math.min(500, parseInt(qtyRemaining, 10) || 1));
  const orig = Number(originalPrice);
  const flash = Number(flashPrice);
  if (!Number.isFinite(orig) || orig < 1 || !Number.isFinite(flash) || flash < 1) {
    throw new Error("Enter valid positive regular and saver prices.");
  }
  if (flash >= orig) {
    throw new Error("Saver price must be lower than the regular price.");
  }
  const now = serverTimestamp();
  return addDoc(collection(db, "flash_items"), {
    name: cleanName,
    originalPrice: orig,
    flashPrice: flash,
    qtyRemaining: qty,
    active: qty > 0,
    image: sanitizeFlashImage(image),
    createdAt: now,
    updatedAt: now
  });
}

async function updateFlashItemQty(itemId, newQty) {
  if (!cloudReady || !db) throw new Error("Firebase not configured.");
  const qty = Math.max(0, Math.min(500, parseInt(newQty, 10) || 0));
  await updateDoc(doc(db, "flash_items", itemId), {
    qtyRemaining: qty,
    active: qty > 0,
    updatedAt: serverTimestamp()
  });
}

async function removeFlashItem(itemId) {
  if (!cloudReady || !db) throw new Error("Firebase not configured.");
  await deleteDoc(doc(db, "flash_items", itemId));
}

function subscribeUsers(callback, onError) {
  if (!cloudReady || !db) return () => {};
  const q = query(collection(db, "users"), orderBy("createdAt", "desc"), limit(500));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      callback(list);
    },
    (err) => onError && onError(err)
  );
}

// ============================================================================
// Expose Global API & Emit Ready Event
// ============================================================================
window.HuckleberryCloud = {
  isReady: () => cloudReady,
  generateOrderToken,
  normalizeIndianPhone,
  isValidEmail,
  compressImageToDataUrl,
  trackPixelEvent,
  // Customer Auth & Profile
  checkEmailExists,
  sendSignupOtp,
  verifySignupOtp,
  registerCustomerAccount,
  signInCustomer,
  sendCustomerPasswordRecovery,
  getCustomerProfile,
  updateCustomerProfile,
  completeCustomerProfile,
  syncCustomerBagState,
  getCurrentCustomerUser,
  onCustomerAuthChange,
  signOutCustomer: signOutAdmin,
  // Orders, Tracker, Consultations, Flash
  submitOrder,
  lookupOrderTracking,
  submitConsultation,
  getLiveFlashAvailability,
  subscribeFlashSale,
  // Admin
  onAdminAuthChange,
  signInAdmin,
  signOutAdmin,
  checkIsAdmin,
  subscribeOrders,
  fetchMoreOrders,
  subscribeUsers,
  getOrderProof,
  updateOrderStatus,
  resendOrderEmail,
  subscribeConsultations,
  updateConsultationStatus,
  setFlashConfig,
  setFlashBannerImage,
  addFlashItem,
  updateFlashItemQty,
  removeFlashItem,
  ORDER_STATUS_LABELS
};

window.dispatchEvent(new CustomEvent("huckleberry:cloud-ready", { detail: { ready: cloudReady } }));
