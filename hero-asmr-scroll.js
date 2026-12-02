/**
 * Your Huckleberry — Scroll-Scrubbed Berry-to-Lotus Cake Cinema Engine (v9.4.0)
 * Uses clean non-overlapping frames:
 *  - Berry Cake: frames 1..38
 *  - Lotus Biscoff Cake: frames 68..120 (skips source fade 39..67)
 *  - Bomb Cake vertical slice separation & Lotus layer reassembly transition
 */
(function () {
  "use strict";

  const FRAME_INDICES = [];
  for (let i = 1; i <= 38; i++) FRAME_INDICES.push(i);
  for (let i = 68; i <= 120; i++) FRAME_INDICES.push(i);

  const BERRY_END_POS = 38; // indices 0..37 are Berry (38 frames), 38..90 are Lotus (53 frames)
  const TOTAL_FRAMES = FRAME_INDICES.length;
  const FRAME_URL = (frameNum) => `assets/frames/cake_${String(frameNum).padStart(3, "0")}.webp`;

  const CHAPTERS = [
    { progress: 0.16 },
    { progress: 0.78 }
  ];

  function initCakeScrollHero() {
    const track = document.querySelector(".yh-asmr-hero-track");
    const sticky = document.getElementById("yh-asmr-sticky");
    const canvas = document.getElementById("yh-asmr-canvas");
    const poster = document.getElementById("yh-asmr-poster");
    const progressBar = document.getElementById("yh-asmr-progress-fill");
    const chapterCards = Array.from(document.querySelectorAll(".yh-asmr-chapter"));
    const scrubTabs = Array.from(document.querySelectorAll(".yh-asmr-tab"));
    const scrollCueBtn = document.getElementById("yh-hero-scroll-btn");

    if (!track || !sticky || !canvas) return;

    const prefersReduced =
      window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) {
      sticky.classList.add("is-reduced-motion");
      if (poster) poster.style.opacity = "1";
      return;
    }

    const ctx = canvas.getContext("2d", { alpha: false, desynchronized: true });
    if (!ctx) return;

    const isCoarse = window.matchMedia && window.matchMedia("(pointer: coarse)").matches;
    const frames = new Array(TOTAL_FRAMES);
    const loadedFlags = new Array(TOTAL_FRAMES).fill(false);

    const state = {
      width: 0,
      height: 0,
      dpr: 1,
      targetFrame: 0,
      currentFrame: 0,
      lastDrawnKey: "",
      scrollProgress: 0,
      pointerX: 0,
      pointerY: 0,
      targetPointerX: 0,
      targetPointerY: 0,
      isVisible: true,
      firstFrameReady: false
    };

    function loadFrame(idx, highPriority) {
      if (idx < 0 || idx >= TOTAL_FRAMES || frames[idx]) return;
      const img = new Image();
      img.decoding = "async";
      if (highPriority) img.fetchPriority = "high";
      img.onload = () => {
        loadedFlags[idx] = true;
        if (!state.firstFrameReady && idx === 0) {
          state.firstFrameReady = true;
          sticky.classList.add("is-canvas-ready");
          drawStage(0, true);
        } else if (Math.abs(idx - Math.round(state.currentFrame)) <= 3) {
          state.lastDrawnKey = "";
        }
      };
      img.src = FRAME_URL(FRAME_INDICES[idx]);
      frames[idx] = img;
    }

    // Load boundary & stride frames first so transition & scrub never stall
    loadFrame(0, true);
    loadFrame(BERRY_END_POS - 1, true);
    loadFrame(BERRY_END_POS, true);
    loadFrame(TOTAL_FRAMES - 1, true);
    for (let i = 0; i < TOTAL_FRAMES; i += 3) loadFrame(i, true);

    let nextBatch = 0;
    function loadRemainingBatch() {
      const end = Math.min(TOTAL_FRAMES, nextBatch + 16);
      for (let i = nextBatch; i < end; i++) loadFrame(i, false);
      nextBatch = end;
      if (nextBatch < TOTAL_FRAMES) {
        if ("requestIdleCallback" in window) {
          window.requestIdleCallback(loadRemainingBatch, { timeout: 220 });
        } else {
          setTimeout(loadRemainingBatch, 60);
        }
      }
    }
    setTimeout(loadRemainingBatch, 160);

    function findNearestLoaded(targetIdx) {
      if (loadedFlags[targetIdx]) return targetIdx;
      for (let d = 1; d < TOTAL_FRAMES; d++) {
        if (targetIdx - d >= 0 && loadedFlags[targetIdx - d]) return targetIdx - d;
        if (targetIdx + d < TOTAL_FRAMES && loadedFlags[targetIdx + d]) return targetIdx + d;
      }
      return -1;
    }

    function resize() {
      const rect = sticky.getBoundingClientRect();
      const w = Math.max(280, Math.round(rect.width || window.innerWidth));
      const h = Math.max(360, Math.round(rect.height || window.innerHeight));
      const dpr = Math.min(window.devicePixelRatio || 1, isCoarse || w <= 768 ? 1.5 : 2);

      state.width = w;
      state.height = h;
      state.dpr = dpr;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      state.lastDrawnKey = "";
    }

    let sliceBuf = null;
    let sliceCtx = null;

    const BERRY_SLICES = [
      { xMin: 0.23, xMax: 0.83, yMin: 0.740, yMax: 0.955, mask: "plate", cutFill: null },
      { xMin: 0.32, xMax: 0.73, yMin: 0.535, yMax: 0.755, mask: "tier", cutFill: "rgba(235, 223, 203, 0.9)" },
      { xMin: 0.325, xMax: 0.725, yMin: 0.350, yMax: 0.540, mask: "tier", cutFill: "rgba(241, 232, 216, 0.92)" },
      { xMin: 0.335, xMax: 0.715, yMin: 0.155, yMax: 0.355, mask: "dome", cutFill: "rgba(232, 220, 200, 0.88)" }
    ];

    const LOTUS_SLICES = [
      { xMin: 0.125, xMax: 0.905, yMin: 0.755, yMax: 0.955, mask: "plate", cutFill: null },
      { xMin: 0.175, xMax: 0.845, yMin: 0.610, yMax: 0.785, mask: "tier", cutFill: "rgba(181, 126, 76, 0.88)" },
      { xMin: 0.175, xMax: 0.845, yMin: 0.440, yMax: 0.625, mask: "tier", cutFill: "rgba(235, 215, 186, 0.92)" },
      { xMin: 0.190, xMax: 0.820, yMin: 0.165, yMax: 0.455, mask: "dome", cutFill: "rgba(220, 175, 128, 0.88)" }
    ];

    function clamp01(v) {
      return v < 0 ? 0 : v > 1 ? 1 : v;
    }

    function easeOutCubic(t) {
      const c = clamp01(t);
      return 1 - Math.pow(1 - c, 3);
    }

    function easeInCubic(t) {
      const c = clamp01(t);
      return c * c * c;
    }

    function easeInOutCubic(t) {
      const c = clamp01(t);
      return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
    }

    function ensureSliceBuffer(w, h) {
      if (!sliceBuf) {
        sliceBuf = document.createElement("canvas");
        sliceCtx = sliceBuf.getContext("2d");
      }
      if (sliceBuf.width !== w || sliceBuf.height !== h) {
        sliceBuf.width = w;
        sliceBuf.height = h;
      }
      return sliceCtx;
    }

    function computeStageRect(img, scaleExtra) {
      const w = state.width;
      const h = state.height;
      const iw = img.naturalWidth;
      const ih = img.naturalHeight;
      const canvasAspect = w / Math.max(1, h);

      if (canvasAspect >= 1.05) {
        const scale = Math.max(w / iw, h / ih) * (1.035 * scaleExtra);
        const dw = iw * scale;
        const dh = ih * scale;
        const dx = (w - dw) * 0.5 - state.pointerX * 10;
        const dy = (h - dh) * 0.5 - state.pointerY * 7;
        return { w, h, iw, ih, dw, dh, dx, dy, isPortrait: false };
      }

      const scale = (w / iw) * 1.34 * scaleExtra;
      const dw = iw * scale;
      const dh = ih * scale;
      const dx = (w - dw) * 0.5 - state.pointerX * 6;
      const dy = h * 0.43 - dh * 0.5;
      return { w, h, iw, ih, dw, dh, dx, dy, isPortrait: true };
    }

    function paintSingleImage(img, scaleExtra) {
      if (!img || !img.naturalWidth) return;
      const r = computeStageRect(img, scaleExtra);
      if (r.isPortrait) {
        const strip = Math.max(8, Math.round(r.ih * 0.04));
        const topH = Math.max(0, r.dy + 6);
        const botStart = r.dy + r.dh - 6;
        const botH = Math.max(0, r.h - botStart);
        if (topH > 0) ctx.drawImage(img, 0, 0, r.iw, strip, r.dx, 0, r.dw, topH);
        if (botH > 0) ctx.drawImage(img, 0, r.ih - strip, r.iw, strip, r.dx, botStart, r.dw, botH);
      }
      ctx.drawImage(img, r.dx, r.dy, r.dw, r.dh);
    }

    function paintCleanBackdrop(img, r, alpha) {
      if (!img || !img.naturalWidth || alpha <= 0.01) return;
      // Stretch the clean outer studio margin column (zero cake pixels) to preserve natural vertical lighting gradient with zero horizontal seam
      const sxCol = Math.round(r.iw * 0.01);
      const swCol = Math.max(24, Math.round(r.iw * 0.08));

      ctx.save();
      ctx.globalAlpha = alpha;
      if (r.isPortrait) {
        const strip = Math.max(8, Math.round(r.ih * 0.04));
        const topH = Math.max(0, r.dy + 6);
        const botStart = r.dy + r.dh - 6;
        const botH = Math.max(0, r.h - botStart);
        if (topH > 0) ctx.drawImage(img, sxCol, 0, swCol, strip, 0, 0, r.w, topH);
        if (botH > 0) ctx.drawImage(img, sxCol, r.ih - strip, swCol, strip, 0, botStart, r.w, botH);
      }
      ctx.drawImage(img, sxCol, 0, swCol, r.ih, 0, r.dy, r.w, r.dh);
      ctx.restore();
    }

    function paintFeatheredSlice(img, r, slice, tr) {
      if (!img || !img.naturalWidth || tr.alpha <= 0.01) return;

      const sx = Math.round(r.iw * slice.xMin);
      const sw = Math.max(12, Math.round(r.iw * (slice.xMax - slice.xMin)));
      const sy = Math.round(r.ih * slice.yMin);
      const sh = Math.max(12, Math.round(r.ih * (slice.yMax - slice.yMin)));
      const sCtx = ensureSliceBuffer(sw, sh);

      sCtx.clearRect(0, 0, sw, sh);
      sCtx.globalCompositeOperation = "source-over";
      sCtx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);

      // Subtle painted buttercream/crumb thickness lip along floating bottom cut edge
      if (slice.cutFill && tr.edgeSep > 0.03) {
        const lipH = Math.min(8, sh * 0.08) * Math.min(1, tr.edgeSep);
        const lipGrad = sCtx.createLinearGradient(0, sh - lipH * 1.35, 0, sh);
        lipGrad.addColorStop(0, "rgba(255, 255, 255, 0)");
        lipGrad.addColorStop(1, slice.cutFill);
        sCtx.fillStyle = lipGrad;
        sCtx.fillRect(sw * 0.14, sh - lipH * 1.35, sw * 0.72, lipH * 1.35);
      }

      // Organic alpha feather so floating slices never carry sharp studio background corners
      sCtx.globalCompositeOperation = "destination-in";
      if (slice.mask === "dome") {
        sCtx.save();
        const cxm = sw * 0.5;
        const cym = sh * 0.76;
        const rx = sw * 0.49;
        const ry = sh * 0.70;
        sCtx.translate(cxm, cym);
        sCtx.scale(1, ry / Math.max(1, rx));
        const dm = sCtx.createRadialGradient(0, 0, rx * 0.70, 0, 0, rx);
        dm.addColorStop(0, "rgba(0, 0, 0, 1)");
        dm.addColorStop(0.72, "rgba(0, 0, 0, 1)");
        dm.addColorStop(1, "rgba(0, 0, 0, 0)");
        sCtx.fillStyle = dm;
        sCtx.beginPath();
        sCtx.arc(0, 0, rx, 0, Math.PI * 2);
        sCtx.fill();
        sCtx.restore();
      } else {
        const hMask = sCtx.createLinearGradient(0, 0, sw, 0);
        const edgePad = slice.mask === "plate" ? 0.045 : 0.085;
        hMask.addColorStop(0, "rgba(0, 0, 0, 0)");
        hMask.addColorStop(edgePad, "rgba(0, 0, 0, 1)");
        hMask.addColorStop(1 - edgePad, "rgba(0, 0, 0, 1)");
        hMask.addColorStop(1, "rgba(0, 0, 0, 0)");
        sCtx.fillStyle = hMask;
        sCtx.fillRect(0, 0, sw, sh);

        if (slice.cutFill && tr.edgeSep > 0.02) {
          const vMask = sCtx.createLinearGradient(0, 0, 0, sh);
          vMask.addColorStop(0, "rgba(0, 0, 0, 0.35)");
          vMask.addColorStop(0.06, "rgba(0, 0, 0, 1)");
          vMask.addColorStop(0.94, "rgba(0, 0, 0, 1)");
          vMask.addColorStop(1, "rgba(0, 0, 0, 0.55)");
          sCtx.fillStyle = vMask;
          sCtx.fillRect(0, 0, sw, sh);
        }
      }
      sCtx.globalCompositeOperation = "source-over";

      const dwSlice = r.dw * (slice.xMax - slice.xMin);
      const dhSlice = r.dh * (slice.yMax - slice.yMin);
      const cx = r.dx + r.dw * ((slice.xMin + slice.xMax) * 0.5) + tr.shiftX;
      const cy = r.dy + r.dh * ((slice.yMin + slice.yMax) * 0.5) + tr.shiftY;

      // Cast subtle elliptical shadow onto layer below while suspended
      if (tr.shadowAlpha > 0.01) {
        ctx.save();
        ctx.globalAlpha = tr.alpha * tr.shadowAlpha;
        ctx.translate(cx, cy + dhSlice * 0.50);
        ctx.rotate(tr.rotRad * 0.35);
        const rx = dwSlice * 0.34 * tr.scale;
        const ry = Math.max(5, dhSlice * 0.13 * tr.scale);
        const sg = ctx.createRadialGradient(0, 0, rx * 0.1, 0, 0, rx);
        sg.addColorStop(0, "rgba(32, 22, 16, 0.45)");
        sg.addColorStop(1, "rgba(32, 22, 16, 0)");
        ctx.fillStyle = sg;
        ctx.scale(1, ry / Math.max(1, rx));
        ctx.beginPath();
        ctx.arc(0, 0, rx, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      ctx.save();
      ctx.globalAlpha = tr.alpha;
      ctx.translate(cx, cy);
      ctx.rotate(rotRadSafe(tr.rotRad));
      ctx.scale(tr.scale, tr.scale);
      ctx.drawImage(sliceBuf, -dwSlice * 0.5, -dhSlice * 0.5, dwSlice, dhSlice);
      ctx.restore();
    }

    function rotRadSafe(v) {
      return Number.isFinite(v) ? v : 0;
    }

    function drawBombCakeTransition(berryImg, lotusImg, u) {
      const rB = computeStageRect(berryImg, 1);
      const rL = lotusImg && lotusImg.naturalWidth ? computeStageRect(lotusImg, 1) : rB;
      // Dynamically keep crown slice comfortably below the sticky navbar across phones, foldables, tablets & desktops
      const headroom = rB.isPortrait
        ? Math.max(0.55, Math.min(1.0, (rB.dy + rB.dh * 0.14 - 46) / Math.max(1, rB.dh * 0.30)))
        : 0.54;

      // Smooth seamless background cyclorama warmth shift around midpoint (strictly behind cakes)
      const bgMix = easeInOutCubic(clamp01((u - 0.38) / 0.22));
      paintCleanBackdrop(berryImg, rB, 1 - bgMix);
      if (bgMix > 0.01) paintCleanBackdrop(lotusImg, rL, bgMix);

      // Phase A (u = 0..0.48): ONLY Berry Cake slices burst apart upward and exit cleanly — zero Lotus overlap
      if (u <= 0.48) {
        const liftT = easeOutCubic(clamp01(u / 0.28));
        const exitBase = clamp01((u - 0.28) / 0.20);

        const berryBaseShiftY = rB.dh * (0.04 * liftT + 0.16 * easeInCubic(exitBase));
        paintFeatheredSlice(berryImg, rB, BERRY_SLICES[0], {
          shiftX: 0,
          shiftY: berryBaseShiftY,
          rotRad: 0,
          scale: 1 - 0.04 * easeInCubic(exitBase),
          alpha: 1 - easeInCubic(clamp01((u - 0.32) / 0.15)),
          shadowAlpha: 0,
          edgeSep: 0
        });

        const berrySpecs = [
          { idx: 1, sx: -0.032, sy: -0.075, rot: -0.036, exitDelay: 0.06 },
          { idx: 2, sx: 0.038, sy: -0.18, rot: 0.048, exitDelay: 0.03 },
          { idx: 3, sx: -0.028, sy: -0.30, rot: -0.058, exitDelay: 0.0 }
        ];

        for (let i = 0; i < berrySpecs.length; i++) {
          const sp = berrySpecs[i];
          const localExit = easeInCubic(clamp01((exitBase - sp.exitDelay) / Math.max(0.1, 1 - sp.exitDelay)));
          paintFeatheredSlice(berryImg, rB, BERRY_SLICES[sp.idx], {
            shiftX: rB.dw * sp.sx * liftT + rB.dw * (sp.sx * 1.2) * localExit,
            shiftY: rB.dh * sp.sy * headroom * liftT - rB.dh * 0.62 * localExit,
            rotRad: sp.rot * liftT * (1 + 0.3 * localExit),
            scale: (1 + 0.025 * liftT) * (1 - 0.2 * localExit),
            alpha: 1 - easeInCubic(localExit),
            shadowAlpha: Math.max(0, 0.28 * liftT * (1 - localExit)),
            edgeSep: liftT
          });
        }
      }

      // Phase B (u = 0.485..1.0): ONLY Lotus Biscoff slices drop in staggered into Bomb Cake suspension & assemble cleanly
      if (u >= 0.485 && lotusImg && lotusImg.naturalWidth) {
        const plateRise = easeOutCubic(clamp01((u - 0.485) / 0.18));
        const plateSettle = easeInOutCubic(clamp01((u - 0.70) / 0.26));
        const bounce = Math.sin(clamp01((u - 0.74) / 0.22) * Math.PI) * 0.02;

        paintFeatheredSlice(lotusImg, rL, LOTUS_SLICES[0], {
          shiftX: 0,
          shiftY: rL.dh * (0.14 * (1 - plateRise) + 0.032 * (1 - plateSettle) + bounce),
          rotRad: 0,
          scale: 0.96 + 0.04 * plateRise,
          alpha: clamp01((u - 0.485) / 0.10),
          shadowAlpha: 0,
          edgeSep: 0
        });

        const lotusSpecs = [
          { idx: 1, sx: 0.032, sy: -0.08, rot: 0.036, dropStart: 0.49, settleStart: 0.68, settleLen: 0.22 },
          { idx: 2, sx: -0.04, sy: -0.185, rot: -0.046, dropStart: 0.515, settleStart: 0.73, settleLen: 0.22 },
          { idx: 3, sx: 0.03, sy: -0.30, rot: 0.056, dropStart: 0.54, settleStart: 0.78, settleLen: 0.22 }
        ];

        for (let i = 0; i < lotusSpecs.length; i++) {
          const sp = lotusSpecs[i];
          const dropIn = easeOutCubic(clamp01((u - sp.dropStart) / 0.16));
          const settle = easeInOutCubic(clamp01((u - sp.settleStart) / sp.settleLen));
          const airFactor = (1 - settle) * dropIn;
          const entryOffsetY = -0.56 * rL.dh * (1 - dropIn);
          const seatCompression = Math.sin(clamp01((u - sp.settleStart) / sp.settleLen) * Math.PI) * 0.014;

          paintFeatheredSlice(lotusImg, rL, LOTUS_SLICES[sp.idx], {
            shiftX: rL.dw * sp.sx * airFactor,
            shiftY: rL.dh * (sp.sy * headroom * airFactor + seatCompression) + entryOffsetY,
            rotRad: sp.rot * airFactor,
            scale: 0.86 + 0.16 * dropIn - 0.02 * settle,
            alpha: clamp01((u - sp.dropStart) / 0.08),
            shadowAlpha: 0.26 * airFactor,
            edgeSep: airFactor
          });
        }
      }

      // Edge-seal first/last 4% so endpoints match un-sliced studio frames pixel-for-pixel
      if (u < 0.04) {
        ctx.save();
        ctx.globalAlpha = 1 - u / 0.04;
        paintSingleImage(berryImg, 1);
        ctx.restore();
      } else if (u > 0.96 && lotusImg && lotusImg.naturalWidth) {
        ctx.save();
        ctx.globalAlpha = (u - 0.96) / 0.04;
        paintSingleImage(lotusImg, 1);
        ctx.restore();
      }
    }

    function drawStage(rawProgress, force) {
      const p = clamp01(rawProgress);
      const w = state.width;
      const h = state.height;
      if (!w || !h) return;

      // Berry rotation (0..0.37) -> Pinterest Bomb Cake slice burst & Lotus reassembly (0.37..0.63) -> Lotus rosette build (0.63..1.0)
      const bombStart = 0.37;
      const bombEnd = 0.63;
      const key = `${p.toFixed(4)}|${state.pointerX.toFixed(3)}|${state.pointerY.toFixed(3)}`;
      if (!force && key === state.lastDrawnKey) return;

      ctx.fillStyle = "#e7e2d9";
      ctx.fillRect(0, 0, w, h);

      if (p < bombStart) {
        const localU = p / bombStart;
        const bIdx = findNearestLoaded(Math.min(BERRY_END_POS - 1, Math.round(localU * (BERRY_END_POS - 1))));
        if (bIdx >= 0) paintSingleImage(frames[bIdx], 1);
      } else if (p <= bombEnd) {
        const u = (p - bombStart) / (bombEnd - bombStart);
        const berryIdx = findNearestLoaded(BERRY_END_POS - 1);
        const lotusIdx = findNearestLoaded(BERRY_END_POS);
        if (berryIdx >= 0 && lotusIdx >= 0) {
          drawBombCakeTransition(frames[berryIdx], frames[lotusIdx], u);
        } else if (berryIdx >= 0) {
          paintSingleImage(frames[berryIdx], 1);
        }
      } else {
        const localU = (p - bombEnd) / (1 - bombEnd);
        const lotusLen = TOTAL_FRAMES - BERRY_END_POS;
        const lIdx = findNearestLoaded(
          Math.min(TOTAL_FRAMES - 1, BERRY_END_POS + Math.round(localU * (lotusLen - 1)))
        );
        if (lIdx >= 0) paintSingleImage(frames[lIdx], 1);
      }

      if (!force) state.lastDrawnKey = key;
    }

    function syncChaptersUI(progress) {
      if (progressBar) {
        progressBar.style.transform = `scaleX(${Math.max(0.02, Math.min(1, progress))})`;
      }

      const activeIdx = progress >= 0.49 ? 1 : 0;
      chapterCards.forEach((card, i) => card.classList.toggle("is-active", i === activeIdx));
      scrubTabs.forEach((tab, i) => {
        tab.classList.toggle("is-active", i === activeIdx);
        tab.setAttribute("aria-pressed", i === activeIdx ? "true" : "false");
      });
    }

    function boostPreload() {
      if (nextBatch >= TOTAL_FRAMES) return;
      for (let i = nextBatch; i < TOTAL_FRAMES; i++) loadFrame(i, true);
      nextBatch = TOTAL_FRAMES;
    }

    function setProgress(p) {
      const clamped = Math.max(0, Math.min(1, p || 0));
      if (clamped > 0.015) boostPreload();
      state.scrollProgress = clamped;
      state.targetFrame = clamped;
      syncChaptersUI(clamped);
    }

    function readFallbackProgress() {
      if (window.ScrollTrigger && window.ScrollTrigger.getById("yh-asmr-scroll")) return;
      const rect = track.getBoundingClientRect();
      const scrollable = Math.max(1, rect.height - window.innerHeight);
      setProgress(-rect.top / scrollable);
    }

    window.addEventListener("scroll", readFallbackProgress, { passive: true });

    if (!isCoarse) {
      sticky.addEventListener(
        "pointermove",
        (e) => {
          if (e.pointerType && e.pointerType !== "mouse" && e.pointerType !== "pen") return;
          const r = sticky.getBoundingClientRect();
          if (!r.width || !r.height) return;
          state.targetPointerX = ((e.clientX - r.left) / r.width - 0.5) * 2;
          state.targetPointerY = ((e.clientY - r.top) / r.height - 0.5) * 2;
        },
        { passive: true }
      );
      sticky.addEventListener("pointerleave", () => {
        state.targetPointerX = 0;
        state.targetPointerY = 0;
      });
    }

    scrubTabs.forEach((tab, idx) => {
      tab.addEventListener("click", () => {
        const ch = CHAPTERS[idx] || CHAPTERS[0];
        const scrollable = Math.max(0, track.offsetHeight - window.innerHeight);
        const destY = track.offsetTop + scrollable * ch.progress;
        if (window.__yhLenis && typeof window.__yhLenis.scrollTo === "function") {
          window.__yhLenis.scrollTo(destY, { duration: 1.0 });
        } else {
          window.scrollTo({ top: destY, behavior: "smooth" });
        }
      });
    });

    if (scrollCueBtn) {
      scrollCueBtn.addEventListener("click", () => {
        const target = document.getElementById("atelier-story");
        if (!target) return;
        if (window.__yhLenis && typeof window.__yhLenis.scrollTo === "function") {
          window.__yhLenis.scrollTo(target, { offset: -64, duration: 1.05 });
        } else {
          target.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      });
    }

    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver(
        (entries) => {
          state.isVisible = entries[0] ? entries[0].isIntersecting : true;
          if (state.isVisible && !document.hidden) startLoop();
          else stopLoop();
        },
        { threshold: 0.01 }
      );
      io.observe(track);
    }

    document.addEventListener("visibilitychange", () => {
      if (document.hidden) stopLoop();
      else if (state.isVisible) startLoop();
    });

    let rafId = null;
    function tick() {
      if (!state.isVisible || document.hidden) {
        rafId = null;
        return;
      }

      state.currentFrame += (state.targetFrame - state.currentFrame) * (isCoarse ? 0.24 : 0.18);
      state.pointerX += (state.targetPointerX - state.pointerX) * 0.1;
      state.pointerY += (state.targetPointerY - state.pointerY) * 0.1;

      if (state.firstFrameReady) {
        drawStage(state.currentFrame, false);
      }

      rafId = requestAnimationFrame(tick);
    }

    function startLoop() {
      if (rafId !== null) return;
      rafId = requestAnimationFrame(tick);
    }

    function stopLoop() {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    }

    resize();
    let rTimer = null;
    window.addEventListener("resize", () => {
      clearTimeout(rTimer);
      rTimer = setTimeout(resize, 110);
    });

    syncChaptersUI(0);
    startLoop();

    window.yhAsmrHero = {
      setProgress,
      getProgress: () => state.scrollProgress,
      getLoadedCount: () => loadedFlags.filter(Boolean).length,
      totalFrames: TOTAL_FRAMES
    };
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initCakeScrollHero);
  } else {
    initCakeScrollHero();
  }
})();
