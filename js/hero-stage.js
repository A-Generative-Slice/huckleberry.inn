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

  const TOTAL = 240;
  const isMobile = () => window.innerWidth < 768 || Boolean(navigator.connection && navigator.connection.saveData);
  const frameDir = isMobile() ? "assets/hero-stage/m" : "assets/hero-stage/d";
  const frameUrl = (n) => `${frameDir}/f${String(n).padStart(3, "0")}.webp?v=2.2`;

  const frames = new Array(TOTAL);
  const state = new Uint8Array(TOTAL); // 0=idle, 1=loading, 2=ready, 3=err
  const reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const canBitmap = typeof window.createImageBitmap === "function";

  let curP = 0;
  let targetP = 0;
  let vel = 0;
  let rafId = 0;
  let lastTs = 0;
  let drawnFloat = -99;
  let canvasW = 0;
  let canvasH = 0;
  let curDpr = 1;
  let hasFirstCanvasFrame = false;

  const clamp01 = (v) => (v <= 0 ? 0 : v >= 1 ? 1 : v);
  const lerp = (a, b, t) => a + (b - a) * t;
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
    const maxDpr = isMobile() ? 1.5 : 2;
    const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
    curDpr = dpr;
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

  // Exact zero-fog framing:
  // - Desktop/landscape: crisp full-bleed cover with subtle kinetic breath
  // - Portrait mobile: zoomed-out, clean, uncropped 16:9 studio stage with ZERO fog & ZERO text/card overlap
  const computeRect = (bmp, floatIdx) => {
    const iw = bmp.width || bmp.naturalWidth;
    const ih = bmp.height || bmp.naturalHeight;
    if (!iw || !ih) return null;
    const cw = canvasW;
    const ch = canvasH;
    const cAspect = cw / ch;
    const iAspect = iw / ih;

    if (cAspect >= 1.05) {
      const zoom = 1 + 0.022 * Math.sin(clamp01(floatIdx / (TOTAL - 1)) * Math.PI);
      const dw = (cAspect > iAspect ? cw : ch * iAspect) * zoom;
      const dh = dw / iAspect;
      return { dx: (cw - dw) * 0.5, dy: (ch - dh) * 0.5, dw, dh };
    }

    // Portrait mobile phases (100% crisp, zero fog, zero sudden box jump!):
    // Phase A (f001..f042): Clean full-width box at top (y=0..46% of screen), opening H1 cleanly below on dark plum
    // Phase B (f042..f132): Smooth glide to center on seamless cream (#F8EFDC) with full box + raining chocolate
    // Phase C (f132..f176): Smooth pan right as tart levitates into deep plum (#5D1B2F)
    // Phase D (f176..f240): Cleanly framed floating Belgian ingredients in upper 44% ABOVE Craft Rail & Buy Card
    const toCream = smoothstep(32, 64, floatIdx);
    const toCenterY = smoothstep(50, 74, floatIdx);
    const toPlum = smoothstep(134, 174, floatIdx);
    const toBuy = smoothstep(192, 212, floatIdx);

    // Responsive portrait sizing (DPR-exact across 360x640 short Android & 390x844 tall iPhone)
    const px = (n) => n * curDpr;
    const wIntro = Math.min(cw * 1.48, Math.max(cw * 1.12, ch * 0.44 * iAspect));
    const wCream = cw * 1.2;
    const wPlum = Math.min(cw * 1.62, Math.max(cw * 1.42, ch * 0.46 * iAspect));
    const availAboveBuy = Math.max(px(210), ch - px(305));
    const wBuy = Math.min(cw * 1.56, Math.max(cw * 1.32, availAboveBuy * 0.88 * iAspect));
    const dw = lerp(lerp(wIntro, wCream, toCream), lerp(wPlum, wBuy, toBuy), toPlum);
    const dh = dw / iAspect;

    // Horizontally keep centered on box, then smoothly track right-side floating cluster dead-center on phone
    const subjectX = lerp(0.5, 0.67, toPlum);
    const dx = Math.max(cw - dw, Math.min(0, cw * 0.5 - dw * subjectX));

    // Vertically center each beat cleanly inside its unobstructed space above bottom text / Buy Card
    const yIntro = 0;
    const yCream = ch * 0.54 - dh * 0.5;
    const yPlum = Math.max(px(8), (ch - px(190) - dh) * 0.45);
    const yBuy = Math.max(px(8), (availAboveBuy - dh) * 0.5);
    const dy = lerp(lerp(yIntro, yCream, toCenterY), lerp(yPlum, yBuy, toBuy), toPlum);

    return { dx, dy, dw, dh, iw, ih, isPortrait: true };
  };

  // Exact studio backdrop RGB matched to each phase
  const getBgColor = (floatIdx) => {
    const toCream = smoothstep(26, 42, floatIdx);
    const toPlum = smoothstep(134, 166, floatIdx);
    const r1 = lerp(35, 249, toCream);
    const g1 = lerp(10, 239, toCream);
    const b1 = lerp(16, 220, toCream);
    const r = Math.round(lerp(r1, 93, toPlum));
    const g = Math.round(lerp(g1, 26, toPlum));
    const b = Math.round(lerp(b1, 47, toPlum));
    return `rgb(${r},${g},${b})`;
  };

  // Zero-fog seamless edge extension on clean studio acts (cream f040..f136 & deep plum f176..f240)
  const drawWithStudioExtend = (bmp, rect, floatIdx) => {
    if (rect.isPortrait) {
      const cleanTop = (floatIdx >= 40 && floatIdx <= 136) || floatIdx >= 176;
      const cleanBot = (floatIdx >= 62 && floatIdx <= 136) || floatIdx >= 176;
      if (cleanTop && rect.dy > 0) {
        ctx.drawImage(bmp, 0, 2, rect.iw, 2, rect.dx, 0, rect.dw, rect.dy + 2);
      }
      const botY = rect.dy + rect.dh;
      if (cleanBot && botY < canvasH) {
        ctx.drawImage(bmp, 0, rect.ih - 4, rect.iw, 2, rect.dx, botY - 2, rect.dw, canvasH - botY + 3);
      }
    }
    ctx.drawImage(bmp, rect.dx, rect.dy, rect.dw, rect.dh);
  };

  const drawFrame = (floatIdx) => {
    if (!ctx || !canvasW || !canvasH) return;
    const idxA = Math.max(0, Math.min(TOTAL - 1, Math.floor(floatIdx)));
    const idxB = Math.min(TOTAL - 1, idxA + 1);
    const frac = floatIdx - idxA;

    const a = nearestLoaded(idxA);
    if (a < 0) return;
    const b = state[idxB] === 2 ? idxB : a;

    const rect = computeRect(frames[a], floatIdx);
    if (!rect) return;

    ctx.globalAlpha = 1;
    ctx.fillStyle = getBgColor(floatIdx);
    ctx.fillRect(0, 0, canvasW, canvasH);
    drawWithStudioExtend(frames[a], rect, floatIdx);

    // Sub-frame optical crossfade for silk-smooth 60Hz/120Hz continuous motion (zero fog!)
    if (b !== a && frac > 0.008) {
      const blendAlpha = frac * frac * (3 - 2 * frac);
      ctx.globalAlpha = blendAlpha;
      drawWithStudioExtend(frames[b], rect, floatIdx);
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
    if (Math.abs(floatIdx - drawnFloat) > 0.003) drawFrame(floatIdx);

    stage.dataset.act = p < 0.58 ? "cream" : "plum";
    if (barEl) barEl.style.transform = `scaleX(${Math.max(0.015, p).toFixed(4)})`;

    // Beat 0: Opening H1 cleanly fades down in place as lid opens (0.00 -> 0.12)
    const introA = 1 - smoothstep(0.02, 0.12, p);
    applyKinetic(introEl, introA, 14 * (1 - introA), 1, true);

    // Beat 1: Giant "Your Huckleberry" floats in the open cream sky once box settles cleanly below (0.26 -> 0.45)
    const titleA = ramp(p, 0.255, 0.315, 0.415, 0.465);
    const titleRise = (1 - smoothstep(0.255, 0.40, p)) * 18;
    const titleScale = 0.96 + 0.05 * smoothstep(0.255, 0.40, p);
    applyKinetic(titleEl, titleA, titleRise, titleScale, false);

    // Beat 2 (0.46 -> 0.61): Clean uncluttered levitation & cream-to-plum backdrop sweep
    // Beat 3 (0.61 -> 0.83): 3-step craft highlights on clean deep plum beside/below floating ingredients
    const railA = ramp(p, 0.61, 0.66, 0.79, 0.835);
    const railY = (1 - smoothstep(0.61, 0.66, p)) * 16 - smoothstep(0.79, 0.835, p) * 14;
    applyKinetic(railEl, railA, railY, 1, false);
    if (railA > 0.01) {
      const activeStep = p < 0.69 ? 0 : (p < 0.76 ? 1 : 2);
      steps.forEach((el, i) => {
        el.classList.toggle("is-current", i === activeStep);
        el.classList.toggle("is-done", i < activeStep);
      });
    }

    // Beat 4 (0.83 -> 1.00): Direct Tart Buy Card cleanly clears floating ingredients & bottom controls
    const buyA = smoothstep(0.83, 0.89, p);
    applyKinetic(buyEl, buyA, 18 * (1 - buyA), 0.985 + 0.015 * buyA, true);

    // Sync 4 chapter jump buttons (Unwrap | Float | Craft | Order)
    const jumpIdx = p < 0.47 ? 0 : (p < 0.62 ? 1 : (p < 0.83 ? 2 : 3));
    jumpBtns.forEach((b, i) => b.classList.toggle("is-active", i === jumpIdx));
  };

  // GPU-predecoded streaming loader with dynamic lookahead priority
  let activeLoads = 0;
  const MAX_CONCURRENT = 12;
  const order = [];

  const rebuildOrder = (center) => {
    const c = Math.max(0, Math.min(TOTAL - 1, center));
    order.length = 0;
    for (let d = 0; d <= 36; d++) {
      const idx = c + d;
      if (idx < TOTAL && state[idx] === 0) order.push(idx);
    }
    for (let d = 1; d <= 8; d++) {
      const idx = c - d;
      if (idx >= 0 && state[idx] === 0) order.push(idx);
    }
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

  // Analytical 2nd-order critically damped spring (zero overshoot, zero initial snap, silky flow on 60Hz/120Hz)
  const tick = (now) => {
    rafId = 0;
    const dt = lastTs ? Math.min(0.05, Math.max(0.004, (now - lastTs) / 1000)) : 0.016;
    lastTs = now;

    const x = curP - targetP;
    if (Math.abs(x) < 0.0001 && Math.abs(vel) < 0.0004) {
      curP = targetP;
      vel = 0;
      lastTs = 0;
      updateBeats(curP);
      return;
    }

    const omega = isMobile() ? 10.5 : 9;
    const b = vel + omega * x;
    const e = Math.exp(-omega * dt);
    curP = targetP + (x + b * dt) * e;
    vel = (vel - b * omega * dt) * e;

    updateBeats(curP);
    rafId = requestAnimationFrame(tick);
  };

  let lastPrioritizedBucket = -1;
  const onScroll = () => {
    if (reducedMotion) return;
    targetP = computeScrollProgress();
    const bucket = Math.floor(targetP * 20);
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
        vel = 0;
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
    [82, 134, 178, 238].forEach((idx) => order.push(idx));
    pumpLoader();
    curP = targetP = 0.34;
    updateBeats(0.34);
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
