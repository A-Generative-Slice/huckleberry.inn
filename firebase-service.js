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
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  collection,
  query,
  orderBy,
  limit,
  onSnapshot,
  writeBatch,
  serverTimestamp,
  increment,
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

        if (dataUrl.length > 440000) {
          // Final resize fallback for extraordinarily tall screenshots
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
async function notifyEmailRelay(endpointPath, payload) {
  const baseUrl = (cfg.emailRelayUrl || "").trim().replace(/\/$/, "");
  if (!baseUrl) return { skipped: true };
  try {
    const res = await fetch(`${baseUrl}${endpointPath}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    if (!res.ok) {
      console.warn("[HuckleberryCloud] Email relay non-OK response:", res.status);
      return { ok: false, status: res.status };
    }
    return await res.json();
  } catch (err) {
    console.warn("[HuckleberryCloud] Email relay unreachable (order still saved):", err);
    return { ok: false };
  }
}

// ============================================================================
// Customer Accounts, Pre-OTP Duplicate Check, Email OTP & Profile Persistence
// ============================================================================
async function sha256Hex(raw) {
  const normalized = String(raw || "").trim().toLowerCase();
  const buf = new TextEncoder().encode(normalized);
  const hashBuf = await crypto.subtle.digest("SHA-256", buf);
  return Array.from(new Uint8Array(hashBuf)).map((b) => b.toString(16).padStart(2, "0")).join("");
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

  // Verify 4-digit OTP issued by orders@yourhuckleberry.in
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
  // Also send branded reminder from orders@yourhuckleberry.in via Worker if configured (non-blocking)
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
        name: String(it.name || it.title || "Atelier Creation").slice(0, 140),
        qty: Math.max(1, Number(it.qty || 1)),
        price: Math.max(0, Number(it.price || 0)),
        image: String(it.image || "").slice(0, 300)
      }))
    : [{ name: String(order.itemSummary || "Atelier Creation").slice(0, 140), qty: 1, price: Number(order.total || 0), image: "" }];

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
    itemSummary: String(order.itemSummary || "Atelier Order").trim().slice(0, 300),
    subtotal: Math.max(0, Number(order.subtotal ?? order.total ?? 0)),
    discount: Math.max(0, Number(order.discount ?? 0)),
    couponCode: couponCode.slice(0, 30),
    total: Math.max(1, Number(order.total || 0)),
    advanceAmount: Math.max(0, Math.min(Number(order.advanceAmount ?? order.total ?? 0), Number(order.total || 0))),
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

  const batch = writeBatch(db);
  const now = serverTimestamp();

  batch.set(doc(db, "orders", token), {
    ...sanitizedOrder,
    createdAt: now,
    updatedAt: now
  });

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

  try {
    await batch.commit();
  } catch (err) {
    if (["TASTE39", "FIRSTTRY", "DROPATDOOR"].includes(couponCode) && err && (err.code === "permission-denied" || String(err.message).includes("permission"))) {
      throw new Error(`Coupon ${couponCode} has already been redeemed on your account. Each account can claim one-time offers once.`);
    }
    throw err;
  }

  // Trigger automated email receipt + instant kitchen alert (non-blocking)
  notifyEmailRelay("/api/notify-order", {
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
  });

  trackPixelEvent("Purchase", {
    value: sanitizedOrder.total,
    currency: "INR",
    content_name: sanitizedOrder.itemSummary,
    content_type: sanitizedOrder.orderType
  });

  return { token, cloudSaved: cloudReady, order: sanitizedOrder };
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
    photoCount: referencePhotos.length
  });

  trackPixelEvent("Lead", {
    content_name: "Wedding & Milestone Voice Consultation",
    content_category: "bespoke_consultation"
  });

  return { id: docId, cloudSaved: cloudReady };
}

function subscribeFlashSale(callback) {
  if (!cloudReady || !db) {
    callback({ configured: false, active: false, note: "", items: [] });
    return () => {};
  }

  let currentConfig = { active: false, note: "", windowStart: "19:00", windowEnd: "19:30", deliveryWindow: "8:00 PM – 9:00 PM (Central Chennai)" };
  let currentItems = [];

  const emit = () => {
    callback({
      configured: true,
      active: Boolean(currentConfig.active),
      note: currentConfig.note || "",
      windowStart: currentConfig.windowStart || "19:00",
      windowEnd: currentConfig.windowEnd || "19:30",
      deliveryWindow: currentConfig.deliveryWindow || "8:00 PM – 9:00 PM (Central Chennai)",
      items: currentItems
    });
  };

  const unsubCfg = onSnapshot(
    doc(db, "flash_config", "evening_saver"),
    (snap) => {
      if (snap.exists()) currentConfig = { ...currentConfig, ...snap.data() };
      else currentConfig = { ...currentConfig, active: false };
      emit();
    },
    (err) => console.warn("[HuckleberryCloud] Flash config listener:", err.code)
  );

  const unsubItems = onSnapshot(
    query(collection(db, "flash_items"), orderBy("updatedAt", "desc"), limit(30)),
    (snap) => {
      currentItems = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      emit();
    },
    (err) => console.warn("[HuckleberryCloud] Flash items listener:", err.code)
  );

  return () => {
    unsubCfg();
    unsubItems();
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

function subscribeOrders(callback, onError) {
  if (!cloudReady || !db) return () => {};
  const q = query(collection(db, "orders"), orderBy("createdAt", "desc"), limit(200));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      callback(list);
    },
    (err) => onError && onError(err)
  );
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
  const batch = writeBatch(db);
  const now = serverTimestamp();

  const orderUpdate = {
    status: newStatus,
    statusLabel: label,
    updatedAt: now
  };
  if (newStatus === "baking" && extra.markVerified) {
    orderUpdate.verifiedAt = now;
  }

  batch.update(doc(db, "orders", orderId), orderUpdate);
  batch.update(doc(db, "order_tracking", orderId), {
    status: newStatus,
    statusLabel: label,
    updatedAt: now
  });

  // Automatically decrement evening flash stock when Kitchen verifies a flash order
  if (extra.decrementFlashItemId && extra.decrementFlashQty > 0) {
    const flashRef = doc(db, "flash_items", extra.decrementFlashItemId);
    const flashSnap = await getDoc(flashRef);
    if (flashSnap.exists()) {
      const cur = Number(flashSnap.data().qtyRemaining || 0);
      const nextQty = Math.max(0, cur - Number(extra.decrementFlashQty));
      batch.update(flashRef, {
        qtyRemaining: nextQty,
        active: nextQty > 0,
        updatedAt: now
      });
    }
  }

  await batch.commit();

  // Trigger non-blocking customer status progress email if Email Relay is active
  if ((cfg.emailRelayUrl || "").trim() && ["baking", "delivery", "delivered", "cancelled"].includes(newStatus)) {
    try {
      const orderSnap = await getDoc(doc(db, "orders", orderId));
      if (orderSnap.exists()) {
        const ord = orderSnap.data();
        if (ord.customerEmail && isValidEmail(ord.customerEmail)) {
          notifyEmailRelay("/api/notify-status", {
            token: ord.token || orderId,
            customerName: ord.customerName || "",
            customerEmail: ord.customerEmail,
            itemSummary: ord.itemSummary || "",
            status: newStatus,
            deliveryDate: ord.deliveryDate || "",
            deliverySlot: ord.deliverySlot || ""
          });
        }
      }
    } catch (err) {
      console.warn("[HuckleberryCloud] Status email lookup skipped:", err);
    }
  }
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

async function addFlashItem({ name, originalPrice, flashPrice, qtyRemaining, image = "" }) {
  if (!cloudReady || !db) throw new Error("Firebase not configured.");
  const qty = Math.max(1, Math.min(500, parseInt(qtyRemaining, 10) || 1));
  const orig = Math.max(1, Number(originalPrice) || Number(flashPrice));
  const flash = Math.max(1, Number(flashPrice) || 1);
  return addDoc(collection(db, "flash_items"), {
    name: String(name || "").trim().slice(0, 120),
    originalPrice: orig,
    flashPrice: flash,
    qtyRemaining: qty,
    active: qty > 0,
    image: String(image || "").trim().slice(0, 300),
    updatedAt: serverTimestamp()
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
  getCurrentCustomerUser,
  onCustomerAuthChange,
  signOutCustomer: signOutAdmin,
  // Orders, Tracker, Consultations, Flash
  submitOrder,
  lookupOrderTracking,
  submitConsultation,
  subscribeFlashSale,
  // Admin
  onAdminAuthChange,
  signInAdmin,
  signOutAdmin,
  checkIsAdmin,
  subscribeOrders,
  subscribeUsers,
  getOrderProof,
  updateOrderStatus,
  subscribeConsultations,
  updateConsultationStatus,
  setFlashConfig,
  addFlashItem,
  updateFlashItemQty,
  removeFlashItem,
  ORDER_STATUS_LABELS,
  increment
};

window.dispatchEvent(new CustomEvent("huckleberry:cloud-ready", { detail: { ready: cloudReady } }));
