(() => {
  const reducedMotion = Boolean(
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
  const finePointer = Boolean(
    window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches
  );

  // ==========================================================================
  // 1. Expanding Sensory Flavour Strips (Desktop Hover/Tap + Mobile Tap/Scroll)
  // ==========================================================================
  function initFlavourStrips() {
    const container = document.getElementById("yh-flavour-strips");
    if (!container) return;
    const strips = Array.from(container.querySelectorAll("[data-flavour-strip]"));
    if (!strips.length) return;

    let activeIdx = strips.findIndex((s) => s.classList.contains("is-open"));
    if (activeIdx < 0) activeIdx = 0;

    const openStrip = (idx) => {
      if (idx < 0 || idx >= strips.length) return;
      activeIdx = idx;
      strips.forEach((s, i) => {
        const isOpen = i === idx;
        s.classList.toggle("is-open", isOpen);
        s.setAttribute("aria-expanded", String(isOpen));
      });
    };

    let tapLockScrollY = null;

    strips.forEach((strip, idx) => {
      strip.addEventListener("pointerenter", (e) => {
        if (e.pointerType === "mouse" && window.innerWidth >= 768) {
          openStrip(idx);
        }
      });

      strip.addEventListener("click", (e) => {
        if (e.target.closest("a, button")) return;
        openStrip(idx);
        if (window.innerWidth < 768) {
          tapLockScrollY = window.scrollY;
        }
      });

      strip.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          if (e.target.closest("a, button")) return;
          e.preventDefault();
          openStrip(idx);
        } else if (e.key === "ArrowRight" || e.key === "ArrowDown") {
          e.preventDefault();
          const next = (idx + 1) % strips.length;
          openStrip(next);
          strips[next].focus();
        } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
          e.preventDefault();
          const prev = (idx - 1 + strips.length) % strips.length;
          openStrip(prev);
          strips[prev].focus();
        }
      });
    });

    // Mobile scroll-open choreography (only active while section is on-screen)
    let inView = false;
    if ("IntersectionObserver" in window) {
      const visObs = new IntersectionObserver(
        (entries) => {
          inView = Boolean(entries[0] && entries[0].isIntersecting);
        },
        { rootMargin: "120px 0px" }
      );
      visObs.observe(container);
    } else {
      inView = true;
    }

    let scrollScheduled = false;
    window.addEventListener(
      "scroll",
      () => {
        if (reducedMotion || window.innerWidth >= 768 || !inView || scrollScheduled) return;
        if (tapLockScrollY !== null) {
          if (Math.abs(window.scrollY - tapLockScrollY) < window.innerHeight * 0.3) return;
          tapLockScrollY = null;
        }
        scrollScheduled = true;
        requestAnimationFrame(() => {
          scrollScheduled = false;
          const probeY = window.innerHeight * 0.52;
          let bestIdx = activeIdx;
          let bestDist = Infinity;
          for (let i = 0; i < strips.length; i++) {
            const rect = strips[i].getBoundingClientRect();
            const center = rect.top + rect.height * 0.5;
            const dist = Math.abs(center - probeY);
            if (dist < bestDist) {
              bestDist = dist;
              bestIdx = i;
            }
          }
          if (bestIdx !== activeIdx) openStrip(bestIdx);
        });
      },
      { passive: true }
    );
  }

  // ==========================================================================
  // 2. Mobile Horizontal Glide Carousel Dots (Today's Fresh Bakes)
  // ==========================================================================
  function initTodayCarousel() {
    const track = document.querySelector(".today-grid");
    const dotsWrap = document.getElementById("today-dots");
    if (!track || !dotsWrap) return;
    const cards = Array.from(track.children).filter((el) => el.matches("article, .card--media"));
    if (cards.length < 2) return;

    dotsWrap.innerHTML = cards
      .map(
        (_, i) =>
          `<button type="button" class="today-dot${i === 0 ? " is-active" : ""}" aria-label="View fresh bake ${i + 1}" data-dot-idx="${i}"></button>`
      )
      .join("");
    const dots = Array.from(dotsWrap.querySelectorAll(".today-dot"));

    const setDot = (idx) => {
      dots.forEach((d, i) => d.classList.toggle("is-active", i === idx));
    };

    dotsWrap.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-dot-idx]");
      if (!btn) return;
      const idx = Number(btn.dataset.dotIdx || 0);
      const card = cards[idx];
      if (!card) return;
      const left = card.offsetLeft - (track.clientWidth - card.clientWidth) * 0.5;
      track.scrollTo({ left: Math.max(0, left), behavior: reducedMotion ? "auto" : "smooth" });
      setDot(idx);
    });

    let rafLock = false;
    track.addEventListener(
      "scroll",
      () => {
        if (rafLock || window.innerWidth >= 768) return;
        rafLock = true;
        requestAnimationFrame(() => {
          rafLock = false;
          const center = track.scrollLeft + track.clientWidth * 0.5;
          let bestIdx = 0;
          let bestDist = Infinity;
          cards.forEach((c, i) => {
            const dist = Math.abs(c.offsetLeft + c.clientWidth * 0.5 - center);
            if (dist < bestDist) {
              bestDist = dist;
              bestIdx = i;
            }
          });
          setDot(bestIdx);
        });
      },
      { passive: true }
    );
  }

  // ==========================================================================
  // 3. Subtle 3D Perspective Tilt + Specular Glare (Desktop Fine Pointer Only)
  // ==========================================================================
  function initTiltCards() {
    if (reducedMotion || !finePointer) return;
    const targets = document.querySelectorAll(
      ".today-grid > .card--media, .yh-tilt-target, .gallery-tilt-grid > .card--media"
    );
    targets.forEach((card) => {
      card.classList.add("yh-tilt-card");
      let rect = null;
      let rafId = 0;
      let nextX = 0;
      let nextY = 0;

      const renderTilt = () => {
        rafId = 0;
        if (!rect || !rect.width || !rect.height) return;
        const px = Math.max(0, Math.min(1, nextX / rect.width));
        const py = Math.max(0, Math.min(1, nextY / rect.height));
        const rx = (0.5 - py) * 7.5;
        const ry = (px - 0.5) * 7.5;
        card.style.setProperty("--gx", `${(px * 100).toFixed(1)}%`);
        card.style.setProperty("--gy", `${(py * 100).toFixed(1)}%`);
        card.style.transform = `perspective(950px) translateY(-6px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
      };

      card.addEventListener("pointerenter", () => {
        rect = card.getBoundingClientRect();
        card.classList.add("is-tilting");
      });
      card.addEventListener("pointermove", (e) => {
        if (!rect) rect = card.getBoundingClientRect();
        nextX = e.clientX - rect.left;
        nextY = e.clientY - rect.top;
        if (!rafId) rafId = requestAnimationFrame(renderTilt);
      });
      card.addEventListener("pointerleave", () => {
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
        rect = null;
        card.classList.remove("is-tilting");
        card.style.transform = "";
      });
    });
  }

  // ==========================================================================
  // 4. Progressive Scroll-Choreographed Reveals (Staggered, Never Traps Hidden)
  // ==========================================================================
  function initScrollReveals() {
    if (reducedMotion || !("IntersectionObserver" in window)) return;

    const candidates = new Set();
    document.querySelectorAll("[data-reveal]").forEach((el) => candidates.add(el));
    document
      .querySelectorAll(
        "main section > .container > .row-between, main .today-grid > .card--media, main .grid-2 > .card, main .grid-3 > .card, main .grid-auto > .card, main .faq-item, main .media-frame, .yh-flavour-strips"
      )
      .forEach((el) => {
        if (!el.closest("#hero-stage") && !el.closest("dialog")) {
          el.setAttribute("data-reveal", "");
          candidates.add(el);
        }
      });

    if (!candidates.size) return;

    const vh = window.innerHeight || 800;
    const toObserve = [];
    const parentCounts = new WeakMap();

    candidates.forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.top < vh * 0.96) {
        el.classList.add("is-revealed");
      } else {
        const p = el.parentElement;
        const idx = p ? parentCounts.get(p) || 0 : 0;
        if (p) parentCounts.set(p, idx + 1);
        el.style.setProperty("--reveal-delay", `${Math.min(idx, 4) * 45}ms`);
        toObserve.push(el);
      }
    });

    if (!toObserve.length) return;
    document.documentElement.classList.add("js-motion");

    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-revealed");
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: "0px 0px -36px 0px" }
    );
    toObserve.forEach((el) => obs.observe(el));

    // Safety sweep: if the user jumps via anchor or fast scroll, ensure anything above viewport is visible
    window.addEventListener(
      "scroll",
      () => {
        for (let i = toObserve.length - 1; i >= 0; i--) {
          const el = toObserve[i];
          if (el.classList.contains("is-revealed")) {
            toObserve.splice(i, 1);
            continue;
          }
          if (el.getBoundingClientRect().top < (window.innerHeight || 800) * 1.05) {
            el.classList.add("is-revealed");
            obs.unobserve(el);
            toObserve.splice(i, 1);
          }
        }
      },
      { passive: true }
    );
  }

  // ==========================================================================
  // 5. Scroll-Velocity Ribbon Lean & Subtle Gallery Parallax (Single Idle Loop)
  // ==========================================================================
  function initVelocityAndParallax() {
    if (reducedMotion) return;
    const ticker = document.querySelector(".yh-ticker");
    const galleryHeroImg = document.querySelector(".gallery-hero img");
    if (!ticker && !galleryHeroImg) return;

    let tickerVisible = Boolean(ticker);
    let galleryVisible = Boolean(galleryHeroImg);

    if ("IntersectionObserver" in window) {
      if (ticker) {
        new IntersectionObserver((e) => { tickerVisible = Boolean(e[0]?.isIntersecting); }).observe(ticker);
      }
      if (galleryHeroImg) {
        new IntersectionObserver((e) => { galleryVisible = Boolean(e[0]?.isIntersecting); }).observe(galleryHeroImg);
      }
    }

    let lastY = window.scrollY;
    let curSkew = 0;
    let targetSkew = 0;
    let rafId = 0;

    const step = () => {
      rafId = 0;
      let keepRunning = false;

      if (ticker && tickerVisible) {
        curSkew += (targetSkew - curSkew) * 0.14;
        targetSkew *= 0.82;
        if (Math.abs(curSkew) > 0.04 || Math.abs(targetSkew) > 0.04) {
          ticker.style.setProperty("--ticker-skew", `${curSkew.toFixed(2)}deg`);
          keepRunning = true;
        } else {
          curSkew = 0;
          ticker.style.setProperty("--ticker-skew", "0deg");
        }
      }

      if (galleryHeroImg && galleryVisible) {
        const rect = galleryHeroImg.parentElement.getBoundingClientRect();
        const vh = window.innerHeight || 800;
        const progress = Math.max(-1, Math.min(1, (rect.top + rect.height * 0.5 - vh * 0.5) / vh));
        galleryHeroImg.style.transform = `translate3d(0, ${(progress * -22).toFixed(1)}px, 0) scale(1.09)`;
      }

      if (keepRunning) rafId = requestAnimationFrame(step);
    };

    window.addEventListener(
      "scroll",
      () => {
        const y = window.scrollY;
        const dy = y - lastY;
        lastY = y;
        if (ticker && tickerVisible) {
          targetSkew = Math.max(-4.5, Math.min(4.5, dy * 0.14));
        }
        if (!rafId) rafId = requestAnimationFrame(step);
      },
      { passive: true }
    );
  }

  // ==========================================================================
  // 6. Tactile Header Bag Spring Pop on Bag Updates
  // ==========================================================================
  function initBagPop() {
    if (reducedMotion) return;
    const popBag = () => {
      const navBag = document.getElementById("btn-nav-bag");
      if (!navBag) return;
      navBag.classList.remove("is-popping");
      void navBag.offsetWidth;
      navBag.classList.add("is-popping");
    };
    window.addEventListener("hb:add-to-bag", popBag);
    document.addEventListener("click", (e) => {
      if (e.target.closest("[data-quick-bag], .btn-add-bag")) popBag();
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    initFlavourStrips();
    initTodayCarousel();
    initTiltCards();
    initScrollReveals();
    initVelocityAndParallax();
    initBagPop();
  });
})();
