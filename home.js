// Page wiring for the Hushfield listening page. Renders from Hush.state on every `hush:change`.
(() => {
  const H = window.Hush, C = H.catalog;
  const A = document.currentScript.dataset.assets;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const art = (id, sm) => `${A}places/${id}${sm ? '-sm' : ''}.webp`;
  const sname = id => (C.sounds[id] || { name: id }).name;
  const fmt = s => { s = Math.max(0, Math.ceil(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const body = document.body;

  // Greeting by time of day (no-JS default is in the HTML).
  const hr = new Date().getHours();
  $('[data-greet]').textContent = hr >= 21 || hr < 5 ? 'Still awake?' : hr < 11 ? 'Morning. Need to focus?' : hr < 17 ? 'Need somewhere quieter?' : 'Evening. Somewhere quieter?';

  // ---- Ambient layers: hero art + a faint fixed wash behind the whole page ----
  let lastPlace = '', ambOn = 0;
  const amb = $$('.amb');
  function setPlaceArt(id) {
    if (id === lastPlace) return;
    lastPlace = id;
    const img = new Image();
    img.onload = () => {
      // Crossfade the hero room instead of swapping it in a single frame.
      const cur = $$('.hero__art').pop();
      const next = cur.cloneNode();
      next.style.backgroundImage = `url(${art(id)})`;
      next.classList.add('is-entering');
      cur.after(next);
      requestAnimationFrame(() => requestAnimationFrame(() => next.classList.remove('is-entering')));
      setTimeout(() => $$('.hero__art').slice(0, -1).forEach(el => el.parentNode.removeChild(el)), 900);
      ambOn ^= 1;
      amb[ambOn].style.backgroundImage = `url(${art(id, true)})`;
      amb[ambOn].classList.add('is-on'); amb[ambOn ^ 1].classList.remove('is-on');
    };
    img.src = art(id);
  }

  // ---- Places carousel: a slow, seamless drift you can grab, swipe, or hover to stop ----
  const track = $('[data-places]');
  const card = (p, clone) => `
    <li${clone ? ' aria-hidden="true"' : ''}><button class="place" data-place="${p.id}" aria-pressed="false"${clone ? ' tabindex="-1"' : ''}>
      <img src="${art(p.id, true)}" alt="" loading="lazy" width="480" height="600">
      <span class="place__meta"><b>${p.name}</b><small>${p.short}</small></span>
      <span class="eq" aria-hidden="true"><i></i><i></i><i></i></span>
    </button></li>`;
  track.innerHTML = C.places.map(p => card(p)).join('') + C.places.map(p => card(p, true)).join('');
  // Carousel physics, after Apple's "Designing Fluid Interfaces":
  // 1:1 drag that can grab the strip mid-flight, release velocity from recent pointer history,
  // momentum projected with deceleration 0.998, then a critically damped spring onto the nearest card.
  // The idle drift eases its speed in and out, so it never starts or stops with a jolt.
  const n = C.places.length;
  let loopW = 0, step = 1;
  const measure = () => { const k = track.children; loopW = k[n].offsetLeft - k[0].offsetLeft; step = k[1].offsetLeft - k[0].offsetLeft || 1; };
  measure(); addEventListener('resize', measure);
  const DRIFT = 22;                                  // px/s
  const RESPONSE = 0.5;                              // spring response, seconds (damping ratio 1)
  const SK = (2 * Math.PI / RESPONSE) ** 2, SC = 4 * Math.PI / RESPONSE;
  const project = vel => (vel / 1000) * 0.998 / (1 - 0.998);
  const nearest = pos => Math.round(pos / step) * step;
  let x = 0, v = 0, mode = 'drift', target = 0, driftV = 0;
  let hold = false, resumeAt = 0, inView = false, last = 0, dragged = false, drag = null, wheelT = 0;
  const pauseFor = ms => { resumeAt = performance.now() + ms; };
  const springTo = (to, vel = 0) => { target = to; v = vel; mode = 'spring'; };
  let tau = 0.5;
  // After a flick: decay exponentially from the release velocity, with the rate tuned so the glide
  // comes to rest exactly on the snapped card. No seam at release, no spring overtaking the finger.
  const glideTo = (to, vel) => {
    const dist = to - x;
    if (Math.abs(vel) < 60 || dist * vel <= 0) return springTo(to);
    tau = Math.min(0.9, Math.max(0.16, dist / vel)); target = to; v = vel; mode = 'glide';
  };
  // A one-time hint: the strip nudges itself once when first seen, and the hint line fades after first use.
  const placesEl = track.parentElement;
  const used = () => placesEl.classList.add('is-used');
  let nudged = false;
  new IntersectionObserver(([e]) => {
    inView = e.isIntersecting;
    if (inView && !nudged && !reduce && e.intersectionRatio > 0.6) { nudged = true; placesEl.classList.add('is-seen'); springTo(x + 140); pauseFor(1200); } // eases in and out: "this moves"
  }, { threshold: [0, 0.6] }).observe(placesEl);

  function frame(t) {
    const dt = Math.min(1 / 30, (t - last) / 1000 || 0); last = t;
    if (mode === 'glide') {
      const e = Math.exp(-dt / tau);
      x += v * tau * (1 - e); v *= e;
      if (Math.abs(v) < 12 || Math.abs(target - x) < 0.5) springTo(target, v); // hand the last pixels to a soft spring
    } else if (mode === 'spring') {
      for (let i = 0, h = dt / 4; i < 4; i++) { v += (-SK * (x - target) - SC * v) * h; x += v * h; }
      if (Math.abs(x - target) < 0.25 && Math.abs(v) < 4) { x = target; v = 0; mode = 'drift'; driftV = 0; }
    } else if (mode === 'drift') {
      const want = inView && !hold && t > resumeAt && !reduce ? DRIFT : 0;
      driftV += (want - driftV) * (1 - Math.exp(-dt / 0.6));
      x += driftV * dt;
    }
    if (loopW > 0 && (x < 0 || x >= loopW)) {      // seamless wrap: shift everything by one loop
      const off = Math.floor(x / loopW) * loopW;
      x -= off; target -= off; if (drag) drag.xStart -= off;
    }
    track.style.transform = `translate3d(${-x}px,0,0)`;
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  track.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') hold = true; });
  track.addEventListener('pointerleave', () => { hold = false; pauseFor(400); });
  // Keyboard only: bring a Tab-focused card into view. A mouse click also focuses the button,
  // and must never move the strip; only a drag or flick does that.
  track.addEventListener('focusin', e => {
    if (!e.target.matches(':focus-visible')) return;
    hold = true;
    const li = e.target.closest('li'), box = track.parentElement.getBoundingClientRect(), r = li && li.getBoundingClientRect();
    if (r && (r.left < box.left + 24 || r.right > box.right - 24)) springTo(li.offsetLeft - track.children[0].offsetLeft);
  });
  track.addEventListener('focusout', () => { hold = false; pauseFor(1500); });

  track.addEventListener('pointerdown', e => {
    if (e.button > 0) return;
    // Grab instantly, even mid-flight: motion stops under the finger.
    drag = { id: e.pointerId, x0: e.clientX, y0: e.clientY, xStart: x, hist: [[e.clientX, e.timeStamp]] };
    v = 0; driftV = 0; mode = 'drag'; dragged = false;
  });
  track.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x0, dy = e.clientY - drag.y0;
    if (!dragged) {
      if (Math.abs(dx) < 6 || Math.abs(dx) < Math.abs(dy)) return;   // ~6px hysteresis, horizontal intent only
      dragged = true; drag.x0 = e.clientX; drag.xStart = x;            // start tracking from here: no jump
      try { track.setPointerCapture(e.pointerId); } catch {} track.classList.add('is-dragging');
    }
    x = drag.xStart - (e.clientX - drag.x0);
    drag.hist.push([e.clientX, e.timeStamp]);
    while (drag.hist.length > 2 && e.timeStamp - drag.hist[0][1] > 100) drag.hist.shift();
  });
  const release = e => {
    if (!drag) return;
    const h = drag.hist, wasDrag = dragged;
    drag = null; track.classList.remove('is-dragging');
    used();
    if (!wasDrag) { mode = 'drift'; driftV = 0; pauseFor(4000); return; } // a tap: the card stays put while it starts playing
    const [x1, t1] = h[0], [x2, t2] = h[h.length - 1];
    let vel = t2 > t1 ? -(x2 - x1) / (t2 - t1) * 1000 : 0;          // px/s, sign matches x
    if (e && e.timeStamp - t2 > 80) vel = 0;                        // finger held still before lifting
    vel = Math.max(-5000, Math.min(5000, vel));
    glideTo(nearest(x + project(vel)), vel);                        // land where the flick was going
    pauseFor(3200);
  };
  track.addEventListener('pointerup', release);
  track.addEventListener('pointercancel', () => { if (drag) { drag = null; dragged = false; track.classList.remove('is-dragging'); springTo(nearest(x)); } });
  // Trackpad two-finger swipes move the strip directly, then settle onto a card.
  track.parentElement.addEventListener('wheel', e => {
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    e.preventDefault();
    used();
    mode = 'free'; v = 0; driftV = 0; x += e.deltaX;
    clearTimeout(wheelT);
    wheelT = setTimeout(() => { springTo(nearest(x)); pauseFor(3000); }, 120);
  }, { passive: false });
  track.addEventListener('click', e => {
    if (dragged) { e.preventDefault(); dragged = false; return; }
    const b = e.target.closest('[data-place]');
    if (b) { picked = true; H.play(b.dataset.place); }
  });

  // ---- Purpose sheet, dial, mixer ----
  let picked = false;
  const pickedEl = $('[data-picked]');
  $$('[data-intent]').forEach(b => b.addEventListener('click', async () => {
    picked = true;
    pickedEl.classList.toggle('is-on', false);
    await H.surprise(b.dataset.intent || null);
    if (H.state.capped) return;
    pickedEl.innerHTML = `Now playing <b>${H.state.place.name}</b>. <a href="#tune-h">Make it yours</a>`;
    requestAnimationFrame(() => pickedEl.classList.add('is-on'));
  }));
  $$('[data-toggle-play]').forEach(b => b.addEventListener('click', () => H.toggle()));

  const layersEl = $('[data-layers]'), addEl = $('[data-add]');
  const paint = r => r.style.setProperty('--v', `${r.value}%`);
  // A short, varied shelf of layers to add; the app has the full sound library.
  const ADDABLE = ['fireplace-crackle', 'rainy-window', 'soft-wind', 'subtle-crickets', 'forest-stream', 'city-rain-night', 'coffee-shop-murmur', 'soft-brown-noise', 'close-ocean-waves', 'distant-thunder'];
  layersEl.addEventListener('input', e => { if (e.target.matches('input[type=range]')) { H.setVolume(e.target.dataset.id, e.target.value / 100); paint(e.target); } });
  layersEl.addEventListener('click', e => { const b = e.target.closest('[data-remove]'); if (b) H.removeLayer(b.dataset.remove); });
  addEl.addEventListener('click', e => { const b = e.target.closest('[data-addid]'); if (b) H.addLayer(b.dataset.addid); });
  $('[data-reset]').addEventListener('click', () => H.resetMix());
  let mixKey = '', prevIds = [];
  function renderMixer(s) {
    const key = s.place.id + '|' + s.mix.map(l => l.id).join(',');
    $('[data-mix-place]').textContent = s.place.name;
    $('[data-count]').textContent = `${s.mix.length} of ${H.MAX_LAYERS} layers`;
    if (key === mixKey) return;
    const firstRender = !mixKey, samePlace = mixKey.split('|')[0] === s.place.id;
    mixKey = key;
    const fresh = id => prevIds.length && !prevIds.includes(id) ? ' is-new' : '';
    layersEl.innerHTML = s.mix.map(l => `
      <li class="layer${samePlace ? fresh(l.id) : ' is-new'}">
        <img src="${A}sounds/${l.id}.webp" alt="" width="44" height="44" loading="lazy">
        <label class="layer__body"><span class="layer__name">${sname(l.id)}</span>
          <input type="range" min="0" max="100" value="${Math.round(l.vol * 100)}" data-id="${l.id}" aria-label="${sname(l.id)} volume"></label>
        <button class="icon-btn" data-remove="${l.id}" aria-label="Remove ${sname(l.id)}" ${s.mix.length <= 1 ? 'disabled' : ''}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12h12" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></button>
      </li>`).join('');
    if (firstRender) $$('.is-new', layersEl).forEach(el => el.classList.toggle('is-new', false));
    prevIds = s.mix.map(l => l.id);
    $$('input[type=range]', layersEl).forEach(paint);
    const full = s.mix.length >= H.MAX_LAYERS;
    addEl.innerHTML = ADDABLE.filter(id => C.sounds[id] && !s.mix.some(l => l.id === id)).slice(0, 8).map(id =>
      `<button class="chip" data-addid="${id}" ${full ? 'disabled' : ''}><img src="${A}sounds/${id}.webp" alt="" width="22" height="22" loading="lazy">${sname(id)}</button>`).join('');
    $('[data-full]').hidden = !full;
  }

  // ---- Mini player: only once a visitor picks a place further down and the hero dial is off screen ----
  let heroVisible = true;
  new IntersectionObserver(([e]) => { heroVisible = e.isIntersecting; render(); }, { threshold: 0.15 }).observe($('.hero'));

  // ---- End of preview: invite them into the app ----
  const cap = $('[data-cap]');
  document.addEventListener('hush:capped', () => {
    const s = H.state;
    $('[data-cap-place]').textContent = s.place.name;
    $('[data-cap-art]').src = art(s.place.id, true);
    if (!cap.open) cap.showModal();
  });
  cap.addEventListener('click', e => { if (e.target === cap) cap.close(); }); // tap the backdrop to dismiss

  const live = $('[data-live]');
  let lastLive = '';
  function render() {
    const s = H.state;
    const left = H.PREVIEW - s.used;
    body.classList.toggle('is-playing', s.playing);
    body.classList.toggle('is-loading', s.loading);
    body.classList.toggle('is-capped', s.capped);
    body.classList.toggle('show-mini', picked && !heroVisible && !s.capped);
    setPlaceArt(s.place.id);

    $('[data-dial-label]').innerHTML = s.capped ? `<b>Preview finished</b><a href="#get">Keep listening in the app</a>`
      : s.loading ? `<b>${s.place.name}</b>Opening the room…`
      : s.playing ? `<b>${s.place.name}</b>${fmt(left)} of your preview left`
      : `<b>${s.place.name}</b>${s.used ? `Paused · ${fmt(left)} left` : 'Tap to listen · 1&nbsp;min preview'}`;
    $$('[data-toggle-play]').forEach(b => {
      b.setAttribute('aria-pressed', String(s.playing));
      b.setAttribute('aria-label', s.capped ? 'Preview finished' : s.playing ? `Pause ${s.place.name}` : `Play ${s.place.name}`);
    });
    $('.prog').style.strokeDashoffset = String(1 - s.used / H.PREVIEW);
    $('[data-mini-name]').textContent = s.place.name;
    $('[data-mini-sub]').textContent = s.playing ? `${fmt(left)} of preview left` : s.mix.map(l => sname(l.id)).join(' · ');
    $('[data-mini-art]').src = art(s.place.id, true);

    $$('[data-place]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.place === s.place.id)));
    track.classList.toggle('is-live', s.playing);
    $('[data-get-place]').textContent = s.place.name;
    renderMixer(s);

    const msg = s.capped ? 'Preview finished' : s.playing ? `Now playing ${s.place.name}` : 'Paused';
    if (msg !== lastLive && !s.loading) { live.textContent = msg; lastLive = msg; }
  }
  document.addEventListener('hush:change', render);
  render();

  // The halo breathes with the actual sound level.
  const halo = $('.dial__halo');
  if (!reduce) (function loop() {
    const l = H.level();
    halo.style.transform = `scale(${1 + l * 0.18})`;
    halo.style.opacity = String(0.35 + l * 0.65);
    requestAnimationFrame(loop);
  })();
})();
