// The Running Order (Concept B): on-now place set to the visitor's clock.
// Progressive enhancement over the SSR schedule in core.mjs. Playback goes
// through the shared Hush engine (hush-engine.js), incl. the 30-min allowance.
(() => {
  const H = window.Hush;
  const root = document.querySelector(".ro");
  if (!root) return;
  // Opt into hidden reveal states only once enhancement is actually running,
  // so content stays visible if this script fails or never loads.
  root.classList.add("ro-js");
  if (!H) return;

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) =>
    String(s).replace(/[&<>"']/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const places = Object.fromEntries(H.catalog.places.map((p) => [p.id, p]));
  const slots = $$("[data-ro-slot]").map((a) => ({ el: a, id: a.dataset.roSlot, hour: Number(a.dataset.roHour) }));
  const WEATHER = { "under-the-surface": "water", "the-waters-edge": "water", "below-the-falls": "water" };

  let SHIFTS = {};
  try {
    SHIFTS = JSON.parse($("[data-ro-shifts-data]")?.textContent || "{}");
  } catch {}

  const fmtH = (h) => `${String(h).padStart(2, "0")}:00`;
  function onNowId(date = new Date()) {
    const h = date.getHours();
    let cur = slots[slots.length - 1]?.id; // sorted in DOM by hour; default = last (04:00 slot wraps)
    for (const s of slots) if (h >= s.hour) cur = s.id;
    return cur;
  }
  const slotHour = (id) => slots.find((s) => s.id === id)?.hour ?? 0;
  const baseMix = (id) => places[id].layers.map(([sid, vol]) => ({ id: sid, vol }));

  let curPlace = onNowId();
  let mix = baseMix(curPlace);
  let follow = false;
  let activeShift = null;

  const say = (t) => {
    const el = $("[data-ro-status]");
    if (el) el.textContent = t;
  };

  function applyShift(place, shift) {
    const m = baseMix(place.id).map((l) => ({ ...l }));
    for (const r of shift.rules || []) {
      const l = m.find((x) => x.id === r.id);
      if (!l) continue;
      if (r.to !== undefined) l.vol = r.to;
      if (r.delta !== undefined) l.vol += r.delta;
      if (r.mul !== undefined) l.vol *= r.mul;
      if (r.min !== undefined) l.vol = Math.max(r.min, l.vol);
      if (r.max !== undefined) l.vol = Math.min(r.max, l.vol);
      l.vol = Math.max(0, Math.min(1, l.vol));
    }
    if (shift.add && !m.some((l) => l.id === shift.add.id) && m.length < 4) m.push({ ...shift.add });
    return m.filter((l) => l.vol > 0);
  }

  function playPlace(id, nextMix, source) {
    curPlace = id;
    mix = (nextMix || baseMix(id)).map((l) => ({ ...l }));
    window.HushTrack?.("place_selected", { place_id: id, source });
    return H.play(id, mix);
  }

  /* ---------- hero art crossfade ---------- */
  const heroArt = $("[data-ro-hero-art]");
  let heroShown = "corner-table-rain-outside";
  function showHeroArt(id) {
    if (!heroArt || id === heroShown || !places[id]) return;
    heroShown = id;
    if (reduced) {
      heroArt.style.backgroundImage = `url(/assets/places/${id}.webp)`;
      return;
    }
    heroArt.classList.add("is-leaving");
    const preload = new Image();
    preload.onload = () => {
      // A newer place may have superseded this one while loading (follow
      // mode, rapid clicks); stale loads must not overwrite the hero art.
      if (heroShown !== id) return;
      heroArt.style.backgroundImage = `url(/assets/places/${id}.webp)`;
      heroArt.classList.remove("is-leaving");
    };
    preload.onerror = () => heroArt.classList.remove("is-leaving");
    preload.src = `/assets/places/${id}.webp`;
  }

  /* ---------- schedule art ---------- */
  function showArt(id) {
    if (!places[id]) return;
    $$("[data-ro-art]").forEach((im) => im.classList.toggle("is-cur", im.dataset.roArt === id));
    const nm = $("[data-ro-art-name]"),
      meta = $("[data-ro-art-meta]");
    if (nm) nm.textContent = places[id].name;
    if (meta) meta.textContent = `${fmtH(slotHour(id))} · ${places[id].duration}`;
    slots.forEach((s) => s.el.classList.toggle("is-active", s.id === id));
  }

  /* ---------- try a change ---------- */
  const shiftsHost = $("[data-ro-shifts]");
  const layersHost = $("[data-ro-layers]");
  const stillEl = $("[data-ro-still]");

  function valText(vol, orig) {
    if (vol <= 0.001) return "muted";
    const pct = Math.round(vol * 100);
    return orig !== undefined && Math.abs(vol - orig) < 0.005 ? `${pct} percent, original level` : `${pct} percent`;
  }

  function renderLayers() {
    const place = places[curPlace];
    const orig = Object.fromEntries(place.layers.map(([id, vol]) => [id, vol]));
    layersHost.innerHTML = mix
      .map((l) => {
        const pct = Math.round(l.vol * 100);
        const name = H.getSoundMeta(l.id).name;
        return `<div class="ro-layer" data-ro-layer="${esc(l.id)}">
          <a class="ro-layer__name" href="/sounds/${esc(l.id)}/">${esc(name)}</a>
          <input class="ro-range" type="range" min="0" max="100" value="${pct}" style="--v:${pct}%" aria-label="${esc(name)} level" aria-valuetext="${esc(valText(l.vol, orig[l.id]))}">
          <span class="ro-layer__val" data-ro-val aria-hidden="true">${pct}%</span>
        </div>`;
      })
      .join("");
    $$(".ro-range", layersHost).forEach(bindRange);
  }

  function bindRange(inp) {
    const row = inp.closest("[data-ro-layer]");
    const id = row.dataset.roLayer;
    inp.addEventListener("pointerdown", () => row.classList.add("is-dragging"));
    addEventListener("pointerup", () => row.classList.remove("is-dragging"));
    inp.addEventListener("input", () => {
      const v = inp.value / 100;
      const l = mix.find((x) => x.id === id);
      if (l) l.vol = v;
      inp.style.setProperty("--v", `${inp.value}%`);
      const orig = Object.fromEntries(places[curPlace].layers.map(([x, vol]) => [x, vol]))[id];
      inp.setAttribute("aria-valuetext", valText(v, orig));
      const val = row.querySelector("[data-ro-val]");
      if (val) val.textContent = `${inp.value}%`;
      if (H.state.playing && H.state.place.id === curPlace) H.setVolume(id, v);
    });
    inp.addEventListener("change", () => {
      window.HushTrack?.("mixer_customized", { action: "volume", sound_id: id });
    });
  }

  function renderShifts() {
    const list = SHIFTS[curPlace] || [];
    shiftsHost.innerHTML = list
      .map(
        (s) =>
          `<button class="ro-shiftbtn" type="button" data-ro-shift="${esc(s.id)}" aria-pressed="${String(activeShift === s.id)}">${esc(s.label)}</button>`
      )
      .join("");
    $$("[data-ro-shift]", shiftsHost).forEach((b) =>
      b.addEventListener("click", () => {
        const shift = (SHIFTS[curPlace] || []).find((s) => s.id === b.dataset.roShift);
        if (!shift) return;
        activeShift = shift.id;
        mix = applyShift(places[curPlace], shift);
        $$("[data-ro-shift]", shiftsHost).forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
        if (stillEl) stillEl.textContent = `Still ${places[curPlace].name}, just different ${WEATHER[curPlace] || "weather"}.`;
        renderLayers();
        if (H.state.playing && H.state.place.id === curPlace) H.play(curPlace, mix);
        window.HushTrack?.("mixer_customized", { action: "shift", sound_id: shift.id });
      })
    );
  }

  /* ---------- on-now identity ---------- */
  function setNow(id, { resetTry = true } = {}) {
    if (!places[id]) return;
    curPlace = id;
    $$("[data-ro-now-name]").forEach((el) => (el.textContent = places[id].name));
    $$("[data-ro-now-link]").forEach((a) => (a.href = `/places/${id}/`));
    slots.forEach((s) => {
      const isNow = s.id === id;
      s.el.classList.toggle("is-now", isNow);
      const tag = s.el.querySelector("[data-ro-now-tag]");
      if (tag) tag.hidden = !isNow;
    });
    $$("[data-ro-tonight]").forEach((a) => {
      const tag = a.querySelector("[data-ro-tonight-tag]");
      if (tag) tag.hidden = a.dataset.roTonight !== id;
    });
    showArt(id);
    showHeroArt(id);
    if (resetTry) {
      activeShift = null;
      mix = baseMix(id);
      if (stillEl) stillEl.textContent = "";
      renderShifts();
      renderLayers();
    }
    syncState();
  }

  /* ---------- playback sync ---------- */
  const tuneBtn = $("[data-ro-tune]");
  const capLine = $("[data-ro-capline]");
  function syncState() {
    const st = H.state;
    // Name follows playback while playing; when paused/idle the controls play
    // curPlace, so label and status must name curPlace (not the engine default).
    const name = st.playing
      ? places[st.place.id]?.name || st.place.name || places[curPlace].name
      : places[curPlace].name;
    tuneBtn?.classList.toggle("is-playing", Boolean(st.playing));
    tuneBtn?.setAttribute(
      "aria-label",
      st.capped ? "Today's listening has ended" : st.playing ? `Pause ${name}` : `Play ${name}`
    );
    if (capLine) capLine.hidden = !st.capped;
    if (st.capped) say("Today's listening here is ending.");
    else if (st.loading) say("Opening the room…");
    else if (st.playing) {
      const mins = Math.max(0, Math.ceil((st.limit - st.used) / 60));
      say(`${name} is playing. ${mins} min left today.`);
    } else if (st.hasPlayed) say(`${name} is paused.`);
    else say("Sound starts quietly.");
    // Follow playback into the hero art only while actually playing: before
    // first play (and after pause) the engine place may be its default, which
    // must not fight the on-now hero art managed by setNow.
    if (st.playing && st.place.id && places[st.place.id] && st.place.id !== heroShown) showHeroArt(st.place.id);
  }
  document.addEventListener("hush:change", syncState);
  document.addEventListener("hush:tick", syncState);
  document.addEventListener("hush:capped", syncState);

  tuneBtn?.addEventListener("click", () => {
    const st = H.state;
    if (st.playing) return H.pause();
    if (st.capped) return syncState();
    // Always resume from the local mix: it is what the sliders/shifts show,
    // including edits made while paused (engine state alone would discard them).
    playPlace(curPlace, mix, "running-order");
  });

  $$("[data-ro-play-place]").forEach((b) =>
    b.addEventListener("click", () => {
      const id = b.dataset.roPlayPlace;
      setNow(id); // hero title, shifts and sliders must describe the playing place
      playPlace(id, mix, "hour");
      tuneBtn?.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "center" });
    })
  );

  /* ---------- follow as you scroll ---------- */
  const followBtn = $("[data-ro-follow]");
  followBtn?.addEventListener("click", () => {
    follow = !follow;
    followBtn.setAttribute("aria-pressed", String(follow));
    followBtn.textContent = follow ? "The sound follows as you scroll" : "Let the sound follow as you scroll";
    if (follow && !H.state.playing) playPlace(curPlace, mix, "running-order-follow");
    if (follow) say("The sound follows as you scroll.");
  });

  slots.forEach((s) => {
    s.el.addEventListener("mouseenter", () => showArt(s.id));
    s.el.addEventListener("focus", () => showArt(s.id));
    s.el.addEventListener("click", (e) => {
      if (follow && H.state.playing && curPlace !== s.id) {
        e.preventDefault();
        setNow(s.id);
        playPlace(s.id, mix, "running-order-follow");
      }
    });
  });

  if ("IntersectionObserver" in window && !reduced) {
    let seen = false;
    const io = new IntersectionObserver(
      (entries) => {
        if (!seen) {
          seen = true; // ignore the initial batch (art already shows on-now)
          return;
        }
        for (const en of entries) {
          if (!en.isIntersecting) continue;
          const id = en.target.dataset.roSlot;
          showArt(id);
          if (follow && H.state.playing && id !== curPlace) {
            setNow(id);
            playPlace(id, mix, "running-order-follow");
          }
        }
      },
      { rootMargin: "-42% 0px -42% 0px" }
    );
    slots.forEach((s) => io.observe(s.el));

    const rvIO = new IntersectionObserver(
      (entries) =>
        entries.forEach((en) => {
          if (en.isIntersecting) {
            en.target.classList.add("in");
            rvIO.unobserve(en.target);
          }
        }),
      { threshold: 0.08 }
    );
    $$(".ro-rv").forEach((el) => rvIO.observe(el));
  } else {
    $$(".ro-rv").forEach((el) => el.classList.add("in"));
  }

  /* ---------- clock ---------- */
  const clockEl = $("[data-ro-clock]");
  const tickClock = () => {
    const now = new Date();
    if (clockEl)
      clockEl.textContent = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
    const id = onNowId(now);
    // Never yank identity/mixer out from under active playback (follow mode
    // is driven by the schedule observer instead).
    if (id !== curPlace && !H.state.playing) setNow(id);
  };
  tickClock();
  setInterval(tickClock, 30000);

  setNow(curPlace);
  syncState();
})();
