/* Landing scroll engine — one rAF loop, transform/opacity only.
   Depth stack (far to near): base, top strip, side rooms, foreground vignette,
   ground+apron. Exit travel grows far->near. Progress lerped (0.14) toward
   scroll target; windows are smoothstep ranges. Mobile branch (<=767px,
   mobile-scrolltide-spec §5): shorter stage windows, wider side travel.
   Reduced motion: mappings still apply (sp = p, no smoothing lag, header
   never hides) — only ambient smoothing is dropped. */
document.documentElement.classList.add("js");

(() => {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const coarse = matchMedia("(pointer: coarse)").matches;
  const mqMobile = matchMedia("(max-width: 767px)");
  let mobile = mqMobile.matches;
  const clamp01 = (v) => Math.max(0, Math.min(1, v));
  const win = (p, a, b) => {
    const t = clamp01((p - a) / (b - a));
    return t * t * (3 - 2 * t);
  };
  const lerp = (a, b, t) => a + (b - a) * t;

  /* Desktop defaults; mobile overrides applied when mqMobile matches. */
  const W = {
    settle: [0, 0.5], part: [0, 0.9], exit: [0.78, 1],
    copy: [0.24, 0.42], copyPx: 30, hint: [0.04, 0.16], readout: [0.55, 0.75],
    b1in: [0.38, 0.52], b1out: [0.6, 0.72], b2in: [0.66, 0.8], b2out: [0.9, 0.99],
    ground: [0.74, 0.97], groundFrom: 30, groundTo: -16,
    baseScale: [1.03, 1.14], baseTy: -2,
    tTy: [-16, -8], tScale: 0.05, tFade: 0.5,
    sideX: [30, 14], sideTy: [5, -4], sideRot: 2, sideScale: 0.07,
    fgTy: [10, -26], fgScale: [1.04, 0.1], fgOp: [0.55, 0.45],
    count2: 0.3, count3: 0.64
  };
  const W_MOBILE = {
    settle: [0, 0.45], part: [0, 0.88], exit: [0.78, 1],
    copy: [0.22, 0.4], copyPx: 24, hint: [0.03, 0.14], readout: [0.58, 0.74],
    b1in: [0.36, 0.5], b1out: [0.58, 0.7], b2in: [0.64, 0.78], b2out: [0.9, 0.99],
    ground: [0.76, 0.97], groundFrom: 28, groundTo: -14,
    baseScale: [1.04, 1.12], baseTy: -1.5,
    tTy: [-10, -6], tScale: 0.04, tFade: 0.45,
    sideX: [34, 16], sideTy: [5, -4], sideRot: 2.5, sideScale: 0.06,
    fgTy: [8, -20], fgScale: [1.03, 0.08], fgOp: [0.45, 0.55],
    count2: 0.28, count3: 0.62
  };

  const stage = document.getElementById("lstage");
  const routeSvg = document.getElementById("lroutesvg");
  const routePath = document.getElementById("lroutepath");
  const routeSection = document.getElementById("lnight");
  const header = document.querySelector(".site-head--overlay");
  const navMenu = document.querySelector("details.nav-menu");

  const ROUTE_D = {
    desktop: "M10,130 C260,30 420,150 620,80 C820,10 980,120 1190,50",
    mobile: "M18,196 C120,120 150,210 210,140 C270,70 300,150 372,64"
  };
  let pathLen = 0;
  function applyRoute() {
    if (!routePath) return;
    routePath.setAttribute("d", mobile ? ROUTE_D.mobile : ROUTE_D.desktop);
    if (routeSvg) {
      routeSvg.setAttribute("viewBox", mobile ? "0 0 390 220" : "0 0 1200 160");
      routeSvg.setAttribute("preserveAspectRatio", mobile ? "xMidYMid meet" : "none");
    }
    pathLen = routePath.getTotalLength();
    routePath.style.strokeDasharray = pathLen;
    routePath.style.strokeDashoffset = pathLen * (1 - srp);
  }
  mqMobile.addEventListener?.("change", (e) => {
    mobile = e.matches;
    applyRoute();
  });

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
  applyRoute();

  function frame() {
    /* Header: frost + condense past 24px; hide going down, show going up.
       Deadband 8px on coarse pointers (momentum jitter), 4px fine.
       Never hides near top, with Explore open, or under reduced motion. */
    if (header) {
      const y = scrollY;
      const deadband = coarse ? 8 : 4;
      const scrolled = y > 24;
      if (scrolled !== headScrolled) {
        headScrolled = scrolled;
        header.classList.toggle("is-scrolled", scrolled);
      }
      const menuOpen = navMenu?.open;
      let hidden = headHidden;
      if (reduced || y < 320 || menuOpen || y < lastY - deadband) hidden = false;
      else if (y > lastY + deadband) hidden = true;
      if (hidden !== headHidden) {
        headHidden = hidden;
        header.classList.toggle("is-hidden", hidden);
      }
      lastY = y;
    }

    if (stage && copy) {
      const rect = stage.getBoundingClientRect();
      const total = stage.offsetHeight - innerHeight;
      const p = clamp01(-rect.top / Math.max(total, 1));
      sp = reduced ? p : sp + (p - sp) * 0.14;
      if (Math.abs(p - sp) < 0.0004) sp = p;
      const q = mobile ? W_MOBILE : W;

      const settle = win(sp, ...q.settle);
      const part = win(sp, ...q.part);
      const exit = win(sp, ...q.exit);

      if (baseImg) {
        baseImg.style.transform = `translate3d(0, ${q.baseTy * part}vh, 0) scale(${lerp(q.baseScale[0], q.baseScale[1], settle)})`;
      }
      if (layerT) {
        layerT.style.transform = `translate3d(0, ${q.tTy[0] * part + q.tTy[1] * exit}vh, 0) scale(${1 + q.tScale * part})`;
        layerT.style.opacity = String(1 - q.tFade * exit);
      }
      if (layerL) layerL.style.transform = `translate3d(${-q.sideX[0] * part - q.sideX[1] * exit}vw, ${q.sideTy[0] * part}vh, 0) rotate(${-q.sideRot * part}deg) scale(${1 + q.sideScale * part})`;
      if (layerR) layerR.style.transform = `translate3d(${q.sideX[0] * part + q.sideX[1] * exit}vw, ${q.sideTy[1] * part}vh, 0) rotate(${q.sideRot * part}deg) scale(${1 + q.sideScale * part})`;
      if (layerFg) {
        layerFg.style.transform = `translate3d(0, ${q.fgTy[0] * part + q.fgTy[1] * exit}vh, 0) scale(${q.fgScale[0] + q.fgScale[1] * part})`;
        layerFg.style.opacity = String(q.fgOp[0] + q.fgOp[1] * part);
      }
      if (layerGround) {
        const up = win(sp, ...q.ground);
        layerGround.style.transform = `translate3d(0, ${lerp(q.groundFrom, q.groundTo, up)}vh, 0)`;
      }

      const hx = win(sp, ...q.copy);
      copy.style.opacity = 1 - hx;
      copy.style.transform = `translateY(${-q.copyPx * hx}px)`;
      copy.style.pointerEvents = hx > 0.6 ? "none" : "auto";

      const b1v = win(sp, ...q.b1in) * (1 - win(sp, ...q.b1out));
      const b2v = win(sp, ...q.b2in) * (1 - win(sp, ...q.b2out));
      if (beat1) {
        beat1.style.opacity = b1v;
        beat1.style.transform = `translateY(${(1 - win(sp, ...q.b1in)) * 14}px)`;
      }
      if (beat2) {
        beat2.style.opacity = b2v;
        beat2.style.transform = `translateY(${(1 - win(sp, ...q.b2in)) * 14}px)`;
      }
      if (hint) hint.style.opacity = 1 - win(sp, ...q.hint);
      if (readout) readout.style.opacity = 1 - win(sp, ...q.readout);
      if (railFill) railFill.style.height = `${sp * 100}%`;
      if (counter) {
        const c = sp < q.count2 ? "01" : sp < q.count3 ? "02" : "03";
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
