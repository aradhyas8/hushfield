// Hushfield Privacy-Conscious Analytics & Campaign Attribution
(() => {
  const BASE_LINKS = Object.freeze({
    appStore: "https://apps.apple.com/app/id6802781534",
    googlePlay: "https://play.google.com/store/apps/details?id=com.inethan18.hushfield",
    privacy: "/privacy/",
    terms: "/terms/",
    support: "/support/"
  });

  const params = new URLSearchParams(location.search);
  const utm = {};
  for (const key of ["utm_source", "utm_medium", "utm_campaign", "utm_content"]) {
    const val = params.get(key);
    if (val) utm[key] = val.slice(0, 64);
  }

  function buildStoreUrl(kind, placement = "page") {
    const base = BASE_LINKS[kind];
    if (!base) return "#";
    const url = new URL(base);
    const source = utm.utm_source || "hushfield_web";
    const medium = utm.utm_medium || "organic";
    const campaign = utm.utm_campaign || `${location.pathname.replace(/^\/|\/$/g, "") || "home"}_${placement}`;

    if (kind === "googlePlay") {
      const ref = new URLSearchParams({
        utm_source: source,
        utm_medium: medium,
        utm_campaign: campaign
      });
      url.searchParams.set("referrer", ref.toString());
    } else if (kind === "appStore") {
      url.searchParams.set("ct", campaign.slice(0, 40));
      url.searchParams.set("mt", "8");
    }
    return url.toString();
  }

  document.querySelectorAll("[data-link]").forEach((a) => {
    const kind = a.dataset.link;
    if (kind === "appStore" || kind === "googlePlay") {
      a.href = buildStoreUrl(kind, a.dataset.placement || "page");
    } else if (BASE_LINKS[kind]) {
      a.href = BASE_LINKS[kind];
    }
  });

  const isProd = location.hostname === "hushfield.xyz";
  const gpc = Boolean(navigator.globalPrivacyControl);

  const token = "phc_zjAcBxMtUNPk8SLdoGirHAGGgAwExi3vPhyxw6qiBhfs";
  const distinctId = crypto.randomUUID();
  let referrerDomain = "direct";
  try {
    if (document.referrer) referrerDomain = new URL(document.referrer).hostname;
  } catch {}

  const capture = (event, details = {}) => {
    if (!isProd || gpc || window.top !== window) return;
    const payload = {
      token,
      event,
      properties: {
        distinct_id: distinctId,
        $process_person_profile: false,
        page_path: location.pathname,
        referrer_domain: referrerDomain,
        viewport: innerWidth < 600 ? "phone" : innerWidth < 960 ? "tablet" : "desktop",
        ...utm,
        ...details
      }
    };
    fetch("https://us.i.posthog.com/i/v0/e/", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      keepalive: true,
      referrerPolicy: "origin"
    }).catch(() => {});
  };

  window.HushTrack = capture;
  window.HushBuildStoreUrl = buildStoreUrl;

  capture("landing_view", document.body?.dataset?.is404 === "true" ? { is_404: true } : {});

  document.addEventListener("click", (e) => {
    const storeEl = e.target.closest("[data-placement][data-link]");
    if (storeEl) {
      capture("store_click", {
        store: storeEl.dataset.link === "appStore" ? "app_store" : "google_play",
        placement: storeEl.dataset.placement,
        place_id: window.Hush?.state?.place?.id || null,
        had_played: Boolean(window.Hush?.state?.hasPlayed)
      });
    }
  });

  let playedOnce = false;
  const firedMilestones = new Set();
  const firedFocusMilestones = new Set();

  document.addEventListener("hush:play", (e) => {
    if (!playedOnce) {
      playedOnce = true;
      capture("audio_play", { place_id: e.detail?.place?.id || null });
    }
  });

  document.addEventListener("hush:tick", (e) => {
    const d = e.detail || {};
    const bucket = d.storageKey === "hushfield.noise_lab" ? "noise_lab" : "shared_web";
    const sec = Math.floor(d.used || 0);
    for (const m of [60, 300, 900, 1500]) {
      if (sec >= m && !firedMilestones.has(m)) {
        firedMilestones.add(m);
        capture("audio_milestone", { seconds: m, bucket, place_id: d.place?.id || null });
      }
    }
    if (d.focusOnly) {
      const focusSec = Math.floor(
        d.focusElapsedSec ??
          (d.focusEndAt && d.focusDurationMin
            ? Math.max(0, d.focusDurationMin * 60 - (d.focusEndAt - Date.now()) / 1000)
            : 0)
      );
      for (const m of [60, 300, 900]) {
        if (focusSec >= m && !firedFocusMilestones.has(m)) {
          firedFocusMilestones.add(m);
          capture("focus_milestone", { seconds: m, place_id: d.place?.id || null });
        }
      }
    }
  });

  document.addEventListener("hush:focus-end", (e) => {
    const d = e.detail || {};
    capture("focus_session_completed", {
      minutes: d.focusDurationMin || null,
      place_id: d.place?.id || null,
      mode: d.focusMode === "pomodoro" ? "pomodoro" : d.focusOnly ? "focus" : "preview",
      phase: d.focusMode === "pomodoro" ? d.focusPhase || "focus" : "completed"
    });
  });

  document.addEventListener("hush:capped", (e) => {
    const d = e.detail || {};
    capture("preview_finished", {
      bucket: d.storageKey === "hushfield.noise_lab" ? "noise_lab" : "shared_web",
      limit_seconds: d.limit || 1800,
      place_id: d.place?.id || null
    });
  });
})();
