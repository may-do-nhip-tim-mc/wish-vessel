(function () {
  const DEFAULT_DATA = window.WISH_VESSEL;
  const DEFAULT_ROOT = document.getElementById("wish-vessel-root");

  const esc = (v) =>
    String(v ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");

  const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, Number.isFinite(Number(n)) ? Number(n) : lo));

  // Web Audio API Synthesizer (no external .mp3 needed; plays gentle music-box / glass chimes on tap)
  let audioCtx = null;
  function getAudioCtx() {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === "suspended") {
      try { audioCtx.resume(); } catch (_) {}
    }
    return audioCtx;
  }

  function playTone(ctx, freq, startOffset, duration, type, peakGain) {
    const t0 = ctx.currentTime + startOffset;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || "sine";
    osc.frequency.setValueAtTime(freq, t0);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(peakGain || 0.12, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + duration + 0.03);
  }

  function playWishSound(kind) {
    const ctx = getAudioCtx();
    if (!ctx) return;
    if (kind === "crack") {
      // Sharp glass fracture tick + muted melancholic descending tones
      playTone(ctx, 2637.0, 0.00, 0.055, "square", 0.045);
      playTone(ctx, 1864.7, 0.03, 0.075, "triangle", 0.055);
      playTone(ctx, 392.0,  0.07, 0.26,  "triangle", 0.085);
      playTone(ctx, 311.1,  0.17, 0.36,  "sine", 0.075);
      playTone(ctx, 233.1,  0.29, 0.48,  "sine", 0.06);
      return;
    }
    if (kind === "heal") {
      // Warm luminous crystal-mending ascending arpeggio (C5 - G5 - B5 - D6 - E6 - G6 - C7)
      const notes = [523.25, 783.99, 987.77, 1174.66, 1318.51, 1567.98, 2093.0];
      notes.forEach((f, i) => {
        playTone(ctx, f, i * 0.075, 0.68, "sine", 0.08);
        playTone(ctx, f * 2, i * 0.075, 0.26, "triangle", 0.02);
      });
      return;
    }
    if (kind === "candy") {
      // Sparkling pastel glass konpeito chime (C6 - E6 - G6 - B6 - C7)
      const notes = [1046.5, 1318.5, 1568.0, 1975.5, 2093.0];
      notes.forEach((f, i) => {
        playTone(ctx, f, i * 0.065, 0.52, "sine", 0.085);
        playTone(ctx, f * 2, i * 0.065, 0.22, "triangle", 0.022);
      });
      return;
    }
    // Default "item": Warm celesta / music-box arpeggio (F5 - A5 - C6 - E6)
    const notes = [698.46, 880.0, 1046.5, 1318.51];
    notes.forEach((f, i) => {
      playTone(ctx, f, i * 0.085, 0.65, "sine", 0.09);
      playTone(ctx, f * 2, i * 0.085, 0.26, "triangle", 0.025);
    });
  }

  // 6 Vessel Tiers (0..100% of 1000 candies)
  const TIERS = [
    { min: 0,   max: 19,  name: "Tàn Tro Lạnh",        sub: "Ánh nguyện mỏng manh giữa đêm dài",      liquid1: "#8ea0c9", liquid2: "#6b7aa1", glow: "rgba(125,145,196,0.34)" },
    { min: 20,  max: 39,  name: "Đốm Lửa Mỏng",        sub: "Vài mảnh thiện ý vừa nhóm lên",          liquid1: "#d6a4c4", liquid2: "#9f87c4", glow: "rgba(199,151,196,0.40)" },
    { min: 40,  max: 59,  name: "Sương Sớm Ấm",        sub: "Hơi ấm nhân gian bắt đầu lan ra",        liquid1: "#f9b4c8", liquid2: "#d8a8e8", glow: "rgba(249,172,200,0.48)" },
    { min: 60,  max: 79,  name: "Nắng Chiều Dịu",      sub: "Nguyện lực ấm áp đang chảy đều",         liquid1: "#ff9ebb", liquid2: "#ffd98e", glow: "rgba(255,170,196,0.58)" },
    { min: 80,  max: 99,  name: "Trời Sao Rạng",       sub: "Ngàn viên kẹo nguyện ước sáng rực trong bình",   liquid1: "#ff8fb8", liquid2: "#ffe68a", glow: "rgba(255,198,138,0.68)" },
    { min: 100, max: 999, name: "Bình Tràn Nguyện Ước", sub: "Thế gian dịu lại dưới ánh sáng tròn đầy", liquid1: "#ff7aa8", liquid2: "#fff09c", glow: "rgba(255,222,130,0.80)" }
  ];

  // 5 Impact-Tier Candy Colors
  const CANDY_PALETTE = {
    ash:  { c: "#b4c0d9", hi: "#edf1fa", rim: "#7c89a6", label: "Bạc Sương" },
    mint: { c: "#93e5c4", hi: "#e6fcf3", rim: "#59a888", label: "Bạc Hà" },
    sky:  { c: "#9ed0ff", hi: "#e8f5ff", rim: "#5b93c9", label: "Lam Trời" },
    rose: { c: "#ff95b8", hi: "#ffe6ef", rim: "#c45b7e", label: "Hồng Đào" },
    gold: { c: "#ffd460", hi: "#fff9d6", rim: "#c48d2b", label: "Vàng Sao" }
  };

  const getTier = (pct) => {
    const p = Math.floor(clamp(pct, 0, 100));
    return TIERS.find((t) => p >= t.min && p <= t.max) || TIERS[0];
  };

  // Pixel floral vines
  const SVG_VINE_TR = `
  <svg class="wv-vine wv-vine-tr" viewBox="0 0 64 56" width="84" height="74" shape-rendering="crispEdges" aria-hidden="true">
    <rect x="6" y="8" width="12" height="2" fill="#89a878"/>
    <rect x="16" y="6" width="14" height="2" fill="#89a878"/>
    <rect x="28" y="8" width="14" height="2" fill="#779667"/>
    <rect x="40" y="10" width="10" height="2" fill="#779667"/>
    <rect x="48" y="12" width="4" height="12" fill="#89a878"/>
    <rect x="50" y="22" width="4" height="14" fill="#779667"/>
    <rect x="52" y="34" width="2" height="12" fill="#89a878"/>
    <rect x="10" y="4" width="4" height="4" fill="#a9c995"/>
    <rect x="12" y="2" width="4" height="2" fill="#c3deb0"/>
    <rect x="24" y="10" width="6" height="4" fill="#a9c995"/>
    <rect x="26" y="14" width="4" height="2" fill="#779667"/>
    <rect x="42" y="20" width="6" height="4" fill="#a9c995"/>
    <rect x="54" y="28" width="6" height="4" fill="#a9c995"/>
    <rect x="56" y="32" width="4" height="2" fill="#779667"/>
    <rect x="46" y="38" width="6" height="4" fill="#c3deb0"/>
    <rect x="38" y="4" width="14" height="14" fill="#b86b77"/>
    <rect x="40" y="2" width="10" height="2" fill="#b86b77"/>
    <rect x="40" y="18" width="10" height="2" fill="#b86b77"/>
    <rect x="36" y="6" width="2" height="10" fill="#b86b77"/>
    <rect x="52" y="6" width="2" height="10" fill="#b86b77"/>
    <rect x="40" y="4" width="10" height="12" fill="#ffb3c6"/>
    <rect x="38" y="6" width="14" height="8" fill="#ffb3c6"/>
    <rect x="40" y="6" width="10" height="8" fill="#ff8fab"/>
    <rect x="42" y="8" width="6" height="4" fill="#ffe0ea"/>
    <rect x="44" y="9" width="2" height="2" fill="#ff6b93"/>
    <rect x="18" y="2" width="8" height="8" fill="#ffb3c6"/>
    <rect x="20" y="0" width="4" height="2" fill="#d48496"/>
    <rect x="20" y="10" width="4" height="2" fill="#d48496"/>
    <rect x="16" y="4" width="2" height="4" fill="#d48496"/>
    <rect x="26" y="4" width="2" height="4" fill="#d48496"/>
    <rect x="20" y="4" width="4" height="4" fill="#fff1b8"/>
    <rect x="48" y="22" width="8" height="8" fill="#ffd1df"/>
    <rect x="50" y="20" width="4" height="2" fill="#d48496"/>
    <rect x="50" y="30" width="4" height="2" fill="#d48496"/>
    <rect x="50" y="24" width="4" height="4" fill="#ffe699"/>
    <rect x="50" y="44" width="6" height="6" fill="#ff9ebb"/>
    <rect x="52" y="46" width="2" height="2" fill="#fff0f5"/>
  </svg>`;

  const SVG_VINE_BL = `
  <svg class="wv-vine wv-vine-bl" viewBox="0 0 64 48" width="82" height="62" shape-rendering="crispEdges" aria-hidden="true">
    <rect x="8" y="6" width="2" height="16" fill="#89a878"/>
    <rect x="10" y="20" width="4" height="14" fill="#779667"/>
    <rect x="14" y="32" width="16" height="4" fill="#89a878"/>
    <rect x="28" y="34" width="18" height="2" fill="#779667"/>
    <rect x="44" y="32" width="12" height="2" fill="#89a878"/>
    <rect x="2" y="14" width="6" height="4" fill="#a9c995"/>
    <rect x="14" y="22" width="6" height="4" fill="#c3deb0"/>
    <rect x="24" y="26" width="6" height="4" fill="#a9c995"/>
    <rect x="36" y="36" width="6" height="4" fill="#a9c995"/>
    <rect x="48" y="28" width="6" height="4" fill="#c3deb0"/>
    <rect x="8" y="26" width="12" height="12" fill="#b86b77"/>
    <rect x="10" y="24" width="8" height="2" fill="#b86b77"/>
    <rect x="10" y="38" width="8" height="2" fill="#b86b77"/>
    <rect x="6" y="28" width="2" height="8" fill="#b86b77"/>
    <rect x="20" y="28" width="2" height="8" fill="#b86b77"/>
    <rect x="10" y="26" width="8" height="12" fill="#ffc2d4"/>
    <rect x="8" y="28" width="12" height="8" fill="#ffc2d4"/>
    <rect x="12" y="30" width="4" height="4" fill="#fff0a6"/>
    <rect x="30" y="30" width="8" height="8" fill="#ffffff"/>
    <rect x="32" y="28" width="4" height="2" fill="#d8a2b2"/>
    <rect x="32" y="38" width="4" height="2" fill="#d8a2b2"/>
    <rect x="28" y="32" width="2" height="4" fill="#d8a2b2"/>
    <rect x="38" y="32" width="2" height="4" fill="#d8a2b2"/>
    <rect x="32" y="32" width="4" height="4" fill="#ffd97d"/>
    <rect x="4" y="4" width="6" height="6" fill="#c4ddff"/>
    <rect x="6" y="6" width="2" height="2" fill="#fff3b0"/>
  </svg>`;

  const SVG_PIXEL_ENVELOPE = `
  <svg class="wv-env-ico" viewBox="0 0 24 20" width="28" height="24" shape-rendering="crispEdges" aria-hidden="true">
    <rect x="2" y="5" width="20" height="13" fill="#fffdf9"/>
    <rect x="4" y="3" width="16" height="4" fill="#ffc4d6"/>
    <rect x="7" y="1" width="10" height="3" fill="#ffc4d6"/>
    <rect x="5" y="4" width="14" height="7" fill="#ffffff"/>
    <rect x="7" y="6" width="8" height="1" fill="#e8b8c6"/>
    <rect x="7" y="8" width="6" height="1" fill="#e8b8c6"/>
    <rect x="1" y="5" width="1" height="13" fill="#8b5a4c"/>
    <rect x="22" y="5" width="1" height="13" fill="#8b5a4c"/>
    <rect x="2" y="18" width="20" height="1" fill="#8b5a4c"/>
    <rect x="2" y="5" width="2" height="1" fill="#8b5a4c"/>
    <rect x="20" y="5" width="2" height="1" fill="#8b5a4c"/>
    <rect x="4" y="3" width="1" height="2" fill="#8b5a4c"/>
    <rect x="19" y="3" width="1" height="2" fill="#8b5a4c"/>
    <rect x="6" y="1" width="12" height="1" fill="#8b5a4c"/>
    <rect x="5" y="2" width="1" height="1" fill="#8b5a4c"/>
    <rect x="18" y="2" width="1" height="1" fill="#8b5a4c"/>
    <rect x="3" y="7" width="2" height="1" fill="#c98b7c"/>
    <rect x="5" y="8" width="2" height="1" fill="#c98b7c"/>
    <rect x="7" y="9" width="2" height="1" fill="#c98b7c"/>
    <rect x="9" y="10" width="6" height="1" fill="#c98b7c"/>
    <rect x="15" y="9" width="2" height="1" fill="#c98b7c"/>
    <rect x="17" y="8" width="2" height="1" fill="#c98b7c"/>
    <rect x="19" y="7" width="2" height="1" fill="#c98b7c"/>
    <rect x="11" y="10" width="2" height="2" fill="#ff759f"/>
  </svg>`;

  const SVG_PIXEL_ENVELOPE_SCORCHED = `
  <svg class="wv-env-ico" viewBox="0 0 24 20" width="28" height="24" shape-rendering="crispEdges" aria-hidden="true">
    <rect x="2" y="5" width="20" height="13" fill="#f2ebe7"/>
    <rect x="4" y="3" width="16" height="4" fill="#6b5c6e"/>
    <rect x="7" y="1" width="10" height="3" fill="#524557"/>
    <rect x="5" y="4" width="14" height="7" fill="#faf4f0"/>
    <rect x="7" y="6" width="8" height="1" fill="#8f7e8a"/>
    <rect x="7" y="8" width="6" height="1" fill="#8f7e8a"/>
    <!-- Charred dark border & singed corner bites -->
    <rect x="1" y="5" width="1" height="13" fill="#2d2430"/>
    <rect x="22" y="5" width="1" height="13" fill="#2d2430"/>
    <rect x="2" y="18" width="20" height="1" fill="#2d2430"/>
    <rect x="2" y="5" width="2" height="1" fill="#2d2430"/>
    <rect x="20" y="5" width="2" height="1" fill="#2d2430"/>
    <rect x="4" y="3" width="1" height="2" fill="#2d2430"/>
    <rect x="19" y="3" width="1" height="2" fill="#2d2430"/>
    <rect x="6" y="1" width="12" height="1" fill="#2d2430"/>
    <rect x="2" y="15" width="3" height="3" fill="#3c3040"/>
    <rect x="19" y="5" width="3" height="3" fill="#3c3040"/>
    <rect x="20" y="7" width="1" height="1" class="wv-ember" fill="#e86f4c"/>
    <rect x="3" y="16" width="1" height="1" class="wv-ember" fill="#f08c55"/>
    <rect x="3" y="7" width="2" height="1" fill="#5e4d5c"/>
    <rect x="5" y="8" width="2" height="1" fill="#5e4d5c"/>
    <rect x="7" y="9" width="2" height="1" fill="#5e4d5c"/>
    <rect x="9" y="10" width="6" height="1" fill="#5e4d5c"/>
    <rect x="15" y="9" width="2" height="1" fill="#5e4d5c"/>
    <rect x="17" y="8" width="2" height="1" fill="#5e4d5c"/>
    <rect x="19" y="7" width="2" height="1" fill="#5e4d5c"/>
    <rect x="11" y="10" width="2" height="2" fill="#9e2a3b"/>
  </svg>`;

  const SVG_SCORCH_CORNER = `
  <svg class="wv-scorch-corner" viewBox="0 0 28 24" width="34" height="29" shape-rendering="crispEdges" aria-hidden="true">
    <rect x="18" y="0" width="10" height="4" fill="#2d2430"/>
    <rect x="22" y="4" width="6" height="6" fill="#2d2430"/>
    <rect x="24" y="10" width="4" height="6" fill="#3c3040"/>
    <rect x="14" y="0" width="4" height="2" fill="#4f4054"/>
    <rect x="16" y="2" width="4" height="3" fill="#4f4054"/>
    <rect x="20" y="5" width="3" height="4" fill="#5e4c63"/>
    <rect x="22" y="10" width="2" height="4" fill="#6b5870"/>
    <rect x="24" y="16" width="2" height="4" fill="#7d6982"/>
    <rect x="18" y="2" width="2" height="2" class="wv-ember" fill="#e86f4c"/>
    <rect x="23" y="9" width="2" height="2" class="wv-ember" fill="#f5a25d"/>
    <rect x="25" y="15" width="1" height="2" class="wv-ember" fill="#d9534f"/>
  </svg>`;

  // ============================================================================
  // 18 HANDCRAFTED PIXEL-ART SPRITES (32x32 grid, zoomed cleanly for Item/Candy!)
  // ============================================================================
  function renderCandySprite(tierKey, cracked) {
    const pal = CANDY_PALETTE[tierKey] || CANDY_PALETTE.rose;
    const body = cracked ? "#8e84a3" : pal.c;
    const hi = cracked ? "#d5cfe3" : pal.hi;
    const rim = cracked ? "#4b415e" : pal.rim;
    const crackLine = cracked
      ? `<rect x="16" y="9" width="2" height="4" fill="#3a304c"/>
         <rect x="14" y="13" width="2" height="4" fill="#3a304c"/>
         <rect x="16" y="17" width="2" height="5" fill="#3a304c"/>`
      : `<rect x="13" y="11" width="4" height="3" fill="${hi}"/>
         <rect x="12" y="13" width="2" height="3" fill="#ffffff"/>
         <rect x="22" y="6" width="2" height="2" fill="#ffd97d"/>
         <rect x="6" y="22" width="2" height="2" fill="#ffb3c6"/>`;
    return `
      <!-- Soft shadow -->
      <rect x="9" y="27" width="14" height="2" fill="#f0cdd8"/>
      <!-- Konpeito spiky star outline -->
      <rect x="14" y="3" width="4" height="2" fill="${rim}"/>
      <rect x="12" y="5" width="2" height="3" fill="${rim}"/>
      <rect x="18" y="5" width="2" height="3" fill="${rim}"/>
      <rect x="7" y="8" width="5" height="2" fill="${rim}"/>
      <rect x="20" y="8" width="5" height="2" fill="${rim}"/>
      <rect x="5" y="10" width="2" height="4" fill="${rim}"/>
      <rect x="25" y="10" width="2" height="4" fill="${rim}"/>
      <rect x="3" y="14" width="2" height="4" fill="${rim}"/>
      <rect x="27" y="14" width="2" height="4" fill="${rim}"/>
      <rect x="5" y="18" width="2" height="4" fill="${rim}"/>
      <rect x="25" y="18" width="2" height="4" fill="${rim}"/>
      <rect x="7" y="22" width="5" height="2" fill="${rim}"/>
      <rect x="20" y="22" width="5" height="2" fill="${rim}"/>
      <rect x="12" y="24" width="2" height="2" fill="${rim}"/>
      <rect x="18" y="24" width="2" height="2" fill="${rim}"/>
      <rect x="14" y="25" width="4" height="2" fill="${rim}"/>
      <!-- Konpeito fill -->
      <rect x="14" y="5" width="4" height="20" fill="${body}"/>
      <rect x="12" y="8" width="8" height="16" fill="${body}"/>
      <rect x="7" y="10" width="18" height="12" fill="${body}"/>
      <rect x="5" y="14" width="22" height="4" fill="${body}"/>
      <!-- Cute glossy facets -->
      <rect x="14" y="7" width="4" height="2" fill="${hi}"/>
      <rect x="9" y="12" width="3" height="2" fill="${hi}"/>
      <rect x="19" y="19" width="3" height="2" fill="${rim}" fill-opacity="0.28"/>
      ${crackLine}`;
  }

  const PIXEL_ITEMS = {
    candy_ash:   () => renderCandySprite("ash", false),
    candy_mint:  () => renderCandySprite("mint", false),
    candy_sky:   () => renderCandySprite("sky", false),
    candy_rose:  () => renderCandySprite("rose", false),
    candy_gold:  () => renderCandySprite("gold", false),
    candy_crack: () => renderCandySprite("ash", true),

    cassette: () => `
      <rect x="5" y="25" width="22" height="2" fill="#f0cdd8"/>
      <rect x="4" y="8" width="24" height="16" fill="#6e453b"/>
      <rect x="5" y="9" width="22" height="14" fill="#4b4757"/>
      <rect x="7" y="10" width="18" height="6" fill="#fff6eb"/>
      <rect x="7" y="10" width="18" height="2" fill="#ff9ebb"/>
      <rect x="9" y="13" width="14" height="1" fill="#cfa2b0"/>
      <rect x="8" y="17" width="16" height="4" fill="#2e2a38"/>
      <rect x="10" y="18" width="2" height="2" fill="#fff6eb"/>
      <rect x="20" y="18" width="2" height="2" fill="#fff6eb"/>
      <rect x="13" y="18" width="6" height="2" fill="#7d728f"/>
      <rect x="9" y="22" width="14" height="1" fill="#7d728f"/>`,

    spool: () => `
      <rect x="9" y="26" width="14" height="2" fill="#f0cdd8"/>
      <rect x="8" y="6" width="16" height="4" fill="#8b5a4c"/>
      <rect x="9" y="7" width="14" height="2" fill="#d9a679"/>
      <rect x="8" y="22" width="16" height="4" fill="#8b5a4c"/>
      <rect x="9" y="23" width="14" height="2" fill="#d9a679"/>
      <rect x="10" y="10" width="12" height="12" fill="#c93e5d"/>
      <rect x="11" y="10" width="10" height="12" fill="#f25f7c"/>
      <rect x="12" y="11" width="3" height="10" fill="#ff94aa"/>
      <rect x="10" y="13" width="12" height="1" fill="#b83250"/>
      <rect x="10" y="16" width="12" height="1" fill="#b83250"/>
      <rect x="10" y="19" width="12" height="1" fill="#b83250"/>
      <rect x="22" y="18" width="3" height="2" fill="#f25f7c"/>
      <rect x="24" y="20" width="2" height="4" fill="#f25f7c"/>
      <rect x="22" y="24" width="3" height="1" fill="#f25f7c"/>`,

    camera: () => `
      <rect x="6" y="25" width="20" height="2" fill="#f0cdd8"/>
      <rect x="11" y="7" width="10" height="3" fill="#6e5a65"/>
      <rect x="12" y="8" width="8" height="2" fill="#d9d2dc"/>
      <rect x="5" y="10" width="22" height="14" fill="#6e5a65"/>
      <rect x="6" y="11" width="20" height="4" fill="#e6e1ea"/>
      <rect x="6" y="15" width="20" height="8" fill="#524a59"/>
      <rect x="7" y="12" width="3" height="2" fill="#ff8fab"/>
      <rect x="12" y="13" width="8" height="8" fill="#d9d2dc"/>
      <rect x="13" y="14" width="6" height="6" fill="#2f3545"/>
      <rect x="14" y="15" width="2" height="2" fill="#9ed0ff"/>
      <rect x="17" y="18" width="1" height="1" fill="#ffffff"/>`,

    teacup: () => `
      <rect x="8" y="26" width="16" height="2" fill="#f0cdd8"/>
      <rect x="12" y="5" width="2" height="3" fill="#f4b8c8"/>
      <rect x="17" y="4" width="2" height="4" fill="#f4b8c8"/>
      <rect x="7" y="11" width="16" height="12" fill="#8b5a4c"/>
      <rect x="8" y="12" width="14" height="10" fill="#fffdf9"/>
      <rect x="9" y="12" width="12" height="2" fill="#e2a86f"/>
      <rect x="10" y="16" width="10" height="2" fill="#ffc2d4"/>
      <rect x="14" y="16" width="2" height="2" fill="#ff759f"/>
      <rect x="23" y="13" width="3" height="7" fill="#8b5a4c"/>
      <rect x="23" y="14" width="2" height="5" fill="#fffdf9"/>
      <rect x="5" y="23" width="20" height="2" fill="#8b5a4c"/>
      <rect x="7" y="22" width="16" height="2" fill="#ffe6ef"/>`,

    umbrella: () => `
      <rect x="10" y="26" width="12" height="2" fill="#f0cdd8"/>
      <rect x="15" y="5" width="2" height="20" fill="#8b5a4c"/>
      <rect x="15" y="24" width="5" height="2" fill="#8b5a4c"/>
      <rect x="19" y="22" width="2" height="3" fill="#8b5a4c"/>
      <rect x="12" y="7" width="8" height="2" fill="#7aa6d6"/>
      <rect x="8" y="9" width="16" height="3" fill="#9ed0ff"/>
      <rect x="5" y="12" width="22" height="4" fill="#7aa6d6"/>
      <rect x="6" y="11" width="20" height="3" fill="#9ed0ff"/>
      <rect x="10" y="10" width="4" height="4" fill="#d9eeff"/>
      <rect x="5" y="15" width="22" height="1" fill="#5b7ea6"/>`,

    letter: () => `
      <rect x="5" y="25" width="22" height="2" fill="#f0cdd8"/>
      <rect x="4" y="9" width="24" height="15" fill="#8b5a4c"/>
      <rect x="5" y="10" width="22" height="13" fill="#fffdf8"/>
      <rect x="7" y="7" width="18" height="4" fill="#ffc4d6"/>
      <rect x="10" y="5" width="12" height="3" fill="#ffc4d6"/>
      <rect x="6" y="11" width="2" height="2" fill="#c98b7c"/>
      <rect x="8" y="13" width="2" height="2" fill="#c98b7c"/>
      <rect x="10" y="15" width="2" height="2" fill="#c98b7c"/>
      <rect x="12" y="17" width="8" height="1" fill="#c98b7c"/>
      <rect x="20" y="15" width="2" height="2" fill="#c98b7c"/>
      <rect x="22" y="13" width="2" height="2" fill="#c98b7c"/>
      <rect x="24" y="11" width="2" height="2" fill="#c98b7c"/>
      <rect x="14" y="15" width="4" height="4" fill="#ff759f"/>
      <rect x="15" y="16" width="2" height="2" fill="#ffe0ea"/>`,

    coin: () => `
      <rect x="9" y="26" width="14" height="2" fill="#f0cdd8"/>
      <rect x="10" y="6" width="12" height="20" fill="#8b6232"/>
      <rect x="8" y="8" width="16" height="16" fill="#8b6232"/>
      <rect x="10" y="8" width="12" height="16" fill="#ffd166"/>
      <rect x="9" y="10" width="14" height="12" fill="#ffd166"/>
      <rect x="11" y="10" width="10" height="12" fill="#ffe599"/>
      <rect x="15" y="12" width="2" height="8" fill="#d99b38"/>
      <rect x="12" y="15" width="8" height="2" fill="#d99b38"/>
      <rect x="11" y="9" width="3" height="2" fill="#ffffff"/>`,

    key: () => `
      <rect x="7" y="25" width="18" height="2" fill="#f0cdd8"/>
      <rect x="6" y="10" width="10" height="10" fill="#8b6232"/>
      <rect x="7" y="11" width="8" height="8" fill="#ffd166"/>
      <rect x="9" y="13" width="4" height="4" fill="#fffdf9"/>
      <rect x="16" y="13" width="11" height="4" fill="#8b6232"/>
      <rect x="16" y="14" width="10" height="2" fill="#ffd166"/>
      <rect x="21" y="17" width="2" height="4" fill="#8b6232"/>
      <rect x="24" y="17" width="2" height="3" fill="#8b6232"/>`,

    flower: () => `
      <rect x="10" y="26" width="12" height="2" fill="#f0cdd8"/>
      <rect x="15" y="14" width="2" height="12" fill="#779667"/>
      <rect x="11" y="19" width="4" height="3" fill="#a9c995"/>
      <rect x="17" y="17" width="4" height="3" fill="#a9c995"/>
      <rect x="12" y="5" width="8" height="12" fill="#b86b77"/>
      <rect x="9" y="8" width="14" height="6" fill="#b86b77"/>
      <rect x="13" y="6" width="6" height="10" fill="#ffb3c6"/>
      <rect x="10" y="9" width="12" height="4" fill="#ffb3c6"/>
      <rect x="14" y="9" width="4" height="4" fill="#ffe68a"/>`,

    bread: () => `
      <rect x="6" y="25" width="20" height="2" fill="#f0cdd8"/>
      <rect x="6" y="12" width="20" height="11" fill="#8b5a4c"/>
      <rect x="8" y="10" width="16" height="12" fill="#e6a96b"/>
      <rect x="7" y="13" width="18" height="9" fill="#e6a96b"/>
      <rect x="9" y="11" width="14" height="4" fill="#f7c88d"/>
      <rect x="10" y="13" width="2" height="4" fill="#b5743c"/>
      <rect x="15" y="12" width="2" height="5" fill="#b5743c"/>
      <rect x="20" y="13" width="2" height="4" fill="#b5743c"/>
      <rect x="12" y="6" width="2" height="3" fill="#f4b8c8"/>
      <rect x="18" y="5" width="2" height="4" fill="#f4b8c8"/>`,

    musicbox: () => `
      <rect x="6" y="26" width="20" height="2" fill="#f0cdd8"/>
      <rect x="6" y="12" width="18" height="12" fill="#8b5a4c"/>
      <rect x="7" y="13" width="16" height="10" fill="#d99b72"/>
      <rect x="8" y="14" width="14" height="3" fill="#f2c49b"/>
      <rect x="13" y="18" width="4" height="3" fill="#ffd166"/>
      <rect x="24" y="16" width="3" height="2" fill="#8b5a4c"/>
      <rect x="26" y="14" width="2" height="6" fill="#ffd166"/>
      <rect x="12" y="6" width="2" height="5" fill="#ff759f"/>
      <rect x="14" y="6" width="4" height="2" fill="#ff759f"/>
      <rect x="10" y="10" width="3" height="2" fill="#ff759f"/>`,

    star: () => `
      <rect x="9" y="26" width="14" height="2" fill="#f0cdd8"/>
      <rect x="14" y="5" width="4" height="20" fill="#c48d2b"/>
      <rect x="6" y="12" width="20" height="6" fill="#c48d2b"/>
      <rect x="10" y="9" width="12" height="12" fill="#ffd460"/>
      <rect x="15" y="6" width="2" height="18" fill="#ffd460"/>
      <rect x="7" y="13" width="18" height="4" fill="#ffd460"/>
      <rect x="13" y="11" width="6" height="6" fill="#fff6c7"/>
      <rect x="12" y="10" width="2" height="2" fill="#ffffff"/>`
  };

  // Distribute visible jar candy slots proportionally to candyMix ({ash, mint, sky, rose, gold})
  function buildColorSequence(totalSlots, mix) {
    if (totalSlots <= 0) return [];
    const keys = ["ash", "mint", "sky", "rose", "gold"];
    if (mix && typeof mix === "object") {
      const weights = keys.map((k) => Math.max(0, Number(mix[k]) || 0));
      const sum = weights.reduce((a, b) => a + b, 0);
      if (sum > 0) {
        const counts = weights.map((w) => Math.floor((w / sum) * totalSlots));
        let assigned = counts.reduce((a, b) => a + b, 0);
        const order = keys
          .map((k, i) => ({ i, rem: (weights[i] / sum) * totalSlots - counts[i], w: weights[i] }))
          .sort((a, b) => b.rem - a.rem || b.w - a.w);
        for (let k = 0; assigned < totalSlots && k < order.length; k++) {
          if (order[k].w > 0) { counts[order[k].i]++; assigned++; }
        }
        const seq = [];
        const layers = keys.map((k, i) => ({ k, n: counts[i] }));
        let safety = 0;
        while (seq.length < totalSlots && safety < 200) {
          safety++;
          for (const L of layers) {
            if (L.n > 0 && seq.length < totalSlots) { seq.push(L.k); L.n--; }
          }
        }
        return seq;
      }
    }
    const fallback = ["ash", "mint", "sky", "rose", "mint", "sky", "rose", "gold"];
    return Array.from({ length: totalSlots }, (_, i) => fallback[i % fallback.length]);
  }

  function renderVesselSVG(pct, mix, darkCracks, gradId, fx) {
    const tier = getTier(pct);
    const fillH = Math.round((clamp(pct, 0, 100) / 100) * 46);
    const fillY = 84 - fillH;
    const CANDY_POS = [
      { x: 23, y: 79 }, { x: 32, y: 80 }, { x: 42, y: 79 }, { x: 51, y: 80 }, { x: 58, y: 78 },
      { x: 27, y: 74 }, { x: 37, y: 74 }, { x: 47, y: 74 }, { x: 55, y: 73 },
      { x: 22, y: 70 }, { x: 32, y: 69 }, { x: 42, y: 69 }, { x: 52, y: 68 }, { x: 58, y: 66 },
      { x: 27, y: 64 }, { x: 37, y: 63 }, { x: 47, y: 63 }, { x: 55, y: 61 },
      { x: 23, y: 58 }, { x: 33, y: 57 }, { x: 43, y: 57 }, { x: 53, y: 55 },
      { x: 28, y: 51 }, { x: 39, y: 50 }, { x: 49, y: 50 },
      { x: 25, y: 44 }, { x: 37, y: 43 }, { x: 49, y: 43 }
    ];
    const visibleCount = pct <= 0 ? 0 : Math.max(1, Math.round((clamp(pct, 0, 100) / 100) * CANDY_POS.length));
    const colorSeq = buildColorSequence(visibleCount, mix);

    const candyMarkup = CANDY_POS.slice(0, visibleCount)
      .map((pos, idx) => {
        const key = colorSeq[idx] || "mint";
        const pal = CANDY_PALETTE[key] || CANDY_PALETTE.mint;
        const extraGlint = key === "gold" ? `<rect x="${pos.x + 2}" y="${pos.y - 3}" width="1" height="1" fill="#ffffff"/>` : "";
        return `
      <rect x="${pos.x}" y="${pos.y - 2}" width="2" height="6" fill="${pal.c}"/>
      <rect x="${pos.x - 2}" y="${pos.y}" width="6" height="2" fill="${pal.c}"/>
      <rect x="${pos.x - 1}" y="${pos.y - 1}" width="4" height="4" fill="${pal.c}"/>
      <rect x="${pos.x}" y="${pos.y - 1}" width="2" height="2" fill="${pal.hi}"/>
      ${extraGlint}`;
      })
      .join("");

    const sparkles = (pct >= 20 && fx !== "crack") ? `
      <g class="wv-twinkle">
        <rect x="8" y="34" width="2" height="6" fill="#ffd97d"/>
        <rect x="6" y="36" width="6" height="2" fill="#ffd97d"/>
        <rect x="70" y="26" width="2" height="6" fill="#ff9ebb"/>
        <rect x="68" y="28" width="6" height="2" fill="#ff9ebb"/>
        <rect x="72" y="64" width="2" height="4" fill="#ffd97d"/>
        <rect x="71" y="65" width="4" height="2" fill="#ffd97d"/>
        <rect x="10" y="70" width="2" height="4" fill="#9ed0ff"/>
        <rect x="9" y="71" width="4" height="2" fill="#9ed0ff"/>
      </g>` : "";

    // Pixel crack & fracture effects (for fx:"crack", fx:"heal", or persistent hairline crack)
    let fxOverlay = "";
    if (fx === "crack") {
      fxOverlay = `
      <!-- Cold dim pulse across belly -->
      <rect class="wv-crack-flash" x="15" y="34" width="52" height="52" fill="#5e4c78" fill-opacity="0"/>
      <!-- Stepped jagged pixel fracture spreading across glass -->
      <g class="wv-crack-seg wv-cs1">
        <rect x="63" y="37" width="2" height="3" fill="#4f3e66"/>
        <rect x="61" y="40" width="2" height="4" fill="#4f3e66"/>
        <rect x="63" y="40" width="1" height="3" fill="#e5dcf2"/>
      </g>
      <g class="wv-crack-seg wv-cs2">
        <rect x="59" y="44" width="2" height="4" fill="#4f3e66"/>
        <rect x="57" y="48" width="2" height="4" fill="#4f3e66"/>
        <rect x="61" y="44" width="1" height="4" fill="#e5dcf2"/>
        <!-- Fork branch right -->
        <rect x="61" y="48" width="2" height="2" fill="#6b5b7b"/>
        <rect x="63" y="50" width="2" height="3" fill="#6b5b7b"/>
      </g>
      <g class="wv-crack-seg wv-cs3">
        <rect x="55" y="52" width="2" height="4" fill="#4f3e66"/>
        <rect x="53" y="56" width="2" height="4" fill="#4f3e66"/>
        <rect x="57" y="52" width="1" height="4" fill="#e5dcf2"/>
      </g>
      <g class="wv-crack-seg wv-cs4">
        <rect x="51" y="60" width="2" height="3" fill="#5f4e78"/>
        <rect x="49" y="63" width="2" height="4" fill="#5f4e78"/>
        <rect x="53" y="60" width="1" height="3" fill="#e5dcf2"/>
      </g>
      <!-- Tiny detached pixel glass glints & ash dust drifting down -->
      <rect class="wv-shard wv-sh1" x="62" y="42" width="2" height="2" fill="#ffffff"/>
      <rect class="wv-shard wv-sh2" x="58" y="49" width="2" height="2" fill="#d8cee8"/>
      <rect class="wv-shard wv-sh3" x="54" y="55" width="2" height="2" fill="#9c8cb8"/>
      <rect class="wv-shard wv-sh4" x="69" y="46" width="2" height="2" fill="#c7b8de"/>`;
    } else if (fx === "heal") {
      fxOverlay = `
      <!-- Rising luminous mending sheen inside glass belly -->
      <clipPath id="${gradId}_clip">
        <rect x="16" y="34" width="50" height="52"/>
      </clipPath>
      <g clip-path="url(#${gradId}_clip)">
        <rect class="wv-heal-wave" x="16" y="84" width="50" height="10" fill="#fff6c7" fill-opacity="0.72"/>
        <rect class="wv-heal-wave wv-hw2" x="16" y="86" width="50" height="5" fill="#ffb8cf" fill-opacity="0.55"/>
      </g>
      <!-- Old hairline crack turning warm gold (kintsugi light) and stitching closed bottom-up -->
      <g class="wv-mend-seg wv-ms1">
        <rect x="51" y="60" width="2" height="3" fill="#ffd460"/>
        <rect x="49" y="63" width="2" height="4" fill="#fff6c7"/>
      </g>
      <g class="wv-mend-seg wv-ms2">
        <rect x="55" y="52" width="2" height="4" fill="#ffd460"/>
        <rect x="53" y="56" width="2" height="4" fill="#fff6c7"/>
      </g>
      <g class="wv-mend-seg wv-ms3">
        <rect x="59" y="44" width="2" height="4" fill="#ffd460"/>
        <rect x="57" y="48" width="2" height="4" fill="#fff6c7"/>
        <rect x="61" y="48" width="2" height="2" fill="#ffe699"/>
      </g>
      <g class="wv-mend-seg wv-ms4">
        <rect x="63" y="37" width="2" height="3" fill="#ffd460"/>
        <rect x="61" y="40" width="2" height="4" fill="#fff6c7"/>
      </g>
      <!-- Ascending golden & pastel healing pixel sparkles -->
      <g class="wv-hspark wv-hs1">
        <rect x="26" y="66" width="2" height="6" fill="#fff6c7"/>
        <rect x="24" y="68" width="6" height="2" fill="#fff6c7"/>
      </g>
      <g class="wv-hspark wv-hs2">
        <rect x="56" y="54" width="2" height="6" fill="#ffd460"/>
        <rect x="54" y="56" width="6" height="2" fill="#ffd460"/>
      </g>
      <g class="wv-hspark wv-hs3">
        <rect x="40" y="60" width="2" height="4" fill="#ff9ebb"/>
        <rect x="39" y="61" width="4" height="2" fill="#ff9ebb"/>
      </g>
      <g class="wv-hspark wv-hs4">
        <rect x="70" y="48" width="2" height="6" fill="#ffd97d"/>
        <rect x="68" y="50" width="6" height="2" fill="#ffd97d"/>
      </g>
      <g class="wv-hspark wv-hs5">
        <rect x="10" y="56" width="2" height="4" fill="#a8e6cf"/>
        <rect x="9" y="57" width="4" height="2" fill="#a8e6cf"/>
      </g>`;
    } else if (darkCracks) {
      fxOverlay = `
      <rect x="61" y="40" width="2" height="4" fill="#6b5b7b"/>
      <rect x="59" y="44" width="2" height="4" fill="#6b5b7b"/>
      <rect x="57" y="48" width="2" height="4" fill="#6b5b7b"/>
      <rect x="55" y="52" width="2" height="3" fill="#7c6c8e"/>`;
    }

    const svgFxClass = fx === "crack" ? " wv-jar-fx-crack" : fx === "heal" ? " wv-jar-fx-heal" : "";

    return `
    <svg class="wv-jar-svg${svgFxClass}" viewBox="0 0 82 98" width="164" height="196" shape-rendering="crispEdges" aria-label="Bình Nguyện Lực">
      <defs>
        <linearGradient id="${gradId}" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${tier.liquid1}" stop-opacity="0.58"/>
          <stop offset="100%" stop-color="${tier.liquid2}" stop-opacity="0.80"/>
        </linearGradient>
      </defs>
      ${sparkles}
      <rect x="18" y="90" width="46" height="4" fill="#f3d6e0"/>
      <rect x="22" y="92" width="38" height="2" fill="#e6c0ce"/>
      <rect x="29" y="6" width="24" height="10" fill="#c99364"/>
      <rect x="31" y="4" width="20" height="2" fill="#ddb084"/>
      <rect x="31" y="8" width="4" height="2" fill="#a87449"/>
      <rect x="43" y="10" width="4" height="2" fill="#a87449"/>
      <rect x="37" y="12" width="2" height="2" fill="#e8c39e"/>
      <rect x="27" y="6" width="2" height="10" fill="#6e453b"/>
      <rect x="53" y="6" width="2" height="10" fill="#6e453b"/>
      <rect x="29" y="4" width="24" height="2" fill="#6e453b"/>
      <rect x="23" y="16" width="36" height="4" fill="#e4f2f7"/>
      <rect x="21" y="16" width="2" height="4" fill="#6e5a65"/>
      <rect x="59" y="16" width="2" height="4" fill="#6e5a65"/>
      <rect x="23" y="14" width="36" height="2" fill="#6e5a65"/>
      <rect x="25" y="20" width="32" height="8" fill="#f2f9fc"/>
      <rect x="25" y="20" width="2" height="8" fill="#6e5a65"/>
      <rect x="55" y="20" width="2" height="8" fill="#6e5a65"/>
      <rect x="17" y="28" width="48" height="6" fill="#f4fafd"/>
      <rect x="15" y="34" width="52" height="52" fill="#f7fcff"/>
      <rect x="17" y="86" width="48" height="4" fill="#e4f2f7"/>
      ${fillH > 0 ? `<rect x="17" y="${fillY}" width="48" height="${fillH}" fill="url(#${gradId})"/><rect x="17" y="${fillY}" width="48" height="2" fill="#ffffff" fill-opacity="0.58"/>` : ""}
      ${candyMarkup}
      <rect x="19" y="36" width="3" height="34" fill="#ffffff" fill-opacity="0.72"/>
      <rect x="19" y="74" width="3" height="6" fill="#ffffff" fill-opacity="0.65"/>
      <rect x="60" y="38" width="2" height="24" fill="#d8ecf5" fill-opacity="0.7"/>
      ${fxOverlay}
      <rect x="17" y="26" width="8" height="2" fill="#6e5a65"/>
      <rect x="57" y="26" width="8" height="2" fill="#6e5a65"/>
      <rect x="15" y="28" width="2" height="6" fill="#6e5a65"/>
      <rect x="65" y="28" width="2" height="6" fill="#6e5a65"/>
      <rect x="13" y="34" width="2" height="50" fill="#6e5a65"/>
      <rect x="67" y="34" width="2" height="50" fill="#6e5a65"/>
      <rect x="15" y="84" width="2" height="4" fill="#6e5a65"/>
      <rect x="65" y="84" width="2" height="4" fill="#6e5a65"/>
      <rect x="17" y="88" width="48" height="2" fill="#6e5a65"/>
      <rect x="25" y="22" width="32" height="3" fill="#b87c56"/>
      <rect x="25" y="24" width="32" height="1" fill="#7c4e36"/>
      <rect x="51" y="20" width="6" height="3" fill="#d99b72"/>
      <rect x="53" y="25" width="4" height="5" fill="#b87c56"/>
      <rect x="49" y="25" width="3" height="7" fill="#b87c56"/>
      <rect x="53" y="30" width="2" height="4" fill="#8b5a4c"/>
      <rect x="52" y="34" width="4" height="6" fill="#ffd166"/>
      <rect x="50" y="36" width="8" height="2" fill="#ffd166"/>
      <rect x="53" y="35" width="2" height="4" fill="#fff6c7"/>
    </svg>`;
  }

  function renderCandyLegend(mix) {
    const keys = ["ash", "mint", "sky", "rose", "gold"];
    const active = keys.filter((k) => !mix || (Number(mix[k]) || 0) > 0);
    const list = active.length ? active : keys;
    return `
      <div class="wv-legend">
        ${list
          .map((k) => {
            const p = CANDY_PALETTE[k];
            const cnt = mix && Number.isFinite(Number(mix[k])) ? ` ×${Number(mix[k])}` : "";
            return `<span class="wv-leg-chip"><span class="wv-leg-dot" style="background:${p.c}"></span>${esc(p.label)}${esc(cnt)}</span>`;
          })
          .join("")}
      </div>`;
  }

  function renderLetterCard(L) {
    const tags = Array.isArray(L.tags) ? L.tags : [];
    const status = L.status || "MỚI";
    const isScorched = Boolean(L.scorched) || /CHÁY|VIỀN ĐEN|CƯỢC|HENRIK|ĐỌA/i.test(status) || tags.some((t) => /cháy xém|viền đen|kèo cược/i.test(String(t)));
    const isClaimed = /ĐÃ NHẬN|ĐỒNG NGHIỆP|ĐANG XỬ LÝ/i.test(status);
    const statusClass =
      isScorched ? "wv-badge-scorched" :
      /GẤP|NGUY|RẠN/i.test(status) ? "wv-badge-urgent" :
      /XOA|ẤM|XONG|SÁNG/i.test(status) ? "wv-badge-done" :
      isClaimed ? "wv-badge-claimed" : "wv-badge-new";
    const bodyParagraphs = String(L.body || "")
      .split(/\n+/)
      .filter((p) => p.trim())
      .map((p) => `<p class="wv-letter-p">${esc(p.trim())}</p>`)
      .join("");
    return `
      <div class="wv-paper${isScorched ? " wv-paper-scorched" : ""}">
        ${isScorched ? SVG_SCORCH_CORNER : ""}
        <div class="wv-paper-head">
          <div class="wv-paper-title-wrap">
            ${isScorched ? SVG_PIXEL_ENVELOPE_SCORCHED : SVG_PIXEL_ENVELOPE}
            <div>
              <div class="wv-paper-code">${esc(L.id || "Nguyện #001")} · ${esc(L.city || "Trần Gian")}</div>
              <div class="wv-paper-sender">${esc(L.sender || "Một người lạ")}</div>
            </div>
          </div>
          <span class="wv-badge ${statusClass}">${isScorched ? "✦" : isClaimed ? "○" : "★"} ${esc(status)}</span>
        </div>
        ${tags.length ? `<div class="wv-tags">${tags.map((t) => `<span class="wv-tag${isScorched ? " wv-tag-scorched" : ""}">#${esc(String(t).replace(/^#/, ""))}</span>`).join("")}</div>` : ""}
        <div class="wv-letter-body">${bodyParagraphs}</div>
        ${L.footnote ? `<div class="wv-paper-foot">${esc(L.footnote)}</div>` : ""}
      </div>`;
  }

  // Zoomed Keepsake / Wish Candy Showcase Card (Zero HTML buttons; tap sprite to hear chime!)
  function renderZoomShowcase(DATA) {
    const isCandy = DATA.view === "candy";
    const item = DATA.item || DATA.candy || {};
    const iconKey = String(item.icon || (isCandy ? "candy_rose" : "star")).toLowerCase();
    const spriteFn = PIXEL_ITEMS[iconKey] || PIXEL_ITEMS.star;
    const isCrack = iconKey === "candy_crack" || String(item.delta || "").trim().startsWith("-") || item.sound === "crack";
    const soundKind = item.sound || (isCrack ? "crack" : isCandy ? "candy" : "item");
    const banner = item.banner || (isCrack ? "BÌNH NGUYỆN LỰC RẠN NHẸ" : isCandy ? "VIÊN KẸO NGUYỆN ƯỚC KẾT TỤ" : "KỶ VẬT TRẦN GIAN");
    const tags = Array.isArray(item.tags) ? item.tags : [];
    const glowColor = isCrack
      ? "rgba(116,101,148,0.45)"
      : iconKey === "candy_gold"
        ? "rgba(255,212,96,0.72)"
        : iconKey === "candy_sky"
          ? "rgba(158,208,255,0.65)"
          : iconKey === "candy_mint"
            ? "rgba(147,229,196,0.65)"
            : "rgba(255,158,187,0.65)";

    return `
      <div class="wv-zoom-card ${isCrack ? "wv-zoom-crack" : ""}">
        <div class="wv-zoom-banner">${esc(banner)}</div>
        <div class="wv-zoom-stage" data-wv-sound="${esc(soundKind)}" style="--z-glow:${glowColor}" title="Chạm nhẹ để nghe âm vang">
          <div class="wv-zoom-halo"></div>
          <svg class="wv-zoom-svg" viewBox="0 0 32 32" width="128" height="128" shape-rendering="crispEdges" role="img" aria-label="${esc(item.name || "Vật phẩm")}">
            ${spriteFn()}
          </svg>
        </div>
        <div class="wv-zoom-name">${esc(item.name || "Kỷ vật nhỏ")}</div>
        ${item.from ? `<div class="wv-zoom-from">${esc(item.from)}</div>` : ""}
        ${item.delta ? `<div class="wv-delta ${isCrack ? "wv-delta-neg" : "wv-delta-pos"}">${esc(item.delta)}</div>` : ""}
        ${tags.length ? `<div class="wv-tags wv-tags-center">${tags.map((t) => `<span class="wv-tag">#${esc(String(t).replace(/^#/, ""))}</span>`).join("")}</div>` : ""}
        ${item.desc ? `<div class="wv-zoom-desc">${esc(item.desc)}</div>` : ""}
        <div class="wv-zoom-audio-tip">♪ Chạm nhẹ vào vật phẩm để nghe âm vang</div>
      </div>`;
  }

  let styleInjected = false;
  function ensureStyles() {
    if (styleInjected) return;
    styleInjected = true;
    const st = document.createElement("style");
    st.textContent = `
      @import url('https://fonts.googleapis.com/css2?family=Quicksand:wght@500;600;700&family=Silkscreen:wght@400;700&family=Space+Mono:wght@400;700&display=swap');
      .wv-wrap{
        box-sizing:border-box;max-width:760px;margin:10px auto;padding:18px;border-radius:20px;
        background-color:#fff5f8;
        background-image:radial-gradient(#f7cedb 1.35px, transparent 1.35px), radial-gradient(#fde4ec 1.35px, #fff5f8 1.35px);
        background-size:20px 20px;background-position:0 0, 10px 10px;
        border:2.5px solid #f2b8c9;box-shadow:0 7px 0 #f6ccd9, 0 12px 24px rgba(145,84,104,0.12);
        position:relative;font-family:'Quicksand', -apple-system, BlinkMacSystemFont, sans-serif;
        color:#5a3d38;overflow:hidden;
      }
      .wv-wrap-compact{max-width:460px;}
      .wv-wrap *{box-sizing:border-box;}
      .wv-vine{position:absolute;pointer-events:none;z-index:2;image-rendering:pixelated;}
      .wv-vine-tr{top:-4px;right:-4px;}
      .wv-vine-bl{bottom:-4px;left:-4px;}
      .wv-grid{position:relative;z-index:1;display:grid;gap:16px;align-items:start;}
      .wv-grid-both{grid-template-columns:245px 1fr;}
      .wv-grid-single{grid-template-columns:1fr;}
      @media (max-width:640px){.wv-grid-both{grid-template-columns:1fr;}}
      .wv-vessel-col{
        background:rgba(255,253,249,0.93);border:2px dashed #efb8c9;border-radius:16px;
        padding:14px 12px;text-align:center;box-shadow:inset 0 0 0 3px #fff6f9;
      }
      .wv-jar-stage{
        display:inline-flex;justify-content:center;align-items:center;padding:4px 8px;cursor:pointer;
        filter:drop-shadow(0 6px 14px var(--jar-glow, rgba(255,170,196,0.45)));
      }
      .wv-jar-svg{display:block;image-rendering:pixelated;}
      @keyframes wvPulse{0%,100%{opacity:1;}50%{opacity:0.45;}}
      .wv-twinkle{animation:wvPulse 2.4s ease-in-out infinite;}
      /* Jar Cracking Animation */
      @keyframes wvJarCrackShake{
        0%{transform:translate(0,0) rotate(0deg);}
        14%{transform:translate(-4px,1px) rotate(-2.5deg);}
        28%{transform:translate(4px,-1px) rotate(2.5deg);}
        44%{transform:translate(-3px,1px) rotate(-1.6deg);}
        62%{transform:translate(2px,0) rotate(1deg);}
        80%{transform:translate(-1px,0) rotate(-0.4deg);}
        100%{transform:translate(0,0) rotate(0deg);}
      }
      @keyframes wvCrackFlash{
        0%{fill-opacity:0;}
        18%{fill-opacity:0.42;}
        55%{fill-opacity:0.14;}
        100%{fill-opacity:0;}
      }
      @keyframes wvCrackPop{
        0%{opacity:0;filter:brightness(2.2);}
        40%{opacity:1;filter:brightness(1.8);}
        100%{opacity:1;filter:brightness(1);}
      }
      @keyframes wvShardFall{
        0%{opacity:0;transform:translate(0,0);}
        15%{opacity:1;transform:translate(2px,-2px);}
        100%{opacity:0;transform:translate(6px,26px);}
      }
      .wv-jar-fx-crack{animation:wvJarCrackShake 0.58s steps(6,end) both;}
      .wv-crack-flash{animation:wvCrackFlash 0.9s ease-out both;}
      .wv-crack-seg{opacity:0;animation:wvCrackPop 0.22s steps(2,end) forwards;}
      .wv-cs1{animation-delay:0.06s;}
      .wv-cs2{animation-delay:0.18s;}
      .wv-cs3{animation-delay:0.30s;}
      .wv-cs4{animation-delay:0.42s;}
      .wv-shard{opacity:0;animation:wvShardFall 0.95s ease-in forwards;}
      .wv-sh1{animation-delay:0.14s;}
      .wv-sh2{animation-delay:0.26s;}
      .wv-sh3{animation-delay:0.38s;}
      .wv-sh4{animation-delay:0.22s;}
      .wv-vessel-crack{border-color:#b8a7cf !important;background:rgba(249,246,253,0.95) !important;}
      .wv-vessel-heal{border-color:#f6c68a !important;box-shadow:inset 0 0 0 3px #fff9ec, 0 0 18px rgba(255,212,118,0.28) !important;}
      /* Jar Healing / Kintsugi Mending Animation */
      @keyframes wvJarHealBreath{
        0%{transform:translateY(0) scale(0.98);filter:drop-shadow(0 4px 8px rgba(255,212,96,0.25));}
        45%{transform:translateY(-4px) scale(1.03);filter:drop-shadow(0 8px 18px rgba(255,212,96,0.78));}
        100%{transform:translateY(0) scale(1);filter:drop-shadow(0 6px 14px var(--jar-glow, rgba(255,170,196,0.52)));}
      }
      @keyframes wvHealWaveRise{
        0%{transform:translateY(4px);opacity:0;}
        20%{opacity:0.85;}
        80%{opacity:0.65;}
        100%{transform:translateY(-54px);opacity:0;}
      }
      @keyframes wvCrackMend{
        0%{opacity:0.95;filter:brightness(0.45) saturate(0.2);}
        38%{opacity:1;filter:brightness(1.75) drop-shadow(0 0 3px #ffd460);}
        75%{opacity:0.85;filter:brightness(2.1);}
        100%{opacity:0;filter:brightness(2.4);}
      }
      @keyframes wvHealSparkleRise{
        0%{opacity:0;transform:translateY(8px) scale(0.8);}
        30%{opacity:1;transform:translateY(0px) scale(1.1);}
        75%{opacity:0.9;transform:translateY(-14px) scale(1);}
        100%{opacity:0;transform:translateY(-24px) scale(0.7);}
      }
      .wv-jar-fx-heal{animation:wvJarHealBreath 1.75s ease-in-out both;}
      .wv-heal-wave{animation:wvHealWaveRise 1.55s ease-out 0.15s both;}
      .wv-hw2{animation-delay:0.32s;}
      .wv-mend-seg{animation:wvCrackMend 1.15s ease-in-out forwards;}
      .wv-ms1{animation-delay:0.12s;}
      .wv-ms2{animation-delay:0.32s;}
      .wv-ms3{animation-delay:0.52s;}
      .wv-ms4{animation-delay:0.72s;}
      .wv-hspark{opacity:0;transform-box:fill-box;transform-origin:center;animation:wvHealSparkleRise 1.45s ease-out forwards;}
      .wv-hs1{animation-delay:0.20s;}
      .wv-hs2{animation-delay:0.38s;}
      .wv-hs3{animation-delay:0.56s;}
      .wv-hs4{animation-delay:0.72s;}
      .wv-hs5{animation-delay:0.86s;}
      .wv-jar-fx-tip{margin-top:5px;font-family:'Space Mono',monospace;font-size:10px;color:#9d6b7c;}
      .wv-vessel-title{font-family:'Silkscreen','Space Mono',monospace;font-size:13px;font-weight:700;letter-spacing:0.6px;color:#b84b6e;margin-top:4px;}
      .wv-vessel-stat{font-family:'Space Mono',monospace;font-size:11.5px;font-weight:700;color:#6e453b;margin-top:4px;}
      .wv-tier-pill{display:inline-block;margin-top:4px;padding:1px 10px;border-radius:999px;background:#fff0f5;border:1px solid #f4c2d2;color:#b84b6e;font-size:11px;font-weight:700;}
      .wv-bar-track{height:10px;margin:8px 8px 6px;background:#fbe6ed;border:2px solid #8b5a4c;border-radius:4px;overflow:hidden;}
      .wv-bar-fill{height:100%;transition:width 0.4s ease;}
      .wv-delta{display:inline-block;margin-top:6px;padding:2px 10px;border-radius:999px;font-size:11px;font-weight:700;border:1.5px solid;}
      .wv-delta-pos{background:#fff0f5;color:#c93d6d;border-color:#f4a2bc;}
      .wv-delta-neg{background:#f1eef8;color:#624b7c;border-color:#c2b2d9;}
      .wv-legend{display:flex;flex-wrap:wrap;justify-content:center;gap:4px;margin-top:8px;}
      .wv-leg-chip{display:inline-flex;align-items:center;gap:4px;padding:1px 7px;border-radius:999px;background:#fff8fa;border:1px solid #f1ced9;font-size:10.5px;font-weight:700;color:#78554e;}
      .wv-leg-dot{display:inline-block;width:7px;height:7px;border:1px solid #8b5a4c;flex-shrink:0;}
      .wv-vessel-sub{font-size:12px;color:#84615a;margin-top:7px;line-height:1.45;}
      .wv-hist{margin-top:9px;padding-top:8px;border-top:1.5px dashed #f0cad6;text-align:left;font-size:11.5px;color:#76544d;line-height:1.45;}
      .wv-hist-item{margin-bottom:3px;}
      .wv-section-hdr{display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:6px;margin-bottom:10px;padding:0 2px;}
      .wv-hdr-main{font-family:'Silkscreen','Space Mono',monospace;font-size:14px;font-weight:700;color:#c93e6d;}
      .wv-hdr-sub{font-size:12px;color:#916862;font-weight:600;}
      .wv-letters-stack{display:flex;flex-direction:column;gap:12px;}
      .wv-paper{
        background-color:#fffdf8;
        background-image:repeating-linear-gradient(to bottom, transparent 0px, transparent 25px, #f8e8ee 25px, #f8e8ee 26px);
        border:2px solid #8b5a4c;border-radius:6px;padding:14px 16px;box-shadow:3px 3px 0 #e6b8c7;position:relative;
      }
      .wv-paper-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;padding-bottom:8px;border-bottom:2px dashed #efd0da;background:#fffdf8;}
      .wv-paper-title-wrap{display:flex;align-items:center;gap:9px;}
      .wv-env-ico{flex-shrink:0;image-rendering:pixelated;}
      .wv-paper-code{font-family:'Space Mono',monospace;font-size:11px;font-weight:700;color:#9e6976;}
      .wv-paper-sender{font-size:14.5px;font-weight:700;color:#5a3731;}
      .wv-badge{font-family:'Space Mono',monospace;font-size:10.5px;font-weight:700;padding:2px 8px;border-radius:999px;border:1.5px dashed;white-space:nowrap;}
      .wv-badge-new{background:#fff0f5;color:#d64576;border-color:#f49bb7;}
      .wv-badge-urgent{background:#fff1ee;color:#c2413b;border-color:#e5938d;}
      .wv-badge-done{background:#eefaf3;color:#2f7d57;border-color:#9bd6b8;}
      .wv-badge-claimed{background:#f2f4f8;color:#6c768d;border-color:#c3cadb;}
      .wv-badge-scorched{background:#2d2430;color:#f5c2a8;border-color:#8a5258;}
      .wv-paper-scorched{
        background-color:#f6f0ec;
        background-image:repeating-linear-gradient(to bottom, transparent 0px, transparent 25px, #e7dce0 25px, #e7dce0 26px);
        border:2.5px solid #352938;
        box-shadow:3px 3px 0 #8a798f, inset 0 0 18px rgba(45,36,48,0.14);
        overflow:hidden;
      }
      .wv-paper-scorched .wv-paper-head{background:#f6f0ec;border-bottom-color:#c8b6c2;}
      .wv-paper-scorched .wv-paper-code{color:#6a5263;}
      .wv-paper-scorched .wv-paper-sender{color:#2f222c;}
      .wv-paper-scorched .wv-paper-foot{border-top-color:#c2aeb9;color:#68515c;}
      .wv-tag-scorched{background:#ebe2e6;border-color:#a68e9c;color:#4f3644;}
      .wv-scorch-corner{position:absolute;top:0;right:0;pointer-events:none;z-index:2;image-rendering:pixelated;}
      @keyframes wvEmber{0%,100%{opacity:0.95;}50%{opacity:0.35;}}
      .wv-ember{animation:wvEmber 2.1s ease-in-out infinite;}
      .wv-tags{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px;}
      .wv-tags-center{justify-content:center;margin-top:8px;margin-bottom:6px;}
      .wv-tag{display:inline-block;padding:2px 9px;border-radius:999px;background:#fff5f8;border:1.5px solid #f4c6d5;color:#b84c70;font-size:11px;font-weight:700;}
      .wv-letter-body{font-family:'Space Mono','Quicksand',monospace;font-size:13px;line-height:26px;color:#4b322d;padding:2px 0;}
      .wv-letter-p{margin:0 0 8px 0;}
      .wv-letter-p:last-child{margin-bottom:0;}
      .wv-paper-foot{margin-top:8px;padding-top:6px;border-top:1.5px dotted #e7c5d0;font-size:11.5px;font-style:italic;color:#8d645d;}
      .wv-footer-hint{
        position:relative;z-index:1;margin-top:14px;padding:8px 12px;border-radius:999px;
        background:#fffafd;border:1.5px dashed #efb8c9;text-align:center;font-family:'Space Mono',monospace;font-size:11px;color:#9e5a70;
      }
      /* Zoomed Item & Candy Showcase */
      @keyframes wvZoomIn{
        0%{transform:scale(0.55);opacity:0;}
        65%{transform:scale(1.08);opacity:1;}
        100%{transform:scale(1);opacity:1;}
      }
      @keyframes wvFloat{
        0%,100%{transform:translateY(0px);}
        50%{transform:translateY(-5px);}
      }
      @keyframes wvBounceTap{
        0%{transform:scale(1);}
        35%{transform:scale(1.18) rotate(-3deg);}
        70%{transform:scale(0.95) rotate(2deg);}
        100%{transform:scale(1);}
      }
      .wv-zoom-card{
        position:relative;z-index:1;background:rgba(255,253,249,0.95);
        border:2px solid #8b5a4c;border-radius:14px;padding:18px 18px 14px;
        text-align:center;box-shadow:4px 4px 0 #e6b8c7;
        animation:wvZoomIn 0.45s cubic-bezier(0.22,1,0.36,1) both;
      }
      .wv-zoom-crack{border-color:#6b5b7b;box-shadow:4px 4px 0 #cfc3df;}
      .wv-zoom-banner{
        font-family:'Silkscreen','Space Mono',monospace;font-size:12px;font-weight:700;
        letter-spacing:1px;color:#c93e6d;margin-bottom:10px;
      }
      .wv-zoom-crack .wv-zoom-banner{color:#624b7c;}
      .wv-zoom-stage{
        position:relative;display:inline-flex;justify-content:center;align-items:center;
        width:154px;height:154px;border-radius:50%;cursor:pointer;user-select:none;
        background:radial-gradient(circle, rgba(255,255,255,0.96) 35%, rgba(255,232,240,0.65) 100%);
        border:2px dashed #f0b6c8;margin:2px auto 10px;
        transition:transform 0.18s ease;
      }
      .wv-zoom-stage:hover{transform:scale(1.04);}
      .wv-zoom-halo{
        position:absolute;inset:12px;border-radius:50%;
        background:radial-gradient(circle, var(--z-glow, rgba(255,158,187,0.6)) 0%, transparent 72%);
        pointer-events:none;
      }
      .wv-zoom-svg{
        position:relative;z-index:1;display:block;image-rendering:pixelated;
        animation:wvFloat 2.8s ease-in-out infinite;
        filter:drop-shadow(0 5px 8px rgba(139,90,76,0.22));
      }
      .wv-zoom-stage.wv-tapped .wv-zoom-svg{animation:wvBounceTap 0.42s ease;}
      .wv-zoom-name{font-family:'Silkscreen','Space Mono',monospace;font-size:14.5px;font-weight:700;color:#5a3731;}
      .wv-zoom-from{font-size:12px;font-weight:700;color:#9e6976;margin-top:3px;}
      .wv-zoom-desc{
        margin-top:10px;padding:10px 12px;border-radius:8px;background:#fff8fa;
        border:1.5px dashed #efd0da;font-family:'Space Mono','Quicksand',monospace;
        font-size:12.5px;line-height:1.65;color:#4b322d;text-align:left;
      }
      .wv-zoom-audio-tip{
        margin-top:10px;font-family:'Space Mono',monospace;font-size:10.5px;color:#a86b7d;
      }
    `;
    document.head.appendChild(st);
  }

  let uid = 0;
  function mountWishVessel(rootEl, DATA) {
    if (!rootEl || !DATA) return;
    ensureStyles();
    const gradId = `wvLiq_${++uid}`;
    const view = DATA.view || "both";

    if (view === "item" || view === "candy") {
      rootEl.innerHTML = `
        <div class="wv-wrap wv-wrap-compact">
          ${SVG_VINE_TR}
          ${SVG_VINE_BL}
          ${renderZoomShowcase(DATA)}
        </div>`;
      const stage = rootEl.querySelector("[data-wv-sound]");
      if (stage) {
        stage.addEventListener("click", () => {
          const kind = stage.getAttribute("data-wv-sound") || "item";
          playWishSound(kind);
          stage.classList.remove("wv-tapped");
          void stage.offsetWidth;
          stage.classList.add("wv-tapped");
        });
      }
      return;
    }

    const vessel = DATA.vessel || {};
    const maxCandies = Number.isFinite(Number(vessel.maxCandies)) && Number(vessel.maxCandies) > 0 ? Number(vessel.maxCandies) : 1000;
    const candies = clamp(vessel.candies ?? 0, 0, maxCandies);
    const pct = Number.isFinite(Number(vessel.pct))
      ? clamp(vessel.pct, 0, 100)
      : Math.round((candies / maxCandies) * 1000) / 10;
    const delta = vessel.delta || "";
    const deltaNeg = String(delta).trim().startsWith("-");
    const rawFx = String(vessel.fx || DATA.fx || "").toLowerCase();
    const fx =
      rawFx === "crack" || rawFx === "heal" || rawFx === "normal"
        ? rawFx
        : deltaNeg
          ? "crack"
          : (vessel.mended || /hồi phục|hàn gắn|lành lại/i.test(delta))
            ? "heal"
            : "normal";
    const tier = getTier(pct);
    const history = Array.isArray(vessel.history) ? vessel.history : [];
    const candyMix = vessel.candyMix || null;
    const jarSound = fx === "crack" ? "crack" : fx === "heal" ? "heal" : "candy";
    const colFxClass = fx === "crack" ? " wv-vessel-crack" : fx === "heal" ? " wv-vessel-heal" : "";
    const jarTip =
      fx === "crack"
        ? "♪ Chạm vào bình để xem lại vết rạn & nghe âm vang"
        : fx === "heal"
          ? "♪ Chạm vào bình để xem lại ánh hàn gắn & nghe âm vang"
          : "";

    const letters = Array.isArray(DATA.letters) && DATA.letters.length
      ? DATA.letters
      : DATA.letter
        ? [DATA.letter]
        : [];

    const vesselPanel = `
      <div class="wv-vessel-col${colFxClass}">
        <div class="wv-jar-stage" data-wv-sound="${jarSound}" data-wv-fx="${fx}" style="--jar-glow:${fx === "crack" ? "rgba(107,91,123,0.42)" : fx === "heal" ? "rgba(255,212,96,0.72)" : tier.glow}" title="Chạm nhẹ vào bình để nghe âm vang & phát lại hiệu ứng">
          ${renderVesselSVG(pct, candyMix, Boolean(vessel.cracked) || deltaNeg || pct < 8, gradId, fx)}
        </div>
        ${jarTip ? `<div class="wv-jar-fx-tip">${esc(jarTip)}</div>` : ""}
        <div class="wv-vessel-title">BÌNH NGUYỆN LỰC</div>
        <div class="wv-vessel-stat">[${candies} / ${maxCandies} Viên Kẹo] · ${pct}%</div>
        <div class="wv-tier-pill">${esc(vessel.tierLabel || tier.name)}</div>
        <div class="wv-bar-track">
          <div class="wv-bar-fill" style="width:${clamp(pct, 0, 100)}%;background:linear-gradient(90deg,${tier.liquid1},${tier.liquid2})"></div>
        </div>
        ${delta ? `<div class="wv-delta ${deltaNeg ? "wv-delta-neg" : "wv-delta-pos"}">${esc(delta)}</div>` : ""}
        ${renderCandyLegend(candyMix)}
        <div class="wv-vessel-sub">${esc(vessel.note || tier.sub)}</div>
        ${history.length ? `<div class="wv-hist">${history.slice(0, 3).map((h) => `<div class="wv-hist-item">• ${esc(h)}</div>`).join("")}</div>` : ""}
      </div>`;

    const lettersPanel = `
      <div class="wv-letters-col">
        <div class="wv-section-hdr">
          <span class="wv-hdr-main">${esc(DATA.heading || "Lời Nguyện Cầu Trần Gian")}</span>
          ${DATA.subtitle ? `<span class="wv-hdr-sub">${esc(DATA.subtitle)}</span>` : ""}
        </div>
        <div class="wv-letters-stack">
          ${letters.map(renderLetterCard).join("")}
        </div>
      </div>`;

    const cmdHint = DATA.hint || "Gõ /letters để mở lời nguyện cầu · /descend [#ID] để giáng trần · /vessel để soi bình";
    const bodyHtml =
      view === "vessel"
        ? `<div class="wv-grid wv-grid-single">${vesselPanel}</div>`
        : view === "letter"
          ? `<div class="wv-grid wv-grid-single">${lettersPanel}</div>`
          : `<div class="wv-grid wv-grid-both">${vesselPanel}${lettersPanel}</div>`;

    rootEl.innerHTML = `
      <div class="wv-wrap">
        ${SVG_VINE_TR}
        ${SVG_VINE_BL}
        ${bodyHtml}
        <div class="wv-footer-hint">${esc(cmdHint)}</div>
      </div>`;

    const jarStage = rootEl.querySelector("[data-wv-sound]");
    if (jarStage) {
      jarStage.addEventListener("click", () => {
        const snd = jarStage.getAttribute("data-wv-sound") || "candy";
        playWishSound(snd);
        // Cleanly restart pixel crack/heal SVG animation on tap without any HTML buttons
        const oldSvg = jarStage.querySelector("svg");
        if (oldSvg) {
          const fresh = oldSvg.cloneNode(true);
          oldSvg.parentNode.replaceChild(fresh, oldSvg);
        }
      });
    }
  }

  window.renderWishVessel = mountWishVessel;
  if (DEFAULT_ROOT && DEFAULT_DATA) {
    mountWishVessel(DEFAULT_ROOT, DEFAULT_DATA);
  }
})();
