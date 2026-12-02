/**
 * Your Huckleberry — Three.js-free Cinema Scrub + GSAP + Lenis Motion Engine (v9.0.0)
 * Combines:
 *  - Lenis Smooth Scrolling synced with GSAP ticker & ScrollTrigger (native touch preserved)
 *  - Scroll-Scrubbed ASMR Cake Cinema Hero sync (0 -> 1 frame sequence + seamless exit blend)
 *  - Scrubbed Word Manifesto, Overflow-Clipped Line Reveals, Expandable Craft DNA Archives,
 *    Context Cursor Pill (desktop), Drag-with-Inertia Strip & Mobile 60fps Budgets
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

    document
      .querySelectorAll("#mobile-nav-drawer, dialog, textarea, select, [data-native-scroll]")
      .forEach((el) => el.setAttribute("data-lenis-prevent", ""));

    if (typeof window.Lenis === "function") {
      try {
        const lenis = new window.Lenis({
          lerp: 0.085,
          smoothWheel: true,
          syncTouch: false,
          wheelMultiplier: 0.92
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

  /* --------------------------------------------------------------------------
     2. Interactive Controls (Live 7 PM IST Clock, Flavours, Craft DNA, Copy)
     -------------------------------------------------------------------------- */
  function initInteractiveControls() {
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
    let lockAxis = null;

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
     4. GSAP ScrollTrigger Choreography (ASMR Cinema Hero Scrub + Page Reveals)
     -------------------------------------------------------------------------- */
  function initGSAPEditorial() {
    if (!hasGSAP) return;
    const gsap = window.gsap;

    try {
      if (window.ScrollTrigger) gsap.registerPlugin(window.ScrollTrigger);
      if (window.CustomEase) {
        gsap.registerPlugin(window.CustomEase);
        window.CustomEase.create("editorial", "M0,0 C0.22,1 0.36,1 1,1");
      }
    } catch (_) {}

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
        const { motionOK, mobile } = context.conditions;

        if (!motionOK) {
          gsap.set(".yh-asmr-overlay, .page-hero-banner", { opacity: 1, clearProps: "opacity" });
          return;
        }

        // A. Scroll-Scrubbed ASMR Cake Cinema Hero (Top -> Bottom Frame Sequence + Exit Blend)
        const asmrTrack = document.querySelector(".yh-asmr-hero-track");
        if (asmrTrack && window.ScrollTrigger) {
          gsap.from(".yh-asmr-topbar, .yh-asmr-bottombar", {
            y: mobile ? 10 : 14,
            opacity: 0,
            duration: mobile ? 0.45 : 0.6,
            stagger: 0.08,
            ease: easeEd,
            clearProps: "transform,opacity"
          });

          window.ScrollTrigger.create({
            id: "yh-asmr-scroll",
            trigger: asmrTrack,
            start: () => `top ${mobile ? 62 : 74}px`,
            end: "bottom bottom",
            scrub: mobile ? 0.25 : 0.35,
            onUpdate: (self) => {
              if (window.yhAsmrHero && window.yhAsmrHero.setProgress) {
                window.yhAsmrHero.setProgress(self.progress);
              }
            }
          });

          // Smooth gentle exit transition into #atelier-story parchment canvas
          gsap.to(".yh-asmr-canvas-wrap", {
            scale: 0.965,
            opacity: 0.85,
            ease: "none",
            scrollTrigger: {
              trigger: asmrTrack,
              start: "84% bottom",
              end: "bottom bottom",
              scrub: true
            }
          });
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

        // C. Staggered Scroll Reveals (Mobile uses lighter distance, duration & smaller batches)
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

          // D. Count-Up Stat Numerals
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
              duration: mobile ? 0.52 : 0.72,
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

        // E. Collection Filter & Search Refresh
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

        // F. Léo Parpeix Editorial Micro-Interactions
        initCursorPill();
        initManifestoScrub();
        initMaskedLineReveals(mobile);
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
        if (explicit.classList.contains("yh-asmr-hero-sticky") && target.closest("a, button")) {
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

    let wordSpans = [];
    if (manifesto.dataset.wordsSplit === "1") {
      wordSpans = Array.from(manifesto.querySelectorAll(".yh-scrub-word"));
    } else {
      const rawText = manifesto.textContent || "";
      const tokens = rawText.trim().split(/(\s+)/);
      if (!tokens.length) return;

      const frag = document.createDocumentFragment();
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
      manifesto.dataset.wordsSplit = "1";
      manifesto.textContent = "";
      manifesto.appendChild(frag);
    }

    if (!wordSpans.length) return;
    const isMobile = window.innerWidth <= 768;
    window.gsap.set(wordSpans, { opacity: 0.42 });
    window.gsap.to(wordSpans, {
      opacity: 1,
      stagger: 0.03,
      ease: "none",
      scrollTrigger: {
        trigger: manifesto,
        start: "top 92%",
        end: isMobile ? "bottom 72%" : "bottom 58%",
        scrub: 0.35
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
      let inners = [];
      if (heading.dataset.lineMasked === "1") {
        inners = Array.from(heading.querySelectorAll(".yh-line-inner"));
      } else {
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
      }

      if (!inners.length) return;

      const rect = heading.getBoundingClientRect();
      if (rect.top <= window.innerHeight * 0.96) {
        gsap.set(inners, { yPercent: 0, clearProps: "transform" });
        return;
      }

      gsap.set(inners, { yPercent: 108 });
      gsap.to(inners, {
        yPercent: 0,
        duration: isMobile ? 0.46 : 0.68,
        stagger: isMobile ? 0.04 : 0.08,
        ease: "power3.out",
        clearProps: "transform",
        scrollTrigger: {
          trigger: heading,
          start: isMobile ? "top 98%" : "top 93%",
          once: true
        }
      });
    });
  }

  window.addEventListener("pageshow", () => {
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
