(() => {
  const stage = document.getElementById("hero-stage");
  if (!stage) return;

  const canvas = document.getElementById("hs-canvas");
  const ctx = canvas ? canvas.getContext("2d", { alpha: false }) : null;
  const poster = document.getElementById("hs-poster");
  const introEl = document.getElementById("hs-intro");
  const titleEl = document.getElementById("hs-brand-reveal");
  const railEl = document.getElementById("hs-rail");
  const buyEl = document.getElementById("hs-buy-card");
  const barEl = document.getElementById("hs-progress-fill");
  const steps = Array.from(stage.querySelectorAll("[data-hs-step]"));
  const jumpBtns = Array.from(stage.querySelectorAll("[data-hs-jump]"));

  const TOTAL = 72;
  const isMobile = () => window.innerWidth < 768 || Boolean(navigator.connection && navigator.connection.saveData);
  const frameDir = isMobile() ? "assets/hero-stage/m" : "assets/hero-stage/d";
  const frameUrl = (n) => `${frameDir}/f${String(n).padStart(2, "0")}.webp`;
  const frames = new Array(TOTAL);
  const loaded = new Array(TOTAL).fill(false);

  const reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  let curP = 0;
  let targetP = 0;
  let rafId = 0;
  let drawnIdx = -1;
  let canvasW = 0;
  let canvasH = 0;
  let hasFirstCanvasFrame = false;

  const resizeCanvas = () => {
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.round(rect.width * dpr));
    const h = Math.max(1, Math.round(rect.height * dpr));
    if (w !== canvasW || h !== canvasH) {
      canvasW = canvas.width = w;
      canvasH = canvas.height = h;
      drawnIdx = -1;
    }
  };

  const nearestLoaded = (idx) => {
    if (loaded[idx]) return idx;
    for (let d = 1; d < TOTAL; d++) {
      if (idx - d >= 0 && loaded[idx - d]) return idx - d;
      if (idx + d < TOTAL && loaded[idx + d]) return idx + d;
    }
    return -1;
  };

  const drawFrame = (idx) => {
    if (!ctx || !canvasW || !canvasH) return;
    const useIdx = nearestLoaded(idx);
    if (useIdx < 0) return;
    const img = frames[useIdx];
    if (!img || !img.naturalWidth) return;

    const cw = canvasW;
    const ch = canvasH;
    const iw = img.naturalWidth;
    const ih = img.naturalHeight;
    const cAspect = cw / ch;
    const iAspect = iw / ih;

    // On portrait mobile, keep Act 1 box centered (0.50) and Acts 2-3 right-side tart centered (0.67)
    const isPortrait = cAspect < 1.15;
    const inPlumActs = useIdx >= 24;
    const focalX = isPortrait ? (inPlumActs ? 0.67 : 0.5) : 0.5;
    const focalY = isPortrait ? (inPlumActs ? 0.36 : 0.48) : 0.5;

    let dw;
    let dh;
    if (cAspect > iAspect) {
      dw = cw;
      dh = cw / iAspect;
    } else {
      dh = ch;
      dw = ch * iAspect;
    }
    const dx = (cw - dw) * focalX;
    const dy = (ch - dh) * focalY;

    ctx.fillStyle = inPlumActs ? "#601F35" : "#F7EFDA";
    ctx.fillRect(0, 0, cw, ch);
    ctx.drawImage(img, dx, dy, dw, dh);
    drawnIdx = useIdx;

    if (!hasFirstCanvasFrame) {
      hasFirstCanvasFrame = true;
      if (poster) poster.classList.add("is-hidden");
    }
  };

  const setActive = (el, active) => {
    if (el) el.classList.toggle("is-active", active);
  };

  const updateBeats = (p) => {
    const idx = Math.max(0, Math.min(TOTAL - 1, Math.round(p * (TOTAL - 1))));
    if (idx !== drawnIdx) drawFrame(idx);

    // Background theme cue for mobile controls & scrims
    stage.dataset.act = p < 0.335 ? "cream" : "plum";
    if (barEl) barEl.style.transform = `scaleX(${Math.max(0.02, p).toFixed(4)})`;

    // Beat 0: Opening lid + H1 (0.00 -> 0.10)
    setActive(introEl, p < 0.11);

    // Beat 1: Giant "Your Huckleberry" reveal behind open tart box on cream (0.20 -> 0.33)
    setActive(titleEl, p >= 0.19 && p <= 0.335);

    // Beat 2-3: 3-step plum craft rail (0.34 -> 0.82)
    const inRail = p >= 0.345 && p < 0.835;
    setActive(railEl, inRail);
    if (inRail) {
      const activeStep = p < 0.43 ? 0 : (p < 0.67 ? 1 : 2);
      steps.forEach((el, i) => {
        el.classList.toggle("is-current", i === activeStep);
        el.classList.toggle("is-done", i < activeStep);
      });
    }

    // Finale: Live Caramel Chocolate Tart Order Card (0.835 -> 1.00)
    setActive(buyEl, p >= 0.835);

    // Sync step-jump indicator
    const jumpIdx = p < 0.34 ? 0 : (p < 0.67 ? 1 : (p < 0.84 ? 2 : 3));
    jumpBtns.forEach((b, i) => b.classList.toggle("is-active", i === jumpIdx));
  };

  const pinEl = stage.querySelector(".hs-pin");
  const getScrollMetrics = () => {
    const navTop = pinEl ? (parseFloat(getComputedStyle(pinEl).top) || 0) : 0;
    const pinH = pinEl ? pinEl.offsetHeight : window.innerHeight;
    const scrollable = Math.max(1, stage.offsetHeight - pinH);
    return { navTop, scrollable };
  };

  const computeScrollProgress = () => {
    const rect = stage.getBoundingClientRect();
    const { navTop, scrollable } = getScrollMetrics();
    return Math.max(0, Math.min(1, (navTop - rect.top) / scrollable));
  };

  const tick = () => {
    rafId = 0;
    const diff = targetP - curP;
    if (Math.abs(diff) < 0.0006) {
      curP = targetP;
      updateBeats(curP);
      return;
    }
    curP += diff * 0.18;
    updateBeats(curP);
    rafId = requestAnimationFrame(tick);
  };

  const onScroll = () => {
    if (reducedMotion) return;
    targetP = computeScrollProgress();
    if (!rafId) rafId = requestAnimationFrame(tick);
  };

  // Progressive 2-stage frame loader (every 3rd frame first, then fill in-betweens)
  const loadOne = (n) => new Promise((resolve) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => {
      frames[n - 1] = img;
      loaded[n - 1] = true;
      const curIdx = Math.round(curP * (TOTAL - 1));
      if (Math.abs(curIdx - (n - 1)) <= 2 || n === 1) drawFrame(curIdx);
      resolve();
    };
    img.onerror = resolve;
    img.src = frameUrl(n);
  });

  const runQueue = async (list, concurrency) => {
    let i = 0;
    const workers = Array.from({ length: concurrency }, async () => {
      while (i < list.length) {
        const next = list[i++];
        await loadOne(next);
      }
    });
    await Promise.all(workers);
  };

  const startPreload = async () => {
    if (reducedMotion) {
      await Promise.all([loadOne(24), loadOne(25), loadOne(48), loadOne(72)]);
      updateBeats(0.28);
      return;
    }
    const pass1 = [1];
    for (let n = 3; n <= TOTAL; n += 3) pass1.push(n);
    if (!pass1.includes(TOTAL)) pass1.push(TOTAL);
    const p1Set = new Set(pass1);
    const pass2 = [];
    for (let n = 1; n <= TOTAL; n++) if (!p1Set.has(n)) pass2.push(n);

    await runQueue(pass1, 6);
    await runQueue(pass2, 4);
  };

  // Jump buttons (work in both normal scroll and reduced-motion tap mode)
  jumpBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const p = Number(btn.dataset.hsJump || 0);
      if (reducedMotion) {
        curP = targetP = p;
        updateBeats(p);
        return;
      }
      const { navTop, scrollable } = getScrollMetrics();
      const top = Math.max(0, stage.offsetTop - navTop + p * scrollable);
      window.scrollTo({ top, behavior: "smooth" });
    });
  });

  // Finale Inline Buy Card Controller (Single ₹420 | Box of 2 ₹820 | Box of 4 ₹1,550)
  const packs = [
    { label: "Single Tart", price: 420 },
    { label: "Box of 2", price: 820 },
    { label: "Box of 4", price: 1550 }
  ];
  let selPack = 0;
  let qty = 1;

  const packBtns = Array.from(stage.querySelectorAll("[data-hs-pack]"));
  const qtyVal = document.getElementById("hs-qty-val");
  const orderBtn = document.getElementById("hs-btn-order");
  const bagBtn = document.getElementById("hs-btn-bag");

  const syncBuyCard = () => {
    const pack = packs[selPack];
    const total = pack.price * qty;
    if (qtyVal) qtyVal.textContent = String(qty).padStart(2, "0");
    if (orderBtn) orderBtn.textContent = `Order Now · ₹${total.toLocaleString("en-IN")}`;
    packBtns.forEach((b, i) => {
      b.classList.toggle("is-active", i === selPack);
      b.setAttribute("aria-pressed", String(i === selPack));
    });
  };

  packBtns.forEach((b) => {
    b.addEventListener("click", () => {
      selPack = Number(b.dataset.hsPack || 0);
      syncBuyCard();
    });
  });

  document.getElementById("hs-qty-dec")?.addEventListener("click", () => {
    qty = Math.max(1, qty - 1);
    syncBuyCard();
  });
  document.getElementById("hs-qty-inc")?.addEventListener("click", () => {
    qty = Math.min(20, qty + 1);
    syncBuyCard();
  });

  bagBtn?.addEventListener("click", () => {
    const pack = packs[selPack];
    const item = {
      title: `Belgian Caramel Chocolate Tart (${pack.label})`,
      price: pack.price,
      qty,
      image: "assets/images/hero-chocolate-tart.webp",
      orderType: "everyday"
    };
    window.dispatchEvent(new CustomEvent("hb:add-to-bag", { detail: { item, triggerBtn: bagBtn } }));
  });

  orderBtn?.addEventListener("click", () => {
    const pack = packs[selPack];
    const item = {
      title: `Belgian Caramel Chocolate Tart (${pack.label})`,
      subtitle: "100% Pure Veg Eggless · Crisp Cocoa Sablé & Salted Caramel",
      price: pack.price,
      qty,
      image: "assets/images/hero-chocolate-tart.webp",
      orderType: "everyday"
    };
    window.dispatchEvent(new CustomEvent("hb:direct-checkout", { detail: item }));
  });

  syncBuyCard();
  resizeCanvas();

  if (reducedMotion) {
    stage.classList.add("hero-stage--reduced");
  } else {
    targetP = curP = computeScrollProgress();
    updateBeats(curP);
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  window.addEventListener("resize", () => {
    resizeCanvas();
    drawFrame(Math.round(curP * (TOTAL - 1)));
  });

  startPreload();
})();
