(() => {
  const root = document.documentElement;
  try {
    root.dataset.theme = localStorage.getItem("folio-theme") || "light";
  } catch {}
  // Use the arrow keys for wide content without adding tab stops to short formulas.
  addEventListener("load", () => {
    const blocks = document.querySelectorAll(
      "main pre, .table-wrap, .math-block, .katex-display, :not(.katex-display) > .katex",
    );
    if (!blocks.length) return;
    const update = () => {
      const overflow = Array.from(blocks, (el) => el.scrollWidth > el.clientWidth + 1);
      blocks.forEach((el, i) => {
        if (overflow[i]) el.tabIndex = 0;
        else el.removeAttribute("tabindex");
      });
    };
    update();
    document.fonts?.ready.then(update);
    new MutationObserver(update).observe(document.body, {
      attributes: true,
      attributeFilter: ["data-lang"],
    });
    let pending;
    addEventListener("resize", () => {
      cancelAnimationFrame(pending);
      pending = requestAnimationFrame(update);
    });
  });
  document.addEventListener("DOMContentLoaded", () => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "reader-theme";
    const update = () => {
      const dark = root.dataset.theme === "dark";
      button.setAttribute("aria-pressed", String(dark));
      button.setAttribute("aria-label", "深色模式 / Dark mode");
      button.innerHTML =
        '<svg viewBox="0 0 24 24" aria-hidden="true">' +
        (dark
          ? '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>'
          : '<path d="M20.8 14.1A9 9 0 0 1 9.9 3.2a9 9 0 1 0 10.9 10.9Z"/>') +
        "</svg>";
    };
    button.onclick = () => {
      root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark";
      try {
        localStorage.setItem("folio-theme", root.dataset.theme);
      } catch {}
      update();
    };
    update();
    document.querySelector(".topbar-inner, .header-right").append(button);
  });
})();
