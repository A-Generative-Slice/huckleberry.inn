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
  await Promise.all([
    mount("site-header", "partials/header.html?v=2.0.0"),
    mount("site-footer", "partials/footer.html?v=2.0.0")
  ]);
  window.__hbPartialsReady = true;
  window.dispatchEvent(new CustomEvent("hb:partials-ready"));
})();
