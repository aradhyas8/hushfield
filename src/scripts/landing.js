/* Landing scroll engine — one rAF loop, transform/opacity only.
   Depth stack (far to near, Scrolltide layers.md): base backdrop, top strip,
   side midground layers, foreground vignette, ground+apron. Exit travel grows
   far->near so the scene tilts away instead of sliding off as one sheet.
   Progress lerped (0.14) toward scroll target; windows are smoothstep ranges.
   Reduced motion: no smoothing lag; scroll mappings still apply. */
document.documentElement.classList.add("js");

(() => {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const clamp01 = (v) => Math.max(0, Math.min(1, v));
  const win = (p, a, b) => {
    const t = clamp01((p - a) / (b - a));
    return t * t * (3 - 2 * t);
  };
  const lerp = (a, b, t) => a + (b - a) * t;

  const stage = document.getElementById("lstage");
  const routePath = document.getElementById("lroutepath");
  const routeSection = document.getElementById("lnight");
  const header = document.querySelector(".site-head--overlay");
  const navMenu = document.querySelector("details.nav-menu");

  let pathLen = 0;
  if (routePath) {
    pathLen = routePath.getTotalLength();
    routePath.style.strokeDasharray = pathLen;
    routePath.style.strokeDashoffset = pathLen;
  }

  const layerL = document.querySelector('[data-lpart="l"]');
  const layerR = document.querySelector('[data-lpart="r"]');
  const layerT = document.querySelector('[data-lpart="t"]');
  const layerFg = document.querySelector('[data-lpart="fg"]');
  const layerGround = document.querySelector('[data-lpart="ground"]');
  const baseImg = document.querySelector(".llayer--base img");
  const copy = document.getElementById("lcopy");
  const beat1 = document.getElementById("lbeat1");
  const beat2 = document.getElementById("lbeat2");
  const clock = document.querySelector("[data-clock]");
  const hint = document.getElementById("lhint");
  const readout = document.getElementById("lreadtr");
  const railFill = document.getElementById("lrailfill");
  const counter = document.getElementById("lcount");

  let sp = 0;
  let srp = 0;
  let lastMinute = -1;
  let lastCount = "";
  let lastY = scrollY;
  let headScrolled = false;
  let headHidden = false;

  function frame() {
    /* Header: frost + condense past 24px, hide on fast scroll down, show on up.
       Class toggles only (CSS transitions retarget); never hides with menu open. */
    if (header) {
      const y = scrollY;
      const scrolled = y > 24;
      if (scrolled !== headScrolled) {
        headScrolled = scrolled;
        header.classList.toggle("is-scrolled", scrolled);
      }
      const menuOpen = navMenu?.open;
      let hidden = headHidden;
      if (y < 320 || menuOpen || y < lastY - 4) hidden = false;
      else if (y > lastY + 4) hidden = true;
      if (hidden !== headHidden) {
        headHidden = hidden;
        header.classList.toggle("is-hidden", hidden);
      }
      lastY = y;
    }

    if (stage && layerL && layerR && layerT && copy) {
      const rect = stage.getBoundingClientRect();
      const total = stage.offsetHeight - innerHeight;
      const p = clamp01(-rect.top / Math.max(total, 1));
      sp = reduced ? p : sp + (p - sp) * 0.14;
      if (Math.abs(p - sp) < 0.0004) sp = p;

      if (!reduced) {
        const settle = win(sp, 0, 0.5);
        const part = win(sp, 0, 0.85);
        const exit = win(sp, 0.72, 1);

        /* Far: backdrop barely travels, settles from a slight push-in. */
        if (baseImg) {
          baseImg.style.transform = `translate3d(0, ${-2 * part}vh, 0) scale(${lerp(1.03, 1.12, settle)})`;
        }
        /* Mid-far: top strip drifts up slowly, fades half away on exit. */
        layerT.style.transform = `translate3d(0, ${-16 * part - 8 * exit}vh, 0) scale(${1 + 0.05 * part})`;
        layerT.style.opacity = String(1 - 0.5 * exit);
        /* Midground: side rooms part outward, scale up as they near, slight turn. */
        layerL.style.transform = `translate3d(${-30 * part - 14 * exit}vw, ${5 * part}vh, 0) rotate(${-2 * part}deg) scale(${1 + 0.07 * part})`;
        layerR.style.transform = `translate3d(${30 * part + 14 * exit}vw, ${-4 * part}vh, 0) rotate(${2 * part}deg) scale(${1 + 0.07 * part})`;
        /* Near: foreground vignette frame closes in around the view, leaves fastest. */
        if (layerFg) {
          layerFg.style.transform = `translate3d(0, ${10 * part - 26 * exit}vh, 0) scale(${1.04 + 0.1 * part})`;
          layerFg.style.opacity = String(0.55 + 0.45 * part);
        }
        /* Nearest: ground rises from below; its apron fills the screen to hand
           straight over to the page below (no unstick jump). */
        if (layerGround) {
          const up = win(sp, 0.66, 0.96);
          layerGround.style.transform = `translate3d(0, ${lerp(34, -18, up)}vh, 0)`;
        }

        /* Hero copy exits continuously as the room opens. */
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
        if (railFill) railFill.style.height = `${sp * 100}%`;
        if (counter) {
          const c = sp < 0.3 ? "01" : sp < 0.64 ? "02" : "03";
          if (c !== lastCount) {
            lastCount = c;
            counter.textContent = c;
          }
        }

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
