/* Follow the rain: draw the line and move the drop with scroll; rain canvas in the
   top sky when data-rain is set. One passive scroll listener + rAF per scene,
   paused while the scene is off screen. Reduced motion: full line, drop at end. */
(() => {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const phoneMQ = matchMedia("(max-width: 700px)");

  document.querySelectorAll(".scene").forEach((scene) => {
    const pathSel = phoneMQ.matches ? ".scene__line--m .scene__line-path" : ".scene__line--d .scene__line-path";
    const path = scene.querySelector(pathSel);
    let len = 0, drop = null, ripples = null;
    if (path) {
      try { len = path.getTotalLength(); } catch { len = 0; }
      drop = scene.querySelector(`${phoneMQ.matches ? ".scene__line--m" : ".scene__line--d"} .scene__drop`);
      ripples = scene.querySelector(`${phoneMQ.matches ? ".scene__line--m" : ".scene__line--d"} .scene__ripples`);
      if (drop && ripples) ripples.style.opacity = "0";
    }
    const setEnd = () => {
      if (!path || !len) return;
      path.style.strokeDasharray = "none";
      const p = path.getPointAtLength(len);
      if (drop) { drop.setAttribute("cx", p.x); drop.setAttribute("cy", p.y); }
      if (ripples) ripples.style.opacity = "1";
    };
    if (!path || !len || reduce) { setEnd(); }
    else {
      path.style.strokeDasharray = `0 ${len}`;
      let cur = 0, target = 0, raf = 0, visible = false;
      const frame = () => {
        raf = 0;
        cur += (target - cur) * 0.12;
        if (Math.abs(target - cur) < len * 0.0005) cur = target;
        path.style.strokeDasharray = `${cur} ${len}`;
        const p = path.getPointAtLength(cur);
        if (drop) { drop.setAttribute("cx", p.x); drop.setAttribute("cy", p.y); }
        if (ripples) ripples.style.opacity = cur >= len - 1 ? "1" : "0";
        if (Math.abs(target - cur) > 0.01) raf = requestAnimationFrame(frame);
      };
      // the path only ever goes down, so a height maps to one length
      const lengthAt = (y) => {
        let lo = 0, hi = len;
        for (let i = 0; i < 20; i++) {
          const mid = (lo + hi) / 2;
          if (path.getPointAtLength(mid).y < y) lo = mid; else hi = mid;
        }
        return hi;
      };
      const kick = () => { if (!raf) raf = requestAnimationFrame(frame); };
      const measure = () => {
        const r = scene.getBoundingClientRect();
        target = lengthAt(((innerHeight * 0.56 - r.top) / r.height) * path.ownerSVGElement.viewBox.baseVal.height);
        if (visible) kick();
      };
      addEventListener("scroll", measure, { passive: true });
      addEventListener("resize", measure, { passive: true });
      new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) measure(); }, { threshold: 0 }).observe(scene);
      measure();
    }

    const canvas = scene.querySelector("[data-rain]");
    if (!canvas || reduce) return;
    const ctx = canvas.getContext("2d");
    let seed = 3;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const drops = Array.from({ length: 420 }, () => ({ x: rnd(), y: rnd(), z: 0.35 + rnd() * 0.65 }));
    let rainRaf = 0, raining = false;
    const draw = (t) => {
      rainRaf = 0;
      const w = canvas.clientWidth, hgt = canvas.clientHeight;
      if (!w || !hgt) return;
      if (canvas.width !== w || canvas.height !== hgt) { canvas.width = w; canvas.height = hgt; }
      ctx.clearRect(0, 0, w, hgt);
      ctx.lineCap = "round";
      const sky = hgt; // canvas spans the sky band; fade out by depth in the band
      for (const d of drops) {
        const wy = ((d.y * sky + t * 0.9 * d.z) % sky);
        const frac = wy / sky;
        const a = 0.34 * d.z * Math.min(1, frac / 0.17) * Math.min(1, Math.max(0, (1 - frac) / 0.27));
        if (a <= 0) continue;
        const l = 46 * d.z * (w / 1440);
        ctx.strokeStyle = `rgba(225,238,240,${a})`;
        ctx.lineWidth = 1.3 * d.z;
        ctx.beginPath();
        ctx.moveTo(d.x * w, wy);
        ctx.lineTo(d.x * w - l * 0.05, wy + l);
        ctx.stroke();
      }
      if (raining) rainRaf = requestAnimationFrame(draw);
    };
    new IntersectionObserver(([e]) => {
      raining = e.isIntersecting;
      if (raining && !rainRaf) rainRaf = requestAnimationFrame(draw);
    }, { threshold: 0 }).observe(scene);
  });
})();
