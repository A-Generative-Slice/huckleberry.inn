/**
 * Your Huckleberry — 60fps Scroll-Scrubbed ASMR Cake Cinema Engine (hero-asmr-scroll.js)
 * Features:
 *  - Preloads 120 watermark-free 1280x720 WebP frames (progressive stride-4 boost for instant scrub)
 *  - Syncs scroll progress across .yh-asmr-hero-track to damped frame rendering on HiDPI canvas
 *  - Seamless mobile portrait (390x844) studio cream blend with uncropped silver platter framing
 *  - Interactive ASMR Sound & Cinema Auto-Play toggle using watermark-free stereo MP4 audio
 *  - Clickable 01 / 02 / 03 chapter timeline cues & full prefers-reduced-motion fallback
 */
(function () {
  "use strict";

  const TOTAL_FRAMES = 120;
  const FRAME_URL = (n) => `assets/frames/cake_${String(n).padStart(3, "0")}.webp`;

  const CHAPTERS = [
    { start: 0.0, end: 0.34, progress: 0.14 },
    { start: 0.34, end: 0.68, progress: 0.50 },
    { start: 0.68, end: 1.0, progress: 0.90 }
  ];

  function initAsmrHeroCinema() {
    const track = document.querySelector(".yh-asmr-hero-track");
    const sticky = document.getElementById("yh-asmr-sticky");
    const canvas = document.getElementById("yh-asmr-canvas");
    const poster = document.getElementById("yh-asmr-poster");
    const video = document.getElementById("yh-asmr-video");
    const soundBtn = document.getElementById("yh-asmr-sound-btn");
    const soundLabel = document.getElementById("yh-asmr-sound-label");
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
      lastDrawnIndex: -1,
      scrollProgress: 0,
      pointerX: 0,
      pointerY: 0,
      targetPointerX: 0,
      targetPointerY: 0,
      isVisible: true,
      isPlayingAudio: false,
      firstFrameReady: false
    };

    // -------------------------------------------------------------------------
    // Progressive Frame Loader (Keyframe stride-4 first for instant scrubbing)
    // -------------------------------------------------------------------------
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
          drawFrame(0, true);
        } else if (Math.abs(idx - Math.round(state.currentFrame)) <= 2) {
          state.lastDrawnIndex = -1;
        }
      };
      img.src = FRAME_URL(idx + 1);
      frames[idx] = img;
    }

    // Immediate frame 1 + key stride frames
    loadFrame(0, true);
    loadFrame(TOTAL_FRAMES - 1, true);
    for (let i = 0; i < TOTAL_FRAMES; i += 4) loadFrame(i, true);

    // Remaining frames loaded smoothly in chunks so mobile main thread never stalls
    let nextBatch = 0;
    function loadRemainingBatch() {
      const end = Math.min(TOTAL_FRAMES, nextBatch + 16);
      for (let i = nextBatch; i < end; i++) {
        loadFrame(i, false);
      }
      nextBatch = end;
      if (nextBatch < TOTAL_FRAMES) {
        if ("requestIdleCallback" in window) {
          window.requestIdleCallback(loadRemainingBatch, { timeout: 220 });
        } else {
          setTimeout(loadRemainingBatch, 60);
        }
      }
    }
    setTimeout(loadRemainingBatch, 180);

    function findNearestLoaded(targetIdx) {
      if (loadedFlags[targetIdx]) return targetIdx;
      for (let d = 1; d < TOTAL_FRAMES; d++) {
        if (targetIdx - d >= 0 && loadedFlags[targetIdx - d]) return targetIdx - d;
        if (targetIdx + d < TOTAL_FRAMES && loadedFlags[targetIdx + d]) return targetIdx + d;
      }
      return -1;
    }

    // -------------------------------------------------------------------------
    // HiDPI Responsive Canvas Resize & Drawing (Uncropped Portrait Studio Blend)
    // -------------------------------------------------------------------------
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
      state.lastDrawnIndex = -1;
    }

    function drawFrame(rawIndex, force) {
      const clamped = Math.max(0, Math.min(TOTAL_FRAMES - 1, Math.round(rawIndex)));
      const drawIdx = findNearestLoaded(clamped);
      if (drawIdx < 0) return;

      const img = frames[drawIdx];
      if (!img || !img.naturalWidth) return;

      const w = state.width;
      const h = state.height;
      const iw = img.naturalWidth;
      const ih = img.naturalHeight;

      // Paint base seamless studio backdrop (#e7e2d9)
      ctx.fillStyle = "#e7e2d9";
      ctx.fillRect(0, 0, w, h);

      const canvasAspect = w / Math.max(1, h);
      const imgAspect = iw / Math.max(1, ih);

      if (canvasAspect >= 1.05) {
        // Desktop / landscape: cinema cover with gentle whisper camera parallax
        const scale = Math.max(w / iw, h / ih) * 1.035;
        const dw = iw * scale;
        const dh = ih * scale;
        const dx = (w - dw) * 0.5 - state.pointerX * 10;
        const dy = (h - dh) * 0.5 - state.pointerY * 7;
        ctx.drawImage(img, dx, dy, dw, dh);
      } else {
        // Portrait mobile: extend each frame's own top wall & bottom tabletop vertically for 100% seamless fill
        const scale = (w / iw) * 1.34;
        const dw = iw * scale;
        const dh = ih * scale;
        const dx = (w - dw) * 0.5 - state.pointerX * 6;
        const dy = h * 0.43 - dh * 0.5;

        const strip = Math.max(8, Math.round(ih * 0.04));
        const topH = Math.max(0, dy + 6);
        const botStart = dy + dh - 6;
        const botH = Math.max(0, h - botStart);

        if (topH > 0) {
          ctx.drawImage(img, 0, 0, iw, strip, dx, 0, dw, topH);
        }
        if (botH > 0) {
          ctx.drawImage(img, 0, ih - strip, iw, strip, dx, botStart, dw, botH);
        }
        ctx.drawImage(img, dx, dy, dw, dh);
      }

      if (!force) state.lastDrawnIndex = drawIdx;
    }

    // -------------------------------------------------------------------------
    // Chapter Overlay & Timeline Indicators Sync
    // -------------------------------------------------------------------------
    function syncChaptersUI(progress) {
      if (progressBar) {
        progressBar.style.transform = `scaleX(${Math.max(0.02, Math.min(1, progress))})`;
      }

      let activeIdx = 0;
      if (progress >= 0.68) activeIdx = 2;
      else if (progress >= 0.34) activeIdx = 1;

      chapterCards.forEach((card, i) => {
        card.classList.toggle("is-active", i === activeIdx);
      });
      scrubTabs.forEach((tab, i) => {
        tab.classList.toggle("is-active", i === activeIdx);
        tab.setAttribute("aria-pressed", i === activeIdx ? "true" : "false");
      });
    }

    // -------------------------------------------------------------------------
    // Native Scroll / Lenis Fallback Progress Reader + GSAP ScrollTrigger Binding
    // -------------------------------------------------------------------------
    function setProgress(p) {
      const clamped = Math.max(0, Math.min(1, p || 0));
      state.scrollProgress = clamped;
      if (!state.isPlayingAudio) {
        state.targetFrame = clamped * (TOTAL_FRAMES - 1);
      }
      syncChaptersUI(clamped);
    }

    function readFallbackProgress() {
      if (window.ScrollTrigger && window.ScrollTrigger.getById("yh-asmr-scroll")) return;
      const rect = track.getBoundingClientRect();
      const scrollable = Math.max(1, rect.height - window.innerHeight);
      const raw = -rect.top / scrollable;
      setProgress(raw);
    }

    window.addEventListener("scroll", readFallbackProgress, { passive: true });

    // Subtle fine-pointer camera feel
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

    // -------------------------------------------------------------------------
    // Interactive ASMR Sound & Continuous Cinema Play Mode
    // -------------------------------------------------------------------------
    function stopAudioPlayback() {
      state.isPlayingAudio = false;
      sticky.classList.remove("is-asmr-playing");
      if (video && !video.paused) video.pause();
      if (soundBtn) soundBtn.setAttribute("aria-pressed", "false");
      if (soundLabel) soundLabel.textContent = "ASMR Sound";
      state.targetFrame = state.scrollProgress * (TOTAL_FRAMES - 1);
    }

    function startAudioPlayback() {
      if (!video) return;
      state.isPlayingAudio = true;
      sticky.classList.add("is-asmr-playing");
      if (soundBtn) soundBtn.setAttribute("aria-pressed", "true");
      if (soundLabel) soundLabel.textContent = "Playing ASMR";

      const dur = video.duration || 8.04;
      const startAt = state.scrollProgress > 0.96 ? 0 : state.scrollProgress * dur;
      try {
        video.currentTime = startAt;
        video.muted = false;
        video.loop = true;
        const p = video.play();
        if (p && typeof p.catch === "function") {
          p.catch(() => {
            stopAudioPlayback();
          });
        }
      } catch (_) {
        stopAudioPlayback();
      }
    }

    if (soundBtn) {
      soundBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        if (state.isPlayingAudio) stopAudioPlayback();
        else startAudioPlayback();
      });
    }

    // Clicking chapter indicators smoothly scrolls via Lenis (or native smooth) to that chapter
    scrubTabs.forEach((tab, idx) => {
      tab.addEventListener("click", () => {
        stopAudioPlayback();
        const ch = CHAPTERS[idx] || CHAPTERS[0];
        const scrollable = Math.max(0, track.offsetHeight - window.innerHeight);
        const destY = track.offsetTop + scrollable * ch.progress;
        if (window.__yhLenis && typeof window.__yhLenis.scrollTo === "function") {
          window.__yhLenis.scrollTo(destY, { duration: 1.05 });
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
          window.__yhLenis.scrollTo(target, { offset: -64, duration: 1.15 });
        } else {
          target.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      });
    }

    // Pause rendering cleanly when scrolled past hero or tab hidden
    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver(
        (entries) => {
          state.isVisible = entries[0] ? entries[0].isIntersecting : true;
          if (!state.isVisible && state.isPlayingAudio) {
            stopAudioPlayback();
          }
          if (state.isVisible && !document.hidden) startLoop();
          else stopLoop();
        },
        { threshold: 0.01 }
      );
      io.observe(track);
    }

    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        if (state.isPlayingAudio) stopAudioPlayback();
        stopLoop();
      } else if (state.isVisible) {
        startLoop();
      }
    });

    let rafId = null;
    function tick() {
      if (!state.isVisible || document.hidden) {
        rafId = null;
        return;
      }

      if (state.isPlayingAudio && video && !video.paused && video.duration) {
        const vp = video.currentTime / video.duration;
        state.targetFrame = vp * (TOTAL_FRAMES - 1);
        syncChaptersUI(vp);
      }

      state.currentFrame += (state.targetFrame - state.currentFrame) * (isCoarse ? 0.24 : 0.18);
      state.pointerX += (state.targetPointerX - state.pointerX) * 0.1;
      state.pointerY += (state.targetPointerY - state.pointerY) * 0.1;

      const idx = Math.round(state.currentFrame);
      const needsDraw =
        idx !== state.lastDrawnIndex ||
        Math.abs(state.targetPointerX - state.pointerX) > 0.008 ||
        Math.abs(state.targetPointerY - state.pointerY) > 0.008;

      if (needsDraw && state.firstFrameReady) {
        drawFrame(idx, false);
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
    document.addEventListener("DOMContentLoaded", initAsmrHeroCinema);
  } else {
    initAsmrHeroCinema();
  }
})();
