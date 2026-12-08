// Hushfield Shared Player, Mixer, Mini-Player & Mobile Nudge UI Controller
(() => {
  const H = window.Hush;
  if (!H) return;

  const CAT = H.catalog;
  const BASE = (document.currentScript && document.currentScript.dataset.assets) || "/assets/";
  const q = (s, root = document) => root.querySelector(s);
  const qa = (s, root = document) => [...root.querySelectorAll(s)];
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Hydrate from URL (?p=...&m=...) if present
  if (location.search.includes("p=") || location.search.includes("m=")) {
    H.importFromQuery(location.search);
  }

  // Dynamic time-of-day greeting on homepage hero if [data-greet="auto"]
  const greetEl = q("[data-greet='auto']");
  if (greetEl) {
    const hr = new Date().getHours();
    greetEl.textContent =
      hr < 5 ? "Still awake?" :
      hr < 12 ? "Morning. Need to focus?" :
      hr < 18 ? "Need somewhere quieter?" :
      "Evening. Somewhere quieter?";
  }

  // Render Places Carousel if [data-places] exists
  const placesList = q("[data-places]");
  if (placesList) {
    placesList.innerHTML = CAT.places
      .map(
        (p) => `
      <li class="place">
        <button class="place__card" type="button" data-place="${p.id}">
          <img src="${BASE}places/${p.id}-sm.webp" alt="${p.name}" width="480" height="600" loading="lazy">
          <span class="place__body">
            <b>${p.name}</b>
            <span>${p.short}</span>
          </span>
        </button>
        <div class="place__footer">
          <span>${p.intent}</span>
          <a href="/places/${p.id}/">Open room →</a>
        </div>
      </li>`
      )
      .join("");

    placesList.addEventListener("click", (e) => {
      const card = e.target.closest("[data-place]");
      if (!card) return;
      const id = card.dataset.place;
      window.HushTrack?.("place_selected", { place_id: id, source: "carousel" });
      H.play(id);
    });
  }

  // Intent rows
  qa("[data-intent]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const intent = btn.dataset.intent;
      qa("[data-intent]").forEach((b) => b.classList.toggle("is-active", b === btn));
      window.HushTrack?.("intent_selected", { intent: intent || "surprise" });
      H.surprise(intent).then(() => {
        const picked = q("[data-picked]");
        if (picked) picked.textContent = `Stepped into ${H.state.place.name}.`;
      });
    });
  });

  // Toggle Play buttons (hero dial, mini player, etc.)
  qa("[data-toggle-play]").forEach((btn) => {
    btn.addEventListener("click", () => H.toggle());
  });

  // Mixer rendering
  const layersEl = q("[data-layers]");
  const addEl = q("[data-add]");
  const fullEl = q("[data-full]");
  const resetBtn = q("[data-reset]");

  function renderMixer(s) {
    if (!layersEl) return;
    layersEl.innerHTML = s.mix
      .map((l) => {
        const meta = H.getSoundMeta(l.id);
        const pct = Math.round(l.vol * 100);
        const iconSrc = l.id.startsWith("synth:")
          ? `${BASE}brand/hushfield-symbol.svg`
          : `${BASE}sounds/${l.id}.webp`;
        return `
        <li class="layer" data-layer-id="${l.id}">
          <img class="layer__icon" src="${iconSrc}" alt="" width="36" height="36">
          <div class="layer__info">
            <div class="layer__top">
              <b>${meta.name}</b>
              <span data-pct>${pct}%</span>
            </div>
            <input type="range" min="0" max="100" value="${pct}" aria-label="${meta.name} level" data-vol="${l.id}">
          </div>
          <button class="text-btn" type="button" data-remove="${l.id}" ${s.mix.length <= 1 ? "disabled" : ""} aria-label="Remove ${meta.name}">✕</button>
        </li>`;
      })
      .join("");

    const countEl = q("[data-count]");
    if (countEl) countEl.textContent = `${s.mix.length} of ${H.MAX_LAYERS} layers`;
    if (fullEl) fullEl.hidden = s.mix.length < H.MAX_LAYERS;

    if (addEl) {
      const activeIds = new Set(s.mix.map((l) => l.id));
      const allIds = [...Object.keys(CAT.sounds), ...Object.keys(H.synthDefs)];
      addEl.innerHTML = allIds
        .filter((id) => !activeIds.has(id))
        .map((id) => {
          const meta = H.getSoundMeta(id);
          return `<button class="chip" type="button" data-add-id="${id}" ${s.mix.length >= H.MAX_LAYERS ? "disabled" : ""}>+ ${meta.name}</button>`;
        })
        .join("");
    }
  }

  if (layersEl) {
    layersEl.addEventListener("input", (e) => {
      const slider = e.target.closest("[data-vol]");
      if (!slider) return;
      const id = slider.dataset.vol;
      const pct = Number(slider.value);
      H.setVolume(id, pct / 100);
      const pctEl = slider.closest(".layer")?.querySelector("[data-pct]");
      if (pctEl) pctEl.textContent = `${pct}%`;
    });

    layersEl.addEventListener("change", (e) => {
      const slider = e.target.closest("[data-vol]");
      if (slider) {
        window.HushTrack?.("mixer_customized", { action: "volume", sound_id: slider.dataset.vol });
      }
    });

    layersEl.addEventListener("click", (e) => {
      const rem = e.target.closest("[data-remove]");
      if (!rem) return;
      window.HushTrack?.("mixer_customized", { action: "remove", sound_id: rem.dataset.remove });
      H.removeLayer(rem.dataset.remove);
    });
  }

  if (addEl) {
    addEl.addEventListener("click", (e) => {
      const chip = e.target.closest("[data-add-id]");
      if (!chip) return;
      window.HushTrack?.("mixer_customized", { action: "add", sound_id: chip.dataset.addId });
      H.addLayer(chip.dataset.addId);
    });
  }

  if (resetBtn) {
    resetBtn.addEventListener("click", () => {
      window.HushTrack?.("mixer_customized", { action: "reset" });
      H.resetMix();
    });
  }

  // Share Mix URL / Copy Room Link
  qa("[data-copy-mix]").forEach((btn) => {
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

  // Hero visibility + Mini-player + rAF dial halo (paused when idle/offscreen/hidden)
  let heroVisible = true;
  const heroDial = q(".dial__btn") || q(".hero");
  if (heroDial && "IntersectionObserver" in window) {
    new IntersectionObserver(
      ([entry]) => {
        heroVisible = entry.isIntersecting;
        syncMini(H.state);
        syncHaloLoop();
      },
      { threshold: 0.1 }
    ).observe(heroDial);
  }

  let haloRaf = null;
  function haloFrame() {
    const s = H.state;
    if (!s.playing || !heroVisible || document.hidden || reducedMotion) {
      haloRaf = null;
      return;
    }
    const lvl = H.level();
    document.documentElement.style.setProperty("--lvl", lvl.toFixed(3));
    haloRaf = requestAnimationFrame(haloFrame);
  }

  function syncHaloLoop() {
    const s = H.state;
    if (s.playing && heroVisible && !document.hidden && !reducedMotion) {
      if (!haloRaf) haloRaf = requestAnimationFrame(haloFrame);
    } else if (haloRaf) {
      cancelAnimationFrame(haloRaf);
      haloRaf = null;
      document.documentElement.style.setProperty("--lvl", "0");
    }
  }

  document.addEventListener("visibilitychange", syncHaloLoop);

  function syncMini(s) {
    document.body.classList.toggle("show-mini", Boolean(s.hasPlayed && !heroVisible));
  }

  // Context-triggered mobile screen-off nudge after 180s
  let nudgeShown = false;
  let nudgeDismissed = false;
  const nudgeEl = q("[data-mobile-nudge]");
  const nudgeDismissBtn = q("[data-nudge-dismiss]");
  if (nudgeDismissBtn && nudgeEl) {
    nudgeDismissBtn.addEventListener("click", () => {
      nudgeDismissed = true;
      nudgeEl.hidden = true;
    });
  }

  function syncUI(s) {
    document.body.classList.toggle("is-playing", s.playing);
    qa("[data-toggle-play]").forEach((b) => b.setAttribute("aria-pressed", String(s.playing)));

    const heroArt = q(".hero__art");
    if (heroArt && s.place?.id && s.place.id !== "custom") {
      heroArt.style.backgroundImage = `url(${BASE}places/${s.place.id}.webp)`;
    }

    const dialLabel = q("[data-dial-label]");
    if (dialLabel) {
      const sub = s.loading ? "Loading room…" : s.playing ? "Playing · Tap to pause" : "Tap to listen";
      dialLabel.innerHTML = `<b>${s.place.name}</b>${sub}`;
    }

    qa("[data-mix-place], [data-get-place], [data-mini-name]").forEach((el) => {
      el.textContent = s.place.name;
    });

    const miniArt = q("[data-mini-art]");
    if (miniArt && s.place?.id && s.place.id !== "custom") {
      miniArt.src = `${BASE}places/${s.place.id}-sm.webp`;
    }

    const miniSub = q("[data-mini-sub]");
    if (miniSub) {
      miniSub.textContent = s.playing ? "Playing" : "Paused";
    }

    qa("[data-place]").forEach((card) => {
      card.classList.toggle("is-active", card.dataset.place === s.place.id);
    });

    renderMixer(s);
    syncMini(s);
    syncHaloLoop();
  }

  document.addEventListener("hush:change", (e) => syncUI(e.detail));
  document.addEventListener("hush:tick", (e) => {
    const s = e.detail;
    const prog = Math.min(1, (s.elapsed % 60) / 60);
    document.documentElement.style.setProperty("--p", s.playing ? prog.toFixed(3) : "0");

    if (
      nudgeEl &&
      !nudgeShown &&
      !nudgeDismissed &&
      s.elapsed >= 180 &&
      window.innerWidth < 760
    ) {
      nudgeShown = true;
      nudgeEl.hidden = false;
    }
  });

  syncUI(H.state);
})();
