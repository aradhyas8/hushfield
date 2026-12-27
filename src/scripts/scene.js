/* Follow the rain: the drop, rain, arrivals and depth.
   One shared scheduler; tasks run only while they have work. Scroll is never touched.
   Reduced motion or no JavaScript: the drop rests still at the start of its path, no trail. */
(() => {
  const doc = document;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const EYE = 0.56; // the drop hangs here on the screen
  const reduceMQ = matchMedia("(prefers-reduced-motion: reduce)");
  const phoneMQ = matchMedia("(max-width: 700px)");
  const dpr = () => Math.min(window.devicePixelRatio || 1, 2);

  // ---- one scheduler ----
  const tasks = new Set();
  let raf = 0;
  const flush = (t) => {
    raf = 0;
    for (const task of [...tasks]) {
      let more = false;
      try { more = task(t); } catch { more = false; }
      if (!more) tasks.delete(task);
    }
    if (tasks.size && !doc.hidden) raf = requestAnimationFrame(flush);
  };
  const schedule = (task) => {
    tasks.add(task);
    if (!raf && !doc.hidden) raf = requestAnimationFrame(flush);
  };
  doc.addEventListener("visibilitychange", () => {
    if (doc.hidden) {
      cancelAnimationFrame(raf);
      raf = 0;
    } else if (tasks.size && !raf) raf = requestAnimationFrame(flush);
  });

  // ---- Rain: three depths, time-based, capped DPR, only while on screen ----
  const RAIN = [
    { z: 0.38, n: 120, w: 0.8, speed: 560, len: 18, a: 0.24 },
    { z: 0.66, n: 95, w: 1.05, speed: 880, len: 30, a: 0.36 },
    { z: 1, n: 60, w: 1.4, speed: 1240, len: 44, a: 0.5 }
  ];
  function initRain(canvas) {
    const ctx = canvas.getContext("2d");
    let seed = 11;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const layers = RAIN.map((d) => ({ ...d, drops: Array.from({ length: d.n }, () => ({ x: rnd(), y: rnd() })) }));
    let w = 0, h = 0, visible = false;
    const fit = () => {
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      if (!w || !h) return false;
      const r = dpr();
      canvas.width = Math.round(w * r);
      canvas.height = Math.round(h * r);
      ctx.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0);
      return true;
    };
    const frame = (t) => {
      if (!visible) return false;
      if (!w && !fit()) return false;
      ctx.clearRect(0, 0, w, h);
      const unit = h / 620; // the rain grows with the sky band
      for (const d of layers) {
        const len = d.len * unit * (0.55 + 0.45 * d.z);
        const slant = len * 0.075;
        ctx.lineWidth = d.w * (0.6 + 0.4 * d.z);
        ctx.lineCap = "round";
        const buckets = new Map();
        for (const p of d.drops) {
          const y = (p.y * h + t * 0.001 * d.speed * unit * d.z) % h;
          const f = y / h;
          const a = Math.round(d.a * Math.min(1, f / 0.16) * (1 - Math.max(0, (f - 0.72) / 0.28)) * 10) / 10;
          if (a < 0.06) continue;
          let path = buckets.get(a);
          if (!path) buckets.set(a, (path = new Path2D()));
          const x = p.x * (w + 40) - 20;
          path.moveTo(x + slant, y);
          path.lineTo(x, y + len);
        }
        for (const [a, path] of buckets) {
          ctx.strokeStyle = `rgba(226,238,242,${a})`;
          ctx.stroke(path);
        }
      }
      return visible;
    };
    new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) {
        if (!w) fit();
        schedule(frame);
      }
    }, { rootMargin: "30px 0px" }).observe(canvas);
    addEventListener("resize", () => { w = 0; }, { passive: true });
  }

  // ---- Arrival: blocks below the first view surface once, in reading order ----
  // Descend through plain wrappers only; leaves like links, labels and buttons stay whole.
  const LEAF = /^(A|BUTTON|LABEL|INPUT|SPAN|P|H1|H2|H3|UL|OL|IMG|SVG)$/;
  function blocksOf(spot) {
    const out = [];
    const walk = (el) => {
      const kids = [...el.children];
      const own = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
      if (kids.length === 1 && !own && !LEAF.test(kids[0].tagName)) walk(kids[0]);
      else out.push(...kids);
    };
    walk(spot);
    return out;
  }
  function initArrival() {
    const vh = innerHeight;
    const done = new WeakSet();
    const finish = (el) => {
      el.removeAttribute("data-arrive");
      el.classList.remove("is-armed", "is-in");
      el.style.removeProperty("--i");
    };
    const arrive = (el) => {
      if (done.has(el)) return;
      done.add(el);
      el.classList.add("is-in");
      el.addEventListener("transitionend", (e) => {
        if (e.target === el && e.propertyName === "opacity") finish(el);
      });
    };
    const io = "IntersectionObserver" in window
      ? new IntersectionObserver((entries) => {
          for (const e of entries) if (e.isIntersecting) { arrive(e.target); io.unobserve(e.target); }
        }, { rootMargin: "0px 0px -16% 0px" })
      : null;
    for (const spot of doc.querySelectorAll(".scene .spot")) {
      blocksOf(spot).forEach((b, i) => {
        const r = b.getBoundingClientRect();
        if (r.bottom < 0 || r.top < vh * 0.84) return; // first view, or already passed
        b.dataset.arrive = "";
        b.style.setProperty("--i", Math.min(i, 5));
        io?.observe(b);
      });
      spot.addEventListener("focusin", () => {
        spot.querySelectorAll("[data-arrive]:not(.is-in)").forEach(arrive);
      });
    }
    // Arm transitions only after the hidden state has painted once.
    requestAnimationFrame(() => {
      for (const b of doc.querySelectorAll(".spot [data-arrive]")) b.classList.add("is-armed");
    });
  }

  // ---- Depth: words move a few units faster than the picture ----
  const depth = [];
  function measureDepth() {
    depth.length = 0;
    for (const scene of doc.querySelectorAll(".scene")) {
      const items = [...scene.querySelectorAll(".spot")].map((sp) => ({ sp, top: sp.offsetTop, h: sp.offsetHeight, y: 0 }));
      if (items.length) depth.push({ scene, items, top: 0, bottom: 0, on: false });
    }
  }
  function depthFrame() {
    const vh = innerHeight, eye = vh * EYE, span = vh * 0.5, amp = vh * 0.018;
    for (const g of depth) {
      const r = g.scene.getBoundingClientRect();
      const on = r.bottom > 0 && r.top < vh;
      for (const it of g.items) {
        const y = on ? clamp((r.top + it.top + it.h / 2 - eye) / span, -1, 1) * amp : 0;
        if (Math.abs(y - it.y) > 0.06 || (y === 0 && it.y !== 0)) {
          it.y = Math.abs(y) < 0.06 ? 0 : y;
          it.sp.style.transform = it.y ? `translate3d(0,${it.y.toFixed(2)}px,0)` : "";
        }
      }
      g.on = on;
    }
  }

  // ---- The drop: a hair-thin line that falls along the path, with one small bead at its end ----
  const REST = 240, REACH = 400; // line length at rest; canvas reach around the bead (scene units)
  const CW = REACH * 2, CH = REACH + 20, OX = REACH, OY = REACH;
  const LIGHT = "255,253,246", DARK = "4,12,14";
  const drops = [];

  function initDrop(scene) {
    const svgs = { d: scene.querySelector(".scene__line--d"), m: scene.querySelector(".scene__line--m") };
    if (!svgs.d?.querySelector(".scene__line-path")) return null;
    const canvas = doc.createElement("canvas");
    canvas.className = "scene__motion";
    canvas.setAttribute("aria-hidden", "true");
    canvas.hidden = true;
    scene.append(canvas);
    const ctx = canvas.getContext("2d");

    const s = {
      live: false, visible: false, landed: false, atEnd: false,
      svg: null, path: null, vbW: 1440, u: 1, k: 0, r: 0, sc: 0, ox: 0,
      xs: null, ys: null, ls: null, N: 0, len: 1, startY: 0, endY: 0,
      cur: 0, target: 0, prev: 0, vel: 0, last: 0,
      stretch: 0, trail: REST, fade: 1, fresh: true,
      drawnL: -1, drawnK: -1, drawnOnce: false
    };

    const build = () => {
      s.svg = phoneMQ.matches && svgs.m ? svgs.m : svgs.d;
      s.path = s.svg.querySelector(".scene__line-path");
      s.vbW = s.svg.viewBox.baseVal.width;
      let total = 0;
      try { total = s.path.getTotalLength(); } catch { total = 0; }
      if (!(total > 0)) return false;
      const N = (s.N = Math.min(640, Math.max(96, Math.round(total / 4))));
      s.xs = new Float32Array(N + 1);
      s.ys = new Float32Array(N + 1);
      s.ls = new Float32Array(N + 1);
      for (let i = 0; i <= N; i++) {
        const l = (total * i) / N;
        const q = s.path.getPointAtLength(l);
        s.xs[i] = q.x; s.ys[i] = q.y; s.ls[i] = l;
      }
      s.len = total;
      s.startY = s.ys[0];
      s.endY = s.ys[N];
      s.cur = s.target = s.prev = s.vel = 0;
      s.stretch = 0; s.trail = REST; s.fade = 1; s.last = 0;
      s.landed = false; s.atEnd = false; s.drawnL = -1; s.fresh = true;
      svgs.d?.classList.remove("is-landed");
      svgs.m?.classList.remove("is-landed");
      return true;
    };
    const lenAtY = (y) => {
      const { ys, ls, N } = s;
      if (y <= ys[0]) return 0;
      if (y >= ys[N]) return ls[N];
      let lo = 0, hi = N;
      while (hi - lo > 1) {
        const mid = (lo + hi) >> 1;
        if (ys[mid] <= y) lo = mid; else hi = mid;
      }
      return ls[lo] + ((ls[hi] - ls[lo]) * (y - ys[lo])) / (ys[hi] - ys[lo] || 1);
    };
    const pointAt = (l) => {
      const { ls, xs, ys, N } = s;
      if (l <= 0) return [xs[0], ys[0]];
      if (l >= ls[N]) return [xs[N], ys[N]];
      let lo = 0, hi = N;
      while (hi - lo > 1) {
        const mid = (lo + hi) >> 1;
        if (ls[mid] <= l) lo = mid; else hi = mid;
      }
      const f = (l - ls[lo]) / (ls[hi] - ls[lo] || 1);
      return [xs[lo] + (xs[hi] - xs[lo]) * f, ys[lo] + (ys[hi] - ys[lo]) * f];
    };
    const fitCanvas = () => {
      const r = dpr();
      const k = s.u;
      if (s.k !== k || s.r !== r) {
        s.k = k;
        s.r = r;
        canvas.style.width = `${(CW * k).toFixed(1)}px`;
        canvas.style.height = `${(CH * k).toFixed(1)}px`;
        const pw = Math.max(2, Math.round(CW * k * r));
        const ph = Math.max(2, Math.round(CH * k * r));
        if (canvas.width !== pw || canvas.height !== ph) { canvas.width = pw; canvas.height = ph; }
      }
      s.sc = k * r;
      ctx.setTransform(s.sc, 0, 0, s.sc, s.sc * OX, s.sc * OY);
    };

    const measure = () => {
      const sr = scene.getBoundingClientRect();
      const vh = innerHeight;
      s.visible = sr.bottom > -90 && sr.top < vh + 90;
      if (!s.live || !s.svg) return;
      const lr = s.svg.getBoundingClientRect();
      s.ox = lr.left - sr.left;
      const u = (s.u = lr.width / s.vbW);
      if (!u) return;
      fitCanvas();
      const eye = vh * EYE;
      let raw = (eye - sr.top) / u;
      // let go from the first point, then take the eye line
      const a = -sr.top / u;
      const gap = eye / u - s.startY;
      if (gap > 0 && a < gap) raw = s.startY + 2 * Math.max(0, a);
      raw = clamp(raw, s.startY, s.endY);
      if (s.landed) {
        if (raw > s.endY - 24) return;
        // Scrolling back up lifts the drop out of the water again.
        s.landed = false;
        s.fade = 1;
        s.drawnOnce = false;
        s.svg.classList.remove("is-landed");
      }
      s.target = lenAtY(raw);
      s.atEnd = raw >= s.endY - 0.01;
      // First sight (page opened or reloaded mid-way): rest where the drop belongs, do not fly there.
      if (s.fresh && s.visible) {
        s.fresh = false;
        s.cur = s.prev = s.target;
        s.vel = 0; s.stretch = 0; s.trail = REST;
      }
      if (s.visible && (Math.abs(s.target - s.cur) > 0.02 || Math.abs(s.vel) > 0.5 || !s.drawnOnce || s.drawnL !== s.cur || s.drawnK !== s.k)) schedule(tick);
    };
    const snap = () => {
      s.cur = s.target; s.prev = s.cur; s.vel = 0; s.stretch = 0; s.trail = REST; s.last = 0;
    };

    function draw(alpha, px, py) {
      const f = phoneMQ.matches ? 1.5 : 1; // phone units are smaller, so the same line needs more of them
      ctx.clearRect(-OX, -OY, CW, CH);
      ctx.globalAlpha = alpha;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(0, 0);
      let end = [0, 0];
      for (let i = 1; i <= 32; i++) {
        const [x, y] = pointAt(s.cur - (s.trail * i) / 32);
        end = [x - px, y - py];
        ctx.lineTo(end[0], end[1]);
      }
      // A faint dark edge keeps the line readable on bright water and windows.
      for (const [w, c, a] of [[3.4, DARK, 0.3], [1.5, LIGHT, 0.95]]) {
        const g = ctx.createLinearGradient(0, 0, end[0], end[1]);
        g.addColorStop(0, `rgba(${c},${a})`);
        g.addColorStop(0.4, `rgba(${c},${a * 0.5})`);
        g.addColorStop(1, `rgba(${c},0)`);
        ctx.strokeStyle = g;
        ctx.lineWidth = w * f;
        ctx.stroke();
      }
      const r = 3.3 * f, long = r * (1.15 + 1.1 * s.stretch);
      for (const [d, c, a] of [[0.9 * f, DARK, 0.35], [0, LIGHT, 1]]) {
        ctx.fillStyle = `rgba(${c},${a})`;
        ctx.beginPath();
        ctx.ellipse(0, r - long, r + d, long + d, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    function tick(t) {
      if (!s.live || !s.svg) return false;
      if (!s.visible || doc.hidden) {
        snap();
        return false;
      }
      const dt = s.last ? clamp(t - s.last, 4, 64) : 16;
      s.last = t;
      if (s.landed) {
        s.fade = Math.max(0, s.fade - dt / 460);
        if (s.fade <= 0) {
          ctx.clearRect(-OX, -OY, CW, CH);
          return false;
        }
        draw(s.fade, ...pointAt(s.cur));
        return true;
      }
      const diff = s.target - s.cur;
      if (Math.abs(diff) < 0.03) s.cur = s.target;
      else s.cur += diff * (1 - Math.exp(-dt / 115));
      const v = ((s.cur - s.prev) / dt) * 1000;
      s.prev = s.cur;
      s.vel += (v - s.vel) * (1 - Math.exp(-dt / 130));
      if (Math.abs(s.vel) < 2) s.vel = 0;
      const sp = Math.abs(s.vel);
      const kT = clamp(sp / 1500, 0, 1);
      const tT = REST + 140 * clamp(sp / 1400, 0, 1);
      s.stretch += (kT - s.stretch) * (1 - Math.exp(-dt / 150));
      s.trail += (tT - s.trail) * (1 - Math.exp(-dt / 520));
      const [px, py] = pointAt(s.cur);
      if (s.atEnd && s.target - s.cur < 0.8) {
        s.landed = true;
        s.atEnd = false;
        s.fade = 1;
        s.svg.classList.add("is-landed");
      }
      const x = s.ox + px * s.u - OX * s.k;
      const y = py * s.u - OY * s.k;
      canvas.style.transform = `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0)`;
      draw(1, px, py);
      s.drawnL = s.cur;
      s.drawnK = s.k;
      s.drawnOnce = true;
      if (s.landed) return true;
      return Math.abs(s.target - s.cur) > 0.03 || Math.abs(s.vel) > 0.5 || Math.abs(kT - s.stretch) > 0.004 || Math.abs(tT - s.trail) > 1.2;
    }

    const setLive = () => {
      const on = !reduceMQ.matches && build();
      s.live = on;
      scene.classList.toggle("is-live", on);
      canvas.hidden = !on;
      if (on) {
        s.drawnOnce = false;
        measure();
      } else {
        ctx.clearRect(-OX, -OY, CW, CH);
      }
    };

    scene.addEventListener("hf:path", () => {
      if (!s.live) return;
      const y = s.ys ? pointAt(s.cur)[1] : null;
      build();
      if (y !== null) {
        s.cur = s.target = s.prev = lenAtY(clamp(y, s.startY, s.endY));
        s.fresh = false;
      }
      s.drawnOnce = false;
      measure();
    });
    phoneMQ.addEventListener("change", () => {
      if (!s.live) return;
      build();
      s.drawnOnce = false;
      measure();
    });
    reduceMQ.addEventListener("change", setLive);
    new IntersectionObserver(([e]) => { if (e.isIntersecting) measure(); }).observe(scene);

    setLive();
    return { measure };
  }

  // ---- wire up ----
  const hasScenes = doc.querySelector(".scene");
  const still = reduceMQ.matches;
  if (hasScenes && !still) {
    measureDepth();
    initArrival();
  }
  doc.querySelectorAll(".scene").forEach((scene) => {
    const d = initDrop(scene);
    if (d) drops.push(d);
    const rain = scene.querySelector("[data-rain]");
    if (rain && !still) initRain(rain);
  });
  let scrollQueued = false;
  const scrollTask = () => {
    scrollQueued = false;
    for (const d of drops) d.measure();
    depthFrame();
    return false;
  };
  const onScroll = () => {
    if (scrollQueued) return;
    scrollQueued = true;
    schedule(scrollTask);
  };
  if (drops.length || depth.length) {
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", () => { if (!still) measureDepth(); onScroll(); }, { passive: true });
    doc.fonts?.ready.then(() => { if (!still) measureDepth(); onScroll(); });
    onScroll();
  }
})();
