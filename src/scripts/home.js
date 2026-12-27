/* Homepage: the headline's full stop is the drop, and follow the rain.
   Following starts only with "Start listening" in the hero: the place on screen
   then crossfades in while the visitor scrolls. "Stay here", a mood, or going to
   the mixer ends it. Audio never starts without a click. */
(() => {
  const FOLLOW_MS = 1200;
  const EYE_LINE = 0.56; // the drop hangs here (scene.js)
  const REST_PX = 8;
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => [...document.querySelectorAll(s)];

  const scene = $('[data-scene="home"]');
  const dot = $("#home-dot");

  // Start both lines exactly at the full stop. Runs before scene.js measures them.
  function startLine(svg, mark, fallFrom) {
    const box = svg.getBoundingClientRect();
    if (!box.width) return;
    const unit = box.width / svg.viewBox.baseVal.width;
    const r = dot.getBoundingClientRect();
    const x = (r.left + r.width * 0.47 - box.left) / unit;
    const y = (r.top + r.height * 0.5 + parseFloat(getComputedStyle(dot).fontSize) * 0.33 - box.top) / unit;
    const path = svg.querySelector(".scene__line-path");
    const d = path.getAttribute("data-d") || path.getAttribute("d");
    if (!path.hasAttribute("data-d")) path.setAttribute("data-d", d);
    path.setAttribute("d", d.replace(new RegExp(`^M[\\s\\S]*?${mark}`), fallFrom(x, y, unit)));
  }
  const fallDesktop = (x, y) => `M${x} ${y} C${x + 12} ${y + 55} 1000 ${y + 65} 1000 ${y + 165} L1000 700`;
  function fallPhone(x, y, unit) {
    const edge = innerWidth / unit - 19;
    return `M${x} ${y} C${x + 46} ${y + 6} ${edge} ${y + 8} ${edge} ${y + 90} L${edge} 900 C${edge} 1300 19 1160 19 1560`;
  }
  function startLines() {
    startLine(scene.querySelector(".scene__line--d"), " L1000 700", fallDesktop);
    startLine(scene.querySelector(".scene__line--m"), " 19 1560", fallPhone);
    scene.dispatchEvent(new Event("hf:path"));
  }
  startLines();
  document.fonts.ready.then(startLines);
  addEventListener("resize", startLines, { passive: true });

  // At rest the full stop is the only drop.
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const rest = () => scene.classList.toggle("is-resting", scrollY <= REST_PX);
    rest();
    addEventListener("scroll", rest, { passive: true });
  }

  const H = window.Hush;
  if (!H) return;
  let following = false;
  let timer = 0;

  function sync() {
    const { place, playing, loading } = H.state;
    $$("[data-stay]").forEach((b) =>
      b.setAttribute("aria-pressed", String(!following && (playing || loading) && b.dataset.stay === place.id))
    );
    $("[data-mixer-link]").href = H.exportMixUrl("/mix/");
  }

  function placeOnScreen() {
    let best = "";
    let nearest = innerHeight / 2;
    for (const el of $$("[data-home-place]")) {
      const r = el.getBoundingClientRect();
      const distance = Math.abs(r.top + r.height / 2 - innerHeight * EYE_LINE);
      if (distance < nearest) [best, nearest] = [el.dataset.homePlace, distance];
    }
    return best;
  }

  function follow() {
    timer = 0;
    const { place, playing, loading } = H.state;
    if (!following || !playing || loading || document.hidden) return;
    const id = placeOnScreen();
    if (id && id !== place.id) H.play(id);
  }
  const followSoon = () => {
    if (following && !timer) timer = setTimeout(follow, FOLLOW_MS);
  };
  const stopFollowing = () => {
    following = false;
    sync();
  };

  // Capture phase: read the state before player-ui.js toggles it.
  $("[data-home-follow]").addEventListener("click", () => { following = !H.state.playing; }, true);
  $$("[data-intent]").forEach((b) => b.addEventListener("click", stopFollowing));
  $$("[data-stay]").forEach((b) =>
    b.addEventListener("click", () => {
      stopFollowing();
      window.HushTrack?.("place_selected", { place_id: b.dataset.stay, source: "stay-here" });
      H.play(b.dataset.stay);
    })
  );
  // Links to the mixer act: the dock name and "Make it yours".
  document.addEventListener("click", (e) => {
    if (e.target.closest('a[href="#tune-h"]')) stopFollowing();
  });

  addEventListener("scroll", followSoon, { passive: true });
  document.addEventListener("hush:change", () => {
    sync();
    followSoon();
  });
  sync();
})();
