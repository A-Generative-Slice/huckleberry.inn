(() => {
  const stage = document.getElementById("hero-stage");
  if (!stage) return;

  const pinEl = stage.querySelector(".hs-pin");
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

  const TOTAL = 192;
  const isMobile = () => window.innerWidth < 768 || Boolean(navigator.connection && navigator.connection.saveData);
  const frameDir = isMobile() ? "assets/hero-stage/m" : "assets/hero-stage/d";
  const frameUrl = (n) => `${frameDir}/f${String(n).padStart(3, "0")}.webp`;

  const frames = new Array(TOTAL);
  const state = new Uint8Array(TOTAL); // 0=idle, 1=loading, 2=ready, 3=err
  const reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const canBitmap = typeof window.createImageBitmap === "function";

  let curP = 0;
  let targetP = 0;
  let rafId = 0;
  let lastTs = 0;
  let drawnFloat = -99;
  let canvasW = 0;
  let canvasH = 0;
  let hasFirstCanvasFrame = false;

  const clamp01 = (v) => (v <= 0 ? 0 : v >= 1 ? 1 : v);
  const smoothstep = (a, b, x) => {
    const t = clamp01((x - a) / (b - a));
    return t * t * (3 - 2 * t);
  };
  const ramp = (p, inA, inB, outA, outB) => smoothstep(inA, inB, p) * (1 - smoothstep(outA, outB, p));

  const getScrollMetrics = () => {
    const navTop = pinEl ? (parseFloat(getComputedStyle(pinEl).top) || 0) : 0;
    const pinH = pinEl ? pinEl.offsetHeight : window.innerHeight;
    const scrollable = Math.max(1, stage.offsetHeight - pinH);
    return { navTop, scrollable };
  };

  const computeScrollProgress = () => {
    const rect = stage.getBoundingClientRect();
    const { navTop, scrollable } = getScrollMetrics();
    return clamp01((navTop - rect.top) / scrollable);
  };

  const resizeCanvas = () => {
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.round(rect.width * dpr));
    const h = Math.max(1, Math.round(rect.height * dpr));
    if (w !== canvasW || h !== canvasH) {
      canvasW = canvas.width = w;
      canvasH = canvas.height = h;
      drawnFloat = -99;
    }
  };

  const nearestLoaded = (idx) => {
    if (state[idx] === 2) return idx;
    for (let d = 1; d < TOTAL; d++) {
      if (idx - d >= 0 && state[idx - d] === 2) return idx - d;
      if (idx + d < TOTAL && state[idx + d] === 2) return idx + d;
    }
    return -1;
  };

  const drawSingle = (bmp, focalX, focalY, zoom) => {
    const iw = bmp.width || bmp.naturalWidth;
    const ih = bmp.height || bmp.naturalHeight;
    if (!iw || !ih) return;
    const cw = canvasW;
    const ch = canvasH;
    const cAspect = cw / ch;
    const iAspect = iw / ih;
    let dw;
    let dh;
    if (cAspect > iAspect) {
      dw = cw * zoom;
      dh = (cw / iAspect) * zoom;
    } else {
      dh = ch * zoom;
      dw = (ch * iAspect) * zoom;
    }
    const dx = (cw - dw) * focalX;
    const dy = (ch - dh) * focalY;
    ctx.drawImage(bmp, dx, dy, dw, dh);
  };

  const drawFrame = (floatIdx) => {
    if (!ctx || !canvasW || !canvasH) return;
    const idxA = Math.max(0, Math.min(TOTAL - 1, Math.floor(floatIdx)));
    const idxB = Math.min(TOTAL - 1, idxA + 1);
    const frac = floatIdx - idxA;

    const a = nearestLoaded(idxA);
    if (a < 0) return;
    const b = state[idxB] === 2 ? idxB : a;

    const isPortrait = (canvasW / canvasH) < 1.15;
    const fx = (i) => (isPortrait ? (i >= 64 ? 0.67 : 0.5) : 0.5);
    const fy = (i) => (isPortrait ? (i >= 64 ? 0.36 : 0.48) : 0.5);

    // Subtle continuous kinetic breath per act (1.000 -> 1.028) for fluid cinema feel
    const actFrac = (floatIdx % 64) / 64;
    const zoom = 1 + 0.028 * Math.sin(actFrac * Math.PI);

    ctx.globalAlpha = 1;
    ctx.fillStyle = a >= 64 ? "#601F35" : "#F7EFDA";
    ctx.fillRect(0, 0, canvasW, canvasH);
    drawSingle(frames[a], fx(a), fy(a), zoom);

    // Sub-frame optical crossfade for liquid 60fps/120fps motion between adjacent frames
    if (b !== a && frac > 0.008) {
      const blendAlpha = frac * frac * (3 - 2 * frac);
      ctx.globalAlpha = blendAlpha;
      drawSingle(frames[b], fx(b), fy(b), zoom);
      ctx.globalAlpha = 1;
    }

    drawnFloat = floatIdx;

    if (!hasFirstCanvasFrame) {
      hasFirstCanvasFrame = true;
      if (poster) poster.classList.add("is-hidden");
    }
  };

  const applyKinetic = (el, alpha, yPx, scale, interactive) => {
    if (!el) return;
    const a = clamp01(alpha);
    if (a <= 0.006) {
      el.style.opacity = "0";
      el.style.visibility = "hidden";
      el.style.pointerEvents = "none";
      return;
    }
    el.style.visibility = "visible";
    el.style.opacity = a.toFixed(3);
    el.style.transform = `translate3d(0,${yPx.toFixed(1)}px,0) scale(${scale.toFixed(4)})`;
    el.style.pointerEvents = interactive && a > 0.45 ? "auto" : "none";
  };

  const updateBeats = (p) => {
    const floatIdx = clamp01(p) * (TOTAL - 1);
    if (Math.abs(floatIdx - drawnFloat) > 0.004) drawFrame(floatIdx);

    stage.dataset.act = p < 0.333 ? "cream" : "plum";
    if (barEl) barEl.style.transform = `scaleX(${Math.max(0.015, p).toFixed(4)})`;

    // Beat 0: Opening H1 glides smoothly upward as lid opens (0.00 -> 0.13)
    const introA = 1 - smoothstep(0.025, 0.13, p);
    applyKinetic(introEl, introA, -26 * (1 - introA), 1, true);

    // Beat 1: Giant "Your Huckleberry" floats up & subtly breathes over open box (0.14 -> 0.345)
    const titleA = ramp(p, 0.14, 0.215, 0.295, 0.34);
    const titleRise = (1 - smoothstep(0.14, 0.32, p)) * 22;
    const titleScale = 0.96 + 0.06 * smoothstep(0.14, 0.32, p);
    applyKinetic(titleEl, titleA, titleRise, titleScale, false);

    // Beat 2-3: 3-step plum craft rail smoothly glides in & tracks exact video action (0.34 -> 0.84)
    const railA = ramp(p, 0.338, 0.385, 0.795, 0.84);
    const railY = (1 - smoothstep(0.338, 0.39, p)) * 20 - smoothstep(0.795, 0.84, p) * 18;
    applyKinetic(railEl, railA, railY, 1, false);
    if (railA > 0.01) {
      const activeStep = p < 0.455 ? 0 : (p < 0.665 ? 1 : 2);
      steps.forEach((el, i) => {
        el.classList.toggle("is-current", i === activeStep);
        el.classList.toggle("is-done", i < activeStep);
      });
    }

    // Beat 4: Finale Caramel Chocolate Tart Order Card glides into focus (0.825 -> 1.00)
    const buyA = smoothstep(0.825, 0.885, p);
    applyKinetic(buyEl, buyA, 24 * (1 - buyA), 0.985 + 0.015 * buyA, true);

    // Chapter jump indicator
    const jumpIdx = p < 0.333 ? 0 : (p < 0.665 ? 1 : (p < 0.83 ? 2 : 3));
    jumpBtns.forEach((b, i) => b.classList.toggle("is-active", i === jumpIdx));
  };

  // Dynamic GPU-predecoded streaming loader (prioritizes current scroll position + sequential lookahead)
  let activeLoads = 0;
  const MAX_CONCURRENT = 10;
  let priorityCenter = 0;
  const order = [];

  const rebuildOrder = (center) => {
    priorityCenter = Math.max(0, Math.min(TOTAL - 1, center));
    order.length = 0;
    // Immediate forward lookahead (28 frames ahead) + short rewind (6 frames behind)
    for (let d = 0; d <= 28; d++) {
      const idx = priorityCenter + d;
      if (idx < TOTAL && state[idx] === 0) order.push(idx);
    }
    for (let d = 1; d <= 6; d++) {
      const idx = priorityCenter - d;
      if (idx >= 0 && state[idx] === 0) order.push(idx);
    }
    // Fill every remaining frame smoothly across entire sequence
    for (let i = 0; i < TOTAL; i++) {
      if (state[i] === 0 && !order.includes(i)) order.push(i);
    }
  };

  const decodeFrame = async (idx) => {
    const url = frameUrl(idx + 1);
    if (canBitmap) {
      const res = await fetch(url);
      if (!res.ok) throw new Error("fetch");
      const blob = await res.blob();
      return createImageBitmap(blob);
    }
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.decoding = "async";
      img.onload = () => (img.decode ? img.decode().then(() => resolve(img), () => resolve(img)) : resolve(img));
      img.onerror = reject;
      img.src = url;
    });
  };

  const pumpLoader = () => {
    while (activeLoads < MAX_CONCURRENT && order.length > 0) {
      const idx = order.shift();
      if (state[idx] !== 0) continue;
      state[idx] = 1;
      activeLoads++;
      decodeFrame(idx)
        .then((bmp) => {
          frames[idx] = bmp;
          state[idx] = 2;
          const curFloat = curP * (TOTAL - 1);
          if (Math.abs(curFloat - idx) <= 3 || idx === 0) drawFrame(curFloat);
        })
        .catch(() => {
          state[idx] = 3;
        })
        .finally(() => {
          activeLoads--;
          pumpLoader();
        });
    }
  };

  // Frame-rate independent spring-kinetic physics loop (60Hz / 90Hz / 120Hz identical fluid glide)
  const tick = (now) => {
    rafId = 0;
    const dt = lastTs ? Math.min(0.05, Math.max(0.004, (now - lastTs) / 1000)) : 0.016;
    lastTs = now;

    const diff = targetP - curP;
    if (Math.abs(diff) < 0.00012) {
      curP = targetP;
      lastTs = 0;
      updateBeats(curP);
      return;
    }

    // Responsive kinetic damping: hugs touch scrolling on mobile (k=14), silky glide on desktop wheel (k=8.5)
    const ease = 1 - Math.exp(-(isMobile() ? 14 : 8.5) * dt);
    curP += diff * ease;
    updateBeats(curP);
    rafId = requestAnimationFrame(tick);
  };

  let lastPrioritizedBucket = -1;
  const onScroll = () => {
    if (reducedMotion) return;
    targetP = computeScrollProgress();
    const bucket = Math.floor(targetP * 16);
    if (bucket !== lastPrioritizedBucket) {
      lastPrioritizedBucket = bucket;
      rebuildOrder(Math.round(targetP * (TOTAL - 1)));
      pumpLoader();
    }
    if (!rafId) {
      lastTs = 0;
      rafId = requestAnimationFrame(tick);
    }
  };

  // Chapter Jump Buttons
  jumpBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const p = Number(btn.dataset.hsJump || 0);
      rebuildOrder(Math.round(p * (TOTAL - 1)));
      pumpLoader();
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
    [54, 70, 120, 191].forEach((idx) => order.push(idx));
    pumpLoader();
    curP = targetP = 0.28;
    updateBeats(0.28);
  } else {
    targetP = curP = computeScrollProgress();
    updateBeats(curP);
    rebuildOrder(Math.round(curP * (TOTAL - 1)));
    pumpLoader();
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  window.addEventListener("resize", () => {
    resizeCanvas();
    drawFrame(curP * (TOTAL - 1));
  });
})();
