/* Landing scroll engine — one rAF loop, transform/opacity only.
   Progress is lerped (0.14) toward the scroll target so beats land soft;
   windows are smoothstep ranges of stage progress (Scrolltide house pattern).
   Reduced motion: no smoothing lag, final mapped states apply, reveals visible. */
document.documentElement.classList.add("js");

(() => {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const clamp01 = (v) => Math.max(0, Math.min(1, v));
  const win = (p, a, b) => {
    const t = clamp01((p - a) / (b - a));
    return t * t * (3 - 2 * t);
  };

  const stage = document.getElementById("lstage");
  const routePath = document.getElementById("lroutepath");
  const routeSection = document.getElementById("lnight");

  let pathLen = 0;
  if (routePath) {
    pathLen = routePath.getTotalLength();
    routePath.style.strokeDasharray = pathLen;
    routePath.style.strokeDashoffset = pathLen;
  }

  const layerL = document.querySelector('[data-lpart="l"]');
  const layerR = document.querySelector('[data-lpart="r"]');
  const layerT = document.querySelector('[data-lpart="t"]');
  const baseImg = document.querySelector(".llayer--base img");
  const copy = document.getElementById("lcopy");
  const beat1 = document.getElementById("lbeat1");
  const beat2 = document.getElementById("lbeat2");
  const clock = document.querySelector("[data-clock]");
  const hint = document.getElementById("lhint");
  const readout = document.getElementById("lreadtr");

  let sp = 0;
  let srp = 0;
  let lastMinute = -1;

  function frame() {
    if (stage && layerL && layerR && layerT && copy) {
      const rect = stage.getBoundingClientRect();
      const total = stage.offsetHeight - innerHeight;
      const p = clamp01(-rect.top / Math.max(total, 1));
      sp = reduced ? p : sp + (p - sp) * 0.14;
      if (Math.abs(p - sp) < 0.0004) sp = p;

      if (!reduced) {
        const part = win(sp, 0, 0.85);
        layerL.style.transform = `translateX(${-38 * part}vw) translateY(${6 * part}vh)`;
        layerR.style.transform = `translateX(${38 * part}vw) translateY(${-5 * part}vh)`;
        layerT.style.transform = `translateY(${-30 * part}vh)`;
        if (baseImg) baseImg.style.transform = `scale(${1 + 0.07 * part})`;

        /* Hero copy exits continuously as the room opens — never teleports at stage end. */
        const hx = win(sp, 0.06, 0.3);
        copy.style.opacity = 1 - hx;
        copy.style.transform = `translateY(${-30 * hx}px)`;
        copy.style.pointerEvents = hx > 0.6 ? "none" : "auto";

        /* Beats crossfade with drift; both gone before the stage unsticks. */
        const b1v = win(sp, 0.24, 0.42) * (1 - win(sp, 0.52, 0.68));
        const b2v = win(sp, 0.56, 0.72) * (1 - win(sp, 0.86, 0.97));
        if (beat1) {
          beat1.style.opacity = b1v;
          beat1.style.transform = `translateY(${(1 - win(sp, 0.24, 0.42)) * 14}px)`;
        }
        if (beat2) {
          beat2.style.opacity = b2v;
          beat2.style.transform = `translateY(${(1 - win(sp, 0.56, 0.72)) * 14}px)`;
        }
        if (hint) hint.style.opacity = 1 - win(sp, 0.03, 0.14);
        if (readout) readout.style.opacity = 1 - win(sp, 0.55, 0.75);

        if (clock) {
          const mins = 23 * 60 + 47 + Math.floor(sp * 95);
          if (mins !== lastMinute) {
            lastMinute = mins;
            clock.textContent =
              String(Math.floor(mins / 60) % 24).padStart(2, "0") +
              ":" +
              String(mins % 60).padStart(2, "0");
          }
        }
      }
    }

    if (routePath && routeSection && pathLen) {
      const rr = routeSection.getBoundingClientRect();
      const target = clamp01(
        (innerHeight * 0.85 - rr.top) / (rr.height + innerHeight * 0.3)
      );
      srp = reduced ? target : srp + (target - srp) * 0.14;
      routePath.style.strokeDashoffset = pathLen * (1 - srp);
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  /* Once-only reveals; content stays visible if this script never runs. */
  const reveals = document.querySelectorAll(".lrv");
  if ("IntersectionObserver" in window && reveals.length) {
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            e.target.classList.add("on");
            io.unobserve(e.target);
          }
        }
      },
      { threshold: 0.12 }
    );
    reveals.forEach((el) => io.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add("on"));
  }
})();
