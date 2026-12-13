(() => {
  "use strict";
  const root = document.documentElement;
  const zh = root.lang.startsWith("zh");
  const $ = (selector, parent = document) => parent.querySelector(selector);
  const all = (selector, parent = document) => [
    ...parent.querySelectorAll(selector),
  ];
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const themeButton = $(".theme-switch");
  themeButton.setAttribute(
    "aria-pressed",
    String(root.dataset.theme === "dark"),
  );
  themeButton.onclick = () => {
    const dark = root.dataset.theme !== "dark";
    root.dataset.theme = dark ? "dark" : "light";
    themeButton.setAttribute("aria-pressed", String(dark));
    try {
      localStorage.setItem("folio-theme", root.dataset.theme);
    } catch {}
  };

  const mobile = $(".hamburger");
  const nav = $("#navigation");
  function menu(open) {
    nav.classList.toggle("open", open);
    mobile.setAttribute("aria-expanded", String(open));
  }
  mobile.onclick = () => menu(!nav.classList.contains("open"));
  document.addEventListener("click", (event) => {
    if (!mobile.contains(event.target)) menu(false);
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && nav.classList.contains("open")) {
      menu(false);
      mobile.focus();
    }
  });
  document.addEventListener("focusin", (event) => {
    if (!event.target.closest(".mast")) menu(false);
  });

  function initScene(art) {
    const video = $("video", art);
    const motion = $(".motion", art);
    let enabled = !reduced.matches;
    let inView = true;
    video.muted = true;
    const setState = (playing) => {
      $("use", motion).setAttribute("href", playing ? "#pause" : "#play");
      motion.setAttribute(
        "aria-label",
        playing
          ? zh
            ? "暂停背景"
            : "Pause background"
          : zh
            ? "播放背景"
            : "Play background",
      );
      motion.title = motion.getAttribute("aria-label");
    };
    const sync = () => {
      if (!enabled || document.hidden || !inView) {
        video.pause();
        return;
      }
      if (!video.src) video.src = video.dataset.src;
      video.play().catch(() => {
        if (video.paused) setState(false);
      });
    };
    video.addEventListener("playing", () => {
      video.classList.add("ready");
      setState(true);
    });
    video.addEventListener("pause", () => setState(false));
    video.addEventListener("error", () => {
      video.classList.remove("ready");
      motion.hidden = true;
    });
    motion.onclick = () => {
      enabled = video.paused;
      sync();
    };
    document.addEventListener("visibilitychange", sync);
    reduced.addEventListener("change", () => {
      enabled = !reduced.matches;
      sync();
    });
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(([entry]) => {
        inView = entry.isIntersecting;
        sync();
      }).observe(art);
    } else sync();

    // The paper and portrait stay legible while only the illustrated edge fades.
    let ticking = false;
    const fade = () => {
      ticking = false;
      if (reduced.matches) {
        art.style.removeProperty("opacity");
        return;
      }
      const box = art.getBoundingClientRect();
      const progress = Math.min(1, Math.max(0, (64 - box.top) / box.height));
      art.style.opacity = String(1 - Math.pow(progress, 1.4));
    };
    const schedule = () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(fade);
      }
    };
    addEventListener("scroll", schedule, { passive: true });
    addEventListener("resize", schedule);
    reduced.addEventListener("change", schedule);
    fade();
  }
  if ($(".art")) initScene($(".art"));

  for (const btn of all(".more")) {
    const authors = btn.nextElementSibling;
    const label = btn.textContent;
    btn.hidden = false;
    authors.hidden = true;
    const container = btn.parentElement;
    btn.onclick = () => {
      authors.hidden = !authors.hidden;
      btn.setAttribute("aria-expanded", String(!authors.hidden));
      btn.textContent = authors.hidden ? label : zh ? "收起" : "Show less";
      if (authors.hidden) authors.before(btn);
      else container.append(btn);
      btn.focus({ preventScroll: true });
    };
  }
  for (const button of all(".cite")) {
    const panel = document.getElementById(button.getAttribute("aria-controls"));
    button.onclick = () => {
      panel.hidden = !panel.hidden;
      button.setAttribute("aria-expanded", String(!panel.hidden));
    };
    const copy = $(".copy", panel);
    copy.onclick = async () => {
      const code = $("code", panel);
      try {
        await navigator.clipboard.writeText(code.textContent);
        copy.textContent = zh ? "已复制" : "Copied";
      } catch {
        const range = document.createRange();
        range.selectNodeContents(code);
        getSelection().removeAllRanges();
        getSelection().addRange(range);
        copy.textContent = zh
          ? "已选中，请手动复制"
          : "Selected for manual copy";
      }
      setTimeout(() => {
        copy.textContent = zh ? "复制" : "Copy";
      }, 2200);
    };
  }
  if ($(".home .results") && "IntersectionObserver" in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          observer.unobserve(entry.target);
          if (!reduced.matches && entry.target.animate)
            entry.target.animate(
              [
                { opacity: 0.55, transform: "translateY(14px)" },
                { opacity: 1, transform: "none" },
              ],
              { duration: 480, easing: "ease-out" },
            );
        }
      },
      { threshold: 0.06 },
    );
    all(".paper").forEach((p) => observer.observe(p));
  }
  const news = $(".news-toggle");
  if (news) {
    const otherNews = all(".update").slice(1);
    const toggle = (open) => {
      for (const item of otherNews) item.hidden = !open;
      news.setAttribute("aria-expanded", String(open));
      $("span", news).textContent = open
        ? zh
          ? "收起"
          : "Show less"
        : zh
          ? "更多动态"
          : "All news";
    };
    news.hidden = false;
    news.onclick = () => toggle(news.getAttribute("aria-expanded") !== "true");
    toggle(false);
  }
  if (!$(".find")) return;
  const search = $("#search"),
    year = $(".find select");
  const output = $(".find output"),
    empty = $(".no-results");
  const items = all(".paper").map((p) => ({
    row: p.closest("li"),
    year: p.dataset.year,
    text: all(".venue,h3,.authors,.note", p)
      .map((el) => el.textContent)
      .join(" ")
      .toLowerCase(),
  }));
  for (const value of new Set(items.map((item) => item.year)))
    year.add(new Option(value, value));
  const groups = all(".results ol");
  function filter() {
    const terms = search.value.trim().toLowerCase().split(/\s+/);
    let total = 0;
    for (const item of items) {
      item.row.hidden = !!(
        (year.value && year.value !== item.year) ||
        !terms.every((term) => item.text.includes(term))
      );
      if (!item.row.hidden) total++;
    }
    for (const list of groups) {
      const heading = list.previousElementSibling;
      list.hidden = !list.querySelector("li:not([hidden])");
      if (heading?.matches("h2,h3")) heading.hidden = list.hidden;
    }
    output.textContent =
      total + (zh ? " 篇" : total === 1 ? " paper" : " papers");
    empty.hidden = !!total;
  }
  search.addEventListener("input", filter);
  year.addEventListener("change", filter);
  $("button", empty).onclick = () => {
    search.value = year.value = "";
    filter();
    search.focus();
  };
  search.value = new URLSearchParams(location.search).get("q") || "";
  filter();
})();
