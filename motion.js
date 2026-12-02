/**
 * Your Huckleberry — Three.js + GSAP + Lenis Motion Engine (v8.0.0)
 * Combines:
 *  - Lenis Smooth Scrolling synced with GSAP ticker & ScrollTrigger (native touch preserved)
 *  - Léo Parpeix-inspired Preloader Curtain, Three.js 3D Cake Camera Sync,
 *    Interactive Statement Line Swap + Floating Berries, Masked Line Reveals,
 *    Context Cursor Pill, Expandable Craft DNA Archives & Scrubbed Manifesto
 *  - Mobile-optimized reveal budgets (<= 768px / pointer: coarse) & WCAG Reduced Motion
 */
(function () {
  "use strict";

  const hasGSAP = typeof window.gsap !== "undefined";
  const REDUCE_QUERY = "(prefers-reduced-motion: reduce)";

  function isReducedMotion() {
    return window.matchMedia && window.matchMedia(REDUCE_QUERY).matches;
  }

  let flashCursorCopied = () => {};

  /* --------------------------------------------------------------------------
     1. Lenis Smooth Scrolling Synced with GSAP + ScrollTrigger (Fallback Safe)
     -------------------------------------------------------------------------- */
  function initSmoothScroll() {
    if (isReducedMotion()) return;

    // Prevent Lenis wheel interception inside scrollable drawers/dialogs
    document
      .querySelectorAll("#mobile-nav-drawer, dialog, textarea, select, [data-native-scroll]")
      .forEach((el) => el.setAttribute("data-lenis-prevent", ""));

    if (typeof window.Lenis === "function") {
      try {
        const lenis = new window.Lenis({
          lerp: 0.09,
          smoothWheel: true,
          syncTouch: false, // keep iOS/Android native touch hardware inertia crisp
          wheelMultiplier: 0.95
        });

        window.__yhLenis = lenis;

        if (window.ScrollTrigger) {
          lenis.on("scroll", window.ScrollTrigger.update);
        }

        if (hasGSAP) {
          window.gsap.ticker.add((time) => lenis.raf(time * 1000));
          window.gsap.ticker.lagSmoothing(0);
        } else {
          const raf = (t) => {
            lenis.raf(t);
            requestAnimationFrame(raf);
          };
          requestAnimationFrame(raf);
        }
        return;
      } catch (_) {}
    }

    // Fallback lerp scroller (Desktop fine wheel only; touch stays native)
    if (window.matchMedia && window.matchMedia("(pointer: coarse)").matches) return;

    let currentY = window.scrollY;
    let targetY = window.scrollY;
    let rafId = null;
    const LERP = 0.11;
    const THRESHOLD = 0.45;

    function maxScroll() {
      return Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    }

    function step() {
      currentY += (targetY - currentY) * LERP;
      window.scrollTo(0, currentY);
      if (window.ScrollTrigger) window.ScrollTrigger.update();

      if (Math.abs(targetY - currentY) > THRESHOLD) {
        rafId = requestAnimationFrame(step);
      } else {
        window.scrollTo(0, targetY);
        currentY = targetY;
        rafId = null;
      }
    }

    window.addEventListener(
      "wheel",
      (e) => {
        if (e.ctrlKey || e.metaKey) return;
        const openDialog = document.querySelector("dialog[open]");
        if (openDialog && openDialog.contains(e.target)) return;
        if (e.target.closest("#mobile-nav-drawer, textarea, select, [data-native-scroll]")) return;

        e.preventDefault();
        const delta = e.deltaMode === 1 ? e.deltaY * 22 : e.deltaY;
        if (!rafId) currentY = window.scrollY;
        targetY = Math.max(0, Math.min(maxScroll(), (rafId ? targetY : window.scrollY) + delta));
        if (!rafId) rafId = requestAnimationFrame(step);
      },
      { passive: false }
    );

    window.addEventListener(
      "scroll",
      () => {
        if (!rafId) {
          currentY = window.scrollY;
          targetY = window.scrollY;
        }
      },
      { passive: true }
    );
  }

  function scrollToTarget(target) {
    const el = typeof target === "string" ? document.querySelector(target) : target;
    if (!el) return;
    if (window.__yhLenis && typeof window.__yhLenis.scrollTo === "function") {
      window.__yhLenis.scrollTo(el, { offset: -64, duration: 1.05 });
    } else {
      el.scrollIntoView({ behavior: isReducedMotion() ? "auto" : "smooth", block: "start" });
    }
  }

  /* --------------------------------------------------------------------------
     2. Interactive Controls (Live 7 PM IST Clock, Flavours, Craft DNA, Copy)
     -------------------------------------------------------------------------- */
  function initInteractiveControls() {
    // Hero "Scroll down ↓" smooth button
    const scrollCueBtn = document.getElementById("yh-hero-scroll-btn");
    if (scrollCueBtn) {
      scrollCueBtn.addEventListener("click", () => scrollToTarget("#atelier-story"));
    }

    // Live 7:00 PM IST Surplus Countdown Clock
    const heroClock = document.getElementById("yh-hero-surplus-clock");
    const heroClockStatus = document.getElementById("yh-hero-surplus-status");
    if (heroClock) {
      const tickSurplus = () => {
        const now = new Date();
        const istNow = new Date(now.getTime() + now.getTimezoneOffset() * 60000 + 330 * 60000);
        const secNow = istNow.getHours() * 3600 + istNow.getMinutes() * 60 + istNow.getSeconds();
        const winStart = 19 * 3600;
        const winEnd = 19 * 3600 + 30 * 60;
        const isLive = secNow >= winStart && secNow < winEnd;
        const diff = isLive
          ? winEnd - secNow
          : secNow < winStart
            ? winStart - secNow
            : 24 * 3600 - secNow + winStart;
        const hh = String(Math.floor(diff / 3600)).padStart(2, "0");
        const mm = String(Math.floor((diff % 3600) / 60)).padStart(2, "0");
        const ss = String(diff % 60).padStart(2, "0");
        heroClock.textContent = `${hh}h : ${mm}m : ${ss}s`;
        if (heroClockStatus) {
          heroClockStatus.textContent = isLive ? "LIVE NOW • 7:00–7:30 PM IST" : "Opens Daily 7:00 PM IST";
        }
      };
      tickSurplus();
      setInterval(tickSurplus, 1000);
    }

    // Interactive Hairline Ledger -> Flavour Slice Print Preview
    const ledgerRows = document.querySelectorAll(".yh-ledger-row[data-img]");
    const pImg = document.getElementById("yh-tasting-img");
    const pTitle = document.getElementById("yh-tasting-title");
    const pDesc = document.getElementById("yh-tasting-desc");
    if (ledgerRows.length && pImg && pTitle) {
      ledgerRows.forEach((row) => {
        row.setAttribute("tabindex", "0");
        row.setAttribute("role", "button");
        const selectRow = () => {
          ledgerRows.forEach((r) => r.classList.remove("is-active"));
          row.classList.add("is-active");
          const img = row.dataset.img || "";
          const title = row.dataset.title || "";
          const desc = row.dataset.desc || "";
          if (hasGSAP && !isReducedMotion()) {
            window.gsap.to([pImg, pTitle, pDesc], {
              opacity: 0,
              y: 5,
              duration: 0.15,
              ease: "power2.in",
              onComplete: () => {
                pImg.src = img;
                pImg.alt = title;
                pTitle.textContent = title;
                if (pDesc) pDesc.textContent = desc;
                window.gsap.to([pImg, pTitle, pDesc], {
                  opacity: 1,
                  y: 0,
                  duration: 0.28,
                  ease: "power3.out",
                  clearProps: "transform,opacity"
                });
              }
            });
          } else {
            pImg.src = img;
            pImg.alt = title;
            pTitle.textContent = title;
            if (pDesc) pDesc.textContent = desc;
          }
        };
        row.addEventListener("click", selectRow);
        row.addEventListener("keydown", (e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            selectRow();
          }
        });
      });
    }

    initDnaAccordion();
    initClickToCopy();
  }

  function initDnaAccordion() {
    const dnaRows = Array.from(document.querySelectorAll(".yh-dna-row"));
    if (!dnaRows.length) return;
    const isCoarse = window.matchMedia && window.matchMedia("(pointer: coarse)").matches;

    const toggleRow = (row) => {
      const nextOpen = !row.classList.contains("is-open");
      row.classList.toggle("is-open", nextOpen);
      row.setAttribute("aria-expanded", nextOpen ? "true" : "false");
      if (isCoarse) row.blur();
      setTimeout(() => {
        if (window.__yhLenis && window.__yhLenis.resize) window.__yhLenis.resize();
        if (window.ScrollTrigger) window.ScrollTrigger.refresh();
      }, 360);
    };

    dnaRows.forEach((row) => {
      row.setAttribute("tabindex", "0");
      row.setAttribute("role", "button");
      row.addEventListener("click", () => toggleRow(row));
      row.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          toggleRow(row);
        }
      });
    });
  }

  function initClickToCopy() {
    const copyTargets = Array.from(document.querySelectorAll("[data-copy], .btn-copy-upi"));
    if (!copyTargets.length) return;

    copyTargets.forEach((el) => {
      el.addEventListener("click", () => {
        const value = el.getAttribute("data-copy");
        if (value) {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(value).catch(() => {});
          } else {
            const ta = document.createElement("textarea");
            ta.value = value;
            ta.setAttribute("readonly", "");
            ta.style.position = "fixed";
            ta.style.opacity = "0";
            document.body.appendChild(ta);
            ta.select();
            try {
              document.execCommand("copy");
            } catch (_) {}
            document.body.removeChild(ta);
          }
          el.classList.add("is-copied");
          setTimeout(() => el.classList.remove("is-copied"), 1200);
        }
        flashCursorCopied();
      });
    });
  }

  /* --------------------------------------------------------------------------
     3. Gesture-Driven Continuous Craft Strip (Drag + Momentum + Mobile Touch-Safe)
     -------------------------------------------------------------------------- */
  function initCraftStripGestures() {
    const viewport = document.getElementById("yh-drag-viewport");
    const track = document.getElementById("yh-drag-track");
    const toggleBtn = document.getElementById("yh-strip-toggle");
    if (!viewport || !track) return;

    let offset = 0;
    let velocity = 0;
    let isDragging = false;
    let isHovering = false;
    let isPausedByUser = isReducedMotion();
    let startX = 0;
    let startY = 0;
    let lastX = 0;
    let lastTime = 0;
    let lockAxis = null; // "x" or "y" for smooth touch vertical passthrough

    const stripFrames = Array.from(track.querySelectorAll(".yh-strip-frame"));
    const prefersReducedMotion = isReducedMotion();
    const isCoarse = window.matchMedia && window.matchMedia("(pointer: coarse)").matches;
    let currentSkew = 0;
    let isStripVisible = true;
    let rafHandle = null;

    function getHalfWidth() {
      return track.scrollWidth / 2 || 1;
    }

    function wrapOffset(val) {
      const half = getHalfWidth();
      while (val <= -half) val += half;
      while (val > 0) val -= half;
      return val;
    }

    function updateButton() {
      if (!toggleBtn) return;
      toggleBtn.setAttribute("aria-pressed", String(isPausedByUser));
      toggleBtn.textContent = isPausedByUser ? "Resume Drift" : "Pause Drift";
    }
    updateButton();

    if (toggleBtn) {
      toggleBtn.addEventListener("click", () => {
        isPausedByUser = !isPausedByUser;
        updateButton();
      });
    }

    if (!isCoarse) {
      viewport.addEventListener("mouseenter", () => { isHovering = true; });
      viewport.addEventListener("mouseleave", () => { isHovering = false; });
    }

    viewport.addEventListener(
      "pointerdown",
      (e) => {
        isDragging = true;
        lockAxis = null;
        startX = e.clientX;
        startY = e.clientY;
        lastX = e.clientX;
        lastTime = performance.now();
        velocity = 0;
        if (!isCoarse) {
          viewport.classList.add("is-dragging");
          if (viewport.setPointerCapture) {
            try { viewport.setPointerCapture(e.pointerId); } catch (_) {}
          }
        }
      },
      { passive: true }
    );

    const updateFrameSkew = (targetSkew) => {
      if (prefersReducedMotion || !stripFrames.length) return;
      currentSkew += (targetSkew - currentSkew) * 0.16;
      if (Math.abs(currentSkew) < 0.02 && Math.abs(targetSkew) < 0.02) {
        if (currentSkew !== 0) {
          currentSkew = 0;
          stripFrames.forEach((frame) => {
            frame.style.transform = "";
          });
        }
        return;
      }
      const skewVal = `skewX(${currentSkew.toFixed(2)}deg)`;
      stripFrames.forEach((frame) => {
        frame.style.transform = skewVal;
      });
    };

    window.addEventListener(
      "pointermove",
      (e) => {
        if (!isDragging) return;
        const dxTotal = Math.abs(e.clientX - startX);
        const dyTotal = Math.abs(e.clientY - startY);
        if (isCoarse && !lockAxis) {
          if (dyTotal > dxTotal * 1.15 && dyTotal > 6) {
            // Vertical scroll intent on phone: release drag cleanly
            isDragging = false;
            lockAxis = "y";
            viewport.classList.remove("is-dragging");
            return;
          }
          if (dxTotal > 6) lockAxis = "x";
        }
        const now = performance.now();
        const dx = e.clientX - lastX;
        const dt = Math.max(8, now - lastTime);
        offset = wrapOffset(offset + dx);
        velocity = (dx / dt) * 16;
        lastX = e.clientX;
        lastTime = now;
        track.style.transform = `translate3d(${offset}px, 0, 0)`;
      },
      { passive: true }
    );

    const endDrag = (e) => {
      if (!isDragging) return;
      isDragging = false;
      lockAxis = null;
      viewport.classList.remove("is-dragging");
      if (Math.abs(e.clientX - startX) > 6) {
        track.dataset.dragged = "1";
        setTimeout(() => { delete track.dataset.dragged; }, 60);
      }
    };
    window.addEventListener("pointerup", endDrag, { passive: true });
    window.addEventListener("pointercancel", endDrag, { passive: true });

    // Sleep marquee loop when offscreen on mobile/desktop to save CPU/battery
    if ("IntersectionObserver" in window) {
      const stripIo = new IntersectionObserver(
        (entries) => {
          isStripVisible = entries[0] ? entries[0].isIntersecting : true;
          if (isStripVisible && rafHandle === null) {
            rafHandle = requestAnimationFrame(animateStrip);
          }
        },
        { threshold: 0.01 }
      );
      stripIo.observe(viewport);
    }

    function animateStrip() {
      if (!isStripVisible) {
        rafHandle = null;
        return;
      }
      let targetSkew = 0;
      if (!isDragging) {
        if (Math.abs(velocity) > 0.15) {
          offset = wrapOffset(offset + velocity);
          velocity *= 0.935;
          track.style.transform = `translate3d(${offset}px, 0, 0)`;
          targetSkew = Math.max(-3.2, Math.min(3.2, -velocity * 0.24));
        } else if (!isPausedByUser && !isHovering) {
          offset = wrapOffset(offset - (isCoarse ? 0.42 : 0.55));
          track.style.transform = `translate3d(${offset}px, 0, 0)`;
        }
      } else {
        if (performance.now() - lastTime > 48) velocity *= 0.82;
        targetSkew = Math.max(-3.4, Math.min(3.4, -velocity * 0.26));
      }
      updateFrameSkew(targetSkew);
      rafHandle = requestAnimationFrame(animateStrip);
    }
    rafHandle = requestAnimationFrame(animateStrip);
  }

  /* --------------------------------------------------------------------------
     4. GSAP ScrollTrigger Choreography (Preloader, 3D Hero Camera, Interactive Stage)
     -------------------------------------------------------------------------- */
  function initPreloaderPortal(gsap) {
    const preloader = document.getElementById("yh-preloader");
    if (!preloader) return;
    if (isReducedMotion()) {
      preloader.classList.add("is-done");
      return;
    }

    const dismiss = () => {
      if (preloader.dataset.dismissed === "1") return;
      preloader.dataset.dismissed = "1";
      gsap.to(preloader, {
        yPercent: -100,
        duration: 0.58,
        ease: "power3.inOut",
        onComplete: () => {
          preloader.classList.add("is-done");
        }
      });
    };

    // Never stall LCP longer than ~420ms
    setTimeout(dismiss, 420);
  }

  function initStatementStage(gsap, isMobile) {
    const stage = document.getElementById("yh-statement-stage");
    const heading = document.getElementById("yh-statement-heading");
    const berryLayer = document.getElementById("yh-berry-layer");
    if (!stage || !heading) return;

    const states = [
      ["Purely", "Eggless", "Patisserie"],
      ["Scratch", "Morning", "Bake"],
      ["Victorian", "Lambeth", "Couture"]
    ];
    let idx = 0;
    let isSwapping = false;

    const wrapStatementLines = (linesArr) => {
      heading.textContent = "";
      const inners = [];
      linesArr.forEach((word) => {
        const lineMask = document.createElement("span");
        lineMask.className = "yh-stack-line";
        const inner = document.createElement("span");
        inner.className = "yh-line-inner";
        inner.textContent = word;
        lineMask.appendChild(inner);
        heading.appendChild(lineMask);
        inners.push(inner);
      });
      return inners;
    };

    let currentInners = wrapStatementLines(states[0]);

    const scatterBerries = () => {
      if (!berryLayer || isReducedMotion()) return;
      const count = isMobile ? 7 : 12;
      const variants = ["yh-float-berry--plum", "yh-float-berry--cocoa", "yh-float-berry--gold"];
      for (let i = 0; i < count; i++) {
        const dot = document.createElement("span");
        dot.className = `yh-float-berry ${variants[i % variants.length]}`;
        berryLayer.appendChild(dot);

        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
        const distX = (isMobile ? 95 : 185) + Math.random() * (isMobile ? 80 : 170);
        const distY = (isMobile ? 75 : 130) + Math.random() * (isMobile ? 70 : 120);

        gsap.fromTo(
          dot,
          { x: 0, y: 0, scale: 0.3, opacity: 1, rotation: 0 },
          {
            x: Math.cos(angle) * distX,
            y: Math.sin(angle) * distY - 20,
            scale: 0.9 + Math.random() * 0.45,
            rotation: (Math.random() - 0.5) * 260,
            opacity: 0,
            duration: isMobile ? 0.85 : 1.05,
            ease: "power2.out",
            onComplete: () => dot.remove()
          }
        );
      }
    };

    const triggerSwap = () => {
      if (isSwapping) return;
      scatterBerries();
      if (isReducedMotion()) {
        idx = (idx + 1) % states.length;
        currentInners = wrapStatementLines(states[idx]);
        return;
      }
      isSwapping = true;
      gsap.to(currentInners, {
        yPercent: -108,
        duration: 0.24,
        stagger: 0.03,
        ease: "power2.in",
        onComplete: () => {
          idx = (idx + 1) % states.length;
          currentInners = wrapStatementLines(states[idx]);
          gsap.set(currentInners, { yPercent: 108 });
          gsap.to(currentInners, {
            yPercent: 0,
            duration: 0.42,
            stagger: 0.05,
            ease: "power3.out",
            clearProps: "transform",
            onComplete: () => {
              isSwapping = false;
            }
          });
        }
      });
    };

    stage.addEventListener("click", triggerSwap);
    stage.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        triggerSwap();
      }
    });
  }

  function initGSAPEditorial() {
    if (!hasGSAP) {
      const preloader = document.getElementById("yh-preloader");
      if (preloader) preloader.classList.add("is-done");
      return;
    }
    const gsap = window.gsap;

    try {
      if (window.ScrollTrigger) gsap.registerPlugin(window.ScrollTrigger);
      if (window.CustomEase) {
        gsap.registerPlugin(window.CustomEase);
        window.CustomEase.create("editorial", "M0,0 C0.22,1 0.36,1 1,1");
      }
      if (window.Flip) gsap.registerPlugin(window.Flip);
    } catch (_) {}

    initPreloaderPortal(gsap);

    const easeEd = window.CustomEase ? "editorial" : "power3.out";
    const progressEl = document.querySelector(".yh-scroll-progress");

    if (window.ScrollTrigger && progressEl) {
      gsap.to(progressEl, {
        scaleX: 1,
        ease: "none",
        scrollTrigger: {
          trigger: document.documentElement,
          start: "top top",
          end: "bottom bottom",
          scrub: 0.2
        }
      });
    }

    const mm = gsap.matchMedia();

    mm.add(
      {
        motionOK: "(prefers-reduced-motion: no-preference)",
        motionReduce: "(prefers-reduced-motion: reduce)",
        desktop: "(min-width: 769px)",
        mobile: "(max-width: 768px)"
      },
      (context) => {
        const { motionOK, desktop, mobile } = context.conditions;

        if (!motionOK) {
          gsap.set(".yh-leo-hero-overlay, .page-hero-banner", { opacity: 1, clearProps: "opacity" });
          return;
        }

        // A. Hero 3D Camera Scroll Descent & Opening Overlay Entrance
        const leoHero = document.querySelector(".yh-leo-hero");
        if (leoHero) {
          gsap.from(".yh-leo-hero-headline, .yh-leo-scroll-cue, .yh-leo-hero-actions", {
            y: mobile ? 14 : 20,
            opacity: 0,
            duration: mobile ? 0.55 : 0.72,
            stagger: 0.08,
            delay: 0.25,
            ease: easeEd,
            clearProps: "transform,opacity"
          });

          if (window.ScrollTrigger) {
            window.ScrollTrigger.create({
              trigger: leoHero,
              start: "top top",
              end: "bottom top",
              scrub: true,
              onUpdate: (self) => {
                if (window.yhHero3D && window.yhHero3D.setScrollProgress) {
                  window.yhHero3D.setScrollProgress(self.progress);
                }
              }
            });
          }
        }

        // B. Inner Page Hero Entrance
        if (document.querySelector(".page-hero-banner")) {
          gsap.from(".page-hero-banner > *", {
            y: mobile ? 10 : 14,
            opacity: 0,
            duration: mobile ? 0.38 : 0.5,
            stagger: 0.05,
            ease: easeEd,
            clearProps: "transform,opacity"
          });
        }

        // C. Gentle Diptych Parallax (Desktop only so mobile scrolls without extra scrub overhead)
        if (window.ScrollTrigger && desktop) {
          document.querySelectorAll("[data-parallax]").forEach((el) => {
            const travel = Number(el.dataset.parallax) || 24;
            gsap.fromTo(
              el,
              { y: -travel },
              {
                y: travel,
                ease: "none",
                scrollTrigger: {
                  trigger: el.parentElement || el,
                  start: "top bottom",
                  end: "bottom top",
                  scrub: 0.6
                }
              }
            );
          });
        }

        // D. Staggered Scroll Reveals (Mobile uses lighter distance, duration & smaller batches)
        if (window.ScrollTrigger) {
          const targets = gsap.utils.toArray(
            ".yh-reveal, .yh-offering-row, .yh-ledger-row, .flavour-showcase-card, .bespoke-guide-card, .simple-step-card, .faq-item, .location-card, .yh-policy-card"
          );
          if (targets.length) {
            gsap.set(targets, { opacity: 0, y: mobile ? 10 : 14 });
            window.ScrollTrigger.batch(targets, {
              start: mobile ? "top 98%" : "top 95%",
              interval: mobile ? 0.04 : 0.06,
              batchMax: mobile ? 4 : 6,
              once: true,
              onEnter: (batch) => {
                gsap.to(batch, {
                  opacity: 1,
                  y: 0,
                  duration: mobile ? 0.36 : 0.48,
                  stagger: mobile ? 0.03 : 0.05,
                  ease: easeEd,
                  overwrite: "auto",
                  clearProps: "transform,opacity"
                });
              }
            });

            setTimeout(() => {
              targets.forEach((el) => {
                const r = el.getBoundingClientRect();
                if (r.top < window.innerHeight * 0.98 && parseFloat(getComputedStyle(el).opacity) < 0.2) {
                  gsap.to(el, { opacity: 1, y: 0, duration: 0.28, clearProps: "transform,opacity" });
                }
              });
            }, 520);
          }

          // E. Count-Up Stat Numerals
          document.querySelectorAll(".yh-countup[data-target]").forEach((el) => {
            const target = parseFloat(el.dataset.target || "0");
            const suffix = el.dataset.suffix || "";
            const decimals = Number(el.dataset.decimals || "0");
            const obj = { val: 0 };
            gsap.to(obj, {
              val: target,
              duration: mobile ? 0.95 : 1.3,
              ease: easeEd,
              scrollTrigger: {
                trigger: el,
                start: "top 90%",
                once: true
              },
              onUpdate: () => {
                el.textContent =
                  (decimals > 0 ? obj.val.toFixed(decimals) : Math.round(obj.val).toLocaleString("en-IN")) + suffix;
              }
            });
          });

          // Footer stacked line mask reveal
          const footerLines = gsap.utils.toArray(".yh-leo-footer-stack .yh-line-inner");
          if (footerLines.length) {
            gsap.set(footerLines, { yPercent: 105 });
            gsap.to(footerLines, {
              yPercent: 0,
              duration: mobile ? 0.55 : 0.72,
              stagger: 0.08,
              ease: "power3.out",
              clearProps: "transform",
              scrollTrigger: {
                trigger: ".yh-leo-footer-cta",
                start: "top 90%",
                once: true
              }
            });
          }
        }

        // F. Collection Filter & Search Refresh
        const filterBar = document.getElementById("couture-filter-bar");
        const searchInput = document.getElementById("collection-search-input");
        const resetBtn = document.getElementById("btn-reset-filters");
        const animateCollection = () => {
          requestAnimationFrame(() => {
            const visible = gsap.utils.toArray(".couture-item-card:not(.is-filtered-out)").slice(0, mobile ? 8 : 12);
            if (visible.length) {
              gsap.fromTo(
                visible,
                { opacity: 0, y: 10 },
                { opacity: 1, y: 0, duration: mobile ? 0.28 : 0.34, stagger: 0.02, ease: easeEd, overwrite: "auto", clearProps: "transform,opacity" }
              );
            }
            if (window.__yhLenis && window.__yhLenis.resize) window.__yhLenis.resize();
            if (window.ScrollTrigger) window.ScrollTrigger.refresh();
          });
        };
        if (filterBar) {
          filterBar.addEventListener("click", (e) => {
            if (e.target.closest(".filter-pill")) animateCollection();
          });
        }
        if (searchInput) {
          let t;
          searchInput.addEventListener("input", () => {
            clearTimeout(t);
            t = setTimeout(animateCollection, 120);
          });
        }
        if (resetBtn) resetBtn.addEventListener("click", animateCollection);

        // G. Interactive Statement + Léo Parpeix Micro-Interactions
        initStatementStage(gsap, mobile);
        initCursorPill();
        initManifestoScrub();
        initMaskedLineReveals(mobile);
        initPointerImageParallax();
      }
    );
  }

  function initCursorPill() {
    const isFinePointer = window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const isReduced = isReducedMotion();
    if (!isFinePointer || isReduced || window.innerWidth <= 1024 || !window.gsap) return;

    let pill = document.querySelector(".yh-cursor-pill");
    if (!pill) {
      pill = document.createElement("div");
      pill.className = "yh-cursor-pill";
      pill.setAttribute("aria-hidden", "true");
      document.body.appendChild(pill);
    }

    const gsap = window.gsap;
    const xTo = gsap.quickTo(pill, "x", { duration: 0.22, ease: "power3.out" });
    const yTo = gsap.quickTo(pill, "y", { duration: 0.22, ease: "power3.out" });
    const rotTo = gsap.quickTo(pill, "rotation", { duration: 0.34, ease: "power2.out" });
    const scaleTo = gsap.quickTo(pill, "scale", { duration: 0.2, ease: "power2.out" });

    gsap.set(pill, { x: -120, y: -120, xPercent: 18, yPercent: 22, scale: 0.85, rotation: 0 });

    let lastX = 0;
    let lastPos = null;
    let idleTimer = null;
    let copiedTimer = null;

    const resolveCursorLabel = (target) => {
      if (!target || !target.closest) return "";
      const explicit = target.closest("[data-cursor]");
      if (explicit) {
        if (explicit.classList.contains("yh-leo-hero") && target.closest("a, button")) {
          const btnCursor = target.closest("[data-cursor]");
          return btnCursor && btnCursor !== explicit ? btnCursor.getAttribute("data-cursor") || "" : "";
        }
        return explicit.getAttribute("data-cursor") || "";
      }
      if (target.closest(".btn-copy-upi")) return "Copy";
      if (target.closest(".yh-offering-row")) return "Explore";
      if (target.closest(".couture-item-card, .flavour-showcase-card, .bespoke-guide-card")) return "View";
      return "";
    };

    const hidePill = () => {
      if (copiedTimer) return;
      pill.classList.remove("is-visible");
      scaleTo(0.85);
      rotTo(0);
    };

    window.addEventListener(
      "pointermove",
      (e) => {
        if (window.innerWidth <= 1024) {
          hidePill();
          return;
        }
        if (e.pointerType && e.pointerType !== "mouse" && e.pointerType !== "pen") return;
        lastPos = { x: e.clientX, y: e.clientY };
        const dx = e.clientX - lastX;
        lastX = e.clientX;
        const rot = Math.max(-8, Math.min(8, dx * 0.42));

        xTo(e.clientX);
        yTo(e.clientY);
        rotTo(rot);

        if (idleTimer) clearTimeout(idleTimer);
        idleTimer = setTimeout(() => rotTo(0), 90);

        if (copiedTimer) return;
        const label = resolveCursorLabel(e.target);
        if (label) {
          if (pill.textContent !== label) pill.textContent = label;
          if (!pill.classList.contains("is-visible")) {
            pill.classList.add("is-visible");
            scaleTo(1);
          }
        } else if (pill.classList.contains("is-visible")) {
          pill.classList.remove("is-visible");
          scaleTo(0.85);
        }
      },
      { passive: true }
    );

    document.addEventListener("pointerleave", hidePill);
    window.addEventListener("blur", hidePill);

    flashCursorCopied = () => {
      if (copiedTimer) clearTimeout(copiedTimer);
      pill.textContent = "Copied \u2713";
      pill.classList.add("is-visible", "is-copied");
      scaleTo(1.06);
      copiedTimer = setTimeout(() => {
        copiedTimer = null;
        pill.classList.remove("is-copied");
        scaleTo(1);
        const hovered = lastPos ? document.elementFromPoint(lastPos.x, lastPos.y) : null;
        const nextLabel = hovered ? resolveCursorLabel(hovered) : "";
        if (nextLabel) {
          pill.textContent = nextLabel;
        } else {
          pill.classList.remove("is-visible");
          scaleTo(0.85);
        }
      }, 1250);
    };
  }

  function initManifestoScrub() {
    const manifesto = document.getElementById("yh-manifesto-scrub");
    if (isReducedMotion() || !manifesto || !window.gsap || !window.ScrollTrigger) return;
    if (manifesto.dataset.wordsSplit === "1") return;
    manifesto.dataset.wordsSplit = "1";

    const rawText = manifesto.textContent || "";
    const tokens = rawText.trim().split(/(\s+)/);
    if (!tokens.length) return;

    const frag = document.createDocumentFragment();
    const wordSpans = [];
    tokens.forEach((tok) => {
      if (/^\s+$/.test(tok)) {
        frag.appendChild(document.createTextNode(tok));
      } else if (tok.length) {
        const span = document.createElement("span");
        span.className = "yh-scrub-word";
        span.textContent = tok;
        frag.appendChild(span);
        wordSpans.push(span);
      }
    });

    if (!wordSpans.length) return;
    manifesto.textContent = "";
    manifesto.appendChild(frag);

    window.gsap.set(wordSpans, { opacity: 0.28 });
    window.gsap.to(wordSpans, {
      opacity: 1,
      stagger: 0.04,
      ease: "none",
      scrollTrigger: {
        trigger: manifesto,
        start: "top 90%",
        end: "bottom 54%",
        scrub: 0.45
      }
    });
  }

  function initMaskedLineReveals(isMobile) {
    if (isReducedMotion() || !window.gsap || !window.ScrollTrigger) return;

    const gsap = window.gsap;
    const headings = Array.from(
      document.querySelectorAll(".yh-bio-name, .yh-ledger-heading, .yh-offering-title, .page-hero-banner h1")
    );

    headings.forEach((heading) => {
      if (heading.dataset.lineMasked === "1") return;
      const children = Array.from(heading.childNodes);
      if (!children.length) return;

      const lineGroups = [];
      let current = [];
      children.forEach((node) => {
        if (node.nodeType === 1 && node.tagName === "BR") {
          if (current.length) lineGroups.push(current);
          current = [];
        } else {
          current.push(node);
        }
      });
      if (current.length) lineGroups.push(current);
      if (!lineGroups.length) return;

      heading.dataset.lineMasked = "1";
      heading.textContent = "";

      const inners = [];
      lineGroups.forEach((nodes) => {
        const hasVisibleContent = nodes.some(
          (n) => n.nodeType !== 3 || (n.textContent && n.textContent.trim().length > 0)
        );
        if (!hasVisibleContent) return;

        const mask = document.createElement("span");
        mask.className = "yh-line-mask";
        mask.style.paddingBottom = "0.08em";
        mask.style.marginBottom = "-0.08em";

        const inner = document.createElement("span");
        inner.className = "yh-line-inner";
        nodes.forEach((n) => inner.appendChild(n));

        mask.appendChild(inner);
        heading.appendChild(mask);
        inners.push(inner);
      });

      if (!inners.length) return;
      gsap.set(inners, { yPercent: 108 });
      gsap.to(inners, {
        yPercent: 0,
        duration: isMobile ? 0.52 : 0.72,
        stagger: isMobile ? 0.05 : 0.08,
        ease: "power3.out",
        clearProps: "transform",
        scrollTrigger: {
          trigger: heading,
          start: isMobile ? "top 95%" : "top 92%",
          once: true
        }
      });
    });
  }

  function initPointerImageParallax() {
    const isFinePointer = window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    if (!isFinePointer || isReducedMotion() || !window.gsap) return;

    const gsap = window.gsap;
    const frames = Array.from(document.querySelectorAll(".yh-diptych-small, .yh-diptych-large"));
    frames.forEach((frame) => {
      const img = frame.querySelector("img");
      if (!img) return;

      gsap.set(img, { scale: 1.035 });
      const xTo = gsap.quickTo(img, "x", { duration: 0.55, ease: "power2.out" });
      const yTo = gsap.quickTo(img, "y", { duration: 0.55, ease: "power2.out" });

      frame.addEventListener("pointermove", (e) => {
        if (e.pointerType && e.pointerType !== "mouse" && e.pointerType !== "pen") return;
        const r = frame.getBoundingClientRect();
        if (!r.width || !r.height) return;
        const nx = (e.clientX - r.left) / r.width - 0.5;
        const ny = (e.clientY - r.top) / r.height - 0.5;
        xTo(-nx * 14);
        yTo(-ny * 10);
      });

      frame.addEventListener("pointerleave", () => {
        xTo(0);
        yTo(0);
      });
    });
  }

  window.addEventListener("pageshow", (e) => {
    const preloader = document.getElementById("yh-preloader");
    if (preloader && e.persisted) preloader.classList.add("is-done");
    if (window.__yhLenis && window.__yhLenis.resize) window.__yhLenis.resize();
    if (window.ScrollTrigger) window.ScrollTrigger.refresh();
  });

  document.addEventListener("DOMContentLoaded", () => {
    initInteractiveControls();
    initCraftStripGestures();
    initSmoothScroll();
    const runMotion = () => initGSAPEditorial();
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(runMotion).catch(runMotion);
    } else {
      runMotion();
    }
  });
})();
