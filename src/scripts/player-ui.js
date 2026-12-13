// Hushfield Shared Player UI: Restored Original Carousel, Hero Crossfade, Ambient Wash & Mixer
(() => {
  const H = window.Hush;
  if (!H) return;

  const CAT = H.catalog;
  const BASE = (document.currentScript && document.currentScript.dataset.assets) || "/assets/";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const art = (id, sm) => `${BASE}places/${id}${sm ? "-sm" : ""}.webp`;
  const sname = (id) => H.getSoundMeta(id).name;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const rootStyle = getComputedStyle(document.documentElement);
  const FLIP_DURATION = parseFloat(rootStyle.getPropertyValue("--dur-short")) || 220;
  const FLIP_EASING = rootStyle.getPropertyValue("--ease-out").trim() || "cubic-bezier(0.16, 1, 0.3, 1)";
  const body = document.body;

  // Hydrate from URL (?p=...&m=...) if present
  if (location.search.includes("p=") || location.search.includes("m=")) {
    H.importFromQuery(location.search);
  }

  // Time-of-day greeting
  const greetEl = $("[data-greet='auto']");
  if (greetEl) {
    const hr = new Date().getHours();
    greetEl.textContent =
      hr >= 21 || hr < 5
        ? "Still awake?"
        : hr < 11
          ? "Morning. Need to focus?"
          : hr < 17
            ? "Need somewhere quieter?"
            : "Evening. Somewhere quieter?";
  }

  // ---- Ambient layers: hero room crossfade + faint fixed wash behind the whole page ----
  let lastPlace = "";
  let ambOn = 0;
  const amb = $$(".amb");
  function setPlaceArt(id) {
    if (!id || id === "custom" || id === lastPlace) return;
    lastPlace = id;
    const img = new Image();
    img.onload = () => {
      const arts = $$(".hero__art");
      if (arts.length) {
        const cur = arts[arts.length - 1];
        const next = cur.cloneNode();
        next.style.backgroundImage = `url(${art(id)})`;
        next.classList.add("is-entering");
        cur.after(next);
        requestAnimationFrame(() => requestAnimationFrame(() => next.classList.remove("is-entering")));
        setTimeout(() => $$(".hero__art").slice(0, -1).forEach((el) => el.remove()), 900);
      }
      if (amb.length >= 2) {
        ambOn ^= 1;
        amb[ambOn].style.backgroundImage = `url(${art(id, true)})`;
        amb[ambOn].classList.add("is-on");
        amb[ambOn ^ 1].classList.remove("is-on");
      }
    };
    img.src = art(id);
  }

  // ---- Original Immersive Places Carousel ----
  const track = $("[data-places]");
  if (track && CAT.places.length > 1) {
    const card = (p, clone) => `
      <li${clone ? ' aria-hidden="true"' : ""}><button class="place" type="button" data-place="${p.id}" aria-pressed="false"${clone ? ' tabindex="-1"' : ""}>
        <img src="${art(p.id, true)}" alt="" width="480" height="600">
        <span class="place__meta"><b>${p.name}</b><small>${p.short}</small></span>
        <span class="eq" aria-hidden="true"><i></i><i></i><i></i></span>
      </button></li>`;

    track.innerHTML = CAT.places.map((p) => card(p)).join("") + CAT.places.map((p) => card(p, true)).join("");

    const n = CAT.places.length;
    let loopW = 0;
    let step = 1;
    const measure = () => {
      const k = track.children;
      if (k.length > n) {
        loopW = k[n].offsetLeft - k[0].offsetLeft;
        step = k[1].offsetLeft - k[0].offsetLeft || 1;
      }
    };
    measure();
    addEventListener("resize", measure);

    const DRIFT = 22;
    const RESPONSE = 0.5;
    const SK = ((2 * Math.PI) / RESPONSE) ** 2;
    const SC = (4 * Math.PI) / RESPONSE;
    const project = (vel) => ((vel / 1000) * 0.998) / (1 - 0.998);
    const nearest = (pos) => Math.round(pos / step) * step;

    let x = 0;
    let v = 0;
    let mode = "drift";
    let target = 0;
    let driftV = 0;
    let hold = false;
    let resumeAt = 0;
    let inView = false;
    let last = 0;
    let dragged = false;
    let drag = null;
    let wheelT = 0;
    let tau = 0.5;

    const pauseFor = (ms) => {
      resumeAt = performance.now() + ms;
    };
    const springTo = (to, vel = 0) => {
      target = to;
      v = vel;
      mode = "spring";
    };
    const glideTo = (to, vel) => {
      const dist = to - x;
      if (Math.abs(vel) < 60 || dist * vel <= 0) return springTo(to);
      tau = Math.min(0.9, Math.max(0.16, dist / vel));
      target = to;
      v = vel;
      mode = "glide";
    };

    const placesEl = track.parentElement;
    const used = () => placesEl.classList.add("is-used");
    let rafId = null;

    function frame(t) {
      if (!inView || document.hidden) {
        rafId = null;
        last = 0;
        return;
      }
      const dt = last ? Math.min(1 / 30, (t - last) / 1000) : 0;
      last = t;
      if (mode === "glide") {
        const e = Math.exp(-dt / tau);
        x += v * tau * (1 - e);
        v *= e;
        if (Math.abs(v) < 12 || Math.abs(target - x) < 0.5) springTo(target, v);
      } else if (mode === "spring") {
        for (let i = 0, h = dt / 4; i < 4; i++) {
          v += (-SK * (x - target) - SC * v) * h;
          x += v * h;
        }
        if (Math.abs(x - target) < 0.25 && Math.abs(v) < 4) {
          x = target;
          v = 0;
          mode = "drift";
          driftV = 0;
        }
      } else if (mode === "drift") {
        const want = inView && !hold && t > resumeAt && !reduce ? DRIFT : 0;
        driftV += (want - driftV) * (1 - Math.exp(-dt / 0.6));
        x += driftV * dt;
      }
      if (loopW > 0 && (x < 0 || x >= loopW)) {
        const off = Math.floor(x / loopW) * loopW;
        x -= off;
        target -= off;
        if (drag) drag.xStart -= off;
      }
      track.style.transform = `translate3d(${-x}px,0,0)`;
      rafId = requestAnimationFrame(frame);
    }

    const ensureCarouselLoop = () => {
      if (inView && !document.hidden && !rafId) {
        rafId = requestAnimationFrame(frame);
      }
    };

    new IntersectionObserver(
      ([e]) => {
        inView = e.isIntersecting;
        ensureCarouselLoop();
      },
      { threshold: [0, 0.25] }
    ).observe(placesEl);

    $("[data-places-prev]")?.addEventListener("click", () => {
      used();
      springTo(nearest((mode === "spring" ? target : x) - step));
      pauseFor(4000);
    });
    $("[data-places-next]")?.addEventListener("click", () => {
      used();
      springTo(nearest((mode === "spring" ? target : x) + step));
      pauseFor(4000);
    });

    document.addEventListener("visibilitychange", ensureCarouselLoop);

    track.addEventListener("pointerenter", (e) => {
      if (e.pointerType === "mouse") hold = true;
    });
    track.addEventListener("pointerleave", () => {
      hold = false;
      pauseFor(400);
    });
    track.addEventListener("focusin", (e) => {
      if (!e.target.matches(":focus-visible")) return;
      hold = true;
      const li = e.target.closest("li");
      const box = placesEl.getBoundingClientRect();
      const r = li && li.getBoundingClientRect();
      if (r && (r.left < box.left + 24 || r.right > box.right - 24)) {
        springTo(li.offsetLeft - track.children[0].offsetLeft);
      }
    });
    track.addEventListener("focusout", () => {
      hold = false;
      pauseFor(1500);
    });
    track.addEventListener("pointerdown", (e) => {
      if (e.button > 0) return;
      drag = { id: e.pointerId, x0: e.clientX, y0: e.clientY, xStart: x, hist: [[e.clientX, e.timeStamp]] };
      v = 0;
      driftV = 0;
      mode = "drag";
      dragged = false;
    });
    track.addEventListener("pointermove", (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x0;
      const dy = e.clientY - drag.y0;
      if (!dragged) {
        if (Math.abs(dx) < 6 || Math.abs(dx) < Math.abs(dy)) return;
        dragged = true;
        drag.x0 = e.clientX;
        drag.xStart = x;
        try {
          track.setPointerCapture(e.pointerId);
        } catch {}
        track.classList.add("is-dragging");
      }
      x = drag.xStart - (e.clientX - drag.x0);
      drag.hist.push([e.clientX, e.timeStamp]);
      while (drag.hist.length > 2 && e.timeStamp - drag.hist[0][1] > 100) drag.hist.shift();
    });
    const release = (e) => {
      if (!drag) return;
      const h = drag.hist;
      const wasDrag = dragged;
      drag = null;
      track.classList.remove("is-dragging");
      used();
      if (!wasDrag) {
        mode = "drift";
        driftV = 0;
        pauseFor(4000);
        return;
      }
      const [x1, t1] = h[0];
      const [x2, t2] = h[h.length - 1];
      let vel = t2 > t1 ? (-(x2 - x1) / (t2 - t1)) * 1000 : 0;
      if (e && e.timeStamp - t2 > 80) vel = 0;
      vel = Math.max(-5000, Math.min(5000, vel));
      glideTo(nearest(x + project(vel)), vel);
      pauseFor(3200);
    };
    track.addEventListener("pointerup", release);
    track.addEventListener("pointercancel", () => {
      if (drag) {
        drag = null;
        dragged = false;
        track.classList.remove("is-dragging");
        springTo(nearest(x));
      }
    });
    placesEl.addEventListener(
      "wheel",
      (e) => {
        if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
        e.preventDefault();
        used();
        mode = "free";
        v = 0;
        driftV = 0;
        x += e.deltaX;
        clearTimeout(wheelT);
        wheelT = setTimeout(() => {
          springTo(nearest(x));
          pauseFor(3000);
        }, 120);
      },
      { passive: false }
    );
    track.addEventListener("click", (e) => {
      if (dragged) {
        e.preventDefault();
        dragged = false;
        return;
      }
      const b = e.target.closest("[data-place]");
      if (b) {
        pauseFor(4000);
        window.HushTrack?.("place_selected", { place_id: b.dataset.place, source: "carousel" });
        H.play(b.dataset.place);
      }
    });
  }

  // ---- Purpose sheet, dial, mixer ----
  const pickedEl = $("[data-picked]");
  $$("[data-intent]").forEach((b) =>
    b.addEventListener("click", async () => {
      const intent = b.dataset.intent;
      $$("[data-intent]").forEach((x) => x.classList.toggle("is-active", x === b));
      window.HushTrack?.("intent_selected", { intent: intent || "surprise" });
      if (pickedEl) pickedEl.classList.toggle("is-on", false);
      await H.surprise(intent || null);
      if (pickedEl) {
        pickedEl.innerHTML = `Now playing <b>${H.state.place.name}</b>. <a href="#tune-h">Make it yours</a>`;
        requestAnimationFrame(() => pickedEl.classList.add("is-on"));
      }
    })
  );

  $$("[data-toggle-play]").forEach((b) => b.addEventListener("click", () => H.toggle()));

  const layersEl = $("[data-layers]");
  const addEl = $("[data-add]");
  const paint = (r) => r.style.setProperty("--v", `${r.value}%`);
  const ADDABLE = [
    "fireplace-crackle",
    "rainy-window",
    "soft-wind",
    "subtle-crickets",
    "forest-stream",
    "city-rain-night",
    "coffee-shop-murmur",
    "soft-brown-noise",
    "close-ocean-waves",
    "distant-thunder"
  ];

  if (layersEl) {
    layersEl.addEventListener("input", (e) => {
      if (e.target.matches("input[type=range]")) {
        H.setVolume(e.target.dataset.id, e.target.value / 100);
        paint(e.target);
        e.target.setAttribute("aria-valuetext", `${e.target.value}%`);
        const pctEl = e.target.closest(".layer")?.querySelector("[data-pct]");
        if (pctEl) pctEl.textContent = `${e.target.value}%`;
      }
    });
    layersEl.addEventListener("change", (e) => {
      if (e.target.matches("input[type=range]")) {
        window.HushTrack?.("mixer_customized", { action: "volume", sound_id: e.target.dataset.id });
      }
    });
    layersEl.addEventListener("click", (e) => {
      const b = e.target.closest("[data-remove]");
      if (b) {
        window.HushTrack?.("mixer_customized", { action: "remove", sound_id: b.dataset.remove });
        H.removeLayer(b.dataset.remove);
      }
    });
  }

  if (addEl) {
    addEl.addEventListener("click", (e) => {
      const b = e.target.closest("[data-addid]");
      if (b) {
        window.HushTrack?.("mixer_customized", { action: "add", sound_id: b.dataset.addid });
        H.addLayer(b.dataset.addid);
      }
    });
  }

  $("[data-reset]")?.addEventListener("click", () => {
    window.HushTrack?.("mixer_customized", { action: "reset" });
    H.resetMix();
  });

  $$("[data-copy-mix]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const url = H.exportMixUrl("/mix/");
      try {
        await navigator.clipboard.writeText(url);
        const prev = btn.textContent;
        btn.textContent = "Link copied";
        setTimeout(() => (btn.textContent = prev), 2000);
      } catch {
        prompt("Copy your custom room link:", url);
      }
      window.HushTrack?.("mix_shared", { place_id: H.state.place.id, method: "copy_link" });
    });
  });

  let mixKey = "";
  let prevIds = [];
  function renderMixer(s) {
    if (!layersEl) return;
    const key = s.place.id + "|" + s.mix.map((l) => l.id).join(",");
    const mixPlaceEl = $("[data-mix-place]");
    if (mixPlaceEl) mixPlaceEl.textContent = s.place.name;
    const countEl = $("[data-count]");
    if (countEl) countEl.textContent = `${s.mix.length} of ${H.MAX_LAYERS} layers`;
    if (key === mixKey) return;

    const firstRender = !mixKey;
    const samePlace = mixKey.split("|")[0] === s.place.id;
    mixKey = key;
    // Any layer add/remove: capture rows and container height before the list is
    // rebuilt, so survivors can be bridged from their old positions.
    const layerChange = !firstRender && samePlace && prevIds.length > 0;
    const beforeRows = layerChange
      ? new Map(
          $$(".layer", layersEl).map((li) => [
            li.querySelector("[data-remove]")?.dataset.remove,
            li.getBoundingClientRect()
          ])
        )
      : null;
    const beforeHeight = layerChange ? layersEl.getBoundingClientRect().height : 0;
    const fresh = (id) => (prevIds.length && !prevIds.includes(id) ? " is-new" : "");

    const active = document.activeElement;
    let focusHint = null;
    if (active && layersEl.contains(active)) {
      if (active.matches("input[type=range][data-id]")) {
        focusHint = { area: "range", id: active.dataset.id };
      } else if (active.matches("[data-remove]")) {
        const remBtns = $$("[data-remove]", layersEl);
        focusHint = { area: "remove", id: active.dataset.remove, idx: remBtns.indexOf(active) };
      }
    } else if (active && addEl && addEl.contains(active) && active.matches("[data-addid]")) {
      const addBtns = $$("[data-addid]", addEl);
      focusHint = { area: "add", id: active.dataset.addid, idx: addBtns.indexOf(active) };
    }

    const SYNTH_SVG = `<span class="layer__synth-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 12h2m3-5v10m3-13v16m3-11v6m3-4v2m2-1h1"/></svg></span>`;

    layersEl.innerHTML = s.mix
      .map((l) => {
        const pct = Math.round(l.vol * 100);
        const thumb = l.id.startsWith("synth:")
          ? SYNTH_SVG
          : `<img src="${BASE}sounds/${l.id}.webp" alt="" width="44" height="44">`;
        const name = CAT.sounds[l.id] ? `<a href="/sounds/${l.id}/">${sname(l.id)}</a>` : sname(l.id);
        return `
      <li class="layer${samePlace ? fresh(l.id) : " is-new"}">
        ${thumb}
        <label class="layer__body">
          <span class="layer__top"><span class="layer__name">${name}</span><span data-pct>${pct}%</span></span>
          <input class="ed-range" type="range" min="0" max="100" value="${pct}" data-id="${l.id}" aria-valuetext="${pct}%" aria-label="${sname(l.id)} volume">
        </label>
        <button class="icon-btn" type="button" data-remove="${l.id}" aria-label="Remove ${sname(l.id)}" ${s.mix.length <= 1 ? "disabled" : ""}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12h12" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></button>
      </li>`;
      })
      .join("");

    if (firstRender) $$(".is-new", layersEl).forEach((el) => el.classList.toggle("is-new", false));
    prevIds = s.mix.map((l) => l.id);
    $$("input[type=range]", layersEl).forEach(paint);

    if (layerChange && !reduce) {
      const afterHeight = layersEl.getBoundingClientRect().height;
      if (Math.abs(beforeHeight - afterHeight) > 1) {
        layersEl.classList.add("is-flipping");
        clearTimeout(layersEl._flipTimer);
        layersEl._flipTimer = setTimeout(() => layersEl.classList.remove("is-flipping"), FLIP_DURATION + 80);
        layersEl.animate(
          [{ height: `${beforeHeight}px` }, { height: `${afterHeight}px` }],
          { duration: FLIP_DURATION, easing: FLIP_EASING }
        );
      }
      $$(".layer", layersEl).forEach((li) => {
        const prev = beforeRows.get(li.querySelector("[data-remove]")?.dataset.remove);
        if (!prev) return;
        const now = li.getBoundingClientRect();
        const dx = prev.left - now.left;
        const dy = prev.top - now.top;
        if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) return;
        li.animate(
          [{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "none" }],
          { duration: FLIP_DURATION, easing: FLIP_EASING }
        );
      });
    }

    const full = s.mix.length >= H.MAX_LAYERS;
    if (addEl) {
      addEl.innerHTML = ADDABLE.filter((id) => CAT.sounds[id] && !s.mix.some((l) => l.id === id))
        .map(
          (id) =>
            `<button class="chip" type="button" data-addid="${id}" ${full ? "disabled" : ""}><img src="${BASE}sounds/${id}.webp" alt="" width="22" height="22"><span>+ ${sname(id)}</span></button>`
        )
        .join("");
    }
    const fullEl = $("[data-full]");
    if (fullEl) fullEl.hidden = !full;

    if (focusHint) {
      if (focusHint.area === "range") {
        layersEl.querySelector(`input[type=range][data-id="${CSS.escape(focusHint.id)}"]`)?.focus();
      } else if (focusHint.area === "remove") {
        const same = layersEl.querySelector(`[data-remove="${CSS.escape(focusHint.id)}"]`);
        if (same && !same.disabled) {
          same.focus();
        } else {
          const remBtns = $$("[data-remove]:not(:disabled)", layersEl);
          const fallback = remBtns[Math.min(focusHint.idx, remBtns.length - 1)] || layersEl.querySelector("input[type=range]");
          fallback?.focus();
        }
      } else if (focusHint.area === "add" && addEl) {
        const addBtns = $$("[data-addid]:not(:disabled)", addEl);
        if (addBtns.length) {
          addBtns[Math.min(focusHint.idx, addBtns.length - 1)]?.focus();
        } else {
          layersEl.querySelector(`input[type=range][data-id="${CSS.escape(focusHint.id)}"]`)?.focus();
        }
      }
    }
  }

  // ---- Mini player + Hero visibility + Halo loop ----
  let heroVisible = true;
  const heroEl = $(".hero");
  if (heroEl && "IntersectionObserver" in window) {
    new IntersectionObserver(
      ([e]) => {
        heroVisible = e.isIntersecting;
        body.classList.toggle("show-mini", Boolean(H.state.hasPlayed && !heroVisible && !H.state.capped));
        syncHaloLoop();
      },
      { threshold: 0.15 }
    ).observe(heroEl);
  }

  const halo = $(".dial__halo");
  let haloRaf = null;
  function haloLoop() {
    if (!halo || !H.state.playing || !heroVisible || document.hidden || reduce) {
      haloRaf = null;
      return;
    }
    const l = H.level();
    halo.style.transform = `scale(${1 + l * 0.18})`;
    halo.style.opacity = String(0.35 + l * 0.65);
    haloRaf = requestAnimationFrame(haloLoop);
  }
  function syncHaloLoop() {
    if (halo && H.state.playing && heroVisible && !document.hidden && !reduce) {
      if (!haloRaf) haloRaf = requestAnimationFrame(haloLoop);
    } else {
      if (haloRaf) {
        cancelAnimationFrame(haloRaf);
        haloRaf = null;
      }
      if (halo) {
        halo.style.transform = "scale(1)";
        halo.style.opacity = "0.35";
      }
    }
  }
  document.addEventListener("visibilitychange", syncHaloLoop);

  // ---- Preview completion dialog & render ----
  const cap = $("[data-cap]");
  if (cap) {
    document.addEventListener("hush:capped", () => {
      const s = H.state;
      const capPlace = $("[data-cap-place]");
      if (capPlace) capPlace.textContent = s.place.name;
      const capArt = $("[data-cap-art]");
      const capArtId = s.place.artId || s.place.id;
      if (capArt && capArtId !== "custom") capArt.src = art(capArtId, true);
      if (!cap.open) {
        cap.showModal();
        cap.querySelector("#cap-h")?.focus();
      }
    });
    cap.addEventListener("click", (e) => {
      if (e.target === cap) cap.close();
    });
  }

  const fmtLeft = (sec) => {
    const s = Math.max(0, Math.ceil(sec));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  };
  const getProgRatio = (s) =>
    s.focusOnly
      ? s.focusActive && s.focusDurationMin
        ? Math.min(1, Math.max(0, 1 - (s.focusEndAt - Date.now()) / (s.focusDurationMin * 60000)))
        : 0
      : Math.min(1, s.used / s.limit);

  function render() {
    const s = H.state;
    const left = s.limit - s.used;
    body.classList.toggle("is-playing", s.playing);
    body.classList.toggle("is-loading", s.loading);
    body.classList.toggle("is-capped", s.capped);
    body.classList.toggle("show-mini", Boolean(s.hasPlayed && !heroVisible && !s.capped));
    const artId = s.place.artId || s.place.id;
    setPlaceArt(artId);

    const dialLabel = $("[data-dial-label]");
    if (dialLabel) {
      dialLabel.innerHTML = s.capped
        ? `<b>Daily limit reached</b><a href="#get">Continue in the app</a>`
        : s.loading
          ? `<b>${s.place.name}</b>Opening the room…`
          : s.playing
            ? `<b>${s.place.name}</b>${s.focusOnly ? "Focus session active" : `${fmtLeft(left)} left today`}`
            : `<b>${s.place.name}</b>${s.used > 0 && !s.focusOnly ? `Paused · ${fmtLeft(left)} left today` : "Tap to preview"}`;
    }

    $$("[data-toggle-play]").forEach((b) => {
      b.setAttribute("aria-pressed", String(s.playing));
      b.setAttribute("aria-label", s.capped ? "Daily limit reached" : s.playing ? `Pause ${s.place.name}` : `Play ${s.place.name}`);
    });

    const embedStatus = $("[data-embed-status]");
    if (embedStatus) {
      embedStatus.innerHTML = s.capped
        ? `<a href="https://hushfield.xyz/#get" target="_blank" rel="noopener" style="color:var(--color-link)">Daily limit reached · Continue in Hushfield ↗</a>`
        : s.loading
          ? "Opening the room…"
          : s.playing
            ? `${fmtLeft(left)} left today`
            : "Tap to preview · Hushfield";
    }
    const miniName = $("[data-mini-name]");
    if (miniName) miniName.textContent = s.place.name;
    const miniSub = $("[data-mini-sub]");
    if (miniSub) {
      miniSub.textContent = s.playing
        ? s.focusOnly
          ? "Focus session active"
          : `${fmtLeft(left)} left today`
        : s.mix.map((l) => sname(l.id)).join(" · ");
    }
    const miniArt = $("[data-mini-art]");
    if (miniArt && artId !== "custom") miniArt.src = art(artId, true);

    const progRatio = getProgRatio(s);
    const prog = $(".prog");
    if (prog) prog.style.strokeDashoffset = String(1 - progRatio);
    const mini = $(".mini");
    if (mini) mini.style.setProperty("--prog", String(progRatio));

    $$("[data-place]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.place === s.place.id)));
    if (track) track.classList.toggle("is-live", s.playing);

    renderMixer(s);
    syncHaloLoop();
  }

  document.addEventListener("hush:change", render);
  document.addEventListener("hush:tick", (e) => {
    const s = e.detail;
    const left = s.limit - s.used;
    const focusLeft = s.focusOnly ? Math.max(0, Math.ceil((s.focusEndAt - Date.now()) / 1000)) : 0;
    const progRatio = getProgRatio(s);
    const prog = $(".prog");
    if (prog) prog.style.strokeDashoffset = String(1 - progRatio);
    const mini = $(".mini");
    if (mini) mini.style.setProperty("--prog", String(progRatio));
    const dialLabel = $("[data-dial-label]");
    if (dialLabel && s.playing && !s.loading && !s.capped) {
      dialLabel.innerHTML = s.focusOnly
        ? `<b>${s.place.name}</b>${fmtLeft(focusLeft)} left in session`
        : `<b>${s.place.name}</b>${fmtLeft(left)} left today`;
    }
    const miniSub = $("[data-mini-sub]");
    if (miniSub && s.playing) {
      miniSub.textContent = s.focusOnly
        ? `${fmtLeft(focusLeft)} left in session`
        : `${fmtLeft(left)} left today`;
    }
    const embedStatus = $("[data-embed-status]");
    if (embedStatus && s.playing && !s.loading && !s.capped) {
      embedStatus.textContent = s.focusOnly
        ? `${fmtLeft(focusLeft)} left in session`
        : `${fmtLeft(left)} left today`;
    }
  });

  render();
})();
