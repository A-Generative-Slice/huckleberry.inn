(async () => {
  const mount = async (id, url) => {
    const host = document.getElementById(id);
    if (!host) return;
    try {
      const res = await fetch(url, { credentials: "same-origin" });
      if (!res.ok) return;
      host.innerHTML = await res.text();
    } catch (_) {
      /* fail open: page content remains usable if partial fetch fails */
    }
  };
  // Highlight Festive nav link cleanly when landing directly on ?category=festive
  if (document.body.dataset.page === "menu") {
    const params = new URLSearchParams(window.location.search);
    const cat = (params.get("category") || params.get("tab") || params.get("filter") || "").toLowerCase();
    if (cat === "festive") {
      document.body.dataset.page = "festive";
    }
  }
  await Promise.all([
    mount("site-header", "partials/header.html?v=2.1.0"),
    mount("site-footer", "partials/footer.html?v=2.1.0")
  ]);
  const pageKey = document.body.dataset.page || "";
  const activeSel = pageKey === "festive" ? ".nav-festive-link" : `.nav-link--${pageKey}`;
  document.querySelectorAll(`#site-header ${activeSel}`).forEach((a) => a.setAttribute("aria-current", "page"));
  window.__hbPartialsReady = true;
  window.dispatchEvent(new CustomEvent("hb:partials-ready"));
})();
