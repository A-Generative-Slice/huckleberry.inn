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
    // Cap DPR at 1.5 on mobile for rock-solid 60fps/120fps GPU blit performance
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

  // Compute exact draw rect for both desktop (full-bleed cover) and portrait phones (comfortable zoomed-out studio stage)
  const computeRect = (bmp, floatIdx) => {
    const iw = bmp.width || bmp.naturalWidth;
    const ih = bmp.height || bmp.naturalHeight;
    if (!iw || !ih) return null;
    const cw = canvasW;
    const ch = canvasH;
    const cAspect = cw / ch;
    const iAspect = iw / ih;

    // Desktop / landscape: full-bleed cover with subtle kinetic breath
    if (cAspect >= 1.05) {
      const zoom = 1 + 0.022 * Math.sin(clamp01(floatIdx / (TOTAL - 1)) * Math.PI);
      const dw = (cAspect > iAspect ? cw : ch * iAspect) * zoom;
      const dh = dw / iAspect;
      return { dx: (cw - dw) * 0.5, dy: (ch - dh) * 0.5, dw, dh, feather: 0 };
    }

    // Portrait mobile: smoothly dolly OUT from full-bleed closed box (f001..f042)
    // to a comfortable wide studio frame showing full open box, chocolate rain, levitation,
    // and dead-centered floating Belgian ingredients cleanly above the Order Card!
    const coverW = ch * iAspect;
    const dollyOut = smoothstep(4, 42, floatIdx);
    const panPlum = smoothstep(130, 174, floatIdx);
    const buyLift = smoothstep(190, 212, floatIdx);

    const wideBoxW = cw * 1.32;
    const plumClusterW = cw * 1.66;
    const targetW = lerp(wideBoxW, plumClusterW, panPlum);
    const dw = lerp(coverW, targetW, dollyOut);
    const dh = dw / iAspect;

    const subjectX = lerp(0.5, 0.69, panPlum);
    const dx = Math.max(cw - dw, Math.min(0, cw * 0.5 - dw * subjectX));
    const centerY = lerp(0.5, lerp(0.52, lerp(0.33, 0.25, buyLift), panPlum), dollyOut);
    const dy = ch * centerY - dh * 0.5;

    return { dx, dy, dw, dh, feather: dollyOut, featherFrac: lerp(0.09, 0.16, panPlum) };
  };

  const blendBgRgb = (floatIdx) => {
    const t = smoothstep(132, 166, floatIdx);
    const r = Math.round(lerp(251, 94, t));
    const g = Math.round(lerp(243, 29, t));
    const b = Math.round(lerp(225, 48, t));
    return [r, g, b];
  };

  const drawFeather = (rect, rgb) => {
    if (!rect || rect.feather <= 0.02) return;
    const [r, g, b] = rgb;
    const edge = Math.max(12, rect.dh * (rect.featherFrac || 0.12));
    const solid = `rgba(${r},${g},${b},${rect.feather.toFixed(3)})`;
    const clear = `rgba(${r},${g},${b},0)`;

    const topGrad = ctx.createLinearGradient(0, rect.dy - 2, 0, rect.dy + edge);
    topGrad.addColorStop(0, solid);
    topGrad.addColorStop(0.15, solid);
    topGrad.addColorStop(1, clear);
    ctx.fillStyle = topGrad;
    ctx.fillRect(0, rect.dy - 2, canvasW, edge + 2);

    const botY = rect.dy + rect.dh;
    const botGrad = ctx.createLinearGradient(0, botY - edge, 0, botY + 3);
    botGrad.addColorStop(0, clear);
    botGrad.addColorStop(0.85, solid);
    botGrad.addColorStop(1, solid);
    ctx.fillStyle = botGrad;
    ctx.fillRect(0, botY - edge, canvasW, edge + 3);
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
    const rgb = blendBgRgb(floatIdx);

    ctx.globalAlpha = 1;
    ctx.fillStyle = `rgb(${rgb[0]},${rgb[1]},${rgb[2]})`;
    ctx.fillRect(0, 0, canvasW, canvasH);
    ctx.drawImage(frames[a], rect.dx, rect.dy, rect.dw, rect.dh);

    // Sub-frame optical crossfade for silk-smooth 60Hz/120Hz continuous motion
    if (b !== a && frac > 0.008) {
      const blendAlpha = frac * frac * (3 - 2 * frac);
      ctx.globalAlpha = blendAlpha;
      ctx.drawImage(frames[b], rect.dx, rect.dy, rect.dw, rect.dh);
      ctx.globalAlpha = 1;
    }

    // Softly blend top/bottom edges into seamless studio cream/plum on portrait mobile
    drawFeather(rect, rgb);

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

    // Beat 0: Opening H1 lifts smoothly away as the box lid rises (0.00 -> 0.13)
    const introA = 1 - smoothstep(0.02, 0.13, p);
    applyKinetic(introEl, introA, -28 * (1 - introA), 1, true);

    // Beat 1: Giant "Your Huckleberry" floats in the open cream sky during chocolate rain (0.17 -> 0.46)
    const titleA = ramp(p, 0.17, 0.25, 0.41, 0.465);
    const titleRise = (1 - smoothstep(0.17, 0.40, p)) * 24;
    const titleScale = 0.96 + 0.06 * smoothstep(0.17, 0.40, p);
    applyKinetic(titleEl, titleA, titleRise, titleScale, false);

    // Beat 2 (0.47 -> 0.59): Uninterrupted levitation sweep from cream box into deep plum cyclorama
    // Beat 3 (0.59 -> 0.83): 3-step craft highlights beside floating Belgian ingredients
    const railA = ramp(p, 0.59, 0.64, 0.79, 0.835);
    const railY = (1 - smoothstep(0.59, 0.64, p)) * 20 - smoothstep(0.79, 0.835, p) * 18;
    applyKinetic(railEl, railA, railY, 1, false);
    if (railA > 0.01) {
      const activeStep = p < 0.675 ? 0 : (p < 0.75 ? 1 : 2);
      steps.forEach((el, i) => {
        el.classList.toggle("is-current", i === activeStep);
        el.classList.toggle("is-done", i < activeStep);
      });
    }

    // Beat 4 (0.82 -> 1.00): Direct Tart Buy Card glides cleanly below/beside zero-gravity ingredients
    const buyA = smoothstep(0.82, 0.88, p);
    applyKinetic(buyEl, buyA, 24 * (1 - buyA), 0.985 + 0.015 * buyA, true);

    // Sync 4 chapter jump buttons (Unwrap | Levitate | Ingredients | Order Tart)
    const jumpIdx = p < 0.47 ? 0 : (p < 0.61 ? 1 : (p < 0.825 ? 2 : 3));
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
