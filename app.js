/**
 * Your Huckleberry (@huckleberry.inn) Storefront, Verified Accounts, Coupons,
 * 7 PM Surplus Rescue, Full-Page UPI Checkout & Live Cloud Kitchen Client
 * Shafee Mohammed Road, Thousand Lights / Nungambakkam, Chennai 600006
 */

document.addEventListener("DOMContentLoaded", () => {
  const urlParams = new URLSearchParams(window.location.search);
  const DEFAULT_THUMB = "assets/images/mini-couture-clean.jpg";

  let toastContainer = document.getElementById("toast-container");
  if (!toastContainer) {
    toastContainer = document.createElement("div");
    toastContainer.id = "toast-container";
    toastContainer.className = "toast-container";
    toastContainer.setAttribute("aria-live", "polite");
    document.body.appendChild(toastContainer);
  }

  // ==========================================================================
  // Utilities (IST Timezone-Safe & Resilient Local Persistence)
  // ==========================================================================
  function formatIstDate(dateObj) {
    try {
      return new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Kolkata",
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
      }).format(dateObj);
    } catch (_) {
      const istMs = dateObj.getTime() + 5.5 * 3600 * 1000;
      return new Date(istMs).toISOString().split("T")[0];
    }
  }

  function getTodayDateString() {
    return formatIstDate(new Date());
  }

  function getTomorrowDateString() {
    const d = new Date(Date.now() + 86400 * 1000);
    return formatIstDate(d);
  }

  function getIstClockState() {
    const now = new Date();
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Kolkata",
      hour12: false,
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit"
    }).formatToParts(now);
    const map = Object.fromEntries(parts.map((p) => [p.type, Number(p.value)]));
    const secsNow = map.hour * 3600 + map.minute * 60 + map.second;
    const startSecs = 19 * 3600;       // 7:00:00 PM IST
    const endSecs = 19 * 3600 + 1800;  // 7:30:00 PM IST
    const isWindowOpen = secsNow >= startSecs && secsNow < endSecs;
    const diffSecs = isWindowOpen
      ? endSecs - secsNow
      : (secsNow < startSecs ? startSecs - secsNow : 86400 - secsNow + startSecs);
    const hh = String(Math.floor(diffSecs / 3600)).padStart(2, "0");
    const mm = String(Math.floor((diffSecs % 3600) / 60)).padStart(2, "0");
    const ss = String(diffSecs % 60).padStart(2, "0");
    return {
      isWindowOpen,
      label: isWindowOpen ? `LIVE NOW · Closes in ${mm}m ${ss}s` : `Opens at 7:00 PM IST · in ${hh}h ${mm}m ${ss}s`
    };
  }

  const STORAGE_TTL_24H = 24 * 3600 * 1000;

  function readStoredJson(key, fallback, legacySessionKey = "") {
    try {
      const raw = localStorage.getItem(key);
      if (raw) {
        const env = JSON.parse(raw);
        if (env && typeof env === "object" && "v" in env) {
          if (!env.exp || Date.now() <= env.exp) return env.v;
          localStorage.removeItem(key);
        } else {
          return env;
        }
      }
    } catch (_) {}
    if (legacySessionKey) {
      try {
        const old = sessionStorage.getItem(legacySessionKey);
        if (old) {
          const parsed = JSON.parse(old);
          writeStoredJson(key, parsed, STORAGE_TTL_24H);
          sessionStorage.removeItem(legacySessionKey);
          return parsed;
        }
      } catch (_) {}
    }
    return fallback;
  }

  function writeStoredJson(key, value, ttlMs = STORAGE_TTL_24H) {
    const payload = JSON.stringify({ v: value, exp: ttlMs ? Date.now() + ttlMs : 0 });
    try {
      localStorage.setItem(key, payload);
    } catch (_) {
      try { sessionStorage.setItem(key, JSON.stringify(value)); } catch (__) {}
    }
  }

  function removeStoredKey(key, legacySessionKey = "") {
    try { localStorage.removeItem(key); } catch (_) {}
    if (legacySessionKey) {
      try { sessionStorage.removeItem(legacySessionKey); } catch (_) {}
    }
  }

  function escapeHtml(str) {
    return String(str ?? "").replace(/[&<>'"]/g, (tag) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;"
    }[tag] || tag));
  }

  const HB_ICONS = {
    home: '<svg class="hb-icon" width="24" height="24" aria-hidden="true"><use href="assets/icons.svg#icon-home"></use></svg>',
    menu: '<svg class="hb-icon" width="24" height="24" aria-hidden="true"><use href="assets/icons.svg#icon-menu"></use></svg>',
    cake: '<svg class="hb-icon" width="24" height="24" aria-hidden="true"><use href="assets/icons.svg#icon-cake"></use></svg>',
    gift: '<svg class="hb-icon" width="24" height="24" aria-hidden="true"><use href="assets/icons.svg#icon-gift"></use></svg>',
    phone: '<svg class="hb-icon" width="24" height="24" aria-hidden="true"><use href="assets/icons.svg#icon-phone"></use></svg>',
    chat: '<svg class="hb-icon" width="24" height="24" aria-hidden="true"><use href="assets/icons.svg#icon-chat"></use></svg>',
    pin: '<svg class="hb-icon" width="24" height="24" aria-hidden="true"><use href="assets/icons.svg#icon-pin"></use></svg>',
    clock: '<svg class="hb-icon" width="24" height="24" aria-hidden="true"><use href="assets/icons.svg#icon-clock"></use></svg>',
    bag: '<svg class="hb-icon" width="24" height="24" aria-hidden="true"><use href="assets/icons.svg#icon-bag"></use></svg>',
    arrowRight: '<svg class="hb-icon" width="24" height="24" aria-hidden="true"><use href="assets/icons.svg#icon-arrow-right"></use></svg>',
    arrowLeft: '<svg class="hb-icon" width="24" height="24" aria-hidden="true"><use href="assets/icons.svg#icon-arrow-left"></use></svg>',
    chevronDown: '<svg class="hb-icon" width="24" height="24" aria-hidden="true"><use href="assets/icons.svg#icon-chevron-down"></use></svg>',
    check: '<svg class="hb-icon" width="24" height="24" aria-hidden="true"><use href="assets/icons.svg#icon-check"></use></svg>',
    upload: '<svg class="hb-icon" width="24" height="24" aria-hidden="true"><use href="assets/icons.svg#icon-upload"></use></svg>',
    copy: '<svg class="hb-icon" width="24" height="24" aria-hidden="true"><use href="assets/icons.svg#icon-copy"></use></svg>',
    search: '<svg class="hb-icon" width="24" height="24" aria-hidden="true"><use href="assets/icons.svg#icon-search"></use></svg>',
    filter: '<svg class="hb-icon" width="24" height="24" aria-hidden="true"><use href="assets/icons.svg#icon-filter"></use></svg>',
    close: '<svg class="hb-icon" width="24" height="24" aria-hidden="true"><use href="assets/icons.svg#icon-close"></use></svg>',
    user: '<svg class="hb-icon" width="24" height="24" aria-hidden="true"><use href="assets/icons.svg#icon-user"></use></svg>'
  };

  function hbIcon(name) {
    return HB_ICONS[name] || HB_ICONS.check;
  }

  function showToast(message, iconName = "check") {
    if (!toastContainer) return;
    const toast = document.createElement("div");
    toast.className = "toast-pill";
    const svg = HB_ICONS[iconName] || HB_ICONS.check;
    toast.innerHTML = `<span class="toast-icon">${svg}</span> <span>${escapeHtml(message)}</span>`;
    toastContainer.appendChild(toast);
    setTimeout(() => {
      toast.classList.add("toast-leaving");
      setTimeout(() => {
        if (toast.parentNode) toast.parentNode.removeChild(toast);
      }, 220);
    }, 2800);
  }

  const reduceMotionQuery = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)");
  document.addEventListener("pointerdown", (e) => {
    if (reduceMotionQuery && reduceMotionQuery.matches) return;
    const target = e.target.closest(".btn, .btn-terracotta, .btn-add-bag, .btn-open-bag, .filter-pill, .coupon-chip-btn, .nav-account-btn");
    if (!target || target.disabled) return;
    const rect = target.getBoundingClientRect();
    const size = Math.max(rect.width, rect.height) * 0.9;
    const ripple = document.createElement("span");
    ripple.className = "btn-tap-ripple";
    ripple.style.width = `${size}px`;
    ripple.style.height = `${size}px`;
    ripple.style.left = `${e.clientX - rect.left - size / 2}px`;
    ripple.style.top = `${e.clientY - rect.top - size / 2}px`;
    target.appendChild(ripple);
    setTimeout(() => ripple.remove(), 450);
  });

  function getCloud() {
    return window.HuckleberryCloud || null;
  }

  function waitForCloud(callback) {
    if (window.HuckleberryCloud) callback(window.HuckleberryCloud);
    else window.addEventListener("huckleberry:cloud-ready", () => callback(window.HuckleberryCloud), { once: true });
  }

  function fallbackToken() {
    return "HK-" + Math.floor(100000 + Math.random() * 900000);
  }

  function getPrimaryWhatsAppNumber() {
    return (typeof HUCKLEBERRY_DATA !== "undefined" && HUCKLEBERRY_DATA.brand?.whatsappNumber) || "918511839668";
  }

  function getUpiInfo() {
    const brand = typeof HUCKLEBERRY_DATA !== "undefined" ? HUCKLEBERRY_DATA.brand : {};
    return {
      upiId: brand?.upiId || "eoteatop@okicici",
      payee: brand?.upiPayee || "huckle berry",
      qrUrl: brand?.paymentQrUrl || "assets/payment-qr.jpg"
    };
  }

  function resolveProductImage(title, explicitImage) {
    if (explicitImage && String(explicitImage).trim()) return String(explicitImage).trim();
    const clean = String(title || "").toLowerCase();
    if (typeof HUCKLEBERRY_DATA !== "undefined") {
      const lists = [
        HUCKLEBERRY_DATA.festiveHampers || [],
        HUCKLEBERRY_DATA.showcaseCreations || [],
        HUCKLEBERRY_DATA.tiers || [],
        HUCKLEBERRY_DATA.flavors || []
      ];
      for (const arr of lists) {
        const hit = arr.find((x) => (x.title || x.name || "").toLowerCase() === clean || clean.includes((x.title || x.name || "").toLowerCase()));
        if (hit && hit.image) return hit.image;
      }
    }
    if (clean.includes("plum")) return "assets/images/love-letter-swirls.jpg";
    if (clean.includes("tart")) return "assets/images/hero-chocolate-tart.webp";
    if (clean.includes("brownie")) return "assets/images/item-brownie-tub-big.jpg";
    if (clean.includes("trial") || clean.includes("taster") || clean.includes("cupcake")) return "assets/images/item-cupcake.jpg";
    return DEFAULT_THUMB;
  }

  document.addEventListener("click", (e) => {
    const waAnchor = e.target.closest("a[href*='wa.me']");
    if (waAnchor && window.HuckleberryCloud) {
      window.HuckleberryCloud.trackPixelEvent("Contact", { content_name: "WhatsApp Click" });
    }
  });

  // ==========================================================================
  // Unified Single-Source-of-Truth Pricing & Coupon Engine
  // ==========================================================================
  const PricingEngine = {
    evaluateCoupon({ code, orderType, subtotal, deliveryFee, isLoggedIn, usedCoupons }) {
      const clean = String(code || "").trim().toUpperCase();
      const isFlash = orderType === "flash";
      const used = Array.isArray(usedCoupons) ? usedCoupons.map((c) => String(c).toUpperCase()) : [];

      if (!clean) {
        return { valid: true, code: "", itemDiscount: 0, deliveryDiscount: 0, msg: "" };
      }
      if (!isLoggedIn) {
        return {
          valid: false,
          code: "",
          itemDiscount: 0,
          deliveryDiscount: 0,
          msg: "Sign in or verify your Huckleberry account first to apply coupons."
        };
      }
      if (!["TASTE39", "FIRSTTRY", "DROPATDOOR"].includes(clean)) {
        return {
          valid: false,
          code: "",
          itemDiscount: 0,
          deliveryDiscount: 0,
          msg: `Coupon "${clean}" is invalid. Active codes: TASTE39, DROPATDOOR, or FIRSTTRY (7 PM Surplus).`
        };
      }
      if (used.includes(clean)) {
        return {
          valid: false,
          code: "",
          itemDiscount: 0,
          deliveryDiscount: 0,
          msg: `Coupon ${clean} was already claimed on your account. One-time coupons apply once per user.`
        };
      }

      if (clean === "TASTE39") {
        if (isFlash) {
          return {
            valid: false,
            code: "",
            itemDiscount: 0,
            deliveryDiscount: 0,
            msg: "TASTE39 applies to regular & trial orders only. Use FIRSTTRY on the 7 PM Surplus Rescue slot!"
          };
        }
        const credit = Math.min(subtotal, 39);
        return {
          valid: true,
          code: "TASTE39",
          itemDiscount: credit,
          deliveryDiscount: 0,
          msg: `TASTE39 applied! ₹${credit} instant credit deducted.`
        };
      }

      if (clean === "FIRSTTRY") {
        if (!isFlash) {
          return {
            valid: false,
            code: "",
            itemDiscount: 0,
            deliveryDiscount: 0,
            msg: "FIRSTTRY is valid once exclusively on the 7:00–7:30 PM Surplus Rescue slot (try TASTE39 or DROPATDOOR here)."
          };
        }
        const pct = Math.round(subtotal * 0.10);
        const disc = Math.min(subtotal, Math.max(15, Math.min(30, pct)));
        return {
          valid: true,
          code: "FIRSTTRY",
          itemDiscount: disc,
          deliveryDiscount: 0,
          msg: `FIRSTTRY applied! ₹${disc} Surplus Rescue savings (mandatory delivery fee still applies).`
        };
      }

      if (clean === "DROPATDOOR") {
        if (isFlash) {
          return {
            valid: false,
            code: "",
            itemDiscount: 0,
            deliveryDiscount: 0,
            msg: "DROPATDOOR cannot be used on 7:00–7:30 PM Surplus orders because delivery fee is mandatory."
          };
        }
        if (deliveryFee <= 0) {
          return {
            valid: false,
            code: "",
            itemDiscount: 0,
            deliveryDiscount: 0,
            msg: "Select a Chennai delivery zone (non-pickup) above so DROPATDOOR gives you Free Delivery!"
          };
        }
        return {
          valid: true,
          code: "DROPATDOOR",
          itemDiscount: 0,
          deliveryDiscount: deliveryFee,
          msg: `DROPATDOOR applied! ₹${deliveryFee} Chennai delivery fee waived (one-time per account).`
        };
      }

      return { valid: false, code: "", itemDiscount: 0, deliveryDiscount: 0, msg: "Coupon error." };
    },

    compute({ items = [], orderType = "everyday", deliveryFee = 0, couponCode = "", isLoggedIn = false, usedCoupons = [] }) {
      const isFlash = orderType === "flash";
      const safeItems = (Array.isArray(items) ? items : []).map((it) => ({
        title: it.title || it.name || "Bakery Treat",
        price: Math.max(0, Number(it.price || 0)),
        qty: Math.max(1, Number(it.qty || 1)),
        image: resolveProductImage(it.title || it.name, it.image),
        orderType: it.orderType || orderType
      }));

      const subtotal = safeItems.reduce((s, it) => s + it.price * it.qty, 0);
      const totalQty = safeItems.reduce((s, it) => s + it.qty, 0);
      const rawFee = Math.max(0, Number(deliveryFee || 0));
      const effectiveFee = isFlash ? Math.max(120, rawFee) : rawFee;

      const coupon = this.evaluateCoupon({
        code: couponCode,
        orderType,
        subtotal,
        deliveryFee: effectiveFee,
        isLoggedIn,
        usedCoupons
      });

      const itemDiscount = coupon.valid ? coupon.itemDiscount : 0;
      const deliveryDiscount = coupon.valid ? coupon.deliveryDiscount : 0;
      const discount = itemDiscount + deliveryDiscount;
      const netDelivery = Math.max(0, effectiveFee - deliveryDiscount);
      const netItems = subtotal > 0 ? Math.max(1, subtotal - itemDiscount) : 0;
      const grandTotal = subtotal > 0 ? Math.max(1, netItems + netDelivery) : 0;

      return {
        items: safeItems,
        totalQty,
        subtotal,
        effectiveFee,
        netDelivery,
        itemDiscount,
        deliveryDiscount,
        discount,
        coupon,
        total: grandTotal,
        payableNow: grandTotal,
        summaryText: safeItems.map((i) => `${i.title} × ${i.qty}`).join(", ")
      };
    }
  };
  window.HuckleberryPricing = PricingEngine;

  // ==========================================================================
  // 1. Fixed Navbar Elevation, Viewport-Pinned Mobile Drawer & Account Button
  // ==========================================================================
  let headerGlobalListenersBound = false;

  function closeMobileNav() {
    const mobileNavDrawer = document.getElementById("mobile-nav-drawer");
    const mobileNavToggle = document.getElementById("btn-mobile-nav");
    const mobileNavBackdrop = document.getElementById("mobile-nav-backdrop");
    if (mobileNavDrawer) { mobileNavDrawer.classList.remove("open"); mobileNavDrawer.setAttribute("aria-hidden", "true"); }
    if (mobileNavToggle) { mobileNavToggle.classList.remove("open"); mobileNavToggle.setAttribute("aria-expanded", "false"); }
    if (mobileNavBackdrop) { mobileNavBackdrop.classList.remove("open"); mobileNavBackdrop.setAttribute("aria-hidden", "true"); }
    document.body.classList.remove("nav-open");
    document.body.style.overflow = "";
  }

  function openMobileNav() {
    const mobileNavDrawer = document.getElementById("mobile-nav-drawer");
    const mobileNavToggle = document.getElementById("btn-mobile-nav");
    const mobileNavBackdrop = document.getElementById("mobile-nav-backdrop");
    if (mobileNavDrawer) { mobileNavDrawer.scrollTop = 0; mobileNavDrawer.classList.add("open"); mobileNavDrawer.setAttribute("aria-hidden", "false"); }
    if (mobileNavToggle) { mobileNavToggle.classList.add("open"); mobileNavToggle.setAttribute("aria-expanded", "true"); }
    if (mobileNavBackdrop) { mobileNavBackdrop.classList.add("open"); mobileNavBackdrop.setAttribute("aria-hidden", "false"); }
    document.body.classList.add("nav-open");
  }

  function initHeaderBindings() {
    const siteNavbar = document.querySelector(".site-navbar");
    const mobileNavToggle = document.getElementById("btn-mobile-nav");
    const mobileNavDrawer = document.getElementById("mobile-nav-drawer");
    const mobileNavBackdrop = document.getElementById("mobile-nav-backdrop");
    const navBagBtn = document.getElementById("btn-nav-bag");

    if (mobileNavBackdrop && mobileNavBackdrop.parentElement !== document.body) {
      document.body.appendChild(mobileNavBackdrop);
    }
    if (mobileNavDrawer && mobileNavDrawer.parentElement !== document.body) {
      document.body.appendChild(mobileNavDrawer);
    }

    if (siteNavbar && !siteNavbar.dataset.hbBound) {
      siteNavbar.dataset.hbBound = "1";
      const syncNavScrollState = () => siteNavbar.classList.toggle("scrolled", window.scrollY > 8);
      window.addEventListener("scroll", syncNavScrollState, { passive: true });
      syncNavScrollState();
    }

    if (mobileNavToggle && mobileNavDrawer && !mobileNavToggle.dataset.hbBound) {
      mobileNavToggle.dataset.hbBound = "1";
      mobileNavToggle.addEventListener("click", (e) => {
        e.stopPropagation();
        if (mobileNavDrawer.classList.contains("open")) closeMobileNav();
        else openMobileNav();
      });
      mobileNavBackdrop?.addEventListener("click", closeMobileNav);
      mobileNavDrawer.querySelectorAll("a").forEach((link) => link.addEventListener("click", closeMobileNav));
    }

    if (navBagBtn && !navBagBtn.dataset.hbBound) {
      navBagBtn.dataset.hbBound = "1";
      navBagBtn.addEventListener("click", () => {
        if (orderBag.length > 0) openBagCheckout();
        else window.location.href = "collection.html";
      });
    }

    if (!headerGlobalListenersBound) {
      headerGlobalListenersBound = true;
      document.addEventListener("click", (e) => {
        const drawer = document.getElementById("mobile-nav-drawer");
        const toggle = document.getElementById("btn-mobile-nav");
        if (drawer?.classList.contains("open") && !drawer.contains(e.target) && (!toggle || !toggle.contains(e.target))) {
          closeMobileNav();
        }
        document.querySelectorAll(".hb-nav-more[open]").forEach((det) => {
          if (!det.contains(e.target)) det.removeAttribute("open");
        });
      });
      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") {
          const drawer = document.getElementById("mobile-nav-drawer");
          if (drawer?.classList.contains("open")) closeMobileNav();
          document.querySelectorAll(".hb-nav-more[open]").forEach((det) => det.removeAttribute("open"));
        }
      });
      window.addEventListener("resize", () => {
        const drawer = document.getElementById("mobile-nav-drawer");
        if (window.innerWidth >= 768 && drawer?.classList.contains("open")) closeMobileNav();
      });
    }

    if (typeof ensureNavAccountControls === "function") ensureNavAccountControls();
    if (typeof syncHeaderBagCount === "function") syncHeaderBagCount();
  }

  window.addEventListener("hb:partials-ready", initHeaderBindings);

  // ==========================================================================
  // Customer Account Gate, Email OTP, Pre-OTP Duplicate Check & Profile
  // ==========================================================================
  const authState = {
    resolved: false,
    user: null,
    profile: null,
    pendingAction: null
  };

  function isCustomerSignedIn() {
    return Boolean(authState.user && authState.profile);
  }

  function ensureNavAccountControls() {
    const navActions = document.querySelector(".nav-actions");
    if (navActions && !document.getElementById("nav-account-btn")) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.id = "nav-account-btn";
      btn.className = "nav-account-btn";
      btn.innerHTML = `<span>Sign In</span>`;
      navActions.insertBefore(btn, navActions.firstChild);
      btn.addEventListener("click", () => {
        authState.pendingAction = null;
        openAccountModal();
      });
    }

    const drawerList = document.querySelector(".mobile-drawer-links");
    if (drawerList && !document.getElementById("mobile-account-link")) {
      const li = document.createElement("li");
      li.innerHTML = `
        <a href="#" id="mobile-account-link" class="mobile-link">
          <span class="nav-item-icon">${hbIcon("user")}</span>
          <div class="nav-item-content">
            <span class="nav-item-title" id="mobile-account-title">Sign In / Account</span>
            <span class="nav-item-desc" id="mobile-account-desc">Save Bag, Addresses &amp; Claim Coupons</span>
          </div>
          <span class="nav-item-arrow">${hbIcon("arrowRight")}</span>
        </a>`;
      drawerList.insertBefore(li, drawerList.firstChild);
      li.querySelector("#mobile-account-link").addEventListener("click", (e) => {
        e.preventDefault();
        closeMobileNav();
        authState.pendingAction = null;
        openAccountModal();
      });
    }
    syncNavAccountDisplay();
  }

  function syncNavAccountDisplay() {
    const btn = document.getElementById("nav-account-btn");
    const mobTitle = document.getElementById("mobile-account-title");
    const mobDesc = document.getElementById("mobile-account-desc");
    if (isCustomerSignedIn()) {
      const firstName = (authState.profile.fullName || "Member").split(" ")[0];
      if (btn) {
        btn.classList.add("is-signed-in");
        btn.innerHTML = `<span>${escapeHtml(firstName)}</span>`;
      }
      if (mobTitle) mobTitle.textContent = `Account (${firstName})`;
      if (mobDesc) mobDesc.textContent = "Edit Delivery Details, Address & Coupons";
    } else if (authState.user && !authState.profile) {
      if (btn) {
        btn.classList.add("is-signed-in");
        btn.innerHTML = `<span>Complete Profile</span>`;
      }
      if (mobTitle) mobTitle.textContent = "Complete Delivery Profile";
      if (mobDesc) mobDesc.textContent = "Add Chennai Address to Unlock Checkout";
    } else {
      if (btn) {
        btn.classList.remove("is-signed-in");
        btn.innerHTML = `<span>Sign In</span>`;
      }
      if (mobTitle) mobTitle.textContent = "Sign In / Create Account";
      if (mobDesc) mobDesc.textContent = "Unlock Bag, Checkout & One-Time Coupons";
    }
  }

  function ensureAccountModal() {
    let dlg = document.getElementById("yh-account-dialog");
    if (dlg) return dlg;

    dlg = document.createElement("dialog");
    dlg.id = "yh-account-dialog";
    dlg.className = "order-dialog";
    dlg.style.maxWidth = "480px";
    dlg.style.width = "94%";
    dlg.innerHTML = `
      <div class="modal-dialog-header">
        <div class="modal-dialog-title"><span id="acc-modal-title">Your Huckleberry Account</span></div>
        <button id="acc-btn-close" type="button" class="modal-close-button" aria-label="Close">&times;</button>
      </div>
      <div class="modal-inner-content" id="acc-body">
        <div id="acc-gate-banner" style="display:none; background:var(--color-terracotta-soft); border:1px solid var(--color-terracotta-border); color:var(--color-terracotta-dark); font-size:0.82rem; font-weight:600; padding:10px 12px; border-radius:10px; margin-bottom:12px;"></div>

        <!-- Auth View (Create Account / Sign In) -->
        <div id="acc-guest-view">
          <div class="auth-tabs-row">
            <button type="button" class="auth-tab-btn active" id="acc-tab-signup">Create Account</button>
            <button type="button" class="auth-tab-btn" id="acc-tab-signin">Sign In</button>
          </div>

          <!-- SIGNUP FLOW -->
          <div id="acc-panel-signup">
            <form id="acc-signup-step1" novalidate>
              <div class="auth-grid-2">
                <div>
                  <label for="su-name" style="display:block; font-size:0.75rem; font-weight:600; margin-bottom:3px;">Full Name *</label>
                  <input type="text" id="su-name" autocomplete="name" placeholder="Sneha Reddy" style="width:100%; padding:9px 10px; border:1px solid #D5C9BF; border-radius:8px; font-size:0.86rem;" />
                </div>
                <div>
                  <label for="su-phone" style="display:block; font-size:0.75rem; font-weight:600; margin-bottom:3px;">WhatsApp Phone *</label>
                  <input type="tel" id="su-phone" autocomplete="tel" placeholder="10-digit mobile" style="width:100%; padding:9px 10px; border:1px solid #D5C9BF; border-radius:8px; font-size:0.86rem;" />
                </div>
              </div>
              <div style="margin-bottom:8px;">
                <label for="su-email" style="display:block; font-size:0.75rem; font-weight:600; margin-bottom:3px;">Email Address (Receives OTP) *</label>
                <input type="email" id="su-email" autocomplete="email" placeholder="you@example.com" style="width:100%; padding:9px 10px; border:1px solid #D5C9BF; border-radius:8px; font-size:0.86rem;" />
              </div>
              <div class="auth-grid-addr-pin">
                <div>
                  <label for="su-address" style="display:block; font-size:0.75rem; font-weight:600; margin-bottom:3px;">Chennai Delivery Address *</label>
                  <input type="text" id="su-address" autocomplete="street-address" placeholder="Door No., Street, Area" style="width:100%; padding:9px 10px; border:1px solid #D5C9BF; border-radius:8px; font-size:0.86rem;" />
                </div>
                <div>
                  <label for="su-pincode" style="display:block; font-size:0.75rem; font-weight:600; margin-bottom:3px;">Chennai PIN *</label>
                  <input type="text" id="su-pincode" autocomplete="postal-code" maxlength="6" inputmode="numeric" placeholder="600006" style="width:100%; padding:9px 10px; border:1px solid #D5C9BF; border-radius:8px; font-size:0.86rem;" />
                </div>
              </div>
              <div style="margin-bottom:12px;">
                <label for="su-password" style="display:block; font-size:0.75rem; font-weight:600; margin-bottom:3px;">Password (min 6 chars) *</label>
                <input type="password" id="su-password" autocomplete="new-password" placeholder="Create password" style="width:100%; padding:9px 10px; border:1px solid #D5C9BF; border-radius:8px; font-size:0.86rem;" />
              </div>
              <button type="submit" id="su-btn-send-otp" class="btn btn-primary" style="width:100%; justify-content:center;">Send Email Verification OTP ${hbIcon("arrowRight")}</button>
            </form>

            <!-- Duplicate Email Alert + Immediate Password Recovery -->
            <div id="acc-dup-alert" style="display:none; background:#FEF2F2; border:1.5px solid #FCA5A5; border-radius:12px; padding:14px; margin-top:10px;">
              <div style="font-weight:700; color:#991B1B; font-size:0.88rem; margin-bottom:4px;">Account Already Registered</div>
              <p style="font-size:0.8rem; color:#7F1D1D; margin:0 0 10px;">
                An account with <strong id="acc-dup-email-label"></strong> already exists. Duplicate registration is blocked. Please sign in or reset your password via <strong>hello@yourhuckleberry.in</strong>.
              </p>
              <div style="display:flex; gap:8px; flex-wrap:wrap;">
                <button type="button" id="acc-btn-dup-forgot" class="btn btn-primary btn-sm">Forgot Password? Send Email Reset</button>
                <button type="button" id="acc-btn-dup-signin" class="btn btn-secondary btn-sm">Switch to Sign In</button>
              </div>
            </div>

            <!-- Step 2: 6-Digit Email OTP Input -->
            <form id="acc-signup-step2" novalidate style="display:none; background:var(--color-surface-subtle); border:1px solid var(--color-border-gold); border-radius:12px; padding:14px; margin-top:10px;">
              <label for="su-otp-code" style="display:block; font-weight:700; color:var(--color-plum-royal); font-size:0.9rem; margin-bottom:4px;">Enter 6-Digit Verification Code</label>
              <p style="font-size:0.8rem; color:var(--color-text-muted); margin:0 0 10px;">Sent via <strong>hello@yourhuckleberry.in</strong> to <strong id="su-otp-email-lbl"></strong>.</p>
              <input type="text" id="su-otp-code" maxlength="6" inputmode="numeric" autocomplete="one-time-code" placeholder="6-digit code" style="width:100%; text-align:center; letter-spacing:8px; font-size:1.35rem; font-weight:800; padding:10px; border:1px solid #D5C9BF; border-radius:8px; background:#FFF; margin-bottom:10px;" />
              <div style="display:flex; gap:8px;">
                <button type="submit" id="su-btn-verify-create" class="btn btn-primary" style="flex:1; justify-content:center;">Verify &amp; Activate Account ${hbIcon("arrowRight")}</button>
                <button type="button" id="su-btn-back-edit" class="btn btn-secondary btn-sm">Edit</button>
              </div>
            </form>
          </div>

          <!-- SIGNIN FLOW -->
          <form id="acc-panel-signin" novalidate style="display:none;">
            <div style="margin-bottom:8px;">
              <label for="si-email" style="display:block; font-size:0.75rem; font-weight:600; margin-bottom:3px;">Registered Email *</label>
              <input type="email" id="si-email" autocomplete="username" placeholder="you@example.com" style="width:100%; padding:9px 10px; border:1px solid #D5C9BF; border-radius:8px; font-size:0.86rem;" />
            </div>
            <div style="margin-bottom:10px;">
              <label for="si-password" style="display:block; font-size:0.75rem; font-weight:600; margin-bottom:3px;">Password *</label>
              <input type="password" id="si-password" autocomplete="current-password" placeholder="Your password" style="width:100%; padding:9px 10px; border:1px solid #D5C9BF; border-radius:8px; font-size:0.86rem;" />
            </div>
            <button type="submit" id="si-btn-submit" class="btn btn-primary" style="width:100%; justify-content:center; margin-bottom:10px;">Sign In to Your Account ${hbIcon("arrowRight")}</button>
            <div style="text-align:center;">
              <button type="button" id="si-btn-forgot" style="background:none; border:none; color:var(--color-terracotta-dark); font-size:0.82rem; font-weight:700; text-decoration:underline; cursor:pointer;">Forgot Password? Send Reset Email via hello@yourhuckleberry.in</button>
            </div>
          </form>

          <div id="acc-auth-msg" role="alert" style="display:none; margin-top:10px; padding:10px 12px; border-radius:8px; font-size:0.82rem; font-weight:600;"></div>
        </div>

        <!-- Signed-In Profile View (Also Handles Missing-Profile Recovery) -->
        <div id="acc-profile-view" style="display:none;">
          <div style="background:var(--color-surface-subtle); border:1px solid var(--color-border-gold); border-radius:12px; padding:12px 14px; margin-bottom:14px;">
            <div id="prof-status-eyebrow" style="font-size:0.72rem; text-transform:uppercase; letter-spacing:0.08em; color:var(--color-gold-deep); font-weight:700;">Verified Account</div>
            <div id="prof-email-display" style="font-weight:700; color:var(--color-plum-royal); font-size:0.94rem;"></div>
            <div id="prof-coupons-row" style="display:flex; flex-wrap:wrap; gap:6px; margin-top:8px;"></div>
          </div>

          <form id="acc-profile-form" novalidate>
            <div class="auth-grid-2">
              <div>
                <label for="prof-name" style="display:block; font-size:0.75rem; font-weight:600; margin-bottom:3px;">Full Name *</label>
                <input type="text" id="prof-name" autocomplete="name" style="width:100%; padding:9px 10px; border:1px solid #D5C9BF; border-radius:8px; font-size:0.86rem;" />
              </div>
              <div>
                <label for="prof-phone" style="display:block; font-size:0.75rem; font-weight:600; margin-bottom:3px;">WhatsApp Number *</label>
                <input type="tel" id="prof-phone" autocomplete="tel" placeholder="10-digit mobile" style="width:100%; padding:9px 10px; border:1px solid #D5C9BF; border-radius:8px; font-size:0.86rem;" />
              </div>
            </div>
            <div class="auth-grid-addr-pin">
              <div>
                <label for="prof-address" style="display:block; font-size:0.75rem; font-weight:600; margin-bottom:3px;">Delivery Address *</label>
                <input type="text" id="prof-address" autocomplete="street-address" placeholder="Door No., Street, Area" style="width:100%; padding:9px 10px; border:1px solid #D5C9BF; border-radius:8px; font-size:0.86rem;" />
              </div>
              <div>
                <label for="prof-pincode" style="display:block; font-size:0.75rem; font-weight:600; margin-bottom:3px;">Chennai PIN *</label>
                <input type="text" id="prof-pincode" autocomplete="postal-code" maxlength="6" inputmode="numeric" placeholder="600006" style="width:100%; padding:9px 10px; border:1px solid #D5C9BF; border-radius:8px; font-size:0.86rem;" />
              </div>
            </div>

            <div id="prof-msg" role="alert" style="display:none; padding:8px 10px; border-radius:8px; font-size:0.8rem; font-weight:600; margin-bottom:10px;"></div>

            <div style="display:flex; gap:8px; margin-bottom:10px;">
              <button type="submit" id="prof-btn-save" class="btn btn-primary" style="flex:1; justify-content:center;">Save Delivery Profile</button>
              <button type="button" id="prof-btn-logout" class="btn btn-secondary">Log Out</button>
            </div>
          </form>
          <div style="text-align:center; font-size:0.78rem; color:var(--color-text-muted);">
            <a href="policies.html" style="color:var(--color-plum-royal); font-weight:600; text-decoration:underline;">Terms, Booking &amp; Refund Policy</a>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(dlg);

    dlg.addEventListener("close", () => {
      authState.pendingAction = null;
    });

    let activeChallenge = "";
    const guestView = dlg.querySelector("#acc-guest-view");
    const profView = dlg.querySelector("#acc-profile-view");
    const panelSignup = dlg.querySelector("#acc-panel-signup");
    const panelSignin = dlg.querySelector("#acc-panel-signin");
    const tabSignup = dlg.querySelector("#acc-tab-signup");
    const tabSignin = dlg.querySelector("#acc-tab-signin");
    const authMsg = dlg.querySelector("#acc-auth-msg");
    const dupAlert = dlg.querySelector("#acc-dup-alert");

    function setAuthMsg(msg, isOk = false) {
      authMsg.textContent = msg;
      authMsg.style.display = msg ? "block" : "none";
      authMsg.style.background = isOk ? "var(--color-veg-bg)" : "var(--color-error-bg)";
      authMsg.style.color = isOk ? "var(--color-veg-green)" : "var(--color-error)";
    }

    function switchAuthTab(which) {
      setAuthMsg("");
      dupAlert.style.display = "none";
      if (which === "signup") {
        tabSignup.classList.add("active");
        tabSignin.classList.remove("active");
        panelSignup.style.display = "block";
        panelSignin.style.display = "none";
      } else {
        tabSignin.classList.add("active");
        tabSignup.classList.remove("active");
        panelSignin.style.display = "block";
        panelSignup.style.display = "none";
      }
    }

    dlg.querySelector("#acc-btn-close").addEventListener("click", () => dlg.close());
    dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });
    tabSignup.addEventListener("click", () => switchAuthTab("signup"));
    tabSignin.addEventListener("click", () => switchAuthTab("signin"));

    // Pre-OTP Duplicate Check -> Send OTP (supports Enter / mobile keyboard submit)
    dlg.querySelector("#acc-signup-step1").addEventListener("submit", async (e) => {
      e.preventDefault();
      const btn = dlg.querySelector("#su-btn-send-otp");
      if (btn.disabled) return;
      const name = dlg.querySelector("#su-name").value.trim();
      const phone = dlg.querySelector("#su-phone").value.trim();
      const email = dlg.querySelector("#su-email").value.trim().toLowerCase();
      const address = dlg.querySelector("#su-address").value.trim();
      const pincode = dlg.querySelector("#su-pincode").value.replace(/\D/g, "");
      const password = dlg.querySelector("#su-password").value;

      setAuthMsg("");
      dupAlert.style.display = "none";

      if (!name || phone.replace(/\D/g, "").length < 10 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return setAuthMsg("Please enter a valid full name, 10-digit WhatsApp number, and email.");
      }
      if (!/^\d{6}$/.test(pincode) || !pincode.startsWith("60")) {
        return setAuthMsg("Delivery is currently inside Chennai (60xxxx pincodes).");
      }
      if (address.length < 3 || password.length < 6) {
        return setAuthMsg("Enter your full delivery address and a password of at least 6 characters.");
      }

      const cloud = getCloud();
      if (!cloud) return setAuthMsg("Cloud service is still initializing, please retry.");

      btn.disabled = true;
      btn.textContent = "Checking email...";
      try {
        const alreadyExists = await cloud.checkEmailExists(email);
        if (alreadyExists) {
          dlg.querySelector("#acc-dup-email-label").textContent = email;
          dupAlert.style.display = "block";
          dlg.querySelector("#si-email").value = email;
          return;
        }

        btn.textContent = "Sending OTP via hello@yourhuckleberry.in...";
        const res = await cloud.sendSignupOtp(email);
        activeChallenge = res.challenge || "";
        dlg.querySelector("#acc-signup-step1").style.display = "none";
        dlg.querySelector("#acc-signup-step2").style.display = "block";
        dlg.querySelector("#su-otp-email-lbl").textContent = email;
        dlg.querySelector("#su-otp-code")?.focus();
        showToast("Verification code sent to your email", "check");
      } catch (err) {
        setAuthMsg("" + (err.message || "Could not send verification OTP."));
      } finally {
        btn.disabled = false;
        btn.innerHTML = `Send Email Verification OTP ${hbIcon("arrowRight")}`;
      }
    });

    dlg.querySelector("#su-btn-back-edit").addEventListener("click", () => {
      dlg.querySelector("#acc-signup-step2").style.display = "none";
      dlg.querySelector("#acc-signup-step1").style.display = "block";
    });

    dlg.querySelector("#acc-btn-dup-signin").addEventListener("click", () => switchAuthTab("signin"));
    dlg.querySelector("#acc-btn-dup-forgot").addEventListener("click", async () => {
      const email = dlg.querySelector("#su-email").value.trim().toLowerCase();
      const cloud = getCloud();
      if (!cloud) return;
      try {
        await cloud.sendCustomerPasswordRecovery(email);
        setAuthMsg(`Password reset & login recovery email sent to ${email} via hello@yourhuckleberry.in!`, true);
      } catch (err) {
        setAuthMsg("" + (err.message || "Could not send recovery email."));
      }
    });

    // Verify OTP & Register Account (supports Enter / mobile keyboard submit)
    dlg.querySelector("#acc-signup-step2").addEventListener("submit", async (e) => {
      e.preventDefault();
      const btn = dlg.querySelector("#su-btn-verify-create");
      if (btn.disabled) return;
      const otpCode = dlg.querySelector("#su-otp-code").value.trim();
      if (!/^\d{4,6}$/.test(otpCode)) return setAuthMsg("Enter the verification code sent to your email.");
      const cloud = getCloud();
      if (!cloud) return;

      btn.disabled = true;
      btn.textContent = "Activating Account...";
      setAuthMsg("");
      try {
        const res = await cloud.registerCustomerAccount({
          fullName: dlg.querySelector("#su-name").value.trim(),
          email: dlg.querySelector("#su-email").value.trim().toLowerCase(),
          password: dlg.querySelector("#su-password").value,
          phone: dlg.querySelector("#su-phone").value.trim(),
          address: dlg.querySelector("#su-address").value.trim(),
          pincode: dlg.querySelector("#su-pincode").value.trim(),
          otpCode,
          otpChallenge: activeChallenge
        });
        authState.user = res.user;
        authState.profile = res.profile;
        syncNavAccountDisplay();
        const act = authState.pendingAction;
        authState.pendingAction = null;
        dlg.close();
        showToast(`Welcome ${res.profile.fullName}! Account verified.`, "check");
        document.dispatchEvent(new CustomEvent("yh:auth-changed"));
        if (typeof act === "function") act();
      } catch (err) {
        if (err && err.code === "EMAIL_EXISTS") {
          dlg.querySelector("#acc-signup-step2").style.display = "none";
          dlg.querySelector("#acc-signup-step1").style.display = "block";
          dlg.querySelector("#acc-dup-email-label").textContent = dlg.querySelector("#su-email").value.trim();
          dupAlert.style.display = "block";
        } else {
          setAuthMsg("" + (err.message || "Verification failed."));
        }
      } finally {
        btn.disabled = false;
        btn.innerHTML = `Verify &amp; Activate Account ${hbIcon("arrowRight")}`;
      }
    });

    // Sign In (supports Enter / mobile keyboard submit)
    dlg.querySelector("#acc-panel-signin").addEventListener("submit", async (e) => {
      e.preventDefault();
      const btn = dlg.querySelector("#si-btn-submit");
      if (btn.disabled) return;
      const email = dlg.querySelector("#si-email").value.trim().toLowerCase();
      const password = dlg.querySelector("#si-password").value;
      const cloud = getCloud();
      if (!cloud) return;
      if (!email || !password) return setAuthMsg("Enter your email and password.");

      btn.disabled = true;
      btn.textContent = "Signing In...";
      setAuthMsg("");
      try {
        const res = await cloud.signInCustomer(email, password);
        authState.user = res.user;
        authState.profile = res.profile;
        syncNavAccountDisplay();
        if (!res.profile) {
          // Recover authenticated accounts without a `users/{uid}` doc instead of trapping in login loop
          dlg._renderState("Almost done! Add your Chennai delivery details once to complete your profile.");
          showToast("Signed in. Please complete your delivery profile.", "check");
          return;
        }
        const act = authState.pendingAction;
        authState.pendingAction = null;
        dlg.close();
        showToast("Signed in!", "check");
        document.dispatchEvent(new CustomEvent("yh:auth-changed"));
        if (typeof act === "function") act();
      } catch (err) {
        setAuthMsg("Incorrect email or password. Use 'Forgot Password' below to recover access.");
      } finally {
        btn.disabled = false;
        btn.innerHTML = `Sign In to Your Account ${hbIcon("arrowRight")}`;
      }
    });

    // Sign In Forgot Password
    dlg.querySelector("#si-btn-forgot").addEventListener("click", async () => {
      const email = dlg.querySelector("#si-email").value.trim().toLowerCase();
      const cloud = getCloud();
      if (!cloud) return;
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return setAuthMsg("Enter your registered email address above first, then tap Forgot Password.");
      }
      try {
        await cloud.sendCustomerPasswordRecovery(email);
        setAuthMsg(`Password reset link sent to ${email} via hello@yourhuckleberry.in!`, true);
      } catch (err) {
        setAuthMsg("" + (err.message || "Could not send password recovery email."));
      }
    });

    // Profile Save / Missing-Profile Completion & Logout (supports Enter / mobile keyboard submit)
    dlg.querySelector("#acc-profile-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const btn = dlg.querySelector("#prof-btn-save");
      if (btn.disabled) return;
      const msg = dlg.querySelector("#prof-msg");
      const cloud = getCloud();
      if (!cloud) return;
      const isInitialProfileSetup = Boolean(authState.user && !authState.profile);
      btn.disabled = true;
      msg.style.display = "none";
      try {
        const payload = {
          fullName: dlg.querySelector("#prof-name").value.trim(),
          phone: dlg.querySelector("#prof-phone").value.trim(),
          address: dlg.querySelector("#prof-address").value.trim(),
          pincode: dlg.querySelector("#prof-pincode").value.trim()
        };
        const updated = isInitialProfileSetup && cloud.completeCustomerProfile
          ? await cloud.completeCustomerProfile(payload)
          : await cloud.updateCustomerProfile(payload);
        authState.profile = updated;
        syncNavAccountDisplay();
        msg.textContent = "Delivery profile saved!";
        msg.style.display = "block";
        msg.style.background = "var(--color-veg-bg)";
        msg.style.color = "var(--color-veg-green)";
        document.dispatchEvent(new CustomEvent("yh:profile-updated"));
        document.dispatchEvent(new CustomEvent("yh:auth-changed"));
        if (isInitialProfileSetup) {
          const act = authState.pendingAction;
          authState.pendingAction = null;
          dlg.close();
          showToast("Delivery profile completed!", "check");
          if (typeof act === "function") act();
        }
      } catch (err) {
        msg.textContent = "" + (err.message || "Could not update profile.");
        msg.style.display = "block";
        msg.style.background = "var(--color-error-bg)";
        msg.style.color = "var(--color-error)";
      } finally {
        btn.disabled = false;
      }
    });

    dlg.querySelector("#prof-btn-logout").addEventListener("click", async () => {
      const cloud = getCloud();
      if (cloud) await cloud.signOutCustomer();
      authState.user = null;
      authState.profile = null;
      authState.pendingAction = null;
      // Clear persisted checkout PII, checkout draft, and modal credentials on logout
      removeStoredKey("yh_checkout_form_v1");
      removeStoredKey("yh_checkout_draft_v2", "yh_checkout_draft");
      removeStoredKey("yh_pincode_v2", "yh_pincode");
      savedCustomerPincode = "";
      ["#su-password", "#si-password", "#su-otp-code", "#prof-name", "#prof-phone", "#prof-address", "#prof-pincode"].forEach((sel) => {
        const inputEl = dlg.querySelector(sel);
        if (inputEl) inputEl.value = "";
      });
      syncNavAccountDisplay();
      dlg.close();
      showToast("Logged out");
      document.dispatchEvent(new CustomEvent("yh:auth-changed", { detail: { reason: "logout" } }));
    });

    dlg._renderState = (gateReason = "") => {
      const gateBanner = dlg.querySelector("#acc-gate-banner");
      const effectiveBanner =
        gateReason ||
        (authState.user && !authState.profile
          ? "Your account is signed in. Complete your Chennai delivery details below once to unlock Checkout & Coupons."
          : "");
      gateBanner.textContent = effectiveBanner;
      gateBanner.style.display = effectiveBanner ? "block" : "none";
      setAuthMsg("");
      dupAlert.style.display = "none";
      const profMsg = dlg.querySelector("#prof-msg");
      if (profMsg) profMsg.style.display = "none";

      if (isCustomerSignedIn()) {
        dlg.querySelector("#acc-modal-title").textContent = "My Profile & Coupons";
        dlg.querySelector("#prof-status-eyebrow").textContent = "Verified Account";
        dlg.querySelector("#prof-btn-save").textContent = "Save Delivery Profile";
        guestView.style.display = "none";
        profView.style.display = "block";
        const p = authState.profile;
        dlg.querySelector("#prof-email-display").textContent = p.email;
        dlg.querySelector("#prof-name").value = p.fullName || "";
        dlg.querySelector("#prof-phone").value = p.phone || "";
        dlg.querySelector("#prof-address").value = p.address || "";
        dlg.querySelector("#prof-pincode").value = p.pincode || "";
        const used = Array.isArray(p.usedCoupons) ? p.usedCoupons : [];
        dlg.querySelector("#prof-coupons-row").innerHTML = ["TASTE39", "DROPATDOOR", "FIRSTTRY"].map((c) => {
          const isUsed = used.includes(c);
          return `<span style="font-size:0.72rem; font-weight:700; padding:3px 8px; border-radius:999px; background:${isUsed ? "#EFECE8" : "var(--color-veg-bg)"}; color:${isUsed ? "#574E5A" : "var(--color-veg-green)"};">${escapeHtml(c)}: ${isUsed ? "Used" : "Available"}</span>`;
        }).join("");
      } else if (authState.user && !authState.profile) {
        dlg.querySelector("#acc-modal-title").textContent = "Complete Delivery Profile";
        dlg.querySelector("#prof-status-eyebrow").textContent = "Signed In · One-Time Setup";
        dlg.querySelector("#prof-btn-save").innerHTML = `Complete Profile &amp; Continue ${hbIcon("arrowRight")}`;
        guestView.style.display = "none";
        profView.style.display = "block";
        dlg.querySelector("#prof-email-display").textContent = authState.user.email || "";
        dlg.querySelector("#prof-name").value = authState.user.displayName || "";
        dlg.querySelector("#prof-phone").value = "";
        dlg.querySelector("#prof-address").value = "";
        dlg.querySelector("#prof-pincode").value = savedCustomerPincode || "";
        dlg.querySelector("#prof-coupons-row").innerHTML = "";
      } else {
        dlg.querySelector("#acc-modal-title").textContent = "Sign In or Create Account";
        guestView.style.display = "block";
        profView.style.display = "none";
        dlg.querySelector("#acc-signup-step1").style.display = "block";
        dlg.querySelector("#acc-signup-step2").style.display = "none";
      }
    };

    return dlg;
  }

  function openAccountModal(gateReason = "") {
    const dlg = ensureAccountModal();
    dlg._renderState(gateReason);
    if (!dlg.open) dlg.showModal();
  }

  function requireAccountThen(gateReason, callback) {
    if (isCustomerSignedIn()) {
      callback();
      return;
    }
    authState.pendingAction = callback;
    openAccountModal(gateReason);
  }

  ensureNavAccountControls();
  waitForCloud((cloud) => {
    if (!cloud || !cloud.onCustomerAuthChange) {
      authState.resolved = true;
      document.dispatchEvent(new CustomEvent("yh:auth-changed"));
      return;
    }
    cloud.onCustomerAuthChange((user, profile) => {
      authState.resolved = true;
      authState.user = user;
      authState.profile = profile;
      syncNavAccountDisplay();
      if (isCustomerSignedIn() && orderBag.length > 0) queueBagCloudSync(true);
      document.dispatchEvent(new CustomEvent("yh:auth-changed"));
    });
  });

  // ==========================================================================
  // 2. Instant Chennai Delivery Pincode Checker
  // ==========================================================================
  const CHENNAI_ZONES_MAP = {
    "600006": { area: "Nungambakkam / Thousand Lights", fee: 120, zonePin: "600034" },
    "600034": { area: "Nungambakkam / Chetpet", fee: 120, zonePin: "600034" },
    "600031": { area: "Chetpet / Harrington Rd", fee: 120, zonePin: "600034" },
    "600018": { area: "Alwarpet / Teynampet", fee: 150, zonePin: "600018" },
    "600086": { area: "Gopalapuram / Poes Garden", fee: 150, zonePin: "600018" },
    "600017": { area: "T. Nagar", fee: 150, zonePin: "600018" },
    "600004": { area: "Mylapore / RA Puram", fee: 150, zonePin: "600018" },
    "600040": { area: "Anna Nagar", fee: 200, zonePin: "600040" },
    "600010": { area: "Kilpauk", fee: 200, zonePin: "600040" },
    "600020": { area: "Adyar / Besant Nagar", fee: 260, zonePin: "600020" },
    "600090": { area: "Besant Nagar", fee: 260, zonePin: "600020" },
    "600041": { area: "Thiruvanmiyur / ECR", fee: 260, zonePin: "600020" },
    "600032": { area: "Guindy / IT Park", fee: 200, zonePin: "600040" },
    "600096": { area: "Perungudi / OMR", fee: 300, zonePin: "600096" },
    "600119": { area: "Sholinganallur / OMR", fee: 300, zonePin: "600096" },
    "600042": { area: "Velachery", fee: 300, zonePin: "600096" }
  };

  let savedCustomerPincode = readStoredJson("yh_pincode_v2", "", "yh_pincode") || "";

  function evaluateChennaiPincode(raw) {
    const pin = String(raw || "").replace(/\D/g, "").slice(0, 6);
    if (pin.length !== 6) {
      return { ok: false, msg: "Please enter a valid 6-digit Chennai pincode, like 600006 or 600018." };
    }
    if (CHENNAI_ZONES_MAP[pin]) {
      const z = CHENNAI_ZONES_MAP[pin];
      return {
        ok: true,
        pin,
        zonePin: z.zonePin,
        msg: `Yes! We deliver to ${z.area}, ${pin}. Delivery is ₹${z.fee}, or choose free pickup at Nungambakkam.`
      };
    }
    if (pin.startsWith("600") || pin.startsWith("601") || pin.startsWith("602") || pin.startsWith("603")) {
      return {
        ok: true,
        pin,
        zonePin: "600096",
        msg: `Yes! We deliver to ${pin} for ₹300, or choose free pickup at Shafee Mohammed Rd.`
      };
    }
    return {
      ok: false,
      msg: "Sorry, we only deliver inside Chennai right now so every cake reaches you fresh and chilled."
    };
  }

  document.querySelectorAll(".pincode-checker-form").forEach((form) => {
    const input = form.querySelector(".pincode-input");
    const output = form.parentElement?.querySelector(".pincode-result-msg");
    if (input && savedCustomerPincode) input.value = savedCustomerPincode;
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!input || !output) return;
      const res = evaluateChennaiPincode(input.value);
      output.textContent = res.msg;
      output.className = `pincode-result-msg ${res.ok ? "ok" : "error"}`;
      if (res.ok) {
        savedCustomerPincode = res.pin;
        writeStoredJson("yh_pincode_v2", res.pin, 30 * 86400 * 1000);
      }
    });
  });

  // ==========================================================================
  // 3. Account-Gated Multi-Item Order Bag + Thumbnails (Mobile UPI Switch Safe)
  // ==========================================================================
  function loadBag() {
    const parsed = readStoredJson("yh_order_bag_v2", [], "yh_order_bag");
    return Array.isArray(parsed) ? parsed : [];
  }

  let orderBag = loadBag();
  let _bagSyncTimer = null;
  let _lastSyncedBagSig = "";

  function queueBagCloudSync(immediate = false) {
    if (!isCustomerSignedIn()) return;
    const bagValue = orderBag.reduce((s, i) => s + Number(i.price || 0) * Number(i.qty || 1), 0);
    const bagItemCount = orderBag.reduce((s, i) => s + Math.max(0, parseInt(i.qty || 0, 10) || 0), 0);
    const sig = `${authState.user.uid}|${bagValue}|${bagItemCount}`;
    if (sig === _lastSyncedBagSig) return;

    const push = async () => {
      const cloud = getCloud();
      if (!cloud || !cloud.syncCustomerBagState || !isCustomerSignedIn()) return;
      const ok = await cloud.syncCustomerBagState({ bagValue, bagItemCount });
      if (ok) _lastSyncedBagSig = sig;
    };

    clearTimeout(_bagSyncTimer);
    if (immediate) push();
    else _bagSyncTimer = setTimeout(push, 450);
  }

  function saveBag(shouldBump = false, syncImmediate = false) {
    writeStoredJson("yh_order_bag_v2", orderBag, STORAGE_TTL_24H);
    renderStickyBagBar(shouldBump);
    queueBagCloudSync(syncImmediate);
  }

  // Keep Bag, Checkout Draft, Form PII & Pincode synchronized across open tabs
  window.addEventListener("storage", (e) => {
    if (e.key === "yh_order_bag_v2" || e.key === null) {
      orderBag = loadBag();
      renderStickyBagBar(false);
      document.dispatchEvent(new CustomEvent("yh:bag-synced"));
    }
    if (e.key === "yh_checkout_draft_v2" || e.key === null) {
      document.dispatchEvent(new CustomEvent("yh:draft-synced"));
    }
    if (e.key === "yh_checkout_form_v1" || e.key === null) {
      document.dispatchEvent(new CustomEvent("yh:checkout-form-synced"));
    }
    if (e.key === "yh_pincode_v2" || e.key === null) {
      savedCustomerPincode = readStoredJson("yh_pincode_v2", "", "yh_pincode") || "";
    }
  });

  function addToBag(item, triggerBtn) {
    // Re-read latest bag from storage before mutating so rapid cross-tab edits never clobber
    orderBag = loadBag();
    const key = `${item.title}__${item.price}`;
    const thumb = resolveProductImage(item.title, item.image);
    const existing = orderBag.find((x) => x.key === key);
    if (existing) {
      existing.qty = Math.min(50, existing.qty + (item.qty || 1));
      if (!existing.image) existing.image = thumb;
    } else {
      if (orderBag.length >= 20) {
        showToast("Bag limit is 20 different items per order.", "close");
        return;
      }
      orderBag.push({
        key,
        title: item.title,
        price: Number(item.price),
        qty: item.qty || 1,
        image: thumb,
        orderType: item.orderType || "everyday"
      });
    }
    saveBag(true);
    if (triggerBtn) {
      const origText = triggerBtn.dataset.origLabel || "+ Bag";
      triggerBtn.dataset.origLabel = origText;
      triggerBtn.textContent = "Added";
      triggerBtn.classList.add("added");
      clearTimeout(triggerBtn._addedTimer);
      triggerBtn._addedTimer = setTimeout(() => {
        triggerBtn.textContent = origText;
        triggerBtn.classList.remove("added");
      }, 900);
    }
    showToast(`Added ${item.title} to your bag`, "check");
  }

  function ensureStickyBagBar() {
    if (document.getElementById("yh-checkout-page-root")) return null;
    let bar = document.getElementById("sticky-bag-bar");
    if (bar) return bar;
    bar = document.createElement("div");
    bar.id = "sticky-bag-bar";
    bar.className = "sticky-bag-bar";
    bar.setAttribute("role", "region");
    bar.setAttribute("aria-label", "Your Order Bag");
    bar.innerHTML = `
      <div class="sticky-bag-meta">
        <span id="sticky-bag-count" class="sticky-bag-count">0 items in bag</span>
        <span id="sticky-bag-total" class="sticky-bag-total">₹0</span>
      </div>
      <div style="display:flex; align-items:center; gap:8px;">
        <button type="button" id="btn-clear-bag" style="background:none; border:none; color:rgba(250,248,245,0.75); font-size:0.78rem; cursor:pointer; text-decoration:underline;">Clear</button>
        <button type="button" id="btn-open-bag-checkout" class="btn-open-bag">Go to Buy ${hbIcon("arrowRight")}</button>
      </div>
    `;
    document.body.appendChild(bar);

    bar.querySelector("#btn-clear-bag").addEventListener("click", () => {
      orderBag = [];
      saveBag();
      showToast("Order Bag cleared");
    });

    bar.querySelector("#btn-open-bag-checkout").addEventListener("click", () => {
      if (!orderBag.length) return;
      openBagCheckout();
    });
    return bar;
  }

  function syncHeaderBagCount() {
    const totalItems = orderBag.reduce((s, i) => s + i.qty, 0);
    document.querySelectorAll(".hb-nav-bag-count").forEach((el) => {
      el.textContent = String(totalItems);
    });
  }

  initHeaderBindings();

  window.addEventListener("hb:add-to-bag", (e) => {
    const d = e.detail;
    if (d && d.item) addToBag(d.item, d.triggerBtn || null);
  });
  window.addEventListener("hb:direct-checkout", (e) => {
    if (e.detail) launchFullPageCheckout(e.detail);
  });

  function syncHeroStickyBagVisibility() {
    const bar = document.getElementById("sticky-bag-bar");
    const heroStage = document.getElementById("hero-stage");
    if (!bar) return;
    if (!heroStage) {
      bar.classList.remove("is-hero-hidden");
      return;
    }
    const rect = heroStage.getBoundingClientRect();
    // Keep hero stage CTAs & chapter controls unobstructed while pinned above the fold
    bar.classList.toggle("is-hero-hidden", rect.top <= 90 && rect.bottom > window.innerHeight - 24);
  }

  let heroBagScrollBound = false;
  function renderStickyBagBar(shouldBump = false) {
    syncHeaderBagCount();
    const bar = ensureStickyBagBar();
    const totalItems = orderBag.reduce((s, i) => s + i.qty, 0);
    document.body.classList.toggle("has-sticky-bag", Boolean(bar && totalItems > 0));
    if (!bar) return;
    if (!heroBagScrollBound && document.getElementById("hero-stage")) {
      heroBagScrollBound = true;
      window.addEventListener("scroll", syncHeroStickyBagVisibility, { passive: true });
      window.addEventListener("resize", syncHeroStickyBagVisibility);
    }
    const subtotal = orderBag.reduce((s, i) => s + i.price * i.qty, 0);
    if (totalItems > 0) {
      bar.classList.add("visible");
      bar.querySelector("#sticky-bag-count").textContent = `${totalItems} item${totalItems === 1 ? "" : "s"} in bag`;
      bar.querySelector("#sticky-bag-total").textContent = `₹${subtotal.toLocaleString("en-IN")}`;
      syncHeroStickyBagVisibility();
      if (shouldBump) {
        bar.classList.remove("bump");
        void bar.offsetWidth;
        bar.classList.add("bump");
      }
    } else {
      bar.classList.remove("visible", "bump", "is-hero-hidden");
    }
  }

  // ==========================================================================
  // 4. Full-Page Checkout Navigation & Helpers
  // ==========================================================================
  function launchFullPageCheckout(config) {
    const draft = {
      isBagMode: Boolean(config.isBagMode),
      orderType: config.orderType || "everyday",
      title: config.title || "Bakery Treat",
      subtitle: config.subtitle || "100% Pure Veg Eggless · Nungambakkam Kitchen",
      price: Number(config.price || 0),
      qty: Number(config.qty || 1),
      image: resolveProductImage(config.title, config.image),
      variants: config.variants || null,
      couponCode: config.couponCode || "",
      maxQty: Number(config.maxQty || 50),
      flashItemId: config.flashItemId || ""
    };
    writeStoredJson("yh_checkout_draft_v2", draft, STORAGE_TTL_24H);
    window.location.href = `checkout.html?mode=${encodeURIComponent(draft.isBagMode ? "bag" : draft.orderType)}`;
  }

  function openBagCheckout() {
    const hasFestive = orderBag.some((i) => i.orderType === "festive");
    launchFullPageCheckout({
      isBagMode: true,
      orderType: hasFestive ? "festive" : "everyday"
    });
  }

  function openTrialCheckout() {
    const promo = window.HUCKLEBERRY_CONFIG?.promo || {};
    launchFullPageCheckout({
      orderType: "trial",
      title: promo.trialItemName || "Eggless Mini Taster Cupcake / Brownie Bite",
      subtitle: "Verified first-time buyer treat · ₹39 credit applied via TASTE39",
      price: 78, // ₹78 - ₹39 credit (TASTE39) = ₹39 net item rate
      image: "assets/images/item-cupcake.jpg",
      couponCode: "TASTE39",
      maxQty: 1
    });
  }

  document.addEventListener("click", (e) => {
    const quickBtn = e.target.closest("[data-quick-bag]");
    if (quickBtn) {
      e.preventDefault();
      addToBag(
        {
          title: quickBtn.dataset.title || "Daily Bake",
          price: Number(quickBtn.dataset.price || 0),
          qty: 1,
          image: quickBtn.dataset.img || "",
          orderType: quickBtn.dataset.orderType || "everyday"
        },
        quickBtn
      );
      return;
    }
    const trialBtn = e.target.closest(".btn-open-trial-checkout");
    if (trialBtn) {
      e.preventDefault();
      openTrialCheckout();
    }
  });

  if ((urlParams.get("offer") || "").toUpperCase() === "TASTE39" && !document.getElementById("yh-checkout-page-root")) {
    let triggeredTrial = false;
    const triggerOnce = () => {
      if (triggeredTrial) return;
      triggeredTrial = true;
      openTrialCheckout();
    };
    if (authState.resolved) {
      triggerOnce();
    } else {
      document.addEventListener("yh:auth-changed", triggerOnce, { once: true });
      setTimeout(triggerOnce, 3000);
    }
  }

  // ==========================================================================
  // 5. 7:00 PM – 7:30 PM Surplus / Leftover Rescue Slot (Preview + Live Countdown)
  // ==========================================================================
  const flashMount = document.getElementById("zero-waste-saver-mount");
  if (flashMount) {
    let latestFlash = { configured: false, active: false, bannerImage: "", items: [] };
    let lastWindowOpen = null;

    function renderFlashMount() {
      const allItems = latestFlash.items || [];
      const hasAnyItems = allItems.length > 0;
      const clock = getIstClockState();
      lastWindowOpen = clock.isWindowOpen;
      const canOrderNow = Boolean(clock.isWindowOpen && latestFlash.active && hasAnyItems);
      const bannerImgHtml = latestFlash.bannerImage
        ? `<div style="margin-top:14px; overflow:hidden; border:1px solid var(--color-border-gold); border-radius:12px;">
             <img src="${escapeHtml(latestFlash.bannerImage)}" alt="Your Huckleberry 7 PM Evening Saver Showcase" style="width:100%; max-height:240px; object-fit:cover; display:block;" />
           </div>`
        : "";

      const cardsHtml = hasAnyItems
        ? `
          <div style="display:grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 260px), 1fr)); gap:14px; margin-top:16px;">
            ${allItems.map((item) => {
              const qtyLeft = Number(item.qtyRemaining || 0);
              const soldOut = qtyLeft <= 0 || item.active === false;
              const disabled = soldOut || !canOrderNow;
              const thumb = resolveProductImage(item.name, item.image);
              const btnText = soldOut ? "Sold Out" : canOrderNow ? `Order Surplus ${hbIcon("arrowRight")}` : "Unlocks 7:00 PM IST";
              return `
                <article class="${soldOut ? "flash-card-soldout" : ""}" style="background:#FFFFFF; border:1px solid var(--color-border-gold); border-radius:14px; padding:14px; display:flex; flex-direction:column; justify-content:space-between; gap:10px;">
                  <div style="display:flex; gap:12px; align-items:center;">
                    <img src="${escapeHtml(thumb)}" alt="${escapeHtml(item.name)}" style="width:72px; height:72px; object-fit:cover; border-radius:10px; border:1px solid var(--color-border-gold); flex-shrink:0;" />
                    <div>
                      <div style="display:flex; flex-wrap:wrap; gap:6px; margin-bottom:4px;">
                        <span style="font-size:0.7rem; font-weight:700; color:${soldOut ? "#574E5A" : "var(--color-veg-green)"}; background:${soldOut ? "#EFECE8" : "var(--color-veg-bg)"}; padding:2px 7px; border-radius:10px;">
                          ${soldOut ? "Sold Out" : `${qtyLeft} box${qtyLeft === 1 ? "" : "es"} ready`}
                        </span>
                      </div>
                      <h3 style="font-family:var(--font-heading); font-size:1.05rem; color:var(--color-plum-royal); margin:0;">${escapeHtml(item.name)}</h3>
                    </div>
                  </div>
                  <div style="display:flex; align-items:center; justify-content:space-between; gap:10px; padding-top:8px; border-top:1px dashed var(--color-border);">
                    <div style="display:flex; flex-wrap:wrap; align-items:baseline; gap:3px 6px; min-width:0;">
                      <span style="font-size:1.1rem; font-weight:800; color:var(--color-terracotta); white-space:nowrap;">₹${Number(item.flashPrice).toLocaleString("en-IN")}</span>
                      <span style="font-size:0.78rem; color:var(--color-text-light); text-decoration:line-through; white-space:nowrap;">₹${Number(item.originalPrice).toLocaleString("en-IN")}</span>
                    </div>
                    <button type="button" class="btn btn-sm btn-grab-flash" data-flash-id="${escapeHtml(item.id)}" ${disabled ? "disabled" : ""} style="background:${disabled ? "#E2D9CE" : "var(--color-terracotta)"}; color:${disabled ? "#574E5A" : "#FFF"}; font-weight:700; font-size:0.76rem; padding:8px 11px; border-radius:8px; border:none; white-space:nowrap; flex-shrink:0; cursor:${disabled ? "not-allowed" : "pointer"};">
                      ${btnText}
                    </button>
                  </div>
                </article>`;
            }).join("")}
          </div>`
        : `<p style="font-size:0.86rem; color:var(--color-text-muted); margin:12px 0 0; padding:12px; background:#FFF; border-radius:10px; border:1px dashed var(--color-border-gold);">
             Tonight's surplus batch is updated by Chef Ridha shortly before <strong>7:00 PM IST</strong>. Preview available boxes right here once listed!
           </p>`;

      flashMount.innerHTML = `
        <div style="background:${canOrderNow ? "var(--color-terracotta-soft)" : "var(--color-surface)"}; border: 1.5px solid ${canOrderNow ? "var(--color-terracotta)" : "var(--color-border-gold)"}; border-radius: 18px; padding: 20px 22px; box-shadow: var(--shadow-subtle);">
          <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:12px;">
            <div style="max-width:650px;">
              <div style="display:inline-flex; align-items:center; gap:6px; font-size:0.72rem; font-weight:700; text-transform:uppercase; letter-spacing:0.08em; color:${canOrderNow ? "#FFF" : "var(--color-terracotta-dark)"}; background:${canOrderNow ? "var(--color-terracotta)" : "var(--color-terracotta-soft)"}; border:1px solid var(--color-terracotta-border); padding:3px 10px; border-radius:999px; margin-bottom:6px;">
                ${canOrderNow ? "LIVE NOW · 7:00 TO 7:30 PM FRESH BAKES" : "TONIGHT'S FRESH BAKES · 7:00 TO 7:30 PM IST"}
              </div>
              <h2 style="font-family:var(--font-heading); font-size:1.38rem; color:var(--color-plum-royal); margin:0 0 4px;">
                Tonight's fresh bakes, <span class="nowrap">7:00–7:30 PM.</span> Limited boxes, delivered <span class="nowrap">8–9 PM.</span>
              </h2>
              <p style="font-size:0.86rem; color:var(--color-text-muted); margin:0; line-height:1.5;">
                Fresh evening boxes at near-cost between <strong>7:00 PM and 7:30 PM IST</strong> for 8–9 PM Chennai delivery. Delivery fee applies · Verified accounts can claim <strong>FIRSTTRY</strong> once.
              </p>
            </div>
            <div style="display:flex; flex-direction:column; align-items:flex-end; gap:6px;">
              <span id="flash-live-countdown" style="font-size:0.84rem; font-weight:800; color:${canOrderNow ? "var(--color-terracotta-dark)" : "var(--color-plum-royal)"}; background:#FFF; border:1.5px solid var(--color-terracotta-border); padding:8px 14px; border-radius:10px; white-space:nowrap;">${escapeHtml(clock.label)}</span>
            </div>
          </div>
          ${bannerImgHtml}
          ${cardsHtml}
        </div>`;
    }

    flashMount.addEventListener("click", (e) => {
      const btn = e.target.closest(".btn-grab-flash");
      if (!btn || btn.disabled) return;
      const clock = getIstClockState();
      if (!clock.isWindowOpen || !latestFlash.active) {
        showToast("Surplus Rescue unlocks strictly between 7:00 PM and 7:30 PM IST", "");
        return;
      }
      const item = (latestFlash.items || []).find((i) => i.id === btn.dataset.flashId);
      if (!item || Number(item.qtyRemaining || 0) <= 0) return;

      launchFullPageCheckout({
        orderType: "flash",
        title: item.name,
        subtitle: `7 PM Surplus Rescue · Only ${item.qtyRemaining} left · Mandatory delivery fee applies`,
        price: Number(item.flashPrice),
        image: resolveProductImage(item.name, item.image),
        maxQty: Number(item.qtyRemaining || 1),
        flashItemId: item.id
      });
    });

    renderFlashMount();
    setInterval(() => {
      const clock = getIstClockState();
      if (clock.isWindowOpen !== lastWindowOpen) {
        renderFlashMount();
        return;
      }
      const cdEl = document.getElementById("flash-live-countdown");
      if (cdEl) cdEl.textContent = clock.label;
      const heroClock = document.getElementById("yh-hero-surplus-clock");
      if (heroClock) heroClock.textContent = clock.label;
      const heroStatus = document.getElementById("yh-hero-surplus-status");
      if (heroStatus) heroStatus.textContent = clock.isWindowOpen ? "Live Now until 7:30 PM IST" : "Opens Daily 7:00 PM IST";
    }, 1000);
    waitForCloud((cloud) => {
      if (cloud) {
        cloud.subscribeFlashSale((s) => { latestFlash = s; renderFlashMount(); });
      }
    });
  }

  // ==========================================================================
  // 5b. Official Signature Cake Collection (38 Flavours) & Christmas 2026 Proposals
  // ==========================================================================
  const sigMenuMount = document.getElementById("yh-signature-cake-menu-mount");
  const xmasMount = document.getElementById("yh-christmas-proposals-mount");

  if (xmasMount && typeof HUCKLEBERRY_DATA !== "undefined" && Array.isArray(HUCKLEBERRY_DATA.christmasCorporatePackages)) {
    xmasMount.innerHTML = `
      <div class="yh-xmas-proposals-grid">
        ${HUCKLEBERRY_DATA.christmasCorporatePackages.map((pkg) => {
          const waMsg = `Hello Your Huckleberry! We would like to enquire about ${pkg.title} (${pkg.subtitle}, ${pkg.totalPrice}) for Christmas 2026 in Chennai.`;
          const waHref = `https://wa.me/${pkg.whatsappNumber}?text=${encodeURIComponent(waMsg)}`;
          return `
            <article class="yh-xmas-card yh-xmas-card--${escapeHtml(pkg.theme)}">
              <div class="yh-xmas-card-top">
                <span class="yh-xmas-card-brand">Huckleberry · Chennai / Christmas 2026</span>
                <span class="yh-xmas-card-tag">${escapeHtml(pkg.badge)}</span>
              </div>
              <img src="${escapeHtml(pkg.image)}" alt="${escapeHtml(pkg.title)}" width="960" height="478" class="yh-xmas-hero-photo" loading="lazy" decoding="async" />
              <div class="yh-xmas-banner">
                <h3>${escapeHtml(pkg.title)}</h3>
                <p>${escapeHtml(pkg.subtitle)}</p>
              </div>
              <div class="yh-xmas-card-body">
                <p style="font-size:0.88rem; color:#29222A; margin:0; line-height:1.6;">${escapeHtml(pkg.desc)}</p>
                <ul class="yh-xmas-spec-list">
                  ${pkg.specs.map((s) => `<li><strong>${escapeHtml(s.label)}</strong><span>${escapeHtml(s.value)}</span></li>`).join("")}
                </ul>
                <div class="yh-xmas-total-band">
                  <span style="font-weight:700; font-size:0.92rem;">${escapeHtml(pkg.totalLabel)}</span>
                  <span class="yh-xmas-price-gold">${escapeHtml(pkg.totalPrice)}</span>
                </div>
                <p style="font-size:0.78rem; color:#655157; margin:0;">${escapeHtml(pkg.footnote)}</p>
                <div class="yh-xmas-cta-row">
                  <a href="${escapeHtml(waHref)}" target="_blank" rel="noopener" class="yh-xmas-wa-btn">${escapeHtml(pkg.ctaText)} ${hbIcon("arrowRight")}</a>
                  <span style="font-size:0.8rem; font-weight:700; color:#361E29;">+91 73387 77927 · @huckleberry.inn</span>
                </div>
              </div>
            </article>`;
        }).join("")}
      </div>`;
  }

  let renderSignatureCakeDirectory = null;
  if (sigMenuMount && typeof HUCKLEBERRY_DATA !== "undefined" && Array.isArray(HUCKLEBERRY_DATA.signatureCakeCollection)) {
    const sigCats = HUCKLEBERRY_DATA.signatureCakeCategories || [];
    const sigCakes = HUCKLEBERRY_DATA.signatureCakeCollection || [];
    let activeSigTab = "classics";

    function ensureCakeDetailDialog() {
      let dlg = document.getElementById("yh-cake-detail-dialog");
      if (dlg) return dlg;
      dlg = document.createElement("dialog");
      dlg.id = "yh-cake-detail-dialog";
      dlg.className = "yh-cake-detail-dialog";
      dlg.innerHTML = `
        <div class="yh-cake-modal-top">
          <div>
            <div style="font-size:0.65rem; letter-spacing:0.2em; text-transform:uppercase; color:#EDC7BF;">HUCKLEBERRY / CHENNAI</div>
            <div style="font-family:var(--font-heading); font-style:italic; font-size:1.25rem; color:#FFF8ED;">Signature Cake Collection</div>
          </div>
          <button type="button" id="yh-cake-dlg-close" aria-label="Close cake details" style="background:none; border:none; color:#FFF8ED; font-size:1.65rem; line-height:1; cursor:pointer;">&times;</button>
        </div>
        <div class="yh-cake-modal-body">
          <div class="yh-cake-modal-img-wrap">
            <img id="yh-cake-dlg-img" src="" alt="" />
          </div>
          <div style="text-align:center; font-size:0.72rem; color:#655157; margin-bottom:12px;">Illustrative cake portrait · Customisation charged separately · 100% Pure Veg Eggless</div>
          <h3 id="yh-cake-dlg-title" style="font-family:var(--font-heading); font-size:1.7rem; font-weight:400; color:#361E29; margin:0 0 6px;"></h3>
          <p id="yh-cake-dlg-desc" style="font-size:0.9rem; color:#29222A; margin:0 0 12px; line-height:1.55;"></p>
          <div style="font-size:0.74rem; font-weight:700; letter-spacing:0.08em; text-transform:uppercase; color:#A43F28;">Select Weight</div>
          <div id="yh-cake-dlg-weights" class="yh-cake-weight-pills"></div>
          <div style="display:flex; align-items:baseline; justify-content:space-between; border-top:1px solid #DFCBB7; padding-top:12px; margin-bottom:14px;">
            <div>
              <div id="yh-cake-dlg-price" style="font-size:1.35rem; font-weight:700; color:#361E29;"></div>
              <div style="font-size:0.74rem; color:#655157;">Base flavour rate · Customisation charged separately</div>
            </div>
          </div>
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-bottom:10px;">
            <button type="button" id="yh-cake-dlg-bag" class="btn btn-secondary" style="justify-content:center; padding:11px 12px;">+ Add to Bag</button>
            <button type="button" id="yh-cake-dlg-order" class="btn btn-primary" style="justify-content:center; padding:11px 12px;">Order Now ${hbIcon("arrowRight")}</button>
          </div>
          <a id="yh-cake-dlg-wa" href="#" target="_blank" rel="noopener" style="display:flex; align-items:center; justify-content:center; width:100%; background:#341B27; color:#FFF9F1; text-decoration:none; font-size:0.86rem; font-weight:600; padding:12px 18px; border-radius:999px;">Enquire on WhatsApp (+91 73387 77927)</a>
        </div>`;
      document.body.appendChild(dlg);
      dlg.querySelector("#yh-cake-dlg-close").addEventListener("click", () => dlg.close());
      dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });
      dlg.addEventListener("close", () => {
      });
      return dlg;
    }

    function openSignatureCakeModal(cake) {
      const dlg = ensureCakeDetailDialog();
      const weights = [
        { label: "0.5 kg", mult: 0.55 },
        { label: "1.0 kg", mult: 1 },
        { label: "1.5 kg", mult: 1.5 },
        { label: "2.0 kg", mult: 2 }
      ];
      let chosenIdx = 1; // default 1.0 kg (official per-kg price)

      const computePrice = (idx) => Math.round((cake.pricePerKg * weights[idx].mult) / 10) * 10;

      dlg.querySelector("#yh-cake-dlg-img").src = cake.image;
      dlg.querySelector("#yh-cake-dlg-img").alt = cake.name;
      dlg.querySelector("#yh-cake-dlg-title").textContent = cake.name;
      dlg.querySelector("#yh-cake-dlg-desc").textContent = cake.desc;

      const weightsEl = dlg.querySelector("#yh-cake-dlg-weights");
      const priceEl = dlg.querySelector("#yh-cake-dlg-price");
      const waEl = dlg.querySelector("#yh-cake-dlg-wa");

      function syncWeightUI() {
        const p = computePrice(chosenIdx);
        const w = weights[chosenIdx];
        priceEl.textContent = `₹${p.toLocaleString("en-IN")} (${w.label})`;
        weightsEl.innerHTML = weights
          .map((wt, i) => `<button type="button" class="yh-cake-weight-pill${i === chosenIdx ? " is-active" : ""}" data-wt-idx="${i}">${wt.label} · ₹${computePrice(i).toLocaleString("en-IN")}</button>`)
          .join("");
        const waText = `Hello Your Huckleberry! I would like to enquire about ${cake.name} (${w.label} @ ₹${p.toLocaleString("en-IN")}) from the Signature Cake Collection.`;
        waEl.href = `https://wa.me/917338777927?text=${encodeURIComponent(waText)}`;
      }
      syncWeightUI();

      weightsEl.onclick = (e) => {
        const btn = e.target.closest("[data-wt-idx]");
        if (!btn) return;
        chosenIdx = Number(btn.dataset.wtIdx);
        syncWeightUI();
      };

      dlg.querySelector("#yh-cake-dlg-bag").onclick = () => {
        const w = weights[chosenIdx];
        const p = computePrice(chosenIdx);
        dlg.close();
        addToBag({ title: `${cake.name} (${w.label})`, price: p, qty: 1, image: cake.image, orderType: "custom" });
      };

      dlg.querySelector("#yh-cake-dlg-order").onclick = () => {
        const w = weights[chosenIdx];
        const p = computePrice(chosenIdx);
        dlg.close();
        launchFullPageCheckout({
          orderType: "custom",
          title: `${cake.name} (${w.label})`,
          subtitle: `${cake.desc} · Customisation charged separately`,
          price: p,
          image: cake.image
        });
      };

      if (!dlg.open) dlg.showModal();
    }

    renderSignatureCakeDirectory = (searchQuery = "") => {
      const q = String(searchQuery || "").trim().toLowerCase();
      const catObj = sigCats.find((c) => c.id === activeSigTab) || sigCats[0];
      const filtered = q
        ? sigCakes.filter((c) => c.name.toLowerCase().includes(q) || c.desc.toLowerCase().includes(q) || c.category.toLowerCase().includes(q))
        : activeSigTab === "all"
          ? sigCakes
          : sigCakes.filter((c) => c.category === activeSigTab);

      const headingTitle = q
        ? `Signature Cake Search (${filtered.length})`
        : activeSigTab === "all"
          ? "All 38 Signature Cakes"
          : catObj.heading;
      const headingSub = q
        ? `Tap any cake for its photo, weight options, and tasting note.`
        : `38 cakes, priced per kg. Every one is eggless. Pick a flavour, choose your weight, and we'll bake it fresh.`;

      sigMenuMount.innerHTML = `
        <div class="yh-sig-menu-shell">
          <div class="yh-sig-header">
            <div>
              <div class="yh-sig-kicker">Huckleberry / Chennai · Official Per-Kg Menu</div>
              <h2 class="yh-sig-title">Signature Cake Collection</h2>
            </div>
            <div class="yh-sig-crest-box">
              <img src="assets/images/huckleberry-arch-logo.png" alt="Your Huckleberry Arch Crest" />
            </div>
          </div>
          <div class="yh-sig-tabs-bar" role="tablist" aria-label="Signature Cake Categories">
            ${sigCats.map((c) => {
              const count = sigCakes.filter((x) => x.category === c.id).length;
              return `<button type="button" role="tab" aria-selected="${activeSigTab === c.id && !q}" class="yh-sig-tab${activeSigTab === c.id && !q ? " is-active" : ""}" data-sig-tab="${escapeHtml(c.id)}">${escapeHtml(c.label)} (${count})</button>`;
            }).join("")}
            <button type="button" role="tab" aria-selected="${activeSigTab === "all" && !q}" class="yh-sig-tab${activeSigTab === "all" && !q ? " is-active" : ""}" data-sig-tab="all">All 38</button>
          </div>
          <div class="yh-sig-body">
            <div class="yh-sig-cat-head">
              <div>
                <h3 class="yh-sig-cat-title">${escapeHtml(headingTitle)}</h3>
                <p class="yh-sig-cat-sub">${escapeHtml(headingSub)}</p>
              </div>
              <a href="https://wa.me/917338777927?text=${encodeURIComponent("Hello Your Huckleberry! I would like to enquire from the Signature Cake Collection.")}" target="_blank" rel="noopener" style="font-size:0.8rem; font-weight:700; color:#A43F28; text-decoration:underline;">WhatsApp Cake Desk: +91 73387 77927 ${hbIcon("arrowRight")}</a>
            </div>
            ${filtered.length
              ? `<ul class="yh-sig-ledger">
                  ${filtered.map((cake) => `
                    <li class="yh-sig-row" tabindex="0" role="button" data-sig-id="${escapeHtml(cake.id)}">
                      <img src="${escapeHtml(cake.image)}" alt="${escapeHtml(cake.name)}" class="yh-sig-thumb" loading="lazy" decoding="async" />
                      <div class="yh-sig-row-info">
                        <span class="yh-sig-row-name">${escapeHtml(cake.name)}</span>
                        <span class="yh-sig-row-desc">${escapeHtml(cake.desc)}</span>
                      </div>
                      <span class="yh-sig-row-price">₹${Number(cake.pricePerKg).toLocaleString("en-IN")} <span class="yh-sig-chevron" aria-hidden="true">›</span></span>
                    </li>`).join("")}
                </ul>`
              : `<p style="padding:18px 0; color:#655157; font-size:0.9rem;">No signature cakes matched "${escapeHtml(q)}".</p>`}
          </div>
        </div>`;
      return filtered.length;
    };

    sigMenuMount.addEventListener("click", (e) => {
      const tab = e.target.closest("[data-sig-tab]");
      if (tab) {
        activeSigTab = tab.dataset.sigTab;
        const searchInput = document.getElementById("collection-search-input");
        if (searchInput && searchInput.value) {
          searchInput.value = "";
          if (typeof applyCollectionFilters === "function") {
            applyCollectionFilters();
            return;
          }
        }
        renderSignatureCakeDirectory("");
        return;
      }
      const row = e.target.closest("[data-sig-id]");
      if (row) {
        const cake = sigCakes.find((c) => c.id === row.dataset.sigId);
        if (cake) openSignatureCakeModal(cake);
      }
    });

    sigMenuMount.addEventListener("keydown", (e) => {
      if (e.key !== "Enter" && e.key !== " ") return;
      const row = e.target.closest("[data-sig-id]");
      if (!row) return;
      e.preventDefault();
      const cake = sigCakes.find((c) => c.id === row.dataset.sigId);
      if (cake) openSignatureCakeModal(cake);
    });

    renderSignatureCakeDirectory("");
  }

  // ==========================================================================
  // 6. Collection Page Search, Category Filters & Dual (+ Bag / Order Now) Actions
  // ==========================================================================
  const menuFilterBar = document.getElementById("menu-filter-bar");
  const productCards = document.querySelectorAll(".product-card");
  const collectionSearchInput = document.getElementById("collection-search-input");
  const btnClearSearch = document.getElementById("btn-clear-search");
  const searchCounterChip = document.getElementById("search-counter-chip");
  const activeFilterIndicator = document.getElementById("active-filter-indicator");
  const searchEmptyState = document.getElementById("search-empty-state");
  const btnResetFilters = document.getElementById("btn-reset-filters");

  let activeCategory = "all";

  function applyCollectionFilters() {
    if (!productCards.length) return;
    const query = collectionSearchInput ? collectionSearchInput.value.trim().toLowerCase() : "";
    let visibleCount = 0;

    if (btnClearSearch) {
      btnClearSearch.classList.toggle("is-hidden", !query);
      btnClearSearch.style.display = query ? "inline-flex" : "none";
    }

    const sigSection = document.getElementById("signature-cakes");
    const xmasSection = document.getElementById("christmas-corporate");
    const flashSectionWrap = flashMount ? flashMount.closest("section") : null;
    const totalSigCatalog = (typeof HUCKLEBERRY_DATA !== "undefined" && Array.isArray(HUCKLEBERRY_DATA.signatureCakeCollection))
      ? HUCKLEBERRY_DATA.signatureCakeCollection.length
      : 38;
    const sigMatches = typeof renderSignatureCakeDirectory === "function" ? renderSignatureCakeDirectory(query) : 0;

    if (flashSectionWrap) {
      const showFlash = !query && (activeCategory === "all" || activeCategory === "flash");
      flashSectionWrap.style.display = showFlash ? "block" : "none";
    }
    if (sigSection) {
      sigSection.style.display = query
        ? (sigMatches > 0 ? "block" : "none")
        : (activeCategory === "all" || activeCategory === "signature" ? "block" : "none");
    }
    if (xmasSection) {
      xmasSection.style.display = (activeCategory === "all" || activeCategory === "festive") && !query ? "block" : "none";
    }

    if (activeCategory === "signature") {
      productCards.forEach((c) => c.classList.add("is-filtered-out"));
      const promoCard = document.querySelector(".everyday-promo-card");
      if (promoCard) promoCard.style.display = "none";
      const festivePromoCard = document.querySelector(".festive-promo-card");
      if (festivePromoCard) festivePromoCard.style.display = "none";
      if (searchEmptyState) {
        const showEmpty = Boolean(query && sigMatches === 0);
        searchEmptyState.classList.toggle("is-hidden", !showEmpty);
        searchEmptyState.style.display = showEmpty ? "flex" : "none";
      }
      if (searchCounterChip) searchCounterChip.textContent = query ? `Showing ${sigMatches} Signature Cake${sigMatches === 1 ? "" : "s"}` : `Signature Cake Collection (${totalSigCatalog} Flavours)`;
      if (!query) sigSection?.scrollIntoView({ behavior: "smooth", block: "nearest" });
      return;
    }

    if (activeCategory === "flash") {
      productCards.forEach((c) => c.classList.add("is-filtered-out"));
      const promoCard = document.querySelector(".everyday-promo-card");
      if (promoCard) promoCard.style.display = "none";
      const festivePromoCard = document.querySelector(".festive-promo-card");
      if (festivePromoCard) festivePromoCard.style.display = "none";
      if (searchEmptyState) {
        searchEmptyState.classList.add("is-hidden");
        searchEmptyState.style.display = "none";
      }
      if (searchCounterChip) searchCounterChip.textContent = "7:00 PM Surplus Rescue Slot";
      flashMount?.scrollIntoView({ behavior: "smooth", block: "nearest" });
      return;
    }

    productCards.forEach((card) => {
      const category = card.dataset.category || "";
      const title = (card.dataset.title || "").toLowerCase();
      const keywords = (card.dataset.keywords || "").toLowerCase();
      const text = card.textContent.toLowerCase();
      const matchesCategory = activeCategory === "all" || category === activeCategory;
      const matchesQuery = !query || title.includes(query) || keywords.includes(query) || text.includes(query);

      if (matchesCategory && matchesQuery) {
        card.classList.remove("is-filtered-out");
        visibleCount++;
      } else {
        card.classList.add("is-filtered-out");
      }
    });

    if (searchCounterChip) {
      const sigContribution = query ? sigMatches : (activeCategory === "all" ? totalSigCatalog : 0);
      const totalShown = visibleCount + sigContribution;
      searchCounterChip.textContent = `Showing ${totalShown} Creation${totalShown === 1 ? "" : "s"}`;
    }
    const promoCard = document.querySelector(".everyday-promo-card");
    if (promoCard) promoCard.style.display = (activeCategory === "all" || activeCategory === "everyday") && !query ? "flex" : "none";
    const festivePromoCard = document.querySelector(".festive-promo-card");
    if (festivePromoCard) festivePromoCard.style.display = (activeCategory === "all" || activeCategory === "festive") && !query ? "flex" : "none";
    if (searchEmptyState) {
      const showEmpty = visibleCount === 0 && (query ? sigMatches === 0 : true);
      searchEmptyState.classList.toggle("is-hidden", !showEmpty);
      searchEmptyState.style.display = showEmpty ? "flex" : "none";
    }
  }

  if (menuFilterBar && productCards.length > 0) {
    applyCollectionFilters();
    menuFilterBar.querySelectorAll(".filter-pill").forEach((pill) => {
      if (pill.classList.contains("btn-open-trial-checkout")) return;
      pill.addEventListener("click", () => {
        menuFilterBar.querySelectorAll(".filter-pill").forEach((p) => p.classList.remove("active"));
        pill.classList.add("active");
        activeCategory = pill.dataset.filter || "all";
        if (activeFilterIndicator) activeFilterIndicator.textContent = `Category: ${pill.textContent.trim().replace(/\s*\(\d+\)/, "")}`;
        applyCollectionFilters();
        if (window.HuckleberryCloud) window.HuckleberryCloud.trackPixelEvent("ViewContent", { content_category: activeCategory });
      });
    });

    const initialCategory = urlParams.get("tab") || urlParams.get("category") || urlParams.get("filter");
    if (initialCategory) {
      const targetPill = menuFilterBar.querySelector(`.filter-pill[data-filter="${initialCategory}"]`);
      if (targetPill) targetPill.click();
    }
  }

  collectionSearchInput?.addEventListener("input", applyCollectionFilters);
  btnClearSearch?.addEventListener("click", () => {
    if (collectionSearchInput) { collectionSearchInput.value = ""; applyCollectionFilters(); collectionSearchInput.focus(); }
  });
  btnResetFilters?.addEventListener("click", () => {
    if (collectionSearchInput) collectionSearchInput.value = "";
    activeCategory = "all";
    menuFilterBar?.querySelectorAll(".filter-pill").forEach((p) => p.classList.toggle("active", p.dataset.filter === "all"));
    if (activeFilterIndicator) activeFilterIndicator.textContent = "Category: All Menu Items";
    applyCollectionFilters();
  });

  productCards.forEach((card) => {
    const category = card.dataset.category || "";
    const cardImg = card.querySelector(".product-card-img");
    const imgSrc = cardImg?.querySelector("img")?.getAttribute("src") || cardImg?.dataset.img || "";
    const footer = card.querySelector(".product-card-footer");
    const actionLink = footer?.querySelector("a.btn, a[href]");
    const customLink = footer?.querySelector("a[href*='atelier.html'], a[href*='custom-cakes.html']");

    if ((category === "everyday" || category === "festive" || category === "tarts" || category === "miniature" || category === "bento") && footer) {
      const title = card.dataset.title || cardImg?.dataset.title || card.querySelector(".product-card-title")?.textContent?.trim() || "Bakery Treat";
      const rawPrice = (cardImg?.dataset.price || card.querySelector(".product-price")?.textContent || "0").replace(/[^\d]/g, "");
      const priceNum = Number(rawPrice) || 0;
      const weight = cardImg?.dataset.weight || "";
      const quote = cardImg?.dataset.quote || "";

      if (priceNum > 0) {
        let variants = null;
        if (title.toLowerCase().includes("plum cake")) {
          variants = [
            { label: "500g Vintage Matte Gold Tin", price: 650 },
            { label: "1 kg Grand Vintage Gold Tin", price: 1200 }
          ];
        }

        const thumb = resolveProductImage(title, imgSrc);
        let selectedVariantIdx = 0;

        const launchSingleCheckout = (e) => {
          e.preventDefault();
          const reorderedVariants = variants
            ? [variants[selectedVariantIdx], ...variants.filter((_, i) => i !== selectedVariantIdx)]
            : null;
          launchFullPageCheckout({
            orderType: category === "festive" ? "festive" : "everyday",
            title,
            subtitle: `${weight ? weight + " · " : ""}${quote || "100% Pure Veg Eggless"}`,
            price: variants ? Number(variants[selectedVariantIdx].price) : priceNum,
            image: thumb,
            variants: reorderedVariants
          });
        };

        const targetBtn = actionLink;
        if (targetBtn && !footer.querySelector(".card-action-group")) {
          if (variants && variants.length > 1) {
            const cardBody = card.querySelector(".product-card-body");
            if (cardBody && !cardBody.querySelector(".variant-pill-row")) {
              const varRow = document.createElement("div");
              varRow.className = "variant-pill-row";
              varRow.style.cssText = "display:flex; gap:6px; flex-wrap:wrap; margin:6px 0 8px;";
              varRow.innerHTML = variants
                .map((v, vi) => {
                  const shortLbl = v.label.split(" ")[0] === "1" ? "1 kg" : v.label.split(" ")[0];
                  return `<button type="button" class="variant-pill-btn${vi === 0 ? " is-active" : ""}" data-v-idx="${vi}" style="font-size:0.74rem; font-weight:700; padding:4px 9px; border-radius:999px; border:1px solid var(--color-border-gold); background:${vi === 0 ? "var(--color-plum-royal)" : "#FFF"}; color:${vi === 0 ? "#FFF" : "var(--color-plum-royal)"}; cursor:pointer;">${escapeHtml(shortLbl)} · ₹${Number(v.price).toLocaleString("en-IN")}</button>`;
                })
                .join("");
              cardBody.insertBefore(varRow, footer);
              varRow.addEventListener("click", (ev) => {
                const vBtn = ev.target.closest(".variant-pill-btn");
                if (!vBtn) return;
                ev.stopPropagation();
                selectedVariantIdx = Number(vBtn.dataset.vIdx || 0);
                varRow.querySelectorAll(".variant-pill-btn").forEach((b, bi) => {
                  const active = bi === selectedVariantIdx;
                  b.classList.toggle("is-active", active);
                  b.style.background = active ? "var(--color-plum-royal)" : "#FFF";
                  b.style.color = active ? "#FFF" : "var(--color-plum-royal)";
                });
                const priceEl = footer.querySelector(".product-price");
                if (priceEl) priceEl.textContent = `₹${Number(variants[selectedVariantIdx].price).toLocaleString("en-IN")}`;
              });
            }
          }

          const group = document.createElement("div");
          group.className = "card-action-group";

          const addBtn = document.createElement("button");
          addBtn.type = "button";
          addBtn.className = "btn-add-bag";
          addBtn.textContent = "+ Bag";
          addBtn.setAttribute("aria-label", `Add ${title} to Order Bag`);
          addBtn.addEventListener("click", (ev) => {
            ev.stopPropagation();
            const activeVar = variants ? variants[selectedVariantIdx] || variants[0] : null;
            const bagTitle = activeVar ? `${title} (${activeVar.label})` : title;
            const bagPrice = activeVar ? Number(activeVar.price) : priceNum;
            addToBag({ title: bagTitle, price: bagPrice, qty: 1, image: thumb, orderType: category === "festive" ? "festive" : "everyday" }, addBtn);
          });
          group.appendChild(addBtn);

          targetBtn.innerHTML = `Order Now ${hbIcon("arrowRight")}`;
          targetBtn.className = "btn btn-sm btn-primary";
          targetBtn.removeAttribute("target");
          targetBtn.href = "checkout.html";
          targetBtn.addEventListener("click", (e) => {
            e.preventDefault();
            const reorderedVariants = variants
              ? [variants[selectedVariantIdx], ...variants.filter((_, i) => i !== selectedVariantIdx)]
              : null;
            launchFullPageCheckout({
              orderType: category === "festive" ? "festive" : "everyday",
              title,
              subtitle: `${weight ? weight + " · " : ""}${quote || "100% Pure Veg Eggless"}`,
              price: variants ? Number(variants[selectedVariantIdx].price) : priceNum,
              image: thumb,
              variants: reorderedVariants
            });
          });
          group.appendChild(targetBtn);
          footer.appendChild(group);
        }

        if (cardImg) {
          cardImg.style.cursor = "pointer";
          cardImg.addEventListener("click", launchSingleCheckout);
        }
      }
    } else if (customLink) {
      customLink.innerHTML = `Book Chef Call ${hbIcon("arrowRight")}`;
      customLink.href = "custom-cakes.html";
      if (cardImg) {
        cardImg.style.cursor = "pointer";
        cardImg.addEventListener("click", () => { window.location.href = "custom-cakes.html"; });
      }
    }
  });

  // ==========================================================================
  // 7. Full-Page Booking & Checkout Controller (checkout.html)
  // ==========================================================================
  const checkoutRoot = document.getElementById("yh-checkout-page-root");
  if (checkoutRoot) {
    const REGULAR_DELIVERY_SLOTS = [
      "11:00 AM to 1:00 PM",
      "1:00 PM to 4:00 PM",
      "4:00 PM to 6:00 PM",
      "6:00 PM to 8:30 PM"
    ];
    const FLASH_DELIVERY_SLOT = "8:00 PM to 9:00 PM Evening Saver";

    let draft = readStoredJson("yh_checkout_draft_v2", null, "yh_checkout_draft");

    if (!draft && orderBag.length > 0) {
      const hasFestive = orderBag.some((i) => i.orderType === "festive");
      draft = { isBagMode: true, orderType: hasFestive ? "festive" : "everyday", couponCode: "" };
    }

    const loadingCard = document.getElementById("co-loading-card");
    const authGateCard = document.getElementById("co-auth-gate-card");
    const emptyCard = document.getElementById("co-empty-card");
    const mainShell = document.getElementById("co-main-shell");
    const stickyBar = document.getElementById("co-sticky-rate-bar");
    const successCard = document.getElementById("co-success-card");

    let proofDataUrl = null;
    let appliedCoupon = draft?.couponCode || "";
    let lastCheckoutUid = authState.user?.uid || null;
    let userPickedZone = false;

    function clearCheckoutPiiFields({ clearCoupon = true } = {}) {
      ["co-name", "co-phone", "co-email", "co-pincode", "co-address", "co-utr"].forEach((id) => {
        const el = document.getElementById(id);
        if (el) el.value = "";
      });
      userPickedZone = false;
      proofDataUrl = null;
      const proofFile = document.getElementById("co-proof-file");
      const previewBox = document.getElementById("co-proof-preview");
      if (proofFile) proofFile.value = "";
      if (previewBox) previewBox.style.display = "none";
      if (clearCoupon) {
        const canDefaultTrial =
          draft?.orderType === "trial" &&
          isCustomerSignedIn() &&
          !(authState.profile?.usedCoupons || []).includes("TASTE39");
        appliedCoupon = canDefaultTrial ? "TASTE39" : "";
        const cInput = document.getElementById("co-coupon-input");
        if (cInput) cInput.value = appliedCoupon;
      }
    }

    function saveCheckoutFormDraft() {
      const formState = {
        ownerUid: authState.user?.uid || "",
        name: document.getElementById("co-name")?.value || "",
        phone: document.getElementById("co-phone")?.value || "",
        pincode: document.getElementById("co-pincode")?.value || "",
        zone: document.getElementById("co-zone")?.value || "",
        address: document.getElementById("co-address")?.value || "",
        date: document.getElementById("co-date")?.value || "",
        slot: document.getElementById("co-slot")?.value || "",
        utr: document.getElementById("co-utr")?.value || "",
        coupon: appliedCoupon || ""
      };
      writeStoredJson("yh_checkout_form_v1", formState, STORAGE_TTL_24H);
    }

    function restoreCheckoutFormDraft() {
      const saved = readStoredJson("yh_checkout_form_v1", null);
      if (!saved || typeof saved !== "object") return;
      const activeUid = authState.user?.uid || "";
      // Prevent stale PII from a previous signed-in user bleeding into another account or guest session
      if (saved.ownerUid && activeUid && saved.ownerUid !== activeUid) {
        removeStoredKey("yh_checkout_form_v1");
        return;
      }
      if (saved.ownerUid && authState.resolved && !activeUid) {
        removeStoredKey("yh_checkout_form_v1");
        return;
      }
      const setIfEmpty = (id, val) => {
        const el = document.getElementById(id);
        if (el && !el.value && val) el.value = val;
      };
      setIfEmpty("co-name", saved.name);
      setIfEmpty("co-phone", saved.phone);
      setIfEmpty("co-pincode", saved.pincode);
      setIfEmpty("co-address", saved.address);
      setIfEmpty("co-utr", saved.utr);
      if (saved.date) {
        const dEl = document.getElementById("co-date");
        const minDate = getTodayDateString();
        if (dEl && saved.date >= minDate && draft?.orderType !== "flash") dEl.value = saved.date;
      }
      if (saved.slot && draft?.orderType !== "flash") {
        const sEl = document.getElementById("co-slot");
        if (sEl && Array.from(sEl.options).some((o) => o.value === saved.slot)) sEl.value = saved.slot;
      }
      if (saved.zone) {
        const zSel = document.getElementById("co-zone");
        if (zSel && Array.from(zSel.options).some((o) => o.value === saved.zone)) {
          zSel.value = saved.zone;
          userPickedZone = true;
        }
      }
      if (saved.coupon && !appliedCoupon) appliedCoupon = saved.coupon;
    }

    document.getElementById("co-btn-open-auth")?.addEventListener("click", () => {
      authState.pendingAction = null;
      openAccountModal("Sign in or create your verified Huckleberry account to complete checkout.");
    });
    document.getElementById("co-btn-inline-auth")?.addEventListener("click", () => {
      authState.pendingAction = null;
      openAccountModal("Sign in or create your verified Huckleberry account to unlock coupons and lock your baking slot.");
    });

    function getActiveItems() {
      if (!draft) return [];
      if (draft.isBagMode) return orderBag;
      let p = Number(draft.price || 0);
      let label = draft.title;
      if (draft.variants && draft.variants.length) {
        const sel = document.getElementById("co-variant-select");
        const chosen = draft.variants[sel?.selectedIndex || 0] || draft.variants[0];
        p = Number(chosen.price);
        label = `${draft.title} (${chosen.label})`;
      }
      return [{
        title: label,
        price: p,
        qty: Math.max(1, Number(draft.qty || 1)),
        image: resolveProductImage(draft.title, draft.image),
        orderType: draft.orderType
      }];
    }

    function populateZoneSelector() {
      const zSel = document.getElementById("co-zone");
      const flashNote = document.getElementById("co-flash-delivery-note");
      if (!zSel || typeof HUCKLEBERRY_DATA === "undefined") return;
      const prevVal = zSel.value;
      const isFlash = draft?.orderType === "flash";
      const zones = isFlash
        ? HUCKLEBERRY_DATA.deliveryZones.filter((z) => Number(z.fee || 0) > 0)
        : HUCKLEBERRY_DATA.deliveryZones;
      zSel.innerHTML = zones
        .map((z) => {
          const val = Number(z.fee || 0) === 0 ? "PICKUP" : String(z.pin);
          return `<option value="${escapeHtml(val)}" data-pin="${escapeHtml(z.pin)}" data-fee="${z.fee || 0}">${escapeHtml(z.zone)}${z.fee > 0 ? ` (+₹${z.fee})` : " (Free)"}</option>`;
        })
        .join("");
      if (prevVal && Array.from(zSel.options).some((o) => o.value === prevVal)) {
        zSel.value = prevVal;
      }
      if (flashNote) {
        flashNote.classList.toggle("is-hidden", !isFlash);
        flashNote.style.display = isFlash ? "block" : "none";
      }
    }

    function configureScheduleControls() {
      const dEl = document.getElementById("co-date");
      const sEl = document.getElementById("co-slot");
      const flashDateNote = document.getElementById("co-flash-date-note");
      if (!dEl || !sEl || !draft) return;
      const today = getTodayDateString();
      const isFlash = draft.orderType === "flash";

      if (isFlash) {
        dEl.min = today;
        dEl.max = today;
        dEl.value = today;
        dEl.readOnly = true;
        dEl.disabled = true;
        sEl.innerHTML = `<option value="${escapeHtml(FLASH_DELIVERY_SLOT)}" selected>${escapeHtml(FLASH_DELIVERY_SLOT)}</option>`;
        sEl.value = FLASH_DELIVERY_SLOT;
        sEl.disabled = true;
      } else {
        dEl.disabled = false;
        dEl.readOnly = false;
        dEl.min = today;
        dEl.removeAttribute("max");
        if (!dEl.value || dEl.value < today) {
          dEl.value = getTomorrowDateString();
        }
        const prevSlot = sEl.value;
        sEl.disabled = false;
        sEl.innerHTML = REGULAR_DELIVERY_SLOTS
          .map((slot) => `<option value="${escapeHtml(slot)}">${escapeHtml(slot)}</option>`)
          .join("");
        sEl.value = REGULAR_DELIVERY_SLOTS.includes(prevSlot) ? prevSlot : "4:00 PM to 6:00 PM";
      }
      if (flashDateNote) {
        flashDateNote.classList.toggle("is-hidden", !isFlash);
        flashDateNote.style.display = isFlash ? "block" : "none";
      }
    }

    function configureVariantsUI() {
      const varWrap = document.getElementById("co-variant-wrap");
      const varSel = document.getElementById("co-variant-select");
      if (!varWrap || !varSel) return;
      if (draft && !draft.isBagMode && draft.variants && draft.variants.length) {
        varWrap.classList.remove("is-hidden");
        varWrap.style.display = "block";
        varSel.innerHTML = draft.variants
          .map((v) => `<option value="${escapeHtml(v.label)}">${escapeHtml(v.label)} · ₹${Number(v.price).toLocaleString("en-IN")}</option>`)
          .join("");
        if (!varSel.dataset.hbBound) {
          varSel.dataset.hbBound = "1";
          varSel.addEventListener("change", refreshCheckoutUI);
        }
      } else {
        varWrap.classList.add("is-hidden");
        varWrap.style.display = "none";
      }
    }

    function initDraftControls() {
      if (!draft) return;
      populateZoneSelector();
      configureScheduleControls();
      configureVariantsUI();
    }

    function syncZoneWithPincode(pin, forcePaid = false) {
      const zSel = document.getElementById("co-zone");
      const cleanPin = String(pin || "").replace(/\D/g, "").slice(0, 6);
      if (!zSel || cleanPin.length !== 6) return;
      // Preserve explicit Free Studio Pickup unless flash order or forced
      if (!forcePaid && draft?.orderType !== "flash" && zSel.value === "PICKUP") return;
      const evalRes = evaluateChennaiPincode(cleanPin);
      const targetZonePin = evalRes.ok && evalRes.zonePin ? evalRes.zonePin : "600096";
      const match = Array.from(zSel.options).find((o) => o.value === targetZonePin);
      if (match) {
        zSel.value = match.value;
      } else {
        const standard = Array.from(zSel.options).find((o) => Number(o.dataset.fee || 0) > 0);
        if (standard) zSel.value = standard.value;
      }
    }

    function syncPickupAddressUI() {
      const zSel = document.getElementById("co-zone");
      const isPickup = draft?.orderType !== "flash" && zSel?.value === "PICKUP";
      const addrLabel = document.getElementById("co-address-label");
      const addrEl = document.getElementById("co-address");
      const pickupNote = document.getElementById("co-pickup-address-note");
      const pinLabel = document.getElementById("co-pincode-label");
      const pinEl = document.getElementById("co-pincode");
      const dateLabel = document.getElementById("co-date-label");

      if (addrLabel) addrLabel.textContent = isPickup ? "Pickup Note (Optional)" : "Full Delivery Address & Landmark *";
      if (addrEl) {
        addrEl.required = !isPickup;
        addrEl.placeholder = isPickup
          ? "Optional pickup note (e.g. arriving by car, name of person collecting)"
          : "Door No., Building, Street, Area, Landmark";
      }
      if (pickupNote) {
        pickupNote.classList.toggle("is-hidden", !isPickup);
        pickupNote.style.display = isPickup ? "block" : "none";
      }
      if (pinLabel) pinLabel.textContent = isPickup ? "Chennai PIN (Optional)" : "Chennai PIN *";
      if (pinEl) pinEl.required = !isPickup;
      if (dateLabel) dateLabel.textContent = isPickup ? "Pickup Date *" : "Delivery Date *";
    }

    function prefillFromProfile(forceOverwrite = false) {
      const p = authState.profile;
      if (!p) return;
      const nameEl = document.getElementById("co-name");
      const phoneEl = document.getElementById("co-phone");
      const emailEl = document.getElementById("co-email");
      const pinEl = document.getElementById("co-pincode");
      const addrEl = document.getElementById("co-address");
      if (nameEl && (forceOverwrite || !nameEl.value)) nameEl.value = p.fullName || "";
      if (phoneEl && (forceOverwrite || !phoneEl.value)) phoneEl.value = p.phone || "";
      if (emailEl) emailEl.value = p.email || "";
      if (pinEl && (forceOverwrite || !pinEl.value)) {
        pinEl.value = p.pincode || savedCustomerPincode || "";
        if (pinEl.value) syncZoneWithPincode(pinEl.value, !userPickedZone);
      }
      if (addrEl && (forceOverwrite || !addrEl.value)) addrEl.value = p.address || "";
    }

    function renderCouponWalletChips() {
      const box = document.getElementById("co-coupon-chips");
      if (!box || !draft) return;
      const used = authState.profile?.usedCoupons || [];
      const isFlash = draft.orderType === "flash";
      const candidates = isFlash
        ? [{ code: "FIRSTTRY", label: "FIRSTTRY · Surplus Rescue Saver" }]
        : [
            { code: "TASTE39", label: "TASTE39 · ₹39 Off" },
            { code: "DROPATDOOR", label: "DROPATDOOR · Free Delivery" }
          ];

      box.innerHTML = candidates.map((c) => {
        const isUsed = used.includes(c.code);
        const isActive = appliedCoupon.toUpperCase() === c.code;
        return `<button type="button" class="coupon-chip-btn ${isActive ? "is-active" : ""}" data-coupon="${c.code}" ${isUsed ? "disabled" : ""}>${c.label}${isUsed ? " (Used)" : ""}</button>`;
      }).join("");
    }

    function refreshCheckoutUI() {
      // Never overwrite the confirmed Order Success screen if auth/profile events fire afterwards
      if (successCard && successCard.style.display === "block") return;

      if (!draft || (draft.isBagMode && !orderBag.length)) {
        if (loadingCard) { loadingCard.classList.add("is-hidden"); loadingCard.style.display = "none"; }
        stickyBar.classList.add("is-hidden"); stickyBar.style.display = "none";
        authGateCard.classList.add("is-hidden"); authGateCard.style.display = "none";
        mainShell.classList.add("is-hidden"); mainShell.style.display = "none";
        emptyCard.classList.remove("is-hidden"); emptyCard.style.display = "block";
        return;
      }

      if (!authState.resolved && !isCustomerSignedIn()) {
        if (loadingCard) { loadingCard.classList.remove("is-hidden"); loadingCard.style.display = "block"; }
        stickyBar.classList.add("is-hidden"); stickyBar.style.display = "none";
        authGateCard.classList.add("is-hidden"); authGateCard.style.display = "none";
        emptyCard.classList.add("is-hidden"); emptyCard.style.display = "none";
        mainShell.classList.add("is-hidden"); mainShell.style.display = "none";
        return;
      }

      if (loadingCard) { loadingCard.classList.add("is-hidden"); loadingCard.style.display = "none"; }
      authGateCard.classList.add("is-hidden"); authGateCard.style.display = "none";
      emptyCard.classList.add("is-hidden"); emptyCard.style.display = "none";
      mainShell.classList.remove("is-hidden"); mainShell.style.display = "grid";
      stickyBar.classList.remove("is-hidden"); stickyBar.style.display = "block";

      const inlineAuthBar = document.getElementById("co-guest-inline-bar");
      const inlineAuthBtn = document.getElementById("co-btn-inline-auth");
      if (inlineAuthBar) {
        if (!isCustomerSignedIn()) {
          inlineAuthBar.classList.remove("is-hidden");
          inlineAuthBar.style.display = "flex";
          if (inlineAuthBtn) {
            inlineAuthBtn.innerHTML = authState.user && !authState.profile
              ? `Complete Delivery Profile ${hbIcon("arrowRight")}`
              : `Sign In / Verify Email ${hbIcon("arrowRight")}`;
          }
        } else {
          inlineAuthBar.classList.add("is-hidden");
          inlineAuthBar.style.display = "none";
        }
      }

      syncPickupAddressUI();

      const zSel = document.getElementById("co-zone");
      const rawFee = Number(zSel?.selectedOptions?.[0]?.dataset?.fee || 0);
      const calc = PricingEngine.compute({
        items: getActiveItems(),
        orderType: draft.orderType,
        deliveryFee: rawFee,
        couponCode: appliedCoupon,
        isLoggedIn: isCustomerSignedIn(),
        usedCoupons: authState.profile?.usedCoupons || []
      });

      // Update Persistent Sticky Banner & Inline Badges
      document.getElementById("co-sticky-mode-label").textContent =
        draft.orderType === "flash" ? "7:00 PM Fresh Bakes · Delivery Required"
          : draft.orderType === "trial" ? "Try a ₹39 Box · TASTE39 Credit"
            : "Official Direct UPI Checkout";
      document.getElementById("co-sticky-breakdown").textContent =
        `Items ₹${calc.subtotal.toLocaleString("en-IN")}${calc.discount > 0 ? ` · Coupon -₹${calc.discount}` : ""} · Delivery ${calc.netDelivery > 0 ? `₹${calc.netDelivery}` : "₹0"}`;
      document.getElementById("co-sticky-total").textContent = `₹${calc.payableNow.toLocaleString("en-IN")}`;
      document.querySelectorAll(".co-live-total-inline").forEach((el) => {
        el.textContent = `₹${calc.payableNow.toLocaleString("en-IN")}`;
      });

      // Render Product Thumbnails & Line Details in Final Review Panel
      const reviewWrap = document.getElementById("co-review-items");
      reviewWrap.innerHTML = calc.items.map((it, idx) => `
        <div class="review-item-row">
          <img src="${escapeHtml(it.image)}" alt="${escapeHtml(it.title)}" class="review-item-thumb" />
          <div style="flex:1; min-width:0;">
            <div style="font-size:0.86rem; font-weight:700; color:var(--color-plum-royal); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${escapeHtml(it.title)}</div>
            <div style="font-size:0.78rem; color:var(--color-text-muted);">₹${it.price.toLocaleString("en-IN")} × ${it.qty} = <strong>₹${(it.price * it.qty).toLocaleString("en-IN")}</strong></div>
          </div>
          ${draft.orderType !== "trial" ? `
            <div style="display:flex; align-items:center; gap:4px;">
              <button type="button" data-co-qty="dec" data-idx="${idx}" aria-label="Decrease quantity of ${escapeHtml(it.title)}" style="width:26px; height:26px; border-radius:6px; border:1px solid #D5C9BF; background:#FFF; font-weight:700; cursor:pointer;">−</button>
              <span style="min-width:18px; text-align:center; font-size:0.82rem; font-weight:700;">${it.qty}</span>
              <button type="button" data-co-qty="inc" data-idx="${idx}" aria-label="Increase quantity of ${escapeHtml(it.title)}" style="width:26px; height:26px; border-radius:6px; border:1px solid #D5C9BF; background:#FFF; font-weight:700; cursor:pointer;">+</button>
              ${draft.isBagMode ? `<button type="button" data-co-qty="remove" data-idx="${idx}" aria-label="Remove ${escapeHtml(it.title)} from bag" title="Remove item" style="width:26px; height:26px; border-radius:6px; border:1px solid #FECACA; background:#FEF2F2; color:#B91C1C; font-weight:700; cursor:pointer; margin-left:2px;">&times;</button>` : ""}
            </div>` : `<span style="font-size:0.74rem; font-weight:700; color:var(--color-gold-deep);">Limit 1</span>`}
        </div>`).join("");

      // Update Price Breakdown Card
      document.getElementById("co-sum-subtotal").textContent = `₹${calc.subtotal.toLocaleString("en-IN")}`;
      const discRow = document.getElementById("co-sum-discount-row");
      const discValEl = document.getElementById("co-sum-discount");
      if (calc.discount > 0) {
        discRow.classList.remove("is-hidden");
        discRow.style.display = "flex";
        document.getElementById("co-sum-discount-label").textContent = `Coupon (${calc.coupon.code})`;
        discValEl.textContent = `-₹${calc.discount.toLocaleString("en-IN")}`;
      } else {
        discRow.classList.add("is-hidden");
        discRow.style.display = "none";
        discValEl.textContent = "-₹0";
      }
      document.getElementById("co-sum-delivery").textContent =
        calc.deliveryDiscount > 0 ? "₹0 (Free via DROPATDOOR)" : (calc.netDelivery > 0 ? `₹${calc.netDelivery}` : "₹0 (Pickup)");
      document.getElementById("co-sum-grand-total").textContent = `₹${calc.payableNow.toLocaleString("en-IN")}`;
      document.getElementById("co-submit-price-tag").textContent = `₹${calc.payableNow.toLocaleString("en-IN")}`;

      // Update UPI QR & Deep-Link
      const upi = getUpiInfo();
      document.getElementById("co-qr-img").src = upi.qrUrl;
      document.getElementById("co-payee-name").textContent = `Your Huckleberry (${upi.payee})`;
      document.getElementById("co-upi-id").textContent = upi.upiId;
      const coCopyBtn = document.querySelector(".btn-copy-upi");
      if (coCopyBtn) coCopyBtn.dataset.upi = upi.upiId;
      document.getElementById("co-upi-payable-label").textContent = `Pay ₹${calc.payableNow.toLocaleString("en-IN")} via UPI`;
      document.getElementById("co-upi-breakdown").textContent =
        `Grand Total: ₹${calc.payableNow.toLocaleString("en-IN")} (Matches Review Panel 100%)`;
      const deepLink = `upi://pay?pa=${encodeURIComponent(upi.upiId)}&pn=${encodeURIComponent(upi.payee)}&am=${calc.payableNow}&cu=INR&tn=${encodeURIComponent("Your Huckleberry Order")}`;
      document.getElementById("co-upi-deeplink").href = deepLink;
      document.getElementById("co-upi-deeplink").innerHTML = `<span>Open GPay / PhonePe / Paytm to Pay ₹${calc.payableNow.toLocaleString("en-IN")}</span>`;

      // Coupon Banner Status (always allow Remove when any coupon string is active, and never overwrite active typing)
      const cInput = document.getElementById("co-coupon-input");
      const cMsg = document.getElementById("co-coupon-msg");
      const clearBtn = document.getElementById("co-btn-clear-coupon");
      if (cInput && document.activeElement !== cInput) {
        cInput.value = appliedCoupon;
      }
      const hasAppliedCoupon = Boolean(appliedCoupon);
      clearBtn.classList.toggle("is-hidden", !hasAppliedCoupon);
      clearBtn.style.display = hasAppliedCoupon ? "inline-flex" : "none";
      if (hasAppliedCoupon) {
        cMsg.classList.remove("is-hidden");
        cMsg.style.display = "block";
        cMsg.style.color = calc.coupon.valid ? "var(--color-veg-green)" : "var(--color-error)";
        cMsg.textContent = calc.coupon.msg;
      } else {
        cMsg.classList.add("is-hidden");
        cMsg.style.display = "none";
      }
      renderCouponWalletChips();
    }

    if (draft) {
      initDraftControls();
      restoreCheckoutFormDraft();
    }

    ["co-name", "co-phone", "co-address", "co-date", "co-slot", "co-utr"].forEach((fid) => {
      document.getElementById(fid)?.addEventListener("input", saveCheckoutFormDraft);
      document.getElementById(fid)?.addEventListener("change", saveCheckoutFormDraft);
    });

    document.getElementById("co-zone")?.addEventListener("change", (e) => {
      userPickedZone = true;
      // Release DROPATDOOR cleanly if buyer switches to Free Studio Pickup so they never hit a coupon deadlock
      if (e.target.value === "PICKUP" && appliedCoupon.toUpperCase() === "DROPATDOOR") {
        appliedCoupon = "";
        const cInput = document.getElementById("co-coupon-input");
        if (cInput) cInput.value = "";
        showToast("Studio Pickup is already free, so DROPATDOOR was cleared for a future delivery.");
      }
      // Never overwrite the customer's actual delivery pincode when switching zones
      saveCheckoutFormDraft();
      refreshCheckoutUI();
    });

    document.getElementById("co-pincode")?.addEventListener("input", (e) => {
      const pin = e.target.value.replace(/\D/g, "").slice(0, 6);
      if (pin.length === 6) {
        syncZoneWithPincode(pin, true);
        refreshCheckoutUI();
      }
      saveCheckoutFormDraft();
    });

    document.getElementById("co-review-items")?.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-co-qty]");
      if (!btn || !draft) return;
      const idx = Number(btn.dataset.idx);
      const dir = btn.dataset.coQty;
      const maxQ = draft.maxQty || 50;
      if (draft.isBagMode) {
        if (!orderBag[idx]) return;
        if (dir === "remove") {
          const removed = orderBag.splice(idx, 1)[0];
          if (removed) showToast(`Removed ${removed.title}`);
        } else if (dir === "inc") {
          orderBag[idx].qty = Math.min(maxQ, orderBag[idx].qty + 1);
        } else if (dir === "dec") {
          orderBag[idx].qty = Math.max(1, orderBag[idx].qty - 1);
        }
        saveBag();
      } else {
        if (dir === "inc") draft.qty = Math.min(maxQ, Number(draft.qty || 1) + 1);
        if (dir === "dec") draft.qty = Math.max(1, Number(draft.qty || 1) - 1);
        writeStoredJson("yh_checkout_draft_v2", draft, STORAGE_TTL_24H);
      }
      refreshCheckoutUI();
    });

    document.getElementById("co-coupon-input")?.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        document.getElementById("co-btn-apply-coupon")?.click();
      }
    });

    document.getElementById("co-btn-apply-coupon")?.addEventListener("click", () => {
      const code = document.getElementById("co-coupon-input").value.trim().toUpperCase();
      if (code && !isCustomerSignedIn()) {
        requireAccountThen("Sign in or verify your email to apply one-time coupons (TASTE39, DROPATDOOR, FIRSTTRY).", () => {
          appliedCoupon = code;
          saveCheckoutFormDraft();
          refreshCheckoutUI();
        });
        return;
      }
      appliedCoupon = code;
      saveCheckoutFormDraft();
      refreshCheckoutUI();
    });
    document.getElementById("co-btn-clear-coupon")?.addEventListener("click", () => {
      appliedCoupon = "";
      const cInput = document.getElementById("co-coupon-input");
      if (cInput) cInput.value = "";
      saveCheckoutFormDraft();
      refreshCheckoutUI();
    });
    document.getElementById("co-coupon-chips")?.addEventListener("click", (e) => {
      const chip = e.target.closest("[data-coupon]");
      if (!chip || chip.disabled) return;
      const code = chip.dataset.coupon;
      if (!isCustomerSignedIn()) {
        requireAccountThen(`Sign in or verify your email to claim coupon ${code}.`, () => {
          appliedCoupon = code;
          saveCheckoutFormDraft();
          refreshCheckoutUI();
        });
        return;
      }
      appliedCoupon = code;
      saveCheckoutFormDraft();
      refreshCheckoutUI();
    });

    document.getElementById("co-proof-file")?.addEventListener("change", async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const previewBox = document.getElementById("co-proof-preview");
      const previewImg = document.getElementById("co-proof-img");
      const statusTxt = document.getElementById("co-proof-status");
      const errBox = document.getElementById("co-error-box");
      errBox.style.display = "none";
      previewBox.style.display = "flex";
      statusTxt.textContent = "Preparing screenshot...";
      try {
        const cloud = getCloud();
        proofDataUrl = cloud
          ? await cloud.compressImageToDataUrl(file, 960, 0.72)
          : await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(file); });
        previewImg.src = proofDataUrl;
        statusTxt.textContent = `Payment Screenshot Ready (${Math.round(proofDataUrl.length / 1024)} KB)`;
        showToast("Payment screenshot attached", "upload");
      } catch (err) {
        proofDataUrl = null;
        previewBox.style.display = "none";
        errBox.textContent = "" + (err.message || "Could not process image.");
        errBox.style.display = "block";
      }
    });

    document.getElementById("co-btn-submit")?.addEventListener("click", async () => {
      const errBox = document.getElementById("co-error-box");
      const btn = document.getElementById("co-btn-submit");
      errBox.classList.add("is-hidden");
      errBox.style.display = "none";
      const showCoErr = (msg) => {
        errBox.textContent = "" + msg;
        errBox.classList.remove("is-hidden");
        errBox.style.display = "block";
        errBox.scrollIntoView({ behavior: "smooth", block: "nearest" });
      };

      if (!isCustomerSignedIn()) return openAccountModal("Sign in to finish your order.");
      const name = document.getElementById("co-name").value.trim();
      const phone = document.getElementById("co-phone").value.trim();
      const email = document.getElementById("co-email").value.trim();
      const pincode = document.getElementById("co-pincode").value.trim();
      const address = document.getElementById("co-address").value.trim();
      const dateVal = document.getElementById("co-date").value;
      const slotVal = document.getElementById("co-slot").value;
      const utr = document.getElementById("co-utr").value.trim();
      const zSel = document.getElementById("co-zone");
      const isPickup = draft.orderType !== "flash" && zSel?.value === "PICKUP";
      const todayStr = getTodayDateString();

      if (!name) return showCoErr("Please enter your full name.");
      if (phone.replace(/\D/g, "").length < 10) return showCoErr("Please enter a valid 10-digit WhatsApp number.");
      if (!isPickup && (!/^\d{6}$/.test(pincode) || !pincode.startsWith("60"))) {
        return showCoErr("Delivery is inside Chennai (60xxxx pincodes).");
      }
      if (!isPickup && address.length < 3) {
        return showCoErr("Please enter your Chennai delivery address.");
      }
      if (draft.orderType === "flash") {
        if (dateVal !== todayStr) return showCoErr("Evening Saver orders are baked fresh for tonight only.");
        if (slotVal !== FLASH_DELIVERY_SLOT) return showCoErr("Evening Saver orders deliver in the 8:00 PM to 9:00 PM window.");
      } else {
        if (!dateVal || dateVal < todayStr) return showCoErr("Please select today or a future Chennai date.");
        if (!REGULAR_DELIVERY_SLOTS.includes(slotVal)) return showCoErr("Please choose a valid delivery or pickup time window.");
      }
      if (!proofDataUrl) return showCoErr("Please upload your UPI payment screenshot in Step 3 to lock your baking slot.");

      const effectivePincode = isPickup
        ? (/^\d{6}$/.test(pincode) && pincode.startsWith("60") ? pincode : "600006")
        : pincode;
      const effectiveAddress = isPickup
        ? (address
            ? `Free Studio Pickup (Nungambakkam 600006) | Note: ${address}`
            : "Free Studio Pickup: Shafee Mohammed Rd, Thousand Lights / Nungambakkam, Chennai 600006")
        : address;

      const rawFee = Number(zSel?.selectedOptions?.[0]?.dataset?.fee || 0);
      const calc = PricingEngine.compute({
        items: getActiveItems(),
        orderType: draft.orderType,
        deliveryFee: rawFee,
        couponCode: appliedCoupon,
        isLoggedIn: isCustomerSignedIn(),
        usedCoupons: authState.profile?.usedCoupons || []
      });

      if (appliedCoupon && !calc.coupon.valid) {
        return showCoErr(calc.coupon.msg);
      }

      btn.disabled = true;
      btn.innerHTML = `<span>Checking availability &amp; locking slot...</span>`;
      try {
        const cloud = getCloud();

        // Live 7:00–7:30 PM IST + real-time stock re-validation for flash surplus orders
        if (draft.orderType === "flash") {
          const clock = getIstClockState();
          if (!clock.isWindowOpen) {
            throw new Error("The 7:00 PM to 7:30 PM IST Surplus Rescue window is now closed. Please WhatsApp +91 85118 39668 if you already sent UPI.");
          }
          if (cloud && cloud.getLiveFlashAvailability) {
            const live = await cloud.getLiveFlashAvailability(draft.flashItemId);
            if (!live.windowActive) {
              throw new Error("Tonight's 7 PM Surplus Rescue window has been paused by the kitchen.");
            }
            if (draft.flashItemId && live.qtyRemaining < calc.totalQty) {
              throw new Error(
                live.qtyRemaining <= 0
                  ? "Sorry, this surplus treat just sold out! If you already paid via UPI, message +91 85118 39668 for an instant swap or refund."
                  : `Only ${live.qtyRemaining} box(es) remaining right now. Please reduce quantity to ${live.qtyRemaining}.`
              );
            }
          }
        }

        const token = cloud ? cloud.generateOrderToken() : fallbackToken();
        const orderPayload = {
          id: token,
          orderType: draft.orderType,
          customerName: name,
          customerEmail: email,
          customerPhone: phone,
          address: effectiveAddress,
          pincode: effectivePincode,
          items: calc.items.map((i) => ({ name: i.title, qty: i.qty, price: i.price, image: i.image })),
          itemSummary: calc.summaryText,
          subtotal: calc.subtotal,
          deliveryFee: calc.effectiveFee,
          discount: calc.discount,
          couponCode: calc.coupon.valid ? calc.coupon.code : "",
          total: calc.total,
          advanceAmount: calc.payableNow,
          paymentMethod: "upi_full",
          utr,
          deliveryDate: dateVal,
          deliverySlot: slotVal,
          inscription: "",
          isEggless: true,
          flashItemId: draft.flashItemId || "",
          flashQty: draft.orderType === "flash" ? calc.totalQty : 0
        };

        let cloudSaved = false;
        let emailSent = false;
        if (cloud) {
          const res = await cloud.submitOrder({ order: orderPayload, proofDataUrl });
          cloudSaved = res.cloudSaved;
          emailSent = Boolean(res.emailSent);
          if (orderPayload.couponCode && authState.profile) {
            authState.profile.usedCoupons = [...new Set([...(authState.profile.usedCoupons || []), orderPayload.couponCode])];
          }
        }

        if (draft.isBagMode) {
          orderBag = [];
          saveBag(false, true);
        }
        removeStoredKey("yh_checkout_draft_v2", "yh_checkout_draft");
        removeStoredKey("yh_checkout_form_v1");

        const waMsg = [
          `*CONFIRMED ORDER SLIP: YOUR HUCKLEBERRY*`,
          `Token: #${token}`,
          `Order: ${orderPayload.itemSummary}`,
          orderPayload.couponCode ? `Coupon: ${orderPayload.couponCode} (-₹${calc.discount})` : null,
          `Total Paid via UPI: ₹${calc.payableNow.toLocaleString("en-IN")}`,
          utr ? `UTR: ${utr}` : `Payment Screenshot: Uploaded on yourhuckleberry.in`,
          `Buyer: ${name}, ${phone}, ${email}`,
          isPickup ? `Pickup: ${effectiveAddress}` : `Delivery: ${effectiveAddress}, Chennai ${effectivePincode}`,
          `Date & Slot: ${dateVal} · ${slotVal}`,
          `Track Live: https://yourhuckleberry.in/pipeline.html?token=${token}`
        ].filter(Boolean).join("\n");

        stickyBar.classList.add("is-hidden"); stickyBar.style.display = "none";
        mainShell.classList.add("is-hidden"); mainShell.style.display = "none";
        successCard.classList.remove("is-hidden"); successCard.style.display = "block";
        document.getElementById("co-success-token").textContent = `#${token}`;
        document.getElementById("co-success-summary").textContent = `${orderPayload.itemSummary} · Paid ₹${calc.payableNow.toLocaleString("en-IN")}`;
        document.getElementById("co-success-subtitle").textContent = cloudSaved
          ? (emailSent
              ? `Your payment proof is live in Chef Ridha's Kitchen Command and an order confirmation from orders@yourhuckleberry.in has been sent to ${email}.`
              : `Your payment proof is live in Chef Ridha's Kitchen Command (#${token}). Tap WhatsApp below to also notify Chef Ridha directly.`)
          : "Tap WhatsApp below to send your order slip directly to Chef Ridha.";
        document.getElementById("co-success-wa").href = `https://wa.me/${getPrimaryWhatsAppNumber()}?text=${encodeURIComponent(waMsg)}`;
        document.getElementById("co-success-track").href = `pipeline.html?token=${encodeURIComponent(token)}`;
        showToast(`Order #${token} confirmed!`, "check");
      } catch (err) {
        showCoErr(err.message || "Could not submit order.");
      } finally {
        btn.disabled = false;
        btn.innerHTML = `<span>Go to Buy, Lock Slot <span id="co-submit-price-tag">₹${calc.payableNow.toLocaleString("en-IN")}</span> ${hbIcon("arrowRight")}</span>`;
      }
    });

    document.addEventListener("yh:auth-changed", (e) => {
      const newUid = authState.user?.uid || null;
      const isLogout = e?.detail?.reason === "logout" || (Boolean(lastCheckoutUid) && !newUid);
      const isAccountSwitch = Boolean(lastCheckoutUid && newUid && lastCheckoutUid !== newUid);
      const savedForm = readStoredJson("yh_checkout_form_v1", null);
      const staleFormOwner = Boolean(savedForm?.ownerUid && savedForm.ownerUid !== (newUid || ""));

      if (isLogout || isAccountSwitch || staleFormOwner) {
        removeStoredKey("yh_checkout_form_v1");
        clearCheckoutPiiFields({ clearCoupon: true });
        if (isLogout && draft && !draft.isBagMode) {
          draft = null;
        }
      }
      lastCheckoutUid = newUid;
      if (isCustomerSignedIn()) {
        prefillFromProfile(isAccountSwitch || staleFormOwner);
      }
      refreshCheckoutUI();
    });

    document.addEventListener("yh:profile-updated", () => {
      prefillFromProfile(true);
      refreshCheckoutUI();
    });

    document.addEventListener("yh:bag-synced", () => {
      if (successCard && successCard.style.display === "block") return;
      if (!draft && orderBag.length > 0) {
        const hasFestive = orderBag.some((i) => i.orderType === "festive");
        draft = { isBagMode: true, orderType: hasFestive ? "festive" : "everyday", couponCode: "" };
        initDraftControls();
        restoreCheckoutFormDraft();
        prefillFromProfile();
      } else if (draft && draft.isBagMode) {
        draft.orderType = orderBag.some((i) => i.orderType === "festive") ? "festive" : "everyday";
      }
      refreshCheckoutUI();
    });

    document.addEventListener("yh:draft-synced", () => {
      if (successCard && successCard.style.display === "block") return;
      draft = readStoredJson("yh_checkout_draft_v2", null, "yh_checkout_draft");
      if (!draft && orderBag.length > 0) {
        const hasFestive = orderBag.some((i) => i.orderType === "festive");
        draft = { isBagMode: true, orderType: hasFestive ? "festive" : "everyday", couponCode: "" };
      }
      if (draft) {
        if (draft.couponCode && !appliedCoupon) appliedCoupon = draft.couponCode;
        initDraftControls();
        restoreCheckoutFormDraft();
      }
      refreshCheckoutUI();
    });

    document.addEventListener("yh:checkout-form-synced", () => {
      if (successCard && successCard.style.display === "block") return;
      const saved = readStoredJson("yh_checkout_form_v1", null);
      if (!saved) {
        clearCheckoutPiiFields({ clearCoupon: true });
        refreshCheckoutUI();
      }
    });

    refreshCheckoutUI();
  }

  // ==========================================================================
  // 8. Real Custom & Wedding Cake Voice Consultation Form (custom-cakes.html)
  // ==========================================================================
  const consultForm = document.getElementById("form-consultation-quick");
  if (consultForm) {
    consultForm.removeAttribute("onsubmit");
    let consultPhotos = [];
    const photoInput = document.getElementById("consult-photos");
    const photoPreviewWrap = document.getElementById("consult-photo-previews");
    const consultStatusBox = document.getElementById("consult-submit-status");
    const consultDateInput = document.getElementById("consult-date");
    if (consultDateInput) consultDateInput.min = getTodayDateString();
    const preFlavour = (urlParams.get("flavour") || "").trim();
    const consultNotesEl = document.getElementById("consult-notes");
    if (preFlavour && consultNotesEl && !consultNotesEl.value) {
      consultNotesEl.value = `Preferred flavour: ${preFlavour}. `;
    }

    function renderConsultThumbs() {
      if (!photoPreviewWrap) return;
      photoPreviewWrap.innerHTML = consultPhotos.map((src, idx) => `
        <div style="position:relative; display:inline-block;">
          <img src="${src}" alt="Dream Cake Ref ${idx + 1}" style="width:52px; height:52px; object-fit:cover; border-radius:8px; border:1px solid var(--color-border-gold);" />
          <button type="button" data-remove-idx="${idx}" aria-label="Remove photo" style="position:absolute; top:-6px; right:-6px; width:18px; height:18px; border-radius:50%; background:#B91C1C; color:#FFF; border:none; font-size:11px; cursor:pointer; line-height:1;">&times;</button>
        </div>`).join("");
    }

    photoPreviewWrap?.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-remove-idx]");
      if (!btn) return;
      consultPhotos.splice(Number(btn.dataset.removeIdx), 1);
      renderConsultThumbs();
    });

    photoInput?.addEventListener("change", async (e) => {
      const files = Array.from(e.target.files || []).slice(0, 3 - consultPhotos.length);
      if (!files.length) return;
      const cloud = getCloud();
      for (const f of files) {
        try {
          const compressed = cloud
            ? await cloud.compressImageToDataUrl(f, 800, 0.68, 170000)
            : await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(f); });
          if (consultPhotos.length < 3) consultPhotos.push(compressed);
        } catch (err) {
          showToast(err.message || "Could not process photo", "close");
        }
      }
      renderConsultThumbs();
      photoInput.value = "";
      showToast(`${consultPhotos.length} inspiration photo(s) attached`, "upload");
    });

    consultForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const btn = consultForm.querySelector("button[type='submit']");
      const name = document.getElementById("consult-name")?.value.trim() || "";
      const phone = document.getElementById("consult-phone")?.value.trim() || "";
      const email = document.getElementById("consult-email")?.value.trim() || "";
      const eventDate = document.getElementById("consult-date")?.value || "";
      const guestCount = document.getElementById("consult-guests")?.value.trim() || "TBD";
      const preferredCallSlot = document.getElementById("consult-call-slot")?.value || "Afternoon, 2 PM to 5 PM";
      const notes = document.getElementById("consult-notes")?.value.trim() || "";
      const website = document.getElementById("consult-website")?.value.trim() || "";

      if (eventDate && eventDate < getTodayDateString()) {
        if (consultStatusBox) {
          consultStatusBox.classList.remove("is-hidden");
          consultStatusBox.style.display = "block";
          consultStatusBox.style.background = "var(--color-error-bg)";
          consultStatusBox.style.color = "var(--color-error)";
          consultStatusBox.style.border = "1px solid rgba(185,28,28,0.25)";
          consultStatusBox.textContent = "Please choose today or a future celebration date.";
        }
        return;
      }

      if (btn) { btn.disabled = true; btn.textContent = "Scheduling Voice Call..."; }
      try {
        const cloud = getCloud();
        if (cloud) await cloud.submitConsultation({ name, phone, email, eventDate, guestCount, preferredCallSlot, notes, website, referencePhotos: consultPhotos });
        const waMsg = `Hello Chef Ridha! I just booked a 10-Min Custom Cake Voice Call on yourhuckleberry.in.\nName: ${name}\nDate: ${eventDate}\nGuests: ${guestCount}\nCall Window: ${preferredCallSlot}\nNotes: ${notes}`;
        const waHref = `https://wa.me/${getPrimaryWhatsAppNumber()}?text=${encodeURIComponent(waMsg)}`;
        if (consultStatusBox) {
          consultStatusBox.classList.remove("is-hidden");
          consultStatusBox.style.display = "block";
          consultStatusBox.style.background = "var(--color-veg-bg)";
          consultStatusBox.style.color = "var(--color-veg-green)";
          consultStatusBox.style.border = "1px solid var(--color-veg-border)";
          consultStatusBox.innerHTML = `<strong>Voice Call Booked with Chef Ridha!</strong><br />Your details are in our studio schedule for <strong>${escapeHtml(preferredCallSlot)}</strong>.<div style="margin-top:8px;"><a href="${escapeHtml(waHref)}" target="_blank" rel="noopener" style="color:var(--color-plum-royal); font-weight:700; text-decoration:underline;">Also send a quick WhatsApp hello </a></div>`;
        }
        consultForm.reset();
        consultPhotos = [];
        renderConsultThumbs();
        showToast("Voice call booked with Chef Ridha!", "phone");
      } catch (err) {
        if (consultStatusBox) {
          consultStatusBox.classList.remove("is-hidden");
          consultStatusBox.style.display = "block";
          consultStatusBox.style.background = "var(--color-error-bg)";
          consultStatusBox.style.color = "var(--color-error)";
          consultStatusBox.style.border = "1px solid rgba(185,28,28,0.25)";
          consultStatusBox.textContent = "" + (err.message || "Could not submit consultation.");
        }
      } finally {
        if (btn) { btn.disabled = false; btn.textContent = "Book 10-Min Voice Call with Chef Ridha"; }
      }
    });
  }

  // ==========================================================================
  // 9. Global 1-Click Copy UPI, FAQ Exclusive Accordion & Token Tracker
  // ==========================================================================
  document.addEventListener("click", (e) => {
    const copyBtn = e.target.closest(".btn-copy-upi");
    if (copyBtn) {
      e.preventDefault();
      const upi = copyBtn.dataset.upi || getUpiInfo().upiId;
      if (navigator.clipboard) {
        navigator.clipboard.writeText(upi).then(() => showToast(`UPI ID Copied: ${upi}`, "copy")).catch(() => showToast(`UPI ID: ${upi}`));
      } else {
        showToast(`UPI ID: ${upi}`);
      }
    }
  });

  const faqItems = document.querySelectorAll(".faq-item");
  faqItems.forEach((item) => {
    item.addEventListener("toggle", () => {
      if (item.open) faqItems.forEach((other) => { if (other !== item && other.open) other.removeAttribute("open"); });
    });
  });

  const tokenForm = document.getElementById("form-token-tracker");
  const tokenInput = document.getElementById("input-track-token");
  const tokenResult = document.getElementById("token-status-result");

  async function runTokenLookup(rawInput) {
    const raw = String(rawInput || "").trim().toUpperCase().replace(/^#/, "");
    if (!raw) return showToast("Please enter your booking token (e.g. HK-7K4M9P)", "search");
    const fullToken = raw.startsWith("HK-") ? raw : `HK-${raw}`;
    if (!tokenResult) return;

    tokenResult.classList.remove("is-hidden");
    tokenResult.style.display = "block";
    tokenResult.innerHTML = `<div class="order-pipeline-card" style="padding: 20px; text-align:center;">Checking kitchen board for <strong>#${escapeHtml(fullToken)}</strong>...</div>`;
    const waHref = `https://wa.me/${getPrimaryWhatsAppNumber()}?text=${encodeURIComponent(`Hello Your Huckleberry! Checking live status for order token #${fullToken}.`)}`;

    try {
      const cloud = getCloud();
      const res = cloud ? await cloud.lookupOrderTracking(fullToken) : { configured: false, found: false, token: fullToken };
      if (!res.configured) {
        tokenResult.innerHTML = `<div class="order-pipeline-card" style="border: 1.5px solid var(--color-border-gold); padding: 22px;"><div style="font-weight:700; color:var(--color-plum-royal); margin-bottom:8px;">Token #${escapeHtml(fullToken)} · WhatsApp Status Check</div><a href="${escapeHtml(waHref)}" target="_blank" rel="noopener" class="btn btn-primary btn-sm">Check Status on WhatsApp </a></div>`;
        return;
      }
      if (!res.found) {
        tokenResult.innerHTML = `<div class="order-pipeline-card" style="border: 1.5px solid var(--color-error); padding: 22px;"><div style="font-weight:700; color:var(--color-error); margin-bottom:6px;">Token #${escapeHtml(fullToken)} Not Found</div><p style="font-size:0.88rem; color:var(--color-text-muted); margin-bottom:14px;">Please double-check the token from your order confirmation screen.</p><a href="${escapeHtml(waHref)}" target="_blank" rel="noopener" class="btn btn-secondary btn-sm">Verify on WhatsApp </a></div>`;
        return;
      }

      const d = res.data;
      if (d.status === "cancelled") {
        tokenResult.innerHTML = `
          <div class="order-pipeline-card" style="border: 1.5px solid var(--color-error); box-shadow: var(--shadow-card); padding: 22px;">
            <div class="order-card-top" style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:12px;">
              <span class="order-token-badge" style="font-size:0.95rem; font-weight:700; color:#FFF; background:var(--color-plum-royal); padding:4px 12px; border-radius:20px;">#${escapeHtml(fullToken)}</span>
              <span style="font-size:0.82rem; font-weight:700; color:var(--color-error); background:var(--color-error-bg); padding:4px 10px; border-radius:12px;">Order Cancelled</span>
            </div>
            <div style="font-family:var(--font-heading); font-size:1.3rem; color:var(--color-plum-royal); font-weight:600; margin-bottom:6px;">${escapeHtml(d.itemSummary || "Your Huckleberry Order")}</div>
            <p style="font-size:0.88rem; color:var(--color-text-muted); margin-bottom:16px; line-height:1.55;">
              This order was marked <strong>Cancelled</strong> by our kitchen team. If you need to reschedule your baking slot or check a refund, reach out directly on WhatsApp below.
            </p>
            <div style="display:flex; flex-wrap:wrap; gap:10px;">
              <a href="${escapeHtml(waHref)}" target="_blank" rel="noopener" class="btn btn-primary btn-sm" style="flex:1; min-width:190px; justify-content:center;">Contact Kitchen on WhatsApp ${hbIcon("arrowRight")}</a>
              <a href="tel:+918511839668" class="btn btn-secondary btn-sm">Call Kitchen</a>
            </div>
          </div>`;
        tokenResult.scrollIntoView({ behavior: "smooth", block: "nearest" });
        return;
      }

      const stages = [
        { key: "pending", label: "1. Payment Check" },
        { key: "baking", label: "2. Baking Fresh" },
        { key: "delivery", label: "3. Out for Delivery" },
        { key: "delivered", label: "4. Delivered" }
      ];
      const activeIdx = Math.max(0, stages.findIndex((s) => s.key === d.status));
      tokenResult.innerHTML = `
        <div class="order-pipeline-card" style="border: 1.5px solid var(--color-border-gold); box-shadow: var(--shadow-card); padding: 22px;">
          <div class="order-card-top" style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:12px;">
            <span class="order-token-badge" style="font-size:0.95rem; font-weight:700; color:#FFF; background:var(--color-plum-royal); padding:4px 12px; border-radius:20px;">#${escapeHtml(fullToken)}</span>
            <span style="font-size:0.82rem; font-weight:700; color:var(--color-veg-green); background:var(--color-veg-bg); padding:4px 10px; border-radius:12px;">${escapeHtml(d.statusLabel || d.status)}</span>
          </div>
          <div style="font-family:var(--font-heading); font-size:1.3rem; color:var(--color-plum-royal); font-weight:600; margin-bottom:4px;">${escapeHtml(d.itemSummary || "Your Huckleberry Order")}</div>
          <p style="font-size:0.86rem; color:var(--color-text-muted); margin-bottom:16px;">Scheduled: <strong>${escapeHtml(d.deliveryDate || "Confirmed")}</strong> · ${escapeHtml(d.deliverySlot || "")}</p>
          <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); gap:6px; margin-bottom:18px;">
            ${stages.map((st, idx) => `<div style="text-align:center; padding:9px 6px; border-radius:8px; font-size:0.76rem; font-weight:700; background:${idx <= activeIdx ? "var(--color-plum-royal)" : "var(--color-surface-subtle)"}; color:${idx <= activeIdx ? "#FAF8F5" : "var(--color-text-muted)"};">${idx <= activeIdx ? hbIcon("check") + " " : ""}${st.label}</div>`).join("")}
          </div>
          <div style="display:flex; flex-wrap:wrap; gap:10px;">
            <a href="${escapeHtml(waHref)}" target="_blank" rel="noopener" class="btn btn-primary btn-sm" style="flex:1; min-width:190px; justify-content:center;">Message the Kitchen ${hbIcon("arrowRight")}</a>
            <a href="tel:+918511839668" class="btn btn-secondary btn-sm">Call Kitchen</a>
          </div>
        </div>`;
      tokenResult.scrollIntoView({ behavior: "smooth", block: "nearest" });
    } catch (err) {
      tokenResult.innerHTML = `<div class="order-pipeline-card" style="padding:20px; color:var(--color-error);">Could not verify token right now (${escapeHtml(err.message)}).</div>`;
    }
  }

  if (tokenForm && tokenInput) {
    tokenForm.addEventListener("submit", (e) => { e.preventDefault(); runTokenLookup(tokenInput.value); });
    const preToken = urlParams.get("token");
    if (preToken) {
      tokenInput.value = preToken;
      waitForCloud(() => runTokenLookup(preToken));
    }
  }

  document.querySelectorAll(".ledger-row[data-img], .yh-ledger-row[data-img]").forEach((row) => {
    const activate = () => {
      document.querySelectorAll(".ledger-row[data-img], .yh-ledger-row[data-img]").forEach((r) => r.classList.remove("is-active"));
      row.classList.add("is-active");
      const img = document.getElementById("yh-tasting-img");
      const ttl = document.getElementById("yh-tasting-title");
      const desc = document.getElementById("yh-tasting-desc");
      if (img && row.dataset.img) { img.src = row.dataset.img; img.alt = row.dataset.title || ""; }
      if (ttl && row.dataset.title) ttl.textContent = row.dataset.title;
      if (desc && row.dataset.desc) desc.textContent = row.dataset.desc;
    };
    row.addEventListener("click", activate);
    row.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); activate(); } });
  });

  document.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-copy]");
    if (!btn) return;
    const value = btn.getAttribute("data-copy");
    if (!value || !navigator.clipboard) return;
    navigator.clipboard.writeText(value).then(() => {
      showToast(`Copied: ${value}`);
    }).catch(() => {});
  });

  renderStickyBagBar();
});
