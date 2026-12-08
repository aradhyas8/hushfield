// Hushfield Zero-Dependency Local SVG QR Generator & Desktop-to-Mobile Handoff
(() => {
  const FALLBACK_LINKS = Object.freeze({
    appStore: "https://apps.apple.com/app/id6802781534",
    googlePlay: "https://play.google.com/store/apps/details?id=com.inethan18.hushfield"
  });

  // GF(256) with primitive polynomial 0x11d
  const EXP = new Uint8Array(512);
  const LOG = new Uint8Array(256);
  {
    let x = 1;
    for (let i = 0; i < 255; i++) {
      EXP[i] = x;
      LOG[x] = i;
      x <<= 1;
      if (x & 0x100) x ^= 0x11d;
    }
    for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
  }

  function gfMul(a, b) {
    return a === 0 || b === 0 ? 0 : EXP[LOG[a] + LOG[b]];
  }

  function rsGenerator(degree) {
    let poly = [1];
    for (let i = 0; i < degree; i++) {
      const next = new Array(poly.length + 1).fill(0);
      const factor = EXP[i];
      for (let j = 0; j < poly.length; j++) {
        next[j] ^= poly[j];
        next[j + 1] ^= gfMul(poly[j], factor);
      }
      poly = next;
    }
    return poly;
  }

  function rsEncode(data, ecCount) {
    const gen = rsGenerator(ecCount);
    const res = new Uint8Array(data.length + ecCount);
    res.set(data);
    for (let i = 0; i < data.length; i++) {
      const coef = res[i];
      if (coef !== 0) {
        for (let j = 1; j < gen.length; j++) {
          res[i + j] ^= gfMul(gen[j], coef);
        }
      }
    }
    return res.slice(data.length);
  }

  // [version, eccLevel ('M'|'L'), totalCodewords, ecPerBlock, g1Count, g1Data, g2Count, g2Data]
  const VERSIONS = [
    [1, "M", 26, 10, 1, 16, 0, 0],
    [2, "M", 44, 16, 1, 28, 0, 0],
    [3, "M", 70, 26, 1, 44, 0, 0],
    [4, "M", 100, 18, 2, 32, 0, 0],
    [5, "M", 134, 24, 2, 43, 0, 0],
    [6, "M", 172, 16, 4, 27, 0, 0],
    [7, "M", 196, 18, 4, 31, 0, 0],
    [8, "M", 242, 22, 2, 38, 2, 39],
    [9, "M", 292, 22, 3, 36, 2, 37],
    [10, "M", 346, 26, 4, 43, 1, 44],
    [10, "L", 346, 18, 2, 68, 2, 69]
  ];

  const ALIGN_POS = {
    1: [],
    2: [6, 18],
    3: [6, 22],
    4: [6, 26],
    5: [6, 30],
    6: [6, 34],
    7: [6, 22, 38],
    8: [6, 24, 42],
    9: [6, 26, 46],
    10: [6, 28, 50]
  };

  function encodeBits(bytes, spec) {
    const [ver, , totalCw, ecPerBlock, g1Count, g1Data, g2Count, g2Data] = spec;
    const totalDataCw = g1Count * g1Data + g2Count * g2Data;
    const bits = [];
    const pushBits = (val, len) => {
      for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1);
    };

    // Byte mode (0100) + length (8 bits for V1-9, 16 bits for V10+)
    pushBits(0b0100, 4);
    pushBits(bytes.length, ver >= 10 ? 16 : 8);
    for (const b of bytes) pushBits(b, 8);

    const maxBits = totalDataCw * 8;
    const termLen = Math.min(4, maxBits - bits.length);
    pushBits(0, termLen);
    while (bits.length % 8 !== 0) bits.push(0);

    const dataCw = new Uint8Array(totalDataCw);
    for (let i = 0; i < bits.length / 8; i++) {
      let byte = 0;
      for (let b = 0; b < 8; b++) byte = (byte << 1) | bits[i * 8 + b];
      dataCw[i] = byte;
    }
    const padBytes = [0xec, 0x11];
    for (let i = bits.length / 8, p = 0; i < totalDataCw; i++, p ^= 1) {
      dataCw[i] = padBytes[p];
    }

    // Split into blocks and compute ECC
    const dataBlocks = [];
    const ecBlocks = [];
    let offset = 0;
    for (let i = 0; i < g1Count; i++) {
      const blk = dataCw.slice(offset, offset + g1Data);
      dataBlocks.push(blk);
      ecBlocks.push(rsEncode(blk, ecPerBlock));
      offset += g1Data;
    }
    for (let i = 0; i < g2Count; i++) {
      const blk = dataCw.slice(offset, offset + g2Data);
      dataBlocks.push(blk);
      ecBlocks.push(rsEncode(blk, ecPerBlock));
      offset += g2Data;
    }

    // Interleave
    const out = [];
    const maxDataLen = Math.max(g1Data, g2Data);
    for (let i = 0; i < maxDataLen; i++) {
      for (const blk of dataBlocks) if (i < blk.length) out.push(blk[i]);
    }
    for (let i = 0; i < ecPerBlock; i++) {
      for (const blk of ecBlocks) out.push(blk[i]);
    }

    const finalBits = [];
    for (const byte of out) {
      for (let b = 7; b >= 0; b--) finalBits.push((byte >>> b) & 1);
    }
    return finalBits;
  }

  function formatBch(eccLevel, mask) {
    const eccBits = eccLevel === "L" ? 0b01 : 0b00; // M = 00, L = 01
    const data = (eccBits << 3) | mask;
    let d = data << 10;
    const gen = 0x537;
    for (let i = 4; i >= 0; i--) {
      if (d & (1 << (i + 10))) d ^= gen << i;
    }
    return ((data << 10) | d) ^ 0x5412;
  }

  function versionBch(ver) {
    let d = ver << 12;
    const gen = 0x1f25;
    for (let i = 5; i >= 0; i--) {
      if (d & (1 << (i + 12))) d ^= gen << i;
    }
    return (ver << 12) | d;
  }

  function buildMatrix(text) {
    const bytes = new TextEncoder().encode(text);

    let chosen = null;
    for (const s of VERSIONS) {
      const ver = s[0];
      const capBits = (s[4] * s[5] + s[6] * s[7]) * 8;
      const headerBits = 4 + (ver >= 10 ? 16 : 8);
      if (headerBits + bytes.length * 8 <= capBits) {
        chosen = s;
        break;
      }
    }
    if (!chosen) throw new Error("QR payload exceeds supported length");

    const [ver, eccLevel] = chosen;
    const size = ver * 4 + 17;
    const grid = Array.from({ length: size }, () => new Int8Array(size).fill(-1));
    const isFunc = Array.from({ length: size }, () => new Uint8Array(size));

    const setFunc = (r, c, val) => {
      if (r >= 0 && r < size && c >= 0 && c < size) {
        grid[r][c] = val ? 1 : 0;
        isFunc[r][c] = 1;
      }
    };

    const drawFinder = (r0, c0) => {
      for (let dr = -1; dr <= 7; dr++) {
        for (let dc = -1; dc <= 7; dc++) {
          const r = r0 + dr;
          const c = c0 + dc;
          if (r < 0 || r >= size || c < 0 || c >= size) continue;
          const inOuter = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
          const onBorder = dr === 0 || dr === 6 || dc === 0 || dc === 6;
          const inInner = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
          setFunc(r, c, inOuter && (onBorder || inInner));
        }
      }
    };

    drawFinder(0, 0);
    drawFinder(0, size - 7);
    drawFinder(size - 7, 0);

    // Alignment patterns
    const pos = ALIGN_POS[ver];
    for (const r0 of pos) {
      for (const c0 of pos) {
        if (isFunc[r0][c0]) continue;
        for (let dr = -2; dr <= 2; dr++) {
          for (let dc = -2; dc <= 2; dc++) {
            const dark = Math.max(Math.abs(dr), Math.abs(dc)) !== 1;
            setFunc(r0 + dr, c0 + dc, dark);
          }
        }
      }
    }

    // Timing patterns
    for (let i = 8; i < size - 8; i++) {
      if (!isFunc[6][i]) setFunc(6, i, i % 2 === 0);
      if (!isFunc[i][6]) setFunc(i, 6, i % 2 === 0);
    }

    // Dark module & reserved format areas
    setFunc(size - 8, 8, 1);
    for (let i = 0; i < 9; i++) {
      if (!isFunc[8][i]) setFunc(8, i, 0);
      if (!isFunc[i][8]) setFunc(i, 8, 0);
    }
    for (let i = 0; i < 8; i++) {
      if (!isFunc[8][size - 1 - i]) setFunc(8, size - 1 - i, 0);
      if (i < 7 && !isFunc[size - 1 - i][8]) setFunc(size - 1 - i, 8, 0);
    }

    // Version info (V7+)
    if (ver >= 7) {
      const vBits = versionBch(ver);
      for (let i = 0; i < 18; i++) {
        const bit = (vBits >>> i) & 1;
        const a = Math.floor(i / 3);
        const b = (i % 3) + size - 11;
        setFunc(a, b, bit);
        setFunc(b, a, bit);
      }
    }

    // Place data bits in zig-zag
    const dataBits = encodeBits(bytes, chosen);
    let bitIdx = 0;
    let upward = true;
    for (let right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (let step = 0; step < size; step++) {
        const r = upward ? size - 1 - step : step;
        for (let colOff = 0; colOff < 2; colOff++) {
          const c = right - colOff;
          if (!isFunc[r][c]) {
            grid[r][c] = bitIdx < dataBits.length ? dataBits[bitIdx++] : 0;
          }
        }
      }
      upward = !upward;
    }

    // Mask evaluation
    const masks = [
      (r, c) => (r + c) % 2 === 0,
      (r) => r % 2 === 0,
      (_r, c) => c % 3 === 0,
      (r, c) => (r + c) % 3 === 0,
      (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0,
      (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0,
      (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0,
      (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0
    ];

    const applyMaskAndFormat = (maskIdx) => {
      const m = grid.map((row, r) =>
        row.map((val, c) => (isFunc[r][c] ? val : val ^ (masks[maskIdx](r, c) ? 1 : 0)))
      );
      const fmt = formatBch(eccLevel, maskIdx);
      for (let i = 0; i < 15; i++) {
        const bit = (fmt >>> i) & 1;
        if (i < 6) m[8][i] = bit;
        else if (i < 8) m[8][i + 1] = bit;
        else m[8][size - 15 + i] = bit;

        if (i < 7) m[size - 1 - i][8] = bit;
        else if (i === 7) m[8][8] = bit;
        else if (i === 8) m[7][8] = bit;
        else m[14 - i][8] = bit;
      }
      return m;
    };

    const scoreMatrix = (m) => {
      let penalty = 0;
      for (let r = 0; r < size; r++) {
        let run = 1;
        for (let c = 1; c < size; c++) {
          if (m[r][c] === m[r][c - 1]) {
            run++;
            if (run === 5) penalty += 3;
            else if (run > 5) penalty += 1;
          } else run = 1;
        }
      }
      for (let c = 0; c < size; c++) {
        let run = 1;
        for (let r = 1; r < size; r++) {
          if (m[r][c] === m[r - 1][c]) {
            run++;
            if (run === 5) penalty += 3;
            else if (run > 5) penalty += 1;
          } else run = 1;
        }
      }
      for (let r = 0; r < size - 1; r++) {
        for (let c = 0; c < size - 1; c++) {
          const sum = m[r][c] + m[r][c + 1] + m[r + 1][c] + m[r + 1][c + 1];
          if (sum === 0 || sum === 4) penalty += 3;
        }
      }
      const dark = m.reduce((acc, row) => acc + row.reduce((a, b) => a + b, 0), 0);
      const pct = Math.abs((dark * 100) / (size * size) - 50);
      penalty += Math.floor(pct / 5) * 10;
      return penalty;
    };

    let bestMask = 0;
    let bestMatrix = null;
    let bestScore = Infinity;
    for (let i = 0; i < 8; i++) {
      const m = applyMaskAndFormat(i);
      const sc = scoreMatrix(m);
      if (sc < bestScore) {
        bestScore = sc;
        bestMask = i;
        bestMatrix = m;
      }
    }
    void bestMask;
    return { size, matrix: bestMatrix };
  }

  function toSvg(text, { label = "QR code", quiet = 4, fg = "#11161a", bg = "#f7f4ed" } = {}) {
    const { size, matrix } = buildMatrix(text);
    const total = size + quiet * 2;
    let d = "";
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (matrix[r][c]) {
          d += `M${c + quiet},${r + quiet}h1v1h-1z`;
        }
      }
    }
    return `<svg viewBox="0 0 ${total} ${total}" width="100%" height="100%" role="img" aria-label="${label}" shape-rendering="crispEdges"><rect width="${total}" height="${total}" fill="${bg}"/><path d="${d}" fill="${fg}"/></svg>`;
  }

  window.HushQR = { toSvg, buildMatrix };

  if (typeof document !== "undefined") {
    const getUrl = (store, placement) =>
      window.HushBuildStoreUrl
        ? window.HushBuildStoreUrl(store, placement)
        : FALLBACK_LINKS[store] || FALLBACK_LINKS.appStore;

    document.querySelectorAll("[data-qr-handoff]").forEach((root) => {
      const codeEl = root.querySelector("[data-qr-code]");
      const buttons = [...root.querySelectorAll("[data-qr-store]")];
      const placement = root.dataset.qrPlacement || "get";
      if (!codeEl || !buttons.length) return;

      const render = (store) => {
        const label = store === "googlePlay" ? "QR code to get Hushfield on Google Play" : "QR code to download Hushfield on the App Store";
        codeEl.innerHTML = toSvg(getUrl(store, placement), { label });
        buttons.forEach((btn) => {
          const active = btn.dataset.qrStore === store;
          btn.classList.toggle("is-active", active);
          btn.setAttribute("aria-pressed", String(active));
        });
      };

      const initial = buttons.find((b) => b.classList.contains("is-active"))?.dataset.qrStore || "appStore";
      render(initial);

      buttons.forEach((btn) => {
        btn.addEventListener("click", () => {
          const store = btn.dataset.qrStore;
          if (!store || btn.classList.contains("is-active")) return;
          render(store);
          window.HushTrack?.("qr_store_switched", {
            store: store === "appStore" ? "app_store" : "google_play",
            placement
          });
        });
      });
    });
  }
})();
