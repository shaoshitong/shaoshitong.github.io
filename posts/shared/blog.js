(() => {
  "use strict";
  const $ = (s) => document.querySelector(s);
  const all = (s) => [...document.querySelectorAll(s)];
  const root = document.documentElement;
  const index = !!$(".post-grid");
  const toc = document.createElement("details");
  const heading = document.createElement("summary");
  const entries = document.createElement("nav");
  const progress = document.createElement("div");
  const wide = matchMedia("(min-width: 1220px)");
  const params = new URLSearchParams(location.search);
  let lang = "zh";
  let sections = [];
  let links = [];
  let latest;
  let queued = false;

  function renderProgress() {
    queued = false;
    const range = root.scrollHeight - innerHeight;
    progress.style.transform =
      "scaleX(" + (range ? Math.max(0, Math.min(scrollY / range, 1)) : 0) + ")";
    let current = 0;
    for (let i = 0; i < sections.length; i++) {
      if (sections[i].getBoundingClientRect().top > 150) break;
      current = i;
    }
    if (latest !== links[current]) {
      latest?.removeAttribute("aria-current");
      latest = links[current];
      latest?.setAttribute("aria-current", "location");
    }
  }
  function onScroll() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(renderProgress);
  }
  function summaryLinks() {
    const scope = $(".container > .lang-" + lang);
    sections = [...scope.querySelectorAll("h2")];
    if (!sections.length) {
      sections = [...scope.querySelectorAll("h3")];
      const numbered = sections.filter((h) => /^\d+\.\s/.test(h.textContent));
      if (numbered.length >= 4) sections = numbered;
    }
    if ($(".refs")) sections.push($(".refs .lang-" + lang));
    toc.hidden = !sections.length;
    heading.textContent = lang === "en" ? "On this page" : "文章目录";
    entries.setAttribute("aria-label", heading.textContent);
    links = sections.map((section, i) => {
      if (!section.id) section.id = lang + "-section-" + (i + 1);
      const a = document.createElement("a");
      a.textContent = section.textContent;
      a.href = "#" + section.id;
      a.onclick = () => {
        if (!wide.matches) toc.open = false;
      };
      return a;
    });
    entries.replaceChildren(...links);
    document.title = scope.querySelector("h1").textContent + " · Shitong Shao";
    onScroll();
  }
  function applyLang(value, manual = false) {
    let previous = sections.length - 1;
    while (
      previous >= 0 &&
      sections[previous].getBoundingClientRect().top > 150
    )
      previous--;
    lang = value === "en" ? "en" : "zh";
    document.body.dataset.lang = lang;
    root.lang = lang === "en" ? "en" : "zh-CN";
    for (const button of all(".lang-btn")) {
      const selected = button.dataset.setLang === lang;
      button.classList.toggle("active", selected);
      button.setAttribute("aria-pressed", String(selected));
    }
    try {
      localStorage.setItem("sst_blog_lang", lang);
    } catch {}
    $(".topbar-left a").href = lang === "zh" ? "/zh/" : "/";
    const postLink = $(".topbar-left a:nth-of-type(2)");
    if (postLink) postLink.href = "../?lang=" + lang;
    for (const a of all(".post-card")) a.search = "?lang=" + lang;
    if (!index) summaryLinks();
    if (manual) {
      params.set("lang", lang);
      const target = sections[previous];
      history.replaceState(
        null,
        "",
        "?" + params + (target ? "#" + target.id : ""),
      );
      if (target) target.scrollIntoView({ behavior: "instant" });
    }
  }
  function initArticle() {
    toc.className = "reader-toc";
    toc.append(heading, entries);
    toc.open = wide.matches;
    wide.addEventListener("change", () => {
      toc.open = wide.matches;
    });
    $(".post-meta").after(toc);
    progress.className = "progress";
    $(".topbar").append(progress);
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onScroll);
    addEventListener("load", onScroll);
    if (typeof renderMathInElement === "function") {
      renderMathInElement($("main"), {
        delimiters: [
          { left: "$$", right: "$$", display: true },
          { left: "$", right: "$", display: false },
        ],
        throwOnError: false,
      });
    }
    const dialog = document.createElement("dialog");
    dialog.className = "zoom";
    const close = document.createElement("button");
    close.type = "button";
    close.textContent = "×";
    close.setAttribute("aria-label", "关闭 / Close");
    const preview = new Image();
    dialog.append(close, preview);
    dialog.onclick = () => dialog.close();
    document.body.append(dialog);
    for (const img of all("figure img")) {
      if (img.closest("a")) continue;
      const button = document.createElement("button");
      button.className = "zoom-button";
      button.setAttribute("aria-label", "放大 / Enlarge · " + img.alt);
      img.replaceWith(button);
      button.append(img);
      button.onclick = () => {
        preview.src = img.src;
        preview.alt = img.alt;
        dialog.showModal();
      };
    }
    for (const pre of all("pre")) {
      const copy = document.createElement("button");
      copy.className = "code-copy";
      copy.innerHTML =
        '<span class="lang-zh">复制代码</span><span class="lang-en">Copy code</span>';
      const original = copy.innerHTML;
      copy.onclick = async () => {
        try {
          await navigator.clipboard.writeText(pre.textContent);
          copy.textContent = lang === "zh" ? "已复制" : "Copied";
        } catch {
          const range = document.createRange();
          range.selectNodeContents(pre);
          getSelection().removeAllRanges();
          getSelection().addRange(range);
          copy.textContent = lang === "zh" ? "请手动复制" : "Copy selection";
        }
        setTimeout(() => {
          copy.innerHTML = original;
        }, 2000);
      };
      pre.before(copy);
    }
  }
  document.addEventListener("DOMContentLoaded", () => {
    let saved;
    try {
      saved = localStorage.getItem("sst_blog_lang");
    } catch {}
    if (!index) initArticle();
    const fragment = location.hash.match(/^#(zh|en)-section-/);
    applyLang(fragment?.[1] || params.get("lang") || saved);
    all(".lang-btn").forEach(
      (btn) => (btn.onclick = () => applyLang(btn.dataset.setLang, true)),
    );
    if (fragment)
      document.getElementById(location.hash.slice(1))?.scrollIntoView();
  });
})();
