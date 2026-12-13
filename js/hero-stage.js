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

  // Pure full-bleed cover framing inside .hs-media (ZERO fog, ZERO stretched pixels, ZERO seams!).
  // On mobile, .hs-media is a clean ~1.25-1.50 landscape cinema frame above .hs-deck,
  // so cover crops minimally (~1.25x) and smoothly pans from centered box (0.50) to right-side tart (0.76).
  const computeRect = (bmp, floatIdx) => {
    const iw = bmp.width || bmp.naturalWidth;
    const ih = bmp.height || bmp.naturalHeight;
    if (!iw || !ih) return null;
    const cw = canvasW;
    const ch = canvasH;
    const cAspect = cw / ch;
    const iAspect = iw / ih;
    const compact = window.innerWidth < 768;

    const zoom = compact ? 1 : (1.075 + 0.022 * Math.sin(clamp01(floatIdx / (TOTAL - 1)) * Math.PI));
    const dw = (cAspect > iAspect ? cw : ch * iAspect) * zoom;
    const dh = dw / iAspect;

    // On full-screen portrait mobile, keep box centered (0.50) then smoothly track floating tart right (0.685)
    const panPlum = smoothstep(126, 174, floatIdx);
    const subjectX = compact ? lerp(0.5, 0.685, panPlum) : 0.5;
    const dx = Math.max(cw - dw, Math.min(0, cw * 0.5 - dw * subjectX));
    const dy = (ch - dh) * 0.5;
    return { dx, dy, dw, dh };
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
    ctx.fillStyle = floatIdx >= 150 ? "#5D1B2F" : "#F8EFDC";
    ctx.fillRect(0, 0, canvasW, canvasH);
    ctx.drawImage(frames[a], rect.dx, rect.dy, rect.dw, rect.dh);

    // Sub-frame optical crossfade for silk-smooth 60Hz/120Hz continuous motion
    if (b !== a && frac > 0.008) {
      const blendAlpha = frac * frac * (3 - 2 * frac);
      ctx.globalAlpha = blendAlpha;
      ctx.drawImage(frames[b], rect.dx, rect.dy, rect.dw, rect.dh);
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

    stage.dataset.act = p < 0.56 ? "cream" : "plum";
    if (barEl) barEl.style.transform = `scaleX(${Math.max(0.015, p).toFixed(4)})`;

    // Beat 0: Compact opening card lifts gently up & out on first scroll (never pushes down into bottom controls!)
    const compact = window.innerWidth < 768;
    const introA = 1 - smoothstep(0.015, compact ? 0.09 : 0.14, p);
    applyKinetic(introEl, introA, -10 * (1 - introA), 1, true);

    // Beat 1: Brand Reveal "Your Huckleberry" floats cleanly in the top cream sky (0.24 -> 0.44)
    const titleA = ramp(p, 0.23, 0.29, 0.40, 0.45);
    const titleRise = (1 - smoothstep(0.23, 0.36, p)) * 14;
    const titleScale = 0.97 + 0.03 * smoothstep(0.23, 0.36, p);
    applyKinetic(titleEl, titleA, titleRise, titleScale, false);

    // Beat 2 (0.45 -> 0.63): Uninterrupted full-screen levitation & cream-to-plum sweep!
    // Beat 3 (0.63 -> 0.83): Sleek compact craft highlights on deep plum
    const railStart = compact ? 0.64 : 0.61;
    const railA = ramp(p, railStart, railStart + 0.045, 0.79, 0.835);
    const railY = (1 - smoothstep(railStart, railStart + 0.045, p)) * 14 - smoothstep(0.79, 0.835, p) * 12;
    applyKinetic(railEl, railA, railY, 1, false);
    if (railA > 0.01) {
      const activeStep = p < 0.70 ? 0 : (p < 0.76 ? 1 : 2);
      steps.forEach((el, i) => {
        el.classList.toggle("is-current", i === activeStep);
        el.classList.toggle("is-done", i < activeStep);
      });
    }

    // Beat 4: Finale Direct Tart Order Card (0.84 -> 1.00)
    const buyA = smoothstep(0.84, 0.895, p);
    applyKinetic(buyEl, buyA, 16 * (1 - buyA), 0.985 + 0.015 * buyA, true);

    // Sync 4 chapter jump buttons (Unwrap | Float | Craft | Order)
    const jumpIdx = p < 0.47 ? 0 : (p < 0.62 ? 1 : (p < 0.83 ? 2 : 3));
    jumpBtns.forEach((b, i) => b.classList.toggle("is-active", i === jumpIdx));
  };

  // GPU-predecoded streaming loader with dynamic lookahead priority + off-screen pause
  let activeLoads = 0;
  const MAX_CONCURRENT = 12;
  const order = [];
  const checkStageInViewport = () => {
    const r = stage.getBoundingClientRect();
    const navH = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--nav-height")) || 70;
    return r.bottom > navH + 4 && r.top < window.innerHeight;
  };
  let stageVisible = checkStageInViewport();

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
    // Pause background frame downloads once visitor scrolls past or skips #hero-stage
    stageVisible = checkStageInViewport();
    if (!stageVisible && !reducedMotion) return;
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

  if ("IntersectionObserver" in window) {
    const stageVisIo = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        const wasVisible = stageVisible;
        stageVisible = entry.isIntersecting;
        if (stageVisible && !wasVisible && !reducedMotion) {
          rebuildOrder(Math.round(computeScrollProgress() * (TOTAL - 1)));
          pumpLoader();
        }
      },
      { rootMargin: "-72px 0px 0px 0px", threshold: 0 }
    );
    stageVisIo.observe(stage);
  }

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
    requestAnimationFrame(() => pumpLoader());
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  window.addEventListener("resize", () => {
    resizeCanvas();
    drawFrame(curP * (TOTAL - 1));
  });
})();
