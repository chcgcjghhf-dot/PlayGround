/* =====================================================================
   FLAPPY BIRD — pixel tribute
   A self-contained canvas game. No libraries, no external assets except
   two self-hosted open-source pixel fonts.
   ===================================================================== */
(() => {
  'use strict';

  /* ------------------------------------------------------------------
     Constants & tiny helpers
  ------------------------------------------------------------------ */
  const W = 288;             // logical width — same as the 2013 original
  const RES = 2;             // backing-store pixels per logical pixel
  const GROUND_H = 112;
  const BIRD_W = 34;
  const BIRD_H = 24;
  const BIRD_X = 64;

  const PIPE_CAP_W = 56;
  const PIPE_CAP_H = 26;
  const PIPE_BODY_W = 48;
  const PIPE_INSET = (PIPE_CAP_W - PIPE_BODY_W) / 2;
  const PIPE_GAP = 106;
  const PIPE_SPACING = 152;
  const PIPE_SPEED = 112;
  const PIPE_MARGIN = 64;

  const GRAVITY = 1320;
  const FLAP_V = -374;
  const MAX_FALL = 620;

  const STORE_BEST = 'flappyBird.best.v1';
  const STORE_MUTED = 'flappyBird.muted.v1';

  const FONT_PIXEL = '"Pixelify Sans", "Trebuchet MS", sans-serif';
  const FONT_ARCADE = '"Press Start 2P", "Courier New", monospace';

  const STATE = Object.freeze({
    TITLE: 'title',
    READY: 'ready',
    PLAYING: 'playing',
    DYING: 'dying',
    GAMEOVER: 'gameover',
    PAUSED: 'paused'
  });

  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const mod = (n, m) => ((n % m) + m) % m;
  const easeOutCubic = t => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
  const easeOutBack = t => {
    t = clamp(t, 0, 1);
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  };
  const rand = (a, b) => a + Math.random() * (b - a);
  const choose = arr => arr[(Math.random() * arr.length) | 0];

  const coarsePointer = (() => {
    try {
      return window.matchMedia('(pointer: coarse)').matches;
    } catch (_) {
      return false;
    }
  })();

  /* ------------------------------------------------------------------
     DOM
  ------------------------------------------------------------------ */
  const frameEl = document.getElementById('gameFrame');
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d', { alpha: false });
  const hitLayer = document.getElementById('hitLayer');
  const srStatus = document.getElementById('srStatus');

  const buttons = {};
  hitLayer.querySelectorAll('.hit-btn').forEach(btn => {
    buttons[btn.dataset.action] = btn;
  });

  /* ------------------------------------------------------------------
     Persistence
  ------------------------------------------------------------------ */
  function loadBest() {
    try {
      const raw = window.localStorage.getItem(STORE_BEST);
      const n = parseInt(raw == null ? '0' : raw, 10);
      return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
    } catch (_) {
      return 0;
    }
  }
  function saveBest(value) {
    try {
      window.localStorage.setItem(STORE_BEST, String(value));
    } catch (_) { /* private mode / file protocol */ }
  }
  function loadMuted() {
    try {
      return window.localStorage.getItem(STORE_MUTED) === '1';
    } catch (_) {
      return false;
    }
  }
  function saveMuted(value) {
    try {
      window.localStorage.setItem(STORE_MUTED, value ? '1' : '0');
    } catch (_) { /* ignore */ }
  }

  /* ------------------------------------------------------------------
     Sound — small Web Audio synth (no sample files)
  ------------------------------------------------------------------ */
  class GameAudio {
    constructor(muted) {
      this.ctx = null;
      this.master = null;
      this.noiseBuffer = null;
      this.muted = muted;
    }

    unlock() {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        try {
          this.ctx = new AC();
          this.master = this.ctx.createGain();
          this.master.gain.value = this.muted ? 0 : 0.5;
          this.master.connect(this.ctx.destination);
          // one second of white noise, reused by all noisy effects
          const len = Math.floor(this.ctx.sampleRate * 1);
          const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
          const data = buf.getChannelData(0);
          for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
          this.noiseBuffer = buf;
        } catch (_) {
          this.ctx = null;
          this.master = null;
          return null;
        }
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    setMuted(muted) {
      this.muted = muted;
      if (this.master && this.ctx) {
        const now = this.ctx.currentTime;
        this.master.gain.cancelScheduledValues(now);
        this.master.gain.setTargetAtTime(muted ? 0 : 0.5, now, 0.012);
      }
    }

    tone({ freq, endFreq, dur = 0.1, type = 'square', vol = 0.1, delay = 0 }) {
      if (this.muted) return;
      const c = this.unlock();
      if (!c) return;
      try {
        const t0 = c.currentTime + delay;
        const osc = c.createOscillator();
        const gain = c.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(Math.max(20, freq), t0);
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq || freq), t0 + dur);
        gain.gain.setValueAtTime(0.0001, t0);
        gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t0 + Math.min(0.015, dur * 0.3));
        gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
        osc.connect(gain);
        gain.connect(this.master);
        osc.start(t0);
        osc.stop(t0 + dur + 0.04);
      } catch (_) { /* audio is non-critical */ }
    }

    noise({ dur = 0.08, vol = 0.12, freq = 1000, q = 0.8, type = 'bandpass', delay = 0 }) {
      if (this.muted) return;
      const c = this.unlock();
      if (!c || !this.noiseBuffer) return;
      try {
        const t0 = c.currentTime + delay;
        const src = c.createBufferSource();
        src.buffer = this.noiseBuffer;
        const filter = c.createBiquadFilter();
        filter.type = type;
        filter.frequency.setValueAtTime(freq, t0);
        filter.Q.value = q;
        const gain = c.createGain();
        gain.gain.setValueAtTime(vol, t0);
        gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
        src.connect(filter);
        filter.connect(gain);
        gain.connect(this.master);
        src.start(t0);
        src.stop(t0 + dur + 0.03);
      } catch (_) { /* ignore */ }
    }

    flap() {
      this.tone({ freq: 470, endFreq: 240, dur: 0.085, type: 'triangle', vol: 0.17 });
      this.noise({ dur: 0.06, vol: 0.1, freq: 1300, q: 0.6 });
    }
    score() {
      this.tone({ freq: 988, endFreq: 1319, dur: 0.1, type: 'triangle', vol: 0.2 });
      this.tone({ freq: 1319, endFreq: 1976, dur: 0.14, type: 'triangle', vol: 0.14, delay: 0.075 });
    }
    hit() {
      this.tone({ freq: 190, endFreq: 55, dur: 0.16, type: 'square', vol: 0.2 });
      this.noise({ dur: 0.13, vol: 0.24, freq: 500, q: 0.5, type: 'lowpass' });
    }
    thud() {
      this.tone({ freq: 110, endFreq: 45, dur: 0.14, type: 'sine', vol: 0.38 });
      this.noise({ dur: 0.08, vol: 0.16, freq: 320, q: 0.5, type: 'lowpass' });
    }
    die() {
      this.tone({ freq: 330, endFreq: 70, dur: 0.5, type: 'triangle', vol: 0.14, delay: 0.08 });
    }
    ui() {
      this.tone({ freq: 620, endFreq: 860, dur: 0.06, type: 'triangle', vol: 0.12 });
    }
  }

  /* ------------------------------------------------------------------
     Canvas text + panel helpers
  ------------------------------------------------------------------ */
  function measureTextBox(c, text, o) {
    c.save();
    c.font = `${o.weight || 700} ${o.size || 16}px ${o.family || FONT_PIXEL}`;
    const m = c.measureText(text);
    c.restore();
    return {
      asc: m.actualBoundingBoxAscent || (o.size || 16) * 0.74,
      desc: m.actualBoundingBoxDescent || (o.size || 16) * 0.08
    };
  }

  function paintText(c, text, x, baselineY, o = {}) {
    const size = o.size || 16;
    c.save();
    c.font = `${o.weight || 700} ${size}px ${o.family || FONT_PIXEL}`;
    c.textAlign = o.align || 'center';
    c.textBaseline = 'alphabetic';
    if (o.alpha != null) c.globalAlpha *= o.alpha;

    let fill = o.fill || '#fffdf2';
    if (o.gradient) {
      const g = c.createLinearGradient(0, baselineY - size * 0.86, 0, baselineY + size * 0.14);
      g.addColorStop(0, o.gradient[0]);
      g.addColorStop(1, o.gradient[1]);
      fill = g;
    }
    const outline = o.outline || 0;
    const lw = outline * 2;

    const pass = (dx, dy, fillStyle, strokeStyle, lineWidth) => {
      if (lineWidth > 0) {
        c.lineJoin = 'round';
        c.lineCap = 'round';
        c.lineWidth = lineWidth;
        c.strokeStyle = strokeStyle;
        c.strokeText(text, x + dx, baselineY + dy);
      }
      c.fillStyle = fillStyle;
      c.fillText(text, x + dx, baselineY + dy);
    };

    if (o.shadow || o.shadowFill) {
      const sx = o.shadowX == null ? 0 : o.shadowX;
      const sy = o.shadowY == null ? 3 : o.shadowY;
      pass(sx, sy, o.shadowFill || '#2d4a52', o.shadowStroke || o.outlineColor || '#543847', lw);
    }
    pass(0, 0, fill, o.outlineColor || '#543847', lw);
    c.restore();
  }

  // Draw text with its visual glyph-box top at topY.
  function textTop(c, text, cx, topY, o = {}) {
    const { asc } = measureTextBox(c, text, o);
    paintText(c, text, cx, topY + asc, { ...o, align: 'center' });
  }

  // Draw text centred visually on (cx, cy).
  function textCenter(c, text, cx, cy, o = {}) {
    const { asc, desc } = measureTextBox(c, text, o);
    paintText(c, text, cx, cy + (asc - desc) / 2, { ...o, align: 'center' });
  }

  // Pixel-cut rectangle: crisp stepped corners instead of anti-aliased radii.
  function cutRect(c, x, y, w, h, cut, fill) {
    const cx = Math.min(cut, Math.floor(w / 2));
    const cy = Math.min(cut, Math.floor(h / 2));
    c.fillStyle = fill;
    c.fillRect(x + cx, y, w - cx * 2, h);
    c.fillRect(x, y + cy, cx, h - cy * 2);
    c.fillRect(x + w - cx, y + cy, cx, h - cy * 2);
  }

  function blob(c, cx, cy, r, color) {
    if (r <= 0) return;
    c.fillStyle = color;
    const rr = r * r;
    const ix = Math.round(cx);
    const iy = Math.round(cy);
    for (let dy = -r; dy <= r; dy++) {
      const half = Math.floor(Math.sqrt(Math.max(0, rr - dy * dy)));
      if (half > 0) c.fillRect(ix - half, iy + dy, half * 2 + 1, 1);
    }
  }

  /* ------------------------------------------------------------------
     Pixel art sprites
  ------------------------------------------------------------------ */
  const BIRD_PALETTE = {
    '#': '#543847',
    L: '#fad78c',
    Y: '#f8b733',
    O: '#e0802c',
    R: '#fb3b07',
    W: '#fbfbf7',
    C: '#d7e6cc'
  };

  // 17 × 12 art cells, rendered at 2 logical px per cell (34 × 24).
  const BIRD_UP = [
    '......#####......',
    '....##LLL#WW##...',
    '..##WLLYY#WWWW#..',
    '.#WWWYYYY#CWW#W#.',
    '#WWWWYYYY#CWW#W#.',
    '#WWWWYYYY#CWWWW#.',
    '.#LLWYYYY#Y######',
    '..###YYYY#YRRRRR#',
    '....#YYYY#R#####.',
    '..###OOOOO#RRRR#.',
    '...#OOOOOO#####..',
    '....#####........'
  ];
  const BIRD_MID = [
    '......#####......',
    '....##LLL#WW##...',
    '...#LLLYY#WWWW#..',
    '..##LYYYY#CWW#W#.',
    '.#WYYYYYY#CWW#W#.',
    '#WWWYYYYY#CWWWW#.',
    '#WWWWYYYY#Y######',
    '#LWWW#YYY#YRRRRR#',
    '.#LLL#YYY#R#####.',
    '..###OOOOO#RRRR#.',
    '...#OOOOOO#####..',
    '....#####........'
  ];
  const BIRD_DOWN = [
    '......#####......',
    '....##LLL#WW##...',
    '...#LLLYY#WWWW#..',
    '..##LYYYY#CWW#W#.',
    '.#YYYYYYY#CWW#W#.',
    '#WYYYYYYY#CWWWW#.',
    '#WWWWYYYY#Y######',
    '#LWWWW#YY#YRRRRR#',
    '.#LLWW#YY#R#####.',
    '..####OOOO#RRRR#.',
    '...#OOOOOO#####..',
    '....#####........'
  ];

  const HAND_MAP = [
    '.....##......',
    '....#ww#.....',
    '....#ww#.....',
    '....#ww#.....',
    '....#ww###...',
    '....#ww#ww##.',
    '.###wwww#ww#.',
    '#ww#wwwwwww#.',
    '#wwwwwwwwww#.',
    '.#wwwwwwwww#.',
    '..#wwwwwww#..',
    '...#wwwwww#..',
    '....#wwww#...',
    '.....#ww#....',
    '......##.....'
  ];
  const HAND_PALETTE = { '#': '#543847', w: '#fffdf2', s: '#e2d8c1' };

  function makeSprite(rows, palette, cell = 4) {
    const cols = rows[0].length;
    const cv = document.createElement('canvas');
    cv.width = cols * cell;
    cv.height = rows.length * cell;
    const c = cv.getContext('2d');
    for (let r = 0; r < rows.length; r++) {
      const row = rows[r];
      for (let q = 0; q < cols; q++) {
        const col = palette[row[q]];
        if (!col) continue;
        c.fillStyle = col;
        c.fillRect(q * cell, r * cell, cell, cell);
      }
    }
    return cv;
  }

  // [up, mid, down]
  const birdSprites = [
    makeSprite(BIRD_UP, BIRD_PALETTE, 4),
    makeSprite(BIRD_MID, BIRD_PALETTE, 4),
    makeSprite(BIRD_DOWN, BIRD_PALETTE, 4)
  ];
  const handSprite = makeSprite(HAND_MAP, HAND_PALETTE, 4);

  function drawBirdSprite(c, frame, x, y, scale, rot) {
    const sprite = birdSprites[frame] || birdSprites[1];
    const w = BIRD_W * scale;
    const h = BIRD_H * scale;
    c.save();
    c.imageSmoothingEnabled = false;
    c.translate(x + w / 2, y + h / 2);
    c.rotate(rot || 0);
    c.drawImage(sprite, -w / 2, -h / 2, w, h);
    c.restore();
  }

  /* ------------------------------------------------------------------
     Backdrop tiles (pre-rendered once)
  ------------------------------------------------------------------ */
  function makeTile(w, h, drawFn) {
    const cv = document.createElement('canvas');
    cv.width = w * RES;
    cv.height = h * RES;
    const c = cv.getContext('2d');
    c.scale(RES, RES);
    c.imageSmoothingEnabled = false;
    drawFn(c);
    return cv;
  }

  const CLOUD = { main: '#f5fce9', shade: '#c8eae0', hi: '#fffef6' };

  function drawCloudGroup(c, cx, cy, s) {
    const parts = [
      [-29, 3, 14],
      [0, -3, 21],
      [26, 0, 17],
      [-11, -13, 14],
      [12, -14, 13],
      [41, -4, 9]
    ];
    const R = (dx, dy, r) => Math.max(3, Math.round(r * s));
    // soft shadow underside
    for (const [dx, dy, r] of parts) {
      blob(c, Math.round(cx + dx * s), Math.round(cy + (dy + 3) * s), R(dx, dy, r), CLOUD.shade);
    }
    c.fillStyle = CLOUD.shade;
    c.fillRect(Math.round(cx - 43 * s), Math.round(cy + 5 * s), Math.round(93 * s), Math.round(11 * s));
    // main cream body
    for (const [dx, dy, r] of parts) {
      blob(c, Math.round(cx + dx * s), Math.round(cy + dy * s), R(dx, dy, r), CLOUD.main);
    }
    c.fillStyle = CLOUD.main;
    c.fillRect(Math.round(cx - 43 * s), Math.round(cy + 4 * s), Math.round(93 * s), Math.round(10 * s));
    // little sunlit highlights
    for (const [dx, dy, r] of [[-11, -17, 6], [12, -18, 5], [-1, -9, 8]]) {
      blob(c, Math.round(cx + dx * s), Math.round(cy + dy * s), Math.max(2, Math.round(r * s)), CLOUD.hi);
    }
  }

  const cloudTile = makeTile(288, 96, c => {
    const groups = [
      [56, 58, 1.05],
      [176, 50, 0.92],
      [268, 61, 0.86],
      [122, 68, 0.52],
      [226, 72, 0.5]
    ];
    for (const [cx, cy, s] of groups) {
      for (const dx of [-288, 0, 288]) drawCloudGroup(c, cx + dx, cy, s);
    }
  });

  const CITY_PALETTES = [
    { base: '#b6e6d9', shade: '#97d5d1', win: '#e9fadc' },
    { base: '#a5dedb', shade: '#88cbcf', win: '#e4f7dc' },
    { base: '#c3ece0', shade: '#a2dcd5', win: '#f1fde6' }
  ];

  const CITY_BUILDINGS = [
    { x: 2, w: 15, h: 38, style: 'flat', p: 1 },
    { x: 19, w: 22, h: 56, style: 'step', p: 0, win: true },
    { x: 43, w: 10, h: 30, style: 'antenna', p: 2 },
    { x: 55, w: 26, h: 69, style: 'step', p: 1, win: true },
    { x: 83, w: 12, h: 44, style: 'flat', p: 0, win: true },
    { x: 97, w: 18, h: 78, style: 'antenna', p: 2, win: true },
    { x: 117, w: 28, h: 52, style: 'step', p: 1 },
    { x: 147, w: 14, h: 40, style: 'tank', p: 0 },
    { x: 163, w: 23, h: 63, style: 'step', p: 2, win: true },
    { x: 188, w: 11, h: 47, style: 'antenna', p: 1 },
    { x: 201, w: 22, h: 72, style: 'step', p: 0, win: true },
    { x: 225, w: 15, h: 42, style: 'flat', p: 2, win: true },
    { x: 242, w: 25, h: 59, style: 'step', p: 1, win: true },
    { x: 269, w: 16, h: 34, style: 'flat', p: 0 }
  ];

  function drawBuilding(c, b) {
    const pal = CITY_PALETTES[b.p];
    const base = 92;
    const top = base - b.h;

    c.fillStyle = pal.base;
    c.fillRect(b.x, top, b.w, b.h);
    c.fillStyle = pal.shade;
    c.fillRect(b.x + b.w - 2, top, 2, b.h);
    c.fillRect(b.x, base - 2, b.w, 2);

    if (b.style === 'step') {
      const sw = Math.max(7, b.w - 8);
      const sx = b.x + Math.floor((b.w - sw) / 2);
      c.fillStyle = pal.base;
      c.fillRect(sx, top - 6, sw, 6);
      c.fillStyle = pal.shade;
      c.fillRect(sx + sw - 2, top - 6, 2, 6);
      c.fillStyle = '#e7f9dd';
      c.fillRect(sx + 1, top - 6, sw - 4, 1);
    } else if (b.style === 'antenna') {
      const mx = b.x + Math.floor(b.w / 2);
      c.fillStyle = pal.shade;
      c.fillRect(mx, top - 10, 1, 10);
      c.fillRect(mx - 2, top - 6, 5, 1);
      c.fillStyle = '#f1fde6';
      c.fillRect(mx, top - 11, 1, 2);
    } else if (b.style === 'tank') {
      c.fillStyle = pal.shade;
      c.fillRect(b.x + 3, top - 5, 7, 5);
      c.fillRect(b.x + 4, top - 6, 5, 1);
      c.fillStyle = pal.base;
      c.fillRect(b.x + 4, top - 5, 1, 5);
    }

    // roof highlight
    c.fillStyle = 'rgba(255,255,255,.28)';
    c.fillRect(b.x + 1, top, b.w - 3, 1);

    if (b.win) {
      c.fillStyle = pal.win;
      const cols = Math.max(1, Math.floor((b.w - 6) / 6));
      const gap = 6;
      const startX = b.x + Math.floor((b.w - (cols * gap - 2)) / 2);
      for (let row = top + 7; row < base - 8; row += 9) {
        for (let col = 0; col < cols; col++) {
          c.fillRect(startX + col * gap, row, 2, 4);
        }
      }
    }
  }

  const cityTile = makeTile(288, 92, c => {
    for (const b of CITY_BUILDINGS) drawBuilding(c, b);
  });

  const BUSH_BACK = [[8, 47, 23], [40, 43, 25], [78, 46, 22], [112, 42, 26], [148, 47, 23], [184, 44, 24], [220, 46, 22], [254, 43, 25], [284, 48, 23]];
  const BUSH_FRONT = [[-4, 54, 17], [26, 55, 18], [58, 53, 19], [92, 56, 17], [126, 52, 20], [160, 55, 17], [194, 53, 18], [228, 55, 17], [262, 52, 19], [292, 55, 18]];

  function drawBushRow(c, list, baseCol, hiCol, wrapped) {
    const offsets = wrapped ? [-288, 0, 288] : [0];
    for (const dx of offsets) {
      for (const [x, y, r] of list) {
        const bx = x + dx;
        blob(c, bx, y, r, baseCol);
      }
      for (const [x, y, r] of list) {
        const bx = x + dx;
        blob(c, bx - 1, y - 3, Math.max(2, r - 5), hiCol);
      }
    }
    // solid fill down past the tile bottom, hides the pale lower lobes
    c.fillStyle = baseCol;
    for (const dx of offsets) c.fillRect(-10 + dx, 48, 308, 12);
  }

  const bushTile = makeTile(288, 56, c => {
    drawBushRow(c, BUSH_BACK, '#57a93a', '#69b948', true);
    // front row overlaps the back row
    for (const dx of [-288, 0, 288]) {
      for (const [x, y, r] of BUSH_FRONT) {
        blob(c, x + dx, y, r, '#4f9c34');
      }
    }
    for (const dx of [-288, 0, 288]) {
      for (const [x, y, r] of BUSH_FRONT) {
        blob(c, x + dx, y - 2, r - 1, '#74c134');
      }
      for (const [x, y, r] of BUSH_FRONT) {
        blob(c, x + dx - 1, y - 5, Math.max(2, r - 6), '#9ce659');
      }
      c.fillStyle = '#74c134';
      c.fillRect(dx - 10, 43, 308, 16);
      // keep some shading toward the base
      c.fillStyle = 'rgba(50, 112, 42, .22)';
      c.fillRect(dx - 10, 51, 308, 6);
    }
  });

  const groundTile = makeTile(288, 112, c => {
    // plum edge
    c.fillStyle = '#543847';
    c.fillRect(0, 0, 288, 2);
    // bright lip
    c.fillStyle = '#e4fd8b';
    c.fillRect(0, 2, 288, 2);
    // slanted striped grass
    for (let y = 4; y < 18; y++) {
      const rowOff = (y - 4) >> 1;
      for (let x = 0; x < 12; x++) {
        c.fillStyle = ((x + rowOff) % 12) < 6 ? '#9ce659' : '#73bf2e';
        c.fillRect(x, y, 1, 1);
        c.fillRect(x + 12 * 1, y, 1, 1);
        c.fillRect(x + 12 * 2, y, 1, 1);
        c.fillRect(x + 12 * 3, y, 1, 1);
        c.fillRect(x + 12 * 4, y, 1, 1);
        c.fillRect(x + 12 * 5, y, 1, 1);
        c.fillRect(x + 12 * 6, y, 1, 1);
        c.fillRect(x + 12 * 7, y, 1, 1);
        c.fillRect(x + 12 * 8, y, 1, 1);
        c.fillRect(x + 12 * 9, y, 1, 1);
        c.fillRect(x + 12 * 10, y, 1, 1);
        c.fillRect(x + 12 * 11, y, 1, 1);
        c.fillRect(x + 12 * 12, y, 1, 1);
        c.fillRect(x + 12 * 13, y, 1, 1);
        c.fillRect(x + 12 * 14, y, 1, 1);
        c.fillRect(x + 12 * 15, y, 1, 1);
        c.fillRect(x + 12 * 16, y, 1, 1);
        c.fillRect(x + 12 * 17, y, 1, 1);
        c.fillRect(x + 12 * 18, y, 1, 1);
        c.fillRect(x + 12 * 19, y, 1, 1);
        c.fillRect(x + 12 * 20, y, 1, 1);
        c.fillRect(x + 12 * 21, y, 1, 1);
        c.fillRect(x + 12 * 22, y, 1, 1);
        c.fillRect(x + 12 * 23, y, 1, 1);
      }
    }
    // dark green seam, warm tan seam
    c.fillStyle = '#558022';
    c.fillRect(0, 18, 288, 2);
    c.fillStyle = '#d7a84c';
    c.fillRect(0, 20, 288, 2);
    // sand
    c.fillStyle = '#ded895';
    c.fillRect(0, 22, 288, 90);
    // quiet little sand flecks (kept inside the tile so the seam stays seamless)
    for (let row = 0, y = 30; y < 106; y += 22, row++) {
      for (let x = ((row % 2) * 19 + 7) % 40; x < 279; x += 40) {
        c.fillStyle = '#d6cf8d';
        c.fillRect(x, y, 5, 1);
        c.fillRect(x + 2, y + 1, 4, 1);
        c.fillStyle = '#e7e1a3';
        c.fillRect(x + 11, y + 7, 3, 1);
        c.fillRect(x + 24, y + 13, 2, 1);
      }
    }
    // bottom rim shading for depth
    const bg = c.createLinearGradient(0, 84, 0, 112);
    bg.addColorStop(0, 'rgba(130, 114, 62, 0)');
    bg.addColorStop(1, 'rgba(130, 114, 62, .18)');
    c.fillStyle = bg;
    c.fillRect(0, 84, 288, 28);
  });

  /* ------------------------------------------------------------------
     Pipe art (pre-rendered gradient columns)
  ------------------------------------------------------------------ */
  const PIPE_STOPS = [
    [0.0, '#543847'],
    [0.05, '#543847'],
    [0.085, '#7da344'],
    [0.19, '#9dc854'],
    [0.32, '#c3e671'],
    [0.42, '#e0f988'],
    [0.48, '#e5fe8c'],
    [0.56, '#c7e972'],
    [0.70, '#9bc555'],
    [0.84, '#7aa147'],
    [0.93, '#543847'],
    [1.0, '#543847']
  ];

  function hexToRgb(hex) {
    const n = parseInt(hex.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  function pipeColor(t) {
    t = clamp(t, 0, 1);
    for (let i = 1; i < PIPE_STOPS.length; i++) {
      if (t <= PIPE_STOPS[i][0]) {
        const [t0, c0] = PIPE_STOPS[i - 1];
        const [t1, c1] = PIPE_STOPS[i];
        const mix = t1 === t0 ? 0 : (t - t0) / (t1 - t0);
        const a = hexToRgb(c0);
        const b = hexToRgb(c1);
        return `rgb(${Math.round(lerp(a[0], b[0], mix))},${Math.round(lerp(a[1], b[1], mix))},${Math.round(lerp(a[2], b[2], mix))})`;
      }
    }
    return PIPE_STOPS[PIPE_STOPS.length - 1][1];
  }

  function makePipeAsset(w, h, cap) {
    const cv = document.createElement('canvas');
    cv.width = w * RES;
    cv.height = h * RES;
    const c = cv.getContext('2d');
    c.scale(RES, RES);
    for (let x = 0; x < w; x++) {
      c.fillStyle = pipeColor(x / (w - 1));
      c.fillRect(x, 0, 1, h);
    }
    if (cap) {
      // top bevel line
      c.fillStyle = '#f0ffa8';
      c.fillRect(3, 2, w - 6, 2);
      c.fillStyle = 'rgba(255,255,255,.22)';
      c.fillRect(4, 4, 12, h - 9);
      // rounded bottom shade
      c.fillStyle = 'rgba(58, 82, 36, .34)';
      c.fillRect(3, h - 5, w - 6, 2);
      c.fillStyle = 'rgba(58, 82, 36, .2)';
      c.fillRect(3, h - 7, w - 6, 2);
    }
    return cv;
  }

  const pipeBodyAsset = makePipeAsset(PIPE_BODY_W, 2, false);
  const pipeCapAsset = makePipeAsset(PIPE_CAP_W, PIPE_CAP_H, true);

  /* ------------------------------------------------------------------
     Layout
  ------------------------------------------------------------------ */
  let logicalH = 512;
  let groundY = 400;
  let safeTopLogical = 0;
  let layout = null;

  function makeLayout() {
    const safe = safeTopLogical;
    const hudY = 14 + safe;
    const startY = groundY - 104;
    const titleStart = { x: 57, y: startY, w: 174, h: 42 };
    const logoTop = 54 + safe * 0.45;

    const titleBirdCy = (logoTop + 100 + titleStart.y) / 2;
    const title = {
      logoTop,
      line1Top: logoTop,
      line2Top: logoTop + 42,
      birdCy: titleBirdCy,
      start: titleStart,
      hintCy: startY + 42 + 17
    };

    const readyBase = groundY * 0.5;
    const handTop = readyBase + 54;
    const ready = {
      headingCy: Math.max(80 + safe * 0.5, groundY * 0.2),
      birdCy: readyBase,
      handTop,
      hintCy: handTop + 30 + 18
    };

    const panelTop = Math.max(48 + safe * 0.5, (groundY - 290) / 2 - 4);
    const board = { x: 46, y: panelTop + 46, w: 196, h: 158 };
    const playAgain = { x: 57, y: board.y + board.h + 18, w: 174, h: 40 };
    const gameover = {
      panelTop,
      titleCy: panelTop + 16,
      board,
      button: playAgain,
      hintCy: playAgain.y + playAgain.h + 16
    };

    const midY = Math.max(208 + safe, (safe + 44 + groundY) / 2 + 2);
    const overlay = {
      midY,
      titleCy: midY - 70,
      resume: { x: 62, y: midY - 26, w: 164, h: 42 },
      restart: { x: 78, y: midY + 28, w: 132, h: 36 },
      menu: { x: 94, y: midY + 74, w: 100, h: 24 }
    };

    const icons = {
      size: 26,
      pauseX: 14,
      pauseY: hudY,
      muteX: W - 14 - 26,
      muteY: hudY,
      bestPlaque: { x: 14, y: hudY, w: 86, h: 24 }
    };

    const pad = 7;
    const controlRects = {
      start: { x: titleStart.x - pad, y: titleStart.y - pad, w: titleStart.w + pad * 2, h: titleStart.h + pad * 2 + 4 },
      retry: { x: playAgain.x - pad, y: playAgain.y - pad, w: playAgain.w + pad * 2, h: playAgain.h + pad * 2 + 4 },
      pause: { x: icons.pauseX - 7, y: icons.pauseY - 7, w: 40, h: 42 },
      mute: { x: icons.muteX - 7, y: icons.muteY - 7, w: 40, h: 42 },
      resume: { x: overlay.resume.x - pad, y: overlay.resume.y - pad, w: overlay.resume.w + pad * 2, h: overlay.resume.h + pad * 2 + 4 },
      restart: { x: overlay.restart.x - pad, y: overlay.restart.y - pad, w: overlay.restart.w + pad * 2, h: overlay.restart.h + pad * 2 + 4 },
      menu: { x: overlay.menu.x - 6, y: overlay.menu.y - 4, w: overlay.menu.w + 12, h: overlay.menu.h + 8 }
    };

    return { safe, hudY, title, ready, gameover, overlay, icons, controlRects };
  }

  /* ------------------------------------------------------------------
     Game state
  ------------------------------------------------------------------ */
  let state = STATE.TITLE;
  let stateTime = 0;
  let time = 0;          // UI / animation clock, only advances for live states
  let scrollX = 0;
  let score = 0;
  let best = loadBest();
  let bestAtRunStart = best;
  let newBest = false;
  let bestToast = 0;
  let muted = loadMuted();
  let pausedFrom = STATE.PLAYING;
  let gameOverAt = -10;

  const bird = { x: BIRD_X, y: 0, vy: 0, rot: 0 };
  let pipes = [];
  let lastGapTop = null;
  let particles = [];
  let confetti = [];
  let scorePop = 0;
  let flash = 0;
  let shake = 0;

  let hoverAction = null;
  let pressedAction = null;
  let accumulator = 0;
  let audio = new GameAudio(muted);

  function readyBirdCenterY() {
    return layout.ready.birdCy + Math.sin(time * 3.1) * 5.5;
  }

  /* ------------------------------------------------------------------
     Resize + DOM hit areas
  ------------------------------------------------------------------ */
  function resize() {
    const rect = frameEl.getBoundingClientRect();
    if (rect.width < 2 || rect.height < 2) return;

    const css = getComputedStyle(frameEl);
    const safeTopPx = parseFloat(css.getPropertyValue('--safe-top')) || 0;

    const oldGround = groundY;
    logicalH = W * (rect.height / rect.width);
    groundY = logicalH - GROUND_H;
    safeTopLogical = safeTopPx * (logicalH / rect.height);

    const newH = Math.max(1, Math.round(logicalH * RES));
    if (canvas.width !== Math.round(W * RES) || canvas.height !== newH) {
      canvas.width = Math.round(W * RES);
      canvas.height = newH;
    }

    layout = makeLayout();

    // If the viewport changes (e.g. a phone address bar hides) while we are
    // flying, keep the bird and pipes in the same place relative to ground.
    const dy = groundY - oldGround;
    if (Math.abs(dy) > 0.01 && (state === STATE.PLAYING || state === STATE.DYING || state === STATE.GAMEOVER)) {
      bird.y += dy;
      for (const p of pipes) {
        p.gapTop += dy;
        p.gapBottom += dy;
      }
      if (state === STATE.GAMEOVER) bird.y = groundY - BIRD_H + 2;
    }

    syncControls();
  }

  function applyControlRect(btn, r) {
    btn.style.left = `${(r.x / W) * 100}%`;
    btn.style.top = `${(r.y / logicalH) * 100}%`;
    btn.style.width = `${(r.w / W) * 100}%`;
    btn.style.height = `${(r.h / logicalH) * 100}%`;
  }

  function syncControls() {
    if (!layout) return;
    const visible = {
      start: state === STATE.TITLE,
      retry: state === STATE.GAMEOVER,
      pause: state === STATE.PLAYING,
      mute: true,
      resume: state === STATE.PAUSED,
      restart: state === STATE.PAUSED,
      menu: state === STATE.PAUSED
    };

    for (const action of Object.keys(buttons)) {
      const btn = buttons[action];
      if (visible[action]) {
        btn.hidden = false;
        applyControlRect(btn, layout.controlRects[action]);
      } else {
        btn.hidden = true;
      }
    }

    const muteBtn = buttons.mute;
    muteBtn.setAttribute('aria-pressed', muted ? 'true' : 'false');
    muteBtn.setAttribute('aria-label', muted ? 'Unmute sound' : 'Mute sound');
  }

  function announce(message) {
    if (!srStatus) return;
    srStatus.textContent = '';
    window.setTimeout(() => {
      srStatus.textContent = message;
    }, 40);
  }

  function blurFocus() {
    const el = document.activeElement;
    if (el && el !== document.body && typeof el.blur === 'function') el.blur();
  }

  /* ------------------------------------------------------------------
     Game flow
  ------------------------------------------------------------------ */
  function gapBounds() {
    const min = PIPE_MARGIN;
    const max = Math.max(min + 8, groundY - PIPE_GAP - PIPE_MARGIN);
    return [min, max];
  }

  function nextGapTop(prev) {
    const [min, max] = gapBounds();
    if (prev == null) {
      return Math.round(clamp(groundY * 0.37, min, max));
    }
    const limit = Math.min(72, (max - min) / 2);
    const raw = rand(min, max);
    return Math.round(clamp(raw, prev - limit, prev + limit));
  }

  function makePipe(x, gapTop) {
    return {
      x,
      gapTop,
      gapBottom: gapTop + PIPE_GAP,
      scored: false
    };
  }

  function seedPipes() {
    pipes = [];
    lastGapTop = null;
    const first = makePipe(W + 12, nextGapTop(null));
    pipes.push(first);
    lastGapTop = first.gapTop;
    while (pipes[pipes.length - 1].x < W + 28) {
      const g = nextGapTop(lastGapTop);
      const p = makePipe(pipes[pipes.length - 1].x + PIPE_SPACING, g);
      pipes.push(p);
      lastGapTop = g;
    }
  }

  function resetRunState() {
    score = 0;
    newBest = false;
    scorePop = 0;
    bestToast = 0;
    flash = 0;
    shake = 0;
    pipes = [];
    particles = [];
    confetti = [];
    lastGapTop = null;
    accumulator = 0;
    bird.vy = 0;
    bird.rot = 0;
    scrollX = 0;
    stateTime = 0;
  }

  function goToTitle() {
    resetRunState();
    state = STATE.TITLE;
    hoverAction = null;
    pressedAction = null;
    blurFocus();
    syncControls();
    announce('Flappy Bird. Press Space, click, or tap Start to play.');
  }

  function startToReady() {
    resetRunState();
    state = STATE.READY;
    hoverAction = null;
    pressedAction = null;
    blurFocus();
    bird.y = layout.ready.birdCy - BIRD_H / 2;
    audio.unlock();
    audio.ui();
    syncControls();
    announce('Get ready. Tap, click or press Space to flap.');
  }

  function startPlaying() {
    if (state !== STATE.READY) return;
    state = STATE.PLAYING;
    stateTime = 0;
    accumulator = 0;
    score = 0;
    newBest = false;
    bestAtRunStart = best;
    bestToast = 0;
    scorePop = 0;
    particles = [];
    confetti = [];
    flash = 0;
    shake = 0;
    scrollX = 0;
    bird.y = layout.ready.birdCy - BIRD_H / 2;
    bird.vy = FLAP_V;
    bird.rot = -0.42;
    seedPipes();
    syncControls();
    flapSound();
    announce('Go! Score 0.');
  }

  function flapSound() {
    audio.unlock();
    audio.flap();
    spawnFlapParticles();
  }

  function flap() {
    if (state !== STATE.PLAYING) return;
    bird.vy = FLAP_V;
    bird.rot = -0.44;
    flapSound();
  }

  function addScore() {
    score++;
    scorePop = 1;
    if (score > bestAtRunStart) {
      newBest = true;
      if (bestToast <= 0.01) bestToast = 1.7;
    }
    audio.score();
    announce(`Score ${score}`);
  }

  function pauseGame(auto) {
    if (state !== STATE.PLAYING) return;
    pausedFrom = STATE.PLAYING;
    state = STATE.PAUSED;
    stateTime = 0;
    pressedAction = null;
    hoverAction = null;
    if (!auto) audio.ui();
    syncControls();
    if (!auto && buttons.resume) {
      try { buttons.resume.focus({ preventScroll: true }); } catch (_) { /* older browsers */ }
    }
    announce('Paused. Press P, Escape or tap Resume.');
  }

  function resumeGame() {
    if (state !== STATE.PAUSED) return;
    state = pausedFrom;
    stateTime = 0;
    accumulator = 0;
    audio.unlock();
    audio.ui();
    blurFocus();
    syncControls();
    announce(`Resumed. Score ${score}.`);
  }

  function toggleMute() {
    muted = !muted;
    audio.unlock();
    audio.setMuted(muted);
    saveMuted(muted);
    syncControls();
    if (!muted) audio.ui();
    announce(muted ? 'Sound muted.' : 'Sound on.');
  }

  function spawnFlapParticles() {
    const bx = bird.x + 7;
    const by = bird.y + 13;
    for (let i = 0; i < 3; i++) {
      particles.push({
        x: bx + rand(-4, 4),
        y: by + rand(-4, 6),
        vx: -rand(35, 95),
        vy: rand(-18, 48),
        gravity: 110,
        life: rand(0.28, 0.48),
        maxLife: 0.5,
        size: Math.random() < 0.35 ? 2 : 1.5,
        color: Math.random() < 0.55 ? '#fffdf4' : '#fad78c',
        kind: 'feather'
      });
    }
  }

  function spawnDeathFeathers() {
    const bx = bird.x + BIRD_W / 2;
    const by = bird.y + BIRD_H / 2;
    for (let i = 0; i < 9; i++) {
      const ang = rand(-Math.PI, 0);
      const sp = rand(35, 115);
      particles.push({
        x: bx + rand(-7, 7),
        y: by + rand(-5, 5),
        vx: Math.cos(ang) * sp - 25,
        vy: Math.sin(ang) * sp - 20,
        gravity: 320,
        life: rand(0.45, 0.85),
        maxLife: 0.85,
        size: Math.random() < 0.5 ? 2.5 : 2,
        color: choose(['#fffdf4', '#fad78c', '#f8b733']),
        kind: 'feather'
      });
    }
  }

  function spawnConfetti() {
    const colors = ['#f8b733', '#fffef2', '#ef6a35', '#9ce659', '#54c7d1', '#fad78c'];
    for (let i = 0; i < 38; i++) {
      confetti.push({
        x: rand(0, W),
        y: rand(-logicalH * 0.45, -8),
        vx: rand(-26, 26),
        vy: rand(48, 118),
        w: 2 + ((Math.random() * 3) | 0),
        h: 2 + ((Math.random() * 2) | 0),
        color: colors[i % colors.length],
        phase: rand(0, Math.PI * 2),
        spin: rand(3, 8),
        life: rand(2.8, 4.2)
      });
    }
  }

  function die(reason) {
    if (state !== STATE.PLAYING) return;
    spawnDeathFeathers();
    flash = 1;
    shake = 1;
    state = STATE.DYING;
    stateTime = 0;
    hoverAction = null;
    pressedAction = null;
    blurFocus();

    audio.hit();
    if (reason === 'ground') {
      bird.y = groundY - BIRD_H;
      bird.rot = Math.PI / 2;
      finishGameOver();
    } else {
      bird.vy = -165;
      audio.die();
      syncControls();
    }
  }

  function finishGameOver() {
    const earnedNewBest = score > best;
    if (earnedNewBest) {
      best = score;
      saveBest(best);
      newBest = true;
    } else {
      newBest = false;
    }

    bird.y = Math.min(bird.y, groundY - BIRD_H + 2);
    bird.rot = Math.PI / 2;
    state = STATE.GAMEOVER;
    stateTime = 0;
    gameOverAt = time;
    pipes.length && pipes.forEach(p => { p.scored = true; });
    if (newBest && score > 0) {
      spawnConfetti();
      audio.tone({ freq: 1319, endFreq: 1976, dur: 0.12, type: 'triangle', vol: 0.12, delay: 0.25 });
    }
    syncControls();
    const medal = medalFor(score);
    announce(
      newBest && score > 0
        ? `Game over. New best score ${score}!${medal ? ` ${medal.name} medal.` : ''} Press Space or Play Again to retry.`
        : `Game over. Score ${score}. Best ${best}.${medal ? ` ${medal.name} medal.` : ''} Press Space or Play Again to retry.`
    );
  }

  function primaryAction() {
    audio.unlock();
    switch (state) {
      case STATE.TITLE:
        startToReady();
        break;
      case STATE.READY:
        startPlaying();
        break;
      case STATE.PLAYING:
        flap();
        break;
      case STATE.PAUSED:
        resumeGame();
        break;
      case STATE.GAMEOVER:
        if (time - gameOverAt > 0.45) startToReady();
        break;
      default:
        break;
    }
  }

  function doAction(action) {
    audio.unlock();
    switch (action) {
      case 'start':
        if (state === STATE.TITLE) startToReady();
        break;
      case 'retry':
        if (state === STATE.GAMEOVER && time - gameOverAt > 0.45) startToReady();
        break;
      case 'pause':
        if (state === STATE.PLAYING) pauseGame(false);
        break;
      case 'mute':
        toggleMute();
        break;
      case 'resume':
        resumeGame();
        break;
      case 'restart':
        if (state === STATE.PAUSED) startToReady();
        break;
      case 'menu':
        if (state === STATE.PAUSED) goToTitle();
        break;
      default:
        break;
    }
  }

  /* ------------------------------------------------------------------
     Fixed-step gameplay update
  ------------------------------------------------------------------ */
  function overlaps(ax, ay, aw, ah, bx, by, bw, bh) {
    return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
  }

  function collidesWithWorld() {
    const bx = bird.x + 6;
    const by = bird.y + 4;
    const bw = 22;
    const bh = 17;

    if (by + bh >= groundY) return 'ground';

    for (const p of pipes) {
      if (p.x > bx + bw || p.x + PIPE_CAP_W < bx) continue;
      // top cap + shaft
      if (overlaps(bx, by, bw, bh, p.x, p.gapTop - PIPE_CAP_H, PIPE_CAP_W, PIPE_CAP_H)) return 'pipe';
      if (overlaps(bx, by, bw, bh, p.x + PIPE_INSET, -2000, PIPE_BODY_W, p.gapTop - PIPE_CAP_H + 2000)) return 'pipe';
      // bottom cap + shaft
      if (overlaps(bx, by, bw, bh, p.x, p.gapBottom, PIPE_CAP_W, PIPE_CAP_H)) return 'pipe';
      if (overlaps(bx, by, bw, bh, p.x + PIPE_INSET, p.gapBottom + PIPE_CAP_H, PIPE_BODY_W, groundY - (p.gapBottom + PIPE_CAP_H) + 4)) return 'pipe';
    }
    return null;
  }

  function updatePlaying(dt) {
    bird.vy = Math.min(bird.vy + GRAVITY * dt, MAX_FALL);
    bird.y += bird.vy * dt;
    if (bird.y < -22) {
      bird.y = -22;
      if (bird.vy < 0) bird.vy = 0;
    }

    const target = bird.vy < 0 ? -0.44 : clamp(-0.44 + (bird.vy / 520) * 2.0, -0.44, 1.56);
    bird.rot += (target - bird.rot) * Math.min(1, dt * 13);

    scrollX += PIPE_SPEED * dt;
    for (const p of pipes) p.x -= PIPE_SPEED * dt;

    const hit = collidesWithWorld();
    if (hit) {
      die(hit);
      return;
    }

    for (const p of pipes) {
      if (!p.scored && p.x + PIPE_CAP_W < bird.x + 5) {
        p.scored = true;
        addScore();
      }
    }

    while (pipes.length && pipes[0].x < -PIPE_CAP_W - 24) pipes.shift();

    const last = pipes[pipes.length - 1];
    if (!last || last.x < W + 28) {
      const nx = last ? last.x + PIPE_SPACING : W + 12;
      const g = nextGapTop(last ? last.gapTop : null);
      pipes.push(makePipe(nx, g));
      lastGapTop = g;
    }
  }

  function updateDying(dt) {
    bird.vy = Math.min(bird.vy + GRAVITY * 0.9 * dt, MAX_FALL);
    bird.y += bird.vy * dt;
    bird.rot = Math.min(Math.PI / 2, bird.rot + dt * 7.2);
    if (bird.y + BIRD_H >= groundY) {
      bird.y = groundY - BIRD_H;
      bird.rot = Math.PI / 2;
      audio.thud();
      finishGameOver();
    }
  }

  function updateFreeObjects(dt) {
    if (state === STATE.PAUSED) return;

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      p.vy += (p.gravity || 0) * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }

    if (state === STATE.GAMEOVER) {
      for (let i = confetti.length - 1; i >= 0; i--) {
        const c = confetti[i];
        c.life -= dt;
        if (c.life <= 0 || c.y > logicalH + 12) {
          confetti.splice(i, 1);
          continue;
        }
        c.y += c.vy * dt;
        c.x += (c.vx + Math.sin(time * c.spin + c.phase) * 26) * dt;
        if (c.x < -8) c.x = W + 6;
        if (c.x > W + 8) c.x = -6;
      }
    }

    scorePop = Math.max(0, scorePop - dt * 5.4);
    bestToast = Math.max(0, bestToast - dt);
    flash = Math.max(0, flash - dt * 6.2);
    shake = Math.max(0, shake - dt * 6.5);
  }

  /* ------------------------------------------------------------------
     Drawing — world
  ------------------------------------------------------------------ */
  function drawTile(c, tile, tileW, tileH, y, offset) {
    const off = Math.round(mod(offset, tileW) * RES) / RES;
    c.save();
    c.imageSmoothingEnabled = false;
    for (let x = -off; x < W; x += tileW) {
      c.drawImage(tile, x, y, tileW, tileH);
    }
    c.restore();
  }

  function drawPipe(c, p) {
    const x = Math.round(p.x * RES) / RES;
    const topCapY = Math.round((p.gapTop - PIPE_CAP_H) * RES) / RES;
    const topBodyEnd = Math.max(0, topCapY);
    const botCapY = Math.round(p.gapBottom * RES) / RES;
    const botBodyY = botCapY + PIPE_CAP_H;

    c.save();
    c.imageSmoothingEnabled = false;

    // top pipe shaft
    if (topBodyEnd > 0) {
      c.drawImage(pipeBodyAsset, x + PIPE_INSET, 0, PIPE_BODY_W, topBodyEnd);
      // shade where the shaft meets the cap
      c.fillStyle = 'rgba(52, 72, 34, .22)';
      c.fillRect(x + PIPE_INSET, Math.max(0, topBodyEnd - 3), PIPE_BODY_W, 3);
    }
    // top pipe lip
    c.drawImage(pipeCapAsset, x, topCapY, PIPE_CAP_W, PIPE_CAP_H);

    // bottom pipe lip
    c.drawImage(pipeCapAsset, x, botCapY, PIPE_CAP_W, PIPE_CAP_H);
    // bottom pipe shaft
    if (groundY > botBodyY) {
      c.drawImage(pipeBodyAsset, x + PIPE_INSET, botBodyY, PIPE_BODY_W, groundY - botBodyY + 2);
      c.fillStyle = 'rgba(52, 72, 34, .2)';
      c.fillRect(x + PIPE_INSET, botBodyY, PIPE_BODY_W, 3);
    }
    // thin dark edge under top lip and above bottom lip for separation
    c.fillStyle = 'rgba(59, 37, 52, .45)';
    c.fillRect(x + 2, topCapY + PIPE_CAP_H - 1, PIPE_CAP_W - 4, 1);
    c.restore();
  }

  function birdFrameForState() {
    if (state === STATE.TITLE) return Math.floor(time * 7) % 3;
    if (state === STATE.READY) return Math.floor(time * 7.5) % 3;
    if (state === STATE.PLAYING) {
      return bird.vy < 30 ? Math.floor(time * 15) % 3 : 1;
    }
    if (state === STATE.PAUSED) {
      return bird.vy < 30 ? Math.floor(time * 15) % 3 : 1;
    }
    return 1;
  }

  function drawGameBird(c) {
    if (state === STATE.TITLE) return;

    if (state === STATE.READY) {
      const cy = readyBirdCenterY();
      drawBirdSprite(c, birdFrameForState(), bird.x, cy - BIRD_H / 2, 1, Math.sin(time * 3.1 + 0.7) * 0.07);
      return;
    }

    if (state === STATE.PLAYING || state === STATE.PAUSED || state === STATE.DYING || state === STATE.GAMEOVER) {
      drawBirdSprite(c, birdFrameForState(), bird.x, bird.y, 1, bird.rot);
    }
  }

  function drawParticles(c) {
    c.save();
    for (const p of particles) {
      const a = clamp(p.life / (p.maxLife || 0.5), 0, 1);
      c.globalAlpha = a;
      c.fillStyle = p.color;
      c.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
    }
    c.restore();
  }

  function drawConfetti(c) {
    c.save();
    for (const q of confetti) {
      const a = clamp(q.life / 0.6, 0, 1);
      c.globalAlpha = a;
      c.fillStyle = q.color;
      const wob = Math.abs(Math.cos(time * q.spin + q.phase));
      const hh = Math.max(1, Math.round(q.h * (0.45 + wob * 0.75)));
      c.fillRect(Math.round(q.x), Math.round(q.y), q.w, hh);
    }
    c.restore();
  }

  function drawWorld(c) {
    // sky gradient
    const sky = c.createLinearGradient(0, 0, 0, groundY);
    sky.addColorStop(0, '#48b8c5');
    sky.addColorStop(0.55, '#59c7d1');
    sky.addColorStop(1, '#7ed9df');
    c.fillStyle = sky;
    c.fillRect(0, 0, W, logicalH);

    // warm sand under the ground strip (also covers tiny shake gaps)
    c.fillStyle = '#ded895';
    c.fillRect(0, groundY, W, GROUND_H + 8);

    const shakeX = shake > 0 ? Math.sin(time * 113) * shake * 2.6 : 0;
    const shakeY = shake > 0 ? Math.cos(time * 97) * shake * 2.2 : 0;

    c.save();
    c.translate(shakeX, shakeY);

    drawTile(c, cloudTile, 288, 96, groundY - 116, scrollX * 0.055 + time * 1.25);
    drawTile(c, cityTile, 288, 92, groundY - 92, scrollX * 0.22);
    drawTile(c, bushTile, 288, 56, groundY - 50, scrollX * 0.5);

    c.save();
    c.imageSmoothingEnabled = false;
    for (const p of pipes) drawPipe(c, p);
    c.restore();

    drawTile(c, groundTile, 288, 112, groundY, scrollX);

    drawParticles(c);
    drawGameBird(c);

    c.restore();

    // impact flash
    if (flash > 0.001) {
      c.save();
      c.globalAlpha = clamp(flash * 0.65, 0, 0.65);
      c.fillStyle = '#fffdf6';
      c.fillRect(0, 0, W, logicalH);
      c.restore();
    }
  }

  /* ------------------------------------------------------------------
     Drawing — UI pieces
  ------------------------------------------------------------------ */
  function drawButton(c, rect, label, opts = {}) {
    const variant = opts.variant || 'primary';
    const action = opts.action || null;
    const pressed = action && pressedAction === action;
    const hovered = action && hoverAction === action;
    const x = rect.x;
    const y = rect.y + (pressed ? 3 : 0);
    const w = rect.w;
    const h = rect.h;

    if (!pressed) cutRect(c, x, rect.y + 5, w, h, 4, 'rgba(49, 30, 41, .55)');
    cutRect(c, x, y, w, h, 4, '#543847');

    let g;
    if (variant === 'primary') {
      g = c.createLinearGradient(0, y + 3, 0, y + h - 3);
      g.addColorStop(0, hovered ? '#ffe37e' : '#ffd65c');
      g.addColorStop(1, hovered ? '#f7a838' : '#ee9428');
    } else {
      g = c.createLinearGradient(0, y + 3, 0, y + h - 3);
      g.addColorStop(0, hovered ? '#fcf6d6' : '#f2eab9');
      g.addColorStop(1, hovered ? '#eae0a6' : '#d9d08f');
    }
    cutRect(c, x + 3, y + 3, w - 6, h - 6, 3, g);

    // top gloss + inner shade
    c.fillStyle = variant === 'primary' ? 'rgba(255,255,255,.45)' : 'rgba(255,255,255,.58)';
    c.fillRect(x + 8, y + 4, w - 16, 2);
    c.fillStyle = 'rgba(255,255,255,.28)';
    c.fillRect(x + 5, y + 8, 2, 4);
    c.fillRect(x + w - 7, y + 8, 2, 4);
    c.fillStyle = variant === 'primary' ? 'rgba(112, 52, 24, .2)' : 'rgba(102, 86, 46, .18)';
    c.fillRect(x + 8, y + h - 7, w - 16, 2);

    const size = opts.size || 22;
    const family = opts.family || FONT_PIXEL;
    const weight = opts.weight || 700;
    textCenter(c, label, x + w / 2, y + h / 2 - 1, {
      size,
      family,
      weight,
      fill: variant === 'primary' ? '#fffef4' : '#fffef6',
      outline: 3,
      outlineColor: '#543847',
      shadowFill: variant === 'primary' ? 'rgba(88, 42, 28, .45)' : 'rgba(74, 58, 36, .35)',
      shadowStroke: 'rgba(84, 56, 71, 0)',
      shadowY: 2
    });
  }

  function drawIconButton(c, x, y, type) {
    const s = 26;
    const action = type === 'pause' ? 'pause' : 'mute';
    const pressed = pressedAction === action;
    const hovered = hoverAction === action;
    const yy = y + (pressed ? 1 : 0);

    if (!pressed) cutRect(c, x, y + 3, s, s, 3, 'rgba(49, 30, 41, .4)');
    cutRect(c, x, yy, s, s, 3, '#543847');

    const g = c.createLinearGradient(0, yy + 2, 0, yy + s - 2);
    if (type === 'mute' && muted) {
      g.addColorStop(0, hovered ? '#eadfbb' : '#d9caa0');
      g.addColorStop(1, hovered ? '#c5b481' : '#b6a272');
    } else {
      g.addColorStop(0, hovered ? '#ffe37e' : '#ffd65c');
      g.addColorStop(1, hovered ? '#f7a838' : '#ee9428');
    }
    cutRect(c, x + 2, yy + 2, s - 4, s - 4, 2, g);
    c.fillStyle = 'rgba(255,255,255,.42)';
    c.fillRect(x + 6, yy + 3, s - 12, 2);

    if (type === 'pause') {
      c.fillStyle = 'rgba(84,56,71,.35)';
      c.fillRect(x + 8, yy + 8, 4, 12);
      c.fillRect(x + 14, yy + 8, 4, 12);
      c.fillStyle = '#fffdf2';
      c.fillRect(x + 8, yy + 7, 4, 12);
      c.fillRect(x + 14, yy + 7, 4, 12);
      c.fillStyle = 'rgba(255,255,255,.55)';
      c.fillRect(x + 8, yy + 7, 1, 12);
      c.fillRect(x + 14, yy + 7, 1, 12);
      return;
    }

    // speaker
    c.fillStyle = '#fffdf2';
    c.fillRect(x + 6, yy + 11, 3, 5);
    c.fillRect(x + 9, yy + 9, 2, 9);
    c.fillRect(x + 11, yy + 7, 3, 13);

    if (!muted) {
      c.strokeStyle = '#fffdf2';
      c.lineWidth = 2;
      c.lineCap = 'round';
      c.beginPath();
      c.arc(x + 11, yy + 13.5, 5.8, -0.85, 0.85);
      c.stroke();
      c.beginPath();
      c.arc(x + 11, yy + 13.5, 9.8, -0.85, 0.85);
      c.stroke();
    } else {
      // diagonal muted slash with a chunky outline
      c.strokeStyle = '#543847';
      c.lineWidth = 5.2;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(x + 6.5, yy + 6.5);
      c.lineTo(x + 19.5, yy + 19.5);
      c.stroke();
      c.strokeStyle = '#f15a3a';
      c.lineWidth = 2.8;
      c.beginPath();
      c.moveTo(x + 6.5, yy + 6.5);
      c.lineTo(x + 19.5, yy + 19.5);
      c.stroke();
    }
  }

  function drawSparkle(c, x, y, r, color, alpha) {
    c.save();
    c.globalAlpha = clamp(alpha, 0, 1);
    c.fillStyle = color;
    c.fillRect(Math.round(x - r), Math.round(y - 1), r * 2, 2);
    c.fillRect(Math.round(x - 1), Math.round(y - r), 2, r * 2);
    if (r >= 3) {
      c.fillRect(Math.round(x - 2), Math.round(y - 2), 4, 4);
    }
    c.restore();
  }

  function drawTitleUI(c) {
    const t = layout.title;
    const pad = 2;

    // sparkles twinkling around the logo
    const sparkles = [
      [38, t.logoTop + 22, 3],
      [250, t.logoTop + 30, 2.5],
      [222, t.logoTop + 6, 2],
      [58, t.logoTop + 88, 2.2],
      [242, t.logoTop + 100, 2.8],
      [28, t.logoTop + 120, 1.8]
    ];
    for (let i = 0; i < sparkles.length; i++) {
      const [sx, sy, sr] = sparkles[i];
      const tw = 0.5 + 0.5 * Math.sin(time * 2.3 + i * 1.7);
      drawSparkle(c, sx, sy, sr, i % 2 ? '#fffdf2' : '#ffe789', 0.35 + tw * 0.65);
    }

    const logoOpts = {
      weight: 700,
      family: FONT_PIXEL,
      outline: 4,
      outlineColor: '#5a352e',
      shadowFill: '#ef8b2c',
      shadowStroke: '#4a2925',
      shadowY: 4,
      gradient: ['#fffef5', '#ffe5a2']
    };
    textTop(c, 'Flappy', W / 2, t.line1Top, { ...logoOpts, size: 52 });
    textTop(c, 'Bird', W / 2, t.line2Top, { ...logoOpts, size: 61 });

    // hero bird (2× size, hovering)
    const bob = Math.sin(time * 2.35) * 5.2;
    const heroW = BIRD_W * 2;
    const heroH = BIRD_H * 2;
    const hx = W / 2 - heroW / 2 + 2;
    const hy = t.birdCy - heroH / 2 + bob;
    // little flight dashes trailing behind
    c.save();
    c.fillStyle = 'rgba(255, 251, 228, .6)';
    for (let i = 0; i < 3; i++) {
      const len = 8 - i * 2;
      const px = hx - 14 - i * 9 - ((time * 22 + i * 7) % 9);
      const py = hy + 23 + bob * 0.2 - i * 6;
      c.globalAlpha = 0.6 - i * 0.16;
      c.fillRect(Math.round(px), Math.round(py), len, 2);
    }
    c.restore();

    drawBirdSprite(c, birdFrameForState(), hx, hy, 2, -0.06 + Math.sin(time * 2.35 + 0.4) * 0.045);

    // Start button
    drawButton(c, t.start, 'START', { variant: 'primary', action: 'start', size: 23 });

    // hint
    const hint = coarsePointer ? 'TAP START TO FLY' : 'CLICK START OR PRESS SPACE';
    textCenter(c, hint, W / 2, t.hintCy, {
      size: coarsePointer ? 13 : 12,
      weight: 700,
      fill: '#fffdf2',
      outline: 2.6,
      outlineColor: '#543847',
      shadowFill: 'rgba(45, 40, 45, .5)',
      shadowY: 1.5
    });

    // best score plaque (top-left)
    const bp = layout.icons.bestPlaque;
    drawBestPlaque(c, bp);
  }

  function drawBestPlaque(c, bp) {
    cutRect(c, bp.x, bp.y + 2, bp.w, bp.h, 3, 'rgba(49, 30, 41, .3)');
    cutRect(c, bp.x, bp.y, bp.w, bp.h, 3, '#543847');
    const g = c.createLinearGradient(0, bp.y + 2, 0, bp.y + bp.h - 2);
    g.addColorStop(0, '#f5edc0');
    g.addColorStop(1, '#dcd48f');
    cutRect(c, bp.x + 2, bp.y + 2, bp.w - 4, bp.h - 4, 2, g);
    c.fillStyle = 'rgba(255,255,255,.45)';
    c.fillRect(bp.x + 6, bp.y + 3, bp.w - 12, 2);
    textCenter(c, `BEST ${best}`, bp.x + bp.w / 2, bp.y + bp.h / 2 + 0.5, {
      size: 12.5,
      weight: 700,
      fill: '#6a4a36'
    });
  }

  function drawHand(c, cx, topY) {
    const bob = Math.sin(time * 4.2) * 1.6;
    const x = cx - 13;
    const y = topY + bob;

    // fingertip ripples
    c.save();
    for (let i = 0; i < 2; i++) {
      const p = mod(time * 0.85 + i * 0.5, 1);
      const radius = 7 + p * 21;
      c.globalAlpha = (1 - p) * 0.7;
      c.strokeStyle = '#fffdf2';
      c.lineWidth = 2;
      c.beginPath();
      c.arc(x + 16, y + 4, radius, -Math.PI * 0.85, -Math.PI * 0.15);
      c.stroke();
    }
    c.restore();

    c.save();
    c.imageSmoothingEnabled = false;
    c.drawImage(handSprite, x, y, 26, 30);
    c.restore();
  }

  function drawReadyUI(c) {
    const r = layout.ready;

    textCenter(c, 'Get Ready!', W / 2, r.headingCy, {
      size: 30,
      weight: 700,
      family: FONT_PIXEL,
      gradient: ['#f8ffb8', '#86d23b'],
      outline: 3.2,
      outlineColor: '#fffdf3',
      shadowFill: '#3f5a2f',
      shadowStroke: '#3f5a2f',
      shadowY: 3
    });

    drawHand(c, W / 2, r.handTop);

    const hint = coarsePointer ? 'TAP TO FLAP' : 'CLICK OR PRESS SPACE';
    textCenter(c, hint, W / 2, r.hintCy, {
      size: coarsePointer ? 19 : 16,
      weight: 700,
      fill: '#fffdf2',
      outline: 3,
      outlineColor: '#543847',
      shadowFill: 'rgba(45, 40, 45, .55)',
      shadowY: 2
    });
  }

  function drawScoreDigits(c, value, cx, cy, scale) {
    c.save();
    c.translate(cx, cy);
    c.scale(scale, scale);
    textCenter(c, String(value), 0, 0, {
      size: 27,
      weight: 400,
      family: FONT_ARCADE,
      fill: '#fffdf4',
      outline: 4,
      outlineColor: '#543847',
      shadowFill: '#2c4b50',
      shadowStroke: '#543847',
      shadowY: 3
    });
    c.restore();
  }

  function drawHud(c) {
    const hudY = layout.hudY;
    const cy = layout.hudY + 26;
    const pop = 1 + 0.26 * scorePop;
    drawScoreDigits(c, score, W / 2, cy, pop);

    if (scorePop > 0.01) {
      c.save();
      const R = 32 + (1 - scorePop) * 16;
      for (let i = 0; i < 6; i++) {
        const a = -Math.PI * 0.9 + (i / 6) * Math.PI * 1.8;
        const sx = W / 2 + Math.cos(a) * R;
        const sy = cy + Math.sin(a) * R * 0.55;
        drawSparkle(c, sx, sy, i % 2 ? 2 : 3, '#fff3a1', scorePop);
      }
      c.restore();
    }

    if (bestToast > 0 && newBest && score > 0) {
      const a = clamp(bestToast / 0.35, 0, 1);
      textCenter(c, 'NEW BEST!', W / 2, cy + 27, {
        size: 13,
        weight: 700,
        fill: '#ffe36a',
        outline: 2.5,
        outlineColor: '#543847',
        shadowFill: 'rgba(43, 35, 40, .5)',
        shadowY: 1.5,
        alpha: a
      });
    }

    drawIconButton(c, layout.icons.pauseX, layout.icons.pauseY, 'pause');
    drawIconButton(c, layout.icons.muteX, layout.icons.muteY, 'mute');
  }

  function drawPauseUI(c) {
    const ov = layout.overlay;
    c.save();
    c.fillStyle = 'rgba(24, 51, 64, .62)';
    c.fillRect(0, 0, W, logicalH);
    c.restore();

    textCenter(c, 'PAUSED', W / 2, ov.titleCy, {
      size: 42,
      weight: 700,
      gradient: ['#fffef5', '#ffe5a2'],
      outline: 4,
      outlineColor: '#543847',
      shadowFill: '#2b454b',
      shadowY: 4
    });

    drawButton(c, ov.resume, 'RESUME', { variant: 'primary', action: 'resume', size: 22 });
    drawButton(c, ov.restart, 'RESTART', { variant: 'tan', action: 'restart', size: 18 });
    textCenter(c, 'MAIN MENU', W / 2, ov.menu.y + ov.menu.h / 2, {
      size: 14,
      weight: 700,
      fill: '#fffdf2',
      outline: 2.5,
      outlineColor: '#543847',
      shadowFill: 'rgba(30, 36, 42, .5)',
      shadowY: 1.5
    });

    // keep sound reachable while paused
    drawIconButton(c, layout.icons.muteX, layout.icons.muteY, 'mute');
  }

  const MEDALS = {
    bronze: { name: 'BRONZE', a: '#f0ad77', b: '#b96b3f', c: '#8c4b2a', star: '#ffe2c2', text: '#915735' },
    silver: { name: 'SILVER', a: '#f4fbfd', b: '#aebfc6', c: '#7d929c', star: '#ffffff', text: '#6d8089' },
    gold: { name: 'GOLD', a: '#fff08a', b: '#f2b62c', c: '#b97f16', star: '#fff8c5', text: '#9d721b' },
    platinum: { name: 'PLATINUM', a: '#e9fcff', b: '#9edbe8', c: '#64a8be', star: '#ffffff', text: '#5a8fa1' }
  };

  function medalFor(value) {
    if (value >= 40) return { key: 'platinum', ...MEDALS.platinum };
    if (value >= 30) return { key: 'gold', ...MEDALS.gold };
    if (value >= 20) return { key: 'silver', ...MEDALS.silver };
    if (value >= 10) return { key: 'bronze', ...MEDALS.bronze };
    return null;
  }

  function drawStarPath(c, cx, cy, outer, inner, points = 5) {
    c.beginPath();
    for (let i = 0; i < points * 2; i++) {
      const r = i % 2 === 0 ? outer : inner;
      const a = -Math.PI / 2 + (i * Math.PI) / points;
      const px = cx + Math.cos(a) * r;
      const py = cy + Math.sin(a) * r;
      if (i === 0) c.moveTo(px, py);
      else c.lineTo(px, py);
    }
    c.closePath();
  }

  function drawMedal(c, cx, cy, medal) {
    const r = 22;
    if (!medal) {
      // empty recessed slot
      c.save();
      c.beginPath();
      c.arc(cx, cy, r - 1, 0, Math.PI * 2);
      c.fillStyle = '#cec689';
      c.fill();
      c.lineWidth = 2;
      c.strokeStyle = 'rgba(146, 132, 82, .7)';
      c.beginPath();
      c.arc(cx, cy, r - 3, 0.15, Math.PI * 0.95);
      c.stroke();
      c.strokeStyle = 'rgba(255, 252, 222, .6)';
      c.beginPath();
      c.arc(cx, cy, r - 3, Math.PI * 1.1, Math.PI * 1.9);
      c.stroke();
      c.restore();
      return;
    }

    c.save();
    // dark rim
    c.beginPath();
    c.arc(cx, cy, r, 0, Math.PI * 2);
    c.fillStyle = '#543847';
    c.fill();
    // metal disc
    const g = c.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
    g.addColorStop(0, medal.a);
    g.addColorStop(0.5, medal.b);
    g.addColorStop(1, medal.c);
    c.beginPath();
    c.arc(cx, cy, r - 3, 0, Math.PI * 2);
    c.fillStyle = g;
    c.fill();
    // inner ring
    c.lineWidth = 2.2;
    c.strokeStyle = 'rgba(255,255,255,.45)';
    c.beginPath();
    c.arc(cx, cy, r - 7, Math.PI * 0.95, Math.PI * 1.95);
    c.stroke();
    c.strokeStyle = 'rgba(70, 45, 40, .28)';
    c.beginPath();
    c.arc(cx, cy, r - 7, Math.PI * 0.0, Math.PI * 0.95);
    c.stroke();
    // star
    drawStarPath(c, cx, cy + 1, 9.2, 4.1, 5);
    c.fillStyle = medal.star;
    c.fill();
    c.lineWidth = 1.2;
    c.strokeStyle = 'rgba(84, 56, 71, .55)';
    c.stroke();
    // white glint
    c.strokeStyle = 'rgba(255,255,255,.8)';
    c.lineWidth = 2;
    c.lineCap = 'round';
    c.beginPath();
    c.arc(cx, cy, r - 5, Math.PI * 1.1, Math.PI * 1.45);
    c.stroke();
    c.restore();

    // tiny sparkle top-left
    drawSparkle(c, cx - 16, cy - 16, 2.5, '#ffffff', 0.95);
  }

  function drawGameOverUI(c) {
    const g = layout.gameover;
    const appear = easeOutBack(clamp(stateTime / 0.32, 0, 1));
    const fade = easeOutCubic(clamp(stateTime / 0.22, 0, 1));
    const slideY = (1 - easeOutCubic(clamp(stateTime / 0.28, 0, 1))) * -14;

    drawConfetti(c);

    c.save();
    c.globalAlpha = fade;

    // Game Over heading
    textCenter(c, 'Game Over', W / 2, g.titleCy + slideY, {
      size: 34,
      weight: 700,
      gradient: ['#ffe168', '#f18b2b'],
      outline: 3,
      outlineColor: '#fffdf2',
      shadowFill: '#5b3a33',
      shadowStroke: '#5b3a33',
      shadowY: 3.2
    });

    const b = g.board;
    const by = b.y + slideY;

    // board shadow + frame
    cutRect(c, b.x, by + 5, b.w, b.h, 4, 'rgba(49, 30, 41, .48)');
    cutRect(c, b.x, by, b.w, b.h, 4, '#543847');
    const bg = c.createLinearGradient(0, by + 3, 0, by + b.h - 3);
    bg.addColorStop(0, '#f2eab8');
    bg.addColorStop(0.5, '#e6dea1');
    bg.addColorStop(1, '#d9d28f');
    cutRect(c, b.x + 3, by + 3, b.w - 6, b.h - 6, 3, bg);
    c.fillStyle = 'rgba(255,255,255,.48)';
    c.fillRect(b.x + 9, by + 4, b.w - 18, 2);
    c.fillStyle = 'rgba(104, 88, 45, .16)';
    c.fillRect(b.x + 8, by + b.h - 7, b.w - 16, 2);

    // labels
    const labelStyle = { size: 11.5, weight: 700, fill: '#dc7a3a' };
    const leftCx = b.x + 46;
    const rightCx = b.x + 145;
    textCenter(c, 'MEDAL', leftCx, by + 18, labelStyle);
    textCenter(c, 'SCORE', rightCx, by + 18, labelStyle);

    const medal = medalFor(score);
    drawMedal(c, leftCx, by + 77, medal);
    if (medal) {
      textCenter(c, medal.name, leftCx, by + 119, {
        size: 9.5,
        weight: 700,
        fill: medal.text
      });
    } else {
      textCenter(c, '10 PTS', leftCx, by + 119, {
        size: 9,
        weight: 700,
        fill: 'rgba(112, 96, 58, .48)'
      });
    }

    // current score
    textCenter(c, String(score), rightCx, by + 48, {
      size: 23,
      weight: 400,
      family: FONT_ARCADE,
      fill: '#fffef6',
      outline: 3,
      outlineColor: '#543847',
      shadowFill: 'rgba(84, 56, 71, .5)',
      shadowY: 2
    });

    // best score
    textCenter(c, 'BEST', rightCx, by + 82, labelStyle);
    textCenter(c, String(best), rightCx, by + 106, {
      size: 17,
      weight: 400,
      family: FONT_ARCADE,
      fill: '#fffef6',
      outline: 2.8,
      outlineColor: '#543847',
      shadowFill: 'rgba(84, 56, 71, .5)',
      shadowY: 2
    });

    if (newBest && score > 0) {
      const pill = { x: b.x + 162, y: by + 67, w: 26, h: 13 };
      cutRect(c, pill.x, pill.y, pill.w, pill.h, 2, '#543847');
      cutRect(c, pill.x + 1.5, pill.y + 1.5, pill.w - 3, pill.h - 3, 2, '#ef6a35');
      textCenter(c, 'NEW', pill.x + pill.w / 2, pill.y + pill.h / 2 + 0.3, {
        size: 6.4,
        weight: 400,
        family: FONT_ARCADE,
        fill: '#fffdf2'
      });
    }

    c.restore();

    // Play Again button + hint appear with fade
    c.save();
    c.globalAlpha = fade;
    drawButton(c, g.button, 'PLAY AGAIN', { variant: 'primary', action: 'retry', size: 21 });
    const hint = coarsePointer ? 'TAP TO RETRY' : 'PRESS SPACE TO RETRY';
    textCenter(c, hint, W / 2, g.hintCy, {
      size: coarsePointer ? 12 : 11.5,
      weight: 700,
      fill: '#fffdf2',
      outline: 2.5,
      outlineColor: '#543847',
      shadowFill: 'rgba(45, 40, 45, .5)',
      shadowY: 1.5
    });
    c.restore();
  }

  function drawTopIcons(c) {
    // mute is always available (drawPauseUI and drawHud also paint it under overlays)
    if (state === STATE.TITLE || state === STATE.READY || state === STATE.DYING || state === STATE.GAMEOVER) {
      drawIconButton(c, layout.icons.muteX, layout.icons.muteY, 'mute');
    }
  }

  /* ------------------------------------------------------------------
     Master render
  ------------------------------------------------------------------ */
  function render() {
    if (!layout) return;
    const sx = canvas.width / W;
    const sy = canvas.height / logicalH;
    ctx.setTransform(sx, 0, 0, sy, 0, 0);
    ctx.globalAlpha = 1;
    ctx.imageSmoothingEnabled = false;

    drawWorld(ctx);

    switch (state) {
      case STATE.TITLE:
        drawTitleUI(ctx);
        break;
      case STATE.READY:
        drawReadyUI(ctx);
        break;
      case STATE.PLAYING:
      case STATE.DYING:
        drawHud(ctx);
        break;
      case STATE.PAUSED:
        drawHud(ctx);
        drawPauseUI(ctx);
        break;
      case STATE.GAMEOVER:
        drawGameOverUI(ctx);
        break;
      default:
        break;
    }

    drawTopIcons(ctx);
  }

  /* ------------------------------------------------------------------
     Main loop
  ------------------------------------------------------------------ */
  let lastFrame = performance.now();

  function tick(now) {
    const rawDt = (now - lastFrame) / 1000;
    lastFrame = now;
    const dt = clamp(rawDt, 0, 0.05);

    // global timers
    if (state !== STATE.PAUSED) {
      time += dt;
      stateTime += dt;
    } else {
      // overlay stays alive but gameplay clock is frozen
      stateTime += dt * 0.001;
    }

    if (state === STATE.TITLE) {
      scrollX += 17 * dt;
    } else if (state === STATE.PLAYING) {
      accumulator += dt;
      const STEP = 1 / 120;
      let steps = 0;
      while (accumulator >= STEP && steps < 10 && state === STATE.PLAYING) {
        updatePlaying(STEP);
        accumulator -= STEP;
        steps++;
      }
      if (steps >= 10) accumulator = 0;
    } else if (state === STATE.DYING) {
      updateDying(dt);
    }

    updateFreeObjects(dt);
    render();

    window.requestAnimationFrame(tick);
  }

  /* ------------------------------------------------------------------
     Input wiring
  ------------------------------------------------------------------ */
  hitLayer.addEventListener('pointerdown', e => {
    if (e.target && e.target.closest && e.target.closest('.hit-btn')) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();
    primaryAction();
  });

  hitLayer.addEventListener('contextmenu', e => e.preventDefault());

  for (const action of Object.keys(buttons)) {
    const btn = buttons[action];
    btn.addEventListener('pointerdown', e => {
      e.stopPropagation();
      pressedAction = action;
    });
    btn.addEventListener('pointerup', () => {
      if (pressedAction === action) pressedAction = null;
    });
    btn.addEventListener('pointercancel', () => {
      if (pressedAction === action) pressedAction = null;
    });
    btn.addEventListener('pointerenter', e => {
      if (e.pointerType === 'mouse') hoverAction = action;
    });
    btn.addEventListener('pointerleave', () => {
      if (hoverAction === action) hoverAction = null;
      if (pressedAction === action) pressedAction = null;
    });
    btn.addEventListener('click', e => {
      e.stopPropagation();
      pressedAction = null;
      doAction(action);
    });
  }

  window.addEventListener('keydown', e => {
    const code = e.code;
    const target = e.target;
    const typing = target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);

    if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW') {
      if (typing) return;
      if (code === 'Space') e.preventDefault();
      else if (state === STATE.PLAYING || state === STATE.READY || state === STATE.TITLE) e.preventDefault();
      if (!e.repeat) primaryAction();
      return;
    }

    if (code === 'Enter') {
      if (document.activeElement && document.activeElement.classList && document.activeElement.classList.contains('hit-btn')) {
        return; // let the focused button handle Enter normally
      }
      if (!typing) {
        e.preventDefault();
        if (!e.repeat) primaryAction();
      }
      return;
    }

    if (e.repeat || typing) return;

    if (code === 'KeyP' || code === 'Escape') {
      if (state === STATE.PLAYING) {
        e.preventDefault();
        pauseGame(false);
      } else if (state === STATE.PAUSED) {
        e.preventDefault();
        resumeGame();
      } else if (code === 'Escape' && state === STATE.GAMEOVER) {
        e.preventDefault();
        goToTitle();
      } else if (code === 'Escape' && state === STATE.READY) {
        e.preventDefault();
        goToTitle();
      }
      return;
    }

    if (code === 'KeyM') {
      e.preventDefault();
      toggleMute();
      return;
    }

    if (code === 'KeyR' && (state === STATE.PLAYING || state === STATE.PAUSED || state === STATE.GAMEOVER || state === STATE.READY)) {
      e.preventDefault();
      startToReady();
    }
  });

  window.addEventListener('blur', () => {
    if (state === STATE.PLAYING) pauseGame(true);
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && state === STATE.PLAYING) pauseGame(true);
  });

  // Prevent pinch/double-tap zoom gestures on the game frame where supported.
  frameEl.addEventListener('gesturestart', e => e.preventDefault());
  frameEl.addEventListener('dblclick', e => e.preventDefault());

  if (window.ResizeObserver) {
    const ro = new ResizeObserver(() => resize());
    ro.observe(frameEl);
  }
  window.addEventListener('resize', resize);
  window.addEventListener('orientationchange', () => {
    window.setTimeout(resize, 120);
  });

  /* ------------------------------------------------------------------
     Boot
  ------------------------------------------------------------------ */
  if (document.fonts && document.fonts.load) {
    Promise.all([
      document.fonts.load('700 40px "Pixelify Sans"'),
      document.fonts.load('16px "Press Start 2P"')
    ]).catch(() => {});
  }

  resize();
  state = STATE.TITLE;
  bird.y = groundY - BIRD_H - 40;
  syncControls();
  window.requestAnimationFrame(now => {
    lastFrame = now;
    tick(now);
  });

  // Small read-only hook for automated checks and debugging.
  window.__flappy = {
    get state() { return state; },
    get score() { return score; },
    get best() { return best; },
    get logical() { return { w: W, h: logicalH, groundY }; },
    get debug() {
      return {
        bird: { x: bird.x, y: bird.y, vy: bird.vy, rot: bird.rot },
        pipes: pipes.map(p => ({ x: p.x, gapTop: p.gapTop, gapBottom: p.gapBottom, scored: p.scored }))
      };
    }
  };
})();
