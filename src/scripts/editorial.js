// Shared editorial behaviour for every route: one-shot scroll reveals (.ed-rv)
// and filled range tracks (.ed-range reads --v). Content stays visible if this
// script never runs; reveals only hide once .ed-js is set here.
(() => {
  const root = document.documentElement;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  root.classList.add("ed-js");

  const reveal = (el) => el.classList.add("in");
  const els = () => document.querySelectorAll(".ed-rv:not(.in)");
  if (reduced || !("IntersectionObserver" in window)) {
    els().forEach(reveal);
  } else {
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((en) => {
          if (!en.isIntersecting) return;
          reveal(en.target);
          io.unobserve(en.target);
        }),
      { threshold: 0.08 }
    );
    const observe = () => els().forEach((el) => io.observe(el));
    observe();
    // Templates that render rows client-side can call this after inserting .ed-rv nodes.
    window.HushEditorial = { observe };
  }

  const fill = (el) => {
    const min = Number(el.min || 0);
    const max = Number(el.max || 100);
    el.style.setProperty("--v", `${((Number(el.value) - min) / (max - min || 1)) * 100}%`);
  };
  document.querySelectorAll(".ed-range").forEach(fill);
  document.addEventListener("input", (e) => {
    if (e.target instanceof HTMLInputElement && e.target.classList.contains("ed-range")) fill(e.target);
  });
})();
