// Hushfield Interactive Tools: Noise Lab, Watch-Style Focus Timer (5–30m), Room Card & Embed Builder
(() => {
  const H = window.Hush;
  if (!H) return;
  const q = (s, root = document) => root.querySelector(s);
  const qa = (s, root = document) => [...root.querySelectorAll(s)];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // 3. Shareable Mix, Preset Switcher & Embed Code (/mix/ & /embed/)
  const mixPreset = q("[data-mix-preset]");
  if (mixPreset) {
    mixPreset.addEventListener("change", () => {
      if (mixPreset.value) {
        H.play(mixPreset.value);
        window.HushTrack?.("tool_used", { tool: "custom_mix_preset", place_id: mixPreset.value });
      }
    });
    const syncPreset = () => {
      const pid = H.state.place.id;
      if ([...mixPreset.options].some((o) => o.value === pid)) {
        mixPreset.value = pid;
      }
    };
    document.addEventListener("hush:change", syncPreset);
    syncPreset();
  }

  const embedArt = q("[data-embed-art]");
  const syncEmbedArt = () => {
    if (!embedArt) return;
    const artId = H.state.place.artId || H.state.place.id;
    if (artId && artId !== "custom") {
      embedArt.src = `/assets/places/${artId}-sm.webp`;
    }
  };
  if (embedArt) {
    document.addEventListener("hush:change", syncEmbedArt);
    syncEmbedArt();
  }

  const embedOut = q("[data-embed-code]");
  const syncEmbedCode = () => {
    if (!embedOut) return;
    const url = H.exportMixUrl("https://hushfield.xyz/embed/");
    embedOut.value = `<iframe src="${url}" width="100%" height="140" style="border:0;border-radius:14px;overflow:hidden" loading="lazy" allow="autoplay" title="${H.state.place.name} - Hushfield"></iframe>`;
  };
  if (embedOut) {
    document.addEventListener("hush:change", syncEmbedCode);
    syncEmbedCode();
  }

  const copyEmbedBtn = q("[data-copy-embed]");
  if (copyEmbedBtn && embedOut) {
    copyEmbedBtn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(embedOut.value);
        copyEmbedBtn.textContent = "Embed copied";
        setTimeout(() => (copyEmbedBtn.textContent = "Copy embed code"), 2000);
      } catch {}
      window.HushTrack?.("mix_shared", { place_id: H.state.place.id, method: "embed_code" });
    });
  }

  // Room Card PNG Export
  const cardBtn = q("[data-export-card]");
  if (cardBtn) {
    cardBtn.addEventListener("click", async () => {
      const s = H.state;
      const canvas = document.createElement("canvas");
      canvas.width = 1080;
      canvas.height = 1080;
      const c = canvas.getContext("2d");
      c.fillStyle = "#162026";
      c.fillRect(0, 0, 1080, 1080);

      try {
        const img = new Image();
        img.crossOrigin = "anonymous";
        img.src = `/assets/places/${s.place.artId || s.place.id}.webp`;
        await new Promise((res, rej) => { img.onload = res; img.onerror = rej; });
        c.globalAlpha = 0.45;
        c.drawImage(img, 0, 0, 1080, 1080);
        c.globalAlpha = 1;
      } catch {}

      const grad = c.createLinearGradient(0, 0, 0, 1080);
      grad.addColorStop(0, "rgba(18, 26, 31, 0.4)");
      grad.addColorStop(1, "rgba(14, 20, 24, 0.92)");
      c.fillStyle = grad;
      c.fillRect(0, 0, 1080, 1080);

      c.fillStyle = "#f2ebe0";
      c.font = "400 68px Georgia, serif";
      c.fillText(s.place.name, 80, 220);

      c.fillStyle = "#c4bcb0";
      c.font = "400 30px system-ui, sans-serif";
      c.fillText("Hushfield Room Preview", 80, 280);

      s.mix.forEach((l, idx) => {
        const y = 440 + idx * 110;
        const meta = H.getSoundMeta(l.id);
        c.fillStyle = "#f2ebe0";
        c.font = "500 32px system-ui, sans-serif";
        c.fillText(meta.name, 80, y);
        c.fillStyle = "rgba(255,255,255,0.14)";
        c.fillRect(80, y + 22, 920, 14);
        c.fillStyle = "#c96f3b";
        c.fillRect(80, y + 22, 920 * l.vol, 14);
      });

      c.fillStyle = "#9aa7ad";
      c.font = "500 28px system-ui, sans-serif";
      c.fillText("hushfield.xyz", 80, 990);

      const link = document.createElement("a");
      link.download = `hushfield-${s.place.id}.png`;
      link.href = canvas.toDataURL("image/png");
      link.click();
      window.HushTrack?.("mix_shared", { place_id: s.place.id, method: "room_card_png" });
    });
  }
})();
