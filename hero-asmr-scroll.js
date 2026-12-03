/**
 * Your Huckleberry — Scroll-Scrubbed Berry-to-Lotus Cake Cinema Engine (v10.0.0)
 * Architecture built with `scroll-scrubbed-visual-sequence`, `shader-dev`, and `animaxxing-webgl`:
 *  - Clean non-overlapping photography frames: Berry (1..38) + Lotus Biscoff (68..120)
 *  - WebGL2 domain-warped studio cream displacement transition (0.41..0.59) with Canvas2D fallback
 *  - Concurrency-capped priority image loader & decode queue (mobile 390x844 safe GPU budget)
 *  - Offscreen IntersectionObserver & visibility pause + WebGL context-loss recovery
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

  const VERT_SRC = `#version 300 es
in vec2 aPos;
out vec2 vUv;
void main() {
  vUv = vec2(aPos.x * 0.5 + 0.5, 0.5 - aPos.y * 0.5);
  gl_Position = vec4(aPos, 0.0, 1.0);
}`;

  const FRAG_SRC = `#version 300 es
precision highp float;

uniform sampler2D uTexA;
uniform sampler2D uTexB;
uniform vec4 uTransA;
uniform vec4 uTransB;
uniform float uMix;
uniform float uAspect;
uniform vec2 uPointer;

in vec2 vUv;
out vec4 fragColor;

float hash(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
}

const mat2 FBM_MTX = mat2(0.80, 0.60, -0.60, 0.80);

float fbm(vec2 p) {
  float f = 0.0;
  f += 0.5000 * noise(p); p = FBM_MTX * p * 2.02;
  f += 0.2500 * noise(p); p = FBM_MTX * p * 2.03;
  f += 0.1250 * noise(p); p = FBM_MTX * p * 2.01;
  f += 0.0625 * noise(p);
  return f / 0.9375;
}

void main() {
  if (uMix <= 0.0001) {
    vec2 uvA = clamp(vUv * uTransA.xy + uTransA.zw, 0.001, 0.999);
    fragColor = vec4(texture(uTexA, uvA).rgb, 1.0);
    return;
  }

  float t = smoothstep(0.0, 1.0, uMix);
  vec2 p = (vUv - 0.5) * vec2(uAspect, 1.0);
  float warp = fbm(p * 2.4 + vec2(0.35, fbm(p * 1.6 - t * 0.45)));

  float dist = length(p - vec2(uPointer.x * 0.035, 0.04));
  float field = clamp((1.0 - vUv.y) * 0.72 + dist * 0.22 + (warp - 0.5) * 0.24, 0.0, 1.0);

  float front = mix(-0.14, 1.16, t);
  float bandWidth = 0.22;
  float mask = 1.0 - smoothstep(front - bandWidth, front + 0.03, field);

  float crest = smoothstep(0.0, 0.5, mask) * smoothstep(1.0, 0.5, mask);
  float disp = crest * (warp - 0.5) * 0.055;
  vec2 pushDir = normalize(p + vec2(0.0001));

  // Subtle depth harmony centered cleanly around viewport focus (identical at t=0 and t=1)
  vec2 uvBaseA = vUv * uTransA.xy + uTransA.zw;
  vec2 uvBaseB = vUv * uTransB.xy + uTransB.zw;
  vec2 focusA = vec2(0.5) * uTransA.xy + uTransA.zw;
  vec2 focusB = vec2(0.5) * uTransB.xy + uTransB.zw;
  vec2 uvA = clamp((uvBaseA - focusA) / (1.0 + t * 0.045) + focusA - pushDir * disp * 1.15, 0.001, 0.999);
  vec2 uvB = clamp((uvBaseB - focusB) / (1.045 - t * 0.045) + focusB + pushDir * disp * 0.85, 0.001, 0.999);

  vec3 colA = texture(uTexA, uvA).rgb;
  vec3 colB = texture(uTexB, uvB).rgb;
  vec3 blended = mix(colA, colB, mask);

  // Soft warm parchment studio sheen along moving wavefront only (zero neon)
  vec3 studioCrest = vec3(0.945, 0.925, 0.888);
  vec3 finalRgb = mix(blended, studioCrest, crest * 0.34);
  fragColor = vec4(finalRgb, 1.0);
}`;

  function clamp01(v) {
    return v < 0 ? 0 : v > 1 ? 1 : v;
  }

  function compileShader(gl, type, src) {
    const sh = gl.createShader(type);
    if (!sh) return null;
    gl.shaderSource(sh, src.trim());
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      gl.deleteShader(sh);
      return null;
    }
    return sh;
  }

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

    const isCoarse = window.matchMedia && window.matchMedia("(pointer: coarse)").matches;
    const frames = new Array(TOTAL_FRAMES);
    const queuedFlags = new Array(TOTAL_FRAMES).fill(false);
    const loadedFlags = new Array(TOTAL_FRAMES).fill(false);
    const priorityQueue = [];
    let activeRequests = 0;
    const MAX_CONCURRENT = isCoarse ? 4 : 6;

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
      firstFrameReady: false,
      contextLost: false
    };

    // Renderer initialization: WebGL2 first, graceful Canvas2D fallback
    let gl = null;
    let ctx2d = null;
    let glState = null;

    function createTexture(glCtx) {
      const tex = glCtx.createTexture();
      glCtx.bindTexture(glCtx.TEXTURE_2D, tex);
      glCtx.texParameteri(glCtx.TEXTURE_2D, glCtx.TEXTURE_WRAP_S, glCtx.CLAMP_TO_EDGE);
      glCtx.texParameteri(glCtx.TEXTURE_2D, glCtx.TEXTURE_WRAP_T, glCtx.CLAMP_TO_EDGE);
      glCtx.texParameteri(glCtx.TEXTURE_2D, glCtx.TEXTURE_MIN_FILTER, glCtx.LINEAR);
      glCtx.texParameteri(glCtx.TEXTURE_2D, glCtx.TEXTURE_MAG_FILTER, glCtx.LINEAR);
      return tex;
    }

    function initWebGL2() {
      let ctx = null;
      try {
        ctx = canvas.getContext("webgl2", {
          alpha: false,
          antialias: false,
          depth: false,
          powerPreference: "high-performance",
          preserveDrawingBuffer: false
        });
      } catch (_) {
        return null;
      }
      if (!ctx) return null;

      const vs = compileShader(ctx, ctx.VERTEX_SHADER, VERT_SRC);
      const fs = compileShader(ctx, ctx.FRAGMENT_SHADER, FRAG_SRC);
      if (!vs || !fs) return null;

      const prog = ctx.createProgram();
      ctx.attachShader(prog, vs);
      ctx.attachShader(prog, fs);
      ctx.linkProgram(prog);
      ctx.deleteShader(vs);
      ctx.deleteShader(fs);

      if (!ctx.getProgramParameter(prog, ctx.LINK_STATUS)) {
        ctx.deleteProgram(prog);
        return null;
      }

      const vao = ctx.createVertexArray();
      ctx.bindVertexArray(vao);
      const vbo = ctx.createBuffer();
      ctx.bindBuffer(ctx.ARRAY_BUFFER, vbo);
      ctx.bufferData(ctx.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), ctx.STATIC_DRAW);

      const posLoc = ctx.getAttribLocation(prog, "aPos");
      ctx.enableVertexAttribArray(posLoc);
      ctx.vertexAttribPointer(posLoc, 2, ctx.FLOAT, false, 0, 0);

      ctx.pixelStorei(ctx.UNPACK_FLIP_Y_WEBGL, false);

      return {
        prog,
        vao,
        vbo,
        texA: createTexture(ctx),
        texB: createTexture(ctx),
        uploadedIdxA: -1,
        uploadedIdxB: -1,
        uTexA: ctx.getUniformLocation(prog, "uTexA"),
        uTexB: ctx.getUniformLocation(prog, "uTexB"),
        uTransA: ctx.getUniformLocation(prog, "uTransA"),
        uTransB: ctx.getUniformLocation(prog, "uTransB"),
        uMix: ctx.getUniformLocation(prog, "uMix"),
        uAspect: ctx.getUniformLocation(prog, "uAspect"),
        uPointer: ctx.getUniformLocation(prog, "uPointer")
      };
    }

    glState = initWebGL2();
    if (glState) {
      gl = canvas.getContext("webgl2");
      canvas.dataset.renderer = "webgl2";
    } else {
      ctx2d = canvas.getContext("2d", { alpha: false, desynchronized: true });
      if (!ctx2d) return;
      canvas.dataset.renderer = "canvas2d";
    }

    canvas.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
      state.contextLost = true;
      stopLoop();
    });

    canvas.addEventListener("webglcontextrestored", () => {
      state.contextLost = false;
      glState = initWebGL2();
      if (glState) {
        gl = canvas.getContext("webgl2");
        state.lastDrawnKey = "";
        resize();
        startLoop();
      }
    });

    // Concurrency-limited priority frame loader + async decode queue
    function pumpQueue() {
      while (activeRequests < MAX_CONCURRENT && priorityQueue.length > 0 && state.isVisible) {
        const idx = priorityQueue.shift();
        if (idx === undefined || frames[idx]) continue;
        startFrameLoad(idx);
      }
    }

    function enqueueFrame(idx, front) {
      if (idx < 0 || idx >= TOTAL_FRAMES || frames[idx]) return;
      if (queuedFlags[idx]) {
        if (front) {
          const existing = priorityQueue.indexOf(idx);
          if (existing > 0) {
            priorityQueue.splice(existing, 1);
            priorityQueue.unshift(idx);
          }
        }
        return;
      }
      queuedFlags[idx] = true;
      if (front) priorityQueue.unshift(idx);
      else priorityQueue.push(idx);
    }

    function startFrameLoad(idx) {
      activeRequests++;
      const img = new Image();
      img.decoding = "async";
      img.onload = () => {
        const finish = () => {
          loadedFlags[idx] = true;
          activeRequests = Math.max(0, activeRequests - 1);
          if (!state.firstFrameReady && idx === 0) {
            state.firstFrameReady = true;
            sticky.classList.add("is-canvas-ready");
            drawStage(state.currentFrame, true);
          } else if (Math.abs(idx - mapProgressToApproxIndex(state.currentFrame)) <= 3) {
            state.lastDrawnKey = "";
          }
          pumpQueue();
        };
        if (typeof img.decode === "function") {
          img.decode().then(finish).catch(finish);
        } else {
          finish();
        }
      };
      img.onerror = () => {
        activeRequests = Math.max(0, activeRequests - 1);
        pumpQueue();
      };
      img.src = FRAME_URL(FRAME_INDICES[idx]);
      frames[idx] = img;
    }

    function mapProgressToApproxIndex(p) {
      if (p < 0.41) return Math.round((p / 0.41) * (BERRY_END_POS - 1));
      if (p <= 0.59) return BERRY_END_POS;
      return BERRY_END_POS + Math.round(((p - 0.59) / 0.41) * (TOTAL_FRAMES - BERRY_END_POS - 1));
    }

    const netConn = navigator.connection || navigator.mozConnection || navigator.webkitConnection || null;
    const isSaveData = Boolean(netConn && netConn.saveData);
    const netType = netConn && netConn.effectiveType ? String(netConn.effectiveType) : "";
    const isVerySlowNet = isSaveData || netType === "slow-2g" || netType === "2g";
    const isLowRamOrMobile =
      isCoarse ||
      netType === "3g" ||
      (typeof navigator.deviceMemory === "number" && navigator.deviceMemory <= 4);
    const frameStride = isVerySlowNet ? TOTAL_FRAMES : (isLowRamOrMobile ? 2 : 1);
    const KEY_BOUNDARIES = new Set([0, BERRY_END_POS - 1, BERRY_END_POS, TOTAL_FRAMES - 1]);

    function isAllowedFrame(idx) {
      if (idx < 0 || idx >= TOTAL_FRAMES) return false;
      if (KEY_BOUNDARIES.has(idx)) return true;
      if (isVerySlowNet) return false;
      return idx % frameStride === 0;
    }

    function prioritizeAround(centerIdx) {
      for (let d = 0; d <= 6; d++) {
        if (isAllowedFrame(centerIdx + d)) enqueueFrame(centerIdx + d, true);
        if (d > 0 && isAllowedFrame(centerIdx - d)) enqueueFrame(centerIdx - d, true);
      }
      pumpQueue();
    }

    // Seed frame 0 immediately for instant first paint without blocking window.onload
    enqueueFrame(0, true);
    pumpQueue();

    const scheduleDeferredFrames = () => {
      enqueueFrame(BERRY_END_POS - 1, true);
      enqueueFrame(BERRY_END_POS, true);
      enqueueFrame(TOTAL_FRAMES - 1, true);
      if (!isVerySlowNet) {
        const coarseStep = frameStride * 3;
        for (let i = 0; i < TOTAL_FRAMES; i += coarseStep) {
          if (isAllowedFrame(i)) enqueueFrame(i, false);
        }
        for (let i = 0; i < TOTAL_FRAMES; i += frameStride) {
          if (isAllowedFrame(i)) enqueueFrame(i, false);
        }
      }
      pumpQueue();
    };

    const triggerDeferred = () => {
      if (typeof window.requestIdleCallback === "function") {
        window.requestIdleCallback(scheduleDeferredFrames, { timeout: 600 });
      } else {
        setTimeout(scheduleDeferredFrames, isLowRamOrMobile ? 250 : 120);
      }
    };

    if (document.readyState === "complete") {
      triggerDeferred();
    } else {
      window.addEventListener("load", triggerDeferred, { once: true });
    }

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

      if (gl) {
        gl.viewport(0, 0, canvas.width, canvas.height);
      } else if (ctx2d) {
        ctx2d.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      state.lastDrawnKey = "";
    }

    function computeStageRect(img) {
      const w = state.width;
      const h = state.height;
      const iw = img.naturalWidth;
      const ih = img.naturalHeight;
      const canvasAspect = w / Math.max(1, h);

      if (canvasAspect >= 1.05) {
        const scale = Math.max(w / iw, h / ih) * 1.035;
        const dw = iw * scale;
        const dh = ih * scale;
        const dx = (w - dw) * 0.5 - state.pointerX * 10;
        const dy = (h - dh) * 0.5 - state.pointerY * 7;
        return { w, h, iw, ih, dw, dh, dx, dy, isPortrait: false };
      }

      const scale = (w / iw) * 1.34;
      const dw = iw * scale;
      const dh = ih * scale;
      const dx = (w - dw) * 0.5 - state.pointerX * 6;
      const dy = h * 0.36 - dh * 0.5;
      return { w, h, iw, ih, dw, dh, dx, dy, isPortrait: true };
    }

    function getUvTransform(img) {
      const r = computeStageRect(img);
      return [r.w / r.dw, r.h / r.dh, -r.dx / r.dw, -r.dy / r.dh];
    }

    function paint2DFallback(idxA, idxB, mixVal) {
      if (!ctx2d) return;
      const w = state.width;
      const h = state.height;
      ctx2d.fillStyle = "#e7e2d9";
      ctx2d.fillRect(0, 0, w, h);

      const drawOne = (img, alpha) => {
        if (!img || !img.naturalWidth || alpha <= 0.01) return;
        const r = computeStageRect(img);
        ctx2d.save();
        ctx2d.globalAlpha = alpha;
        if (r.isPortrait) {
          const strip = Math.max(8, Math.round(r.ih * 0.04));
          const topH = Math.max(0, r.dy + 6);
          const botStart = r.dy + r.dh - 6;
          const botH = Math.max(0, r.h - botStart);
          if (topH > 0) ctx2d.drawImage(img, 0, 0, r.iw, strip, r.dx, 0, r.dw, topH);
          if (botH > 0) ctx2d.drawImage(img, 0, r.ih - strip, r.iw, strip, r.dx, botStart, r.dw, botH);
        }
        ctx2d.drawImage(img, r.dx, r.dy, r.dw, r.dh);
        ctx2d.restore();
      };

      if (mixVal <= 0.001) {
        drawOne(frames[idxA], 1);
      } else if (mixVal < 0.5) {
        drawOne(frames[idxA], 1 - mixVal * 2);
      } else {
        drawOne(frames[idxB], (mixVal - 0.5) * 2);
      }
    }

    function renderWebGL2(idxA, idxB, mixVal) {
      if (!gl || !glState || state.contextLost) return;
      const imgA = frames[idxA];
      if (!imgA || !imgA.naturalWidth) return;
      const imgB = idxB >= 0 ? frames[idxB] : imgA;

      gl.useProgram(glState.prog);
      gl.bindVertexArray(glState.vao);

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, glState.texA);
      if (glState.uploadedIdxA !== idxA) {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, imgA);
        glState.uploadedIdxA = idxA;
      }
      gl.uniform1i(glState.uTexA, 0);

      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, glState.texB);
      if (imgB && imgB.naturalWidth && glState.uploadedIdxB !== (idxB >= 0 ? idxB : idxA)) {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, imgB);
        glState.uploadedIdxB = idxB >= 0 ? idxB : idxA;
      }
      gl.uniform1i(glState.uTexB, 1);

      const trA = getUvTransform(imgA);
      const trB = imgB && imgB.naturalWidth ? getUvTransform(imgB) : trA;

      gl.uniform4f(glState.uTransA, trA[0], trA[1], trA[2], trA[3]);
      gl.uniform4f(glState.uTransB, trB[0], trB[1], trB[2], trB[3]);
      gl.uniform1f(glState.uMix, mixVal);
      gl.uniform1f(glState.uAspect, state.width / Math.max(1, state.height));
      gl.uniform2f(glState.uPointer, state.pointerX, state.pointerY);

      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }

    function drawStage(rawProgress, force) {
      const p = clamp01(rawProgress);
      if (!state.width || !state.height) return;

      const transStart = 0.41;
      const transEnd = 0.59;
      const key = `${p.toFixed(4)}|${state.pointerX.toFixed(3)}|${state.pointerY.toFixed(3)}`;
      if (!force && key === state.lastDrawnKey) return;

      let idxA = -1;
      let idxB = -1;
      let mixVal = 0;

      if (p < transStart) {
        const localU = p / transStart;
        idxA = findNearestLoaded(Math.min(BERRY_END_POS - 1, Math.round(localU * (BERRY_END_POS - 1))));
      } else if (p <= transEnd) {
        mixVal = (p - transStart) / (transEnd - transStart);
        idxA = findNearestLoaded(BERRY_END_POS - 1);
        idxB = findNearestLoaded(BERRY_END_POS);
        if (idxB < 0) mixVal = 0;
      } else {
        const localU = (p - transEnd) / (1 - transEnd);
        const lotusLen = TOTAL_FRAMES - BERRY_END_POS;
        idxA = findNearestLoaded(
          Math.min(TOTAL_FRAMES - 1, BERRY_END_POS + Math.round(localU * (lotusLen - 1)))
        );
      }

      if (idxA < 0) return;

      if (gl && glState) {
        renderWebGL2(idxA, idxB, mixVal);
      } else {
        paint2DFallback(idxA, idxB, mixVal);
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

    function setProgress(p) {
      const clamped = clamp01(p || 0);
      state.scrollProgress = clamped;
      state.targetFrame = clamped;
      prioritizeAround(mapProgressToApproxIndex(clamped));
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
          if (state.isVisible && !document.hidden) {
            pumpQueue();
            startLoop();
          } else {
            stopLoop();
          }
        },
        { threshold: 0.01 }
      );
      io.observe(track);
    }

    document.addEventListener("visibilitychange", () => {
      if (document.hidden) stopLoop();
      else if (state.isVisible) {
        pumpQueue();
        startLoop();
      }
    });

    let rafId = null;
    function tick() {
      if (!state.isVisible || document.hidden || state.contextLost) {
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
      getRendererMode: () => (gl && glState ? "webgl2" : "canvas2d"),
      totalFrames: TOTAL_FRAMES
    };
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initCakeScrollHero);
  } else {
    initCakeScrollHero();
  }
})();
