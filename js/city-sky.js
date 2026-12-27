// Sky, sun, clouds, distant skyline and shared illustration helpers.
import { WORLD, FONT } from './constants.js';
import { roundRectPath, fillRoundRect, line, circle, ellipse, colorWithAlpha } from './utils.js';

export const W = WORLD.W;
export const H = WORLD.H;
export const INK = '#211d2e';
export const CREAM = '#f6e3c1';
export const BASE = WORLD.BUILD_BASE;

export function seeded(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function txt(ctx, text, x, y, font, fill, align = 'center', baseline = 'middle', stroke = null, lw = 0) {
  ctx.save();
  ctx.font = font;
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
  if (stroke && lw > 0) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lw;
    ctx.lineJoin = 'round';
    ctx.strokeText(text, x, y);
  }
  ctx.fillStyle = fill;
  ctx.fillText(text, x, y);
  ctx.restore();
}

export function brickWall(ctx, x, top, w, h, base, variant = 'dark') {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, top, w, h);
  ctx.clip();
  ctx.fillStyle = base;
  ctx.fillRect(x, top, w, h);
  ctx.strokeStyle = variant === 'dark' ? 'rgba(28,20,38,.13)' : 'rgba(255,246,228,.15)';
  ctx.lineWidth = 1.4;
  let row = 0;
  for (let y = top + 14; y < top + h; y += 18, row++) {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + w, y);
    ctx.stroke();
    const off = (row % 2) * 24;
    for (let bx = x - 48 + off; bx < x + w + 40; bx += 48) {
      ctx.beginPath();
      ctx.moveTo(bx, y);
      ctx.lineTo(bx, Math.min(y + 18, top + h));
      ctx.stroke();
    }
  }
  ctx.restore();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.strokeRect(x, top, w, h + 2);
}

export function cornice(ctx, x, top, w, fill = CREAM) {
  const y = top - 12;
  ctx.fillStyle = colorWithAlpha(INK, 0.22);
  ctx.fillRect(x - 10, y + 17, w + 24, 8);
  fillRoundRect(ctx, x - 9, y, w + 18, 19, 3, fill, INK, 4);
  ctx.fillStyle = colorWithAlpha(INK, 0.55);
  for (let bx = x + 4; bx < x + w - 6; bx += 20) {
    ctx.fillRect(bx, y + 19, 9, 6);
  }
}

export function windowBox(ctx, x, y, w, h, frame, lit, flower = false) {
  // Little flower box sitting on a sill.
  fillRoundRect(ctx, x - 2, y + h + 5, w + 4, 11, 3, '#8e4f37', INK, 2.5);
  const rnd = seeded(Math.round(x * 13 + y * 7));
  const flowers = ['#f05b45', '#f3b53f', '#fff3df', '#ef7fa0'];
  for (let i = 0; i < Math.max(3, Math.floor(w / 13)); i++) {
    const fx = x + 7 + (i * (w - 14)) / Math.max(1, Math.floor(w / 13) - 1);
    const fy = y + h + 3 - rnd() * 7;
    circle(ctx, fx, fy + 3, 5, rnd() > 0.45 ? '#4c8a60' : '#629b70', INK, 1.5);
    circle(ctx, fx + (rnd() - 0.5) * 4, fy - 2, 3.2, flowers[Math.floor(rnd() * flowers.length)], INK, 1.3);
  }
}

export function awning(ctx, x, y, w, h, c1, c2) {
  const n = Math.max(4, Math.round(w / 30));
  const leftTop = x + 12;
  const rightTop = x + w - 12;
  const leftBot = x + 2;
  const rightBot = x + w - 2;
  const path = () => {
    ctx.beginPath();
    ctx.moveTo(leftTop, y);
    ctx.lineTo(rightTop, y);
    ctx.lineTo(rightBot, y + h);
    const sw = (rightBot - leftBot) / n;
    for (let i = n - 1; i >= 0; i--) {
      const x0 = leftBot + i * sw;
      const x1 = x0 + sw;
      ctx.quadraticCurveTo((x0 + x1) / 2, y + h + 12, x0, y + h);
    }
    ctx.closePath();
  };
  ctx.save();
  ctx.shadowColor = 'rgba(25,18,40,.25)';
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 7;
  path();
  ctx.fillStyle = c1;
  ctx.fill();
  ctx.restore();
  ctx.save();
  path();
  ctx.clip();
  ctx.fillStyle = c2;
  const swT = (rightTop - leftTop) / n;
  const swB = (rightBot - leftBot) / n;
  for (let i = 0; i < n; i++) {
    if (i % 2 === 0) continue;
    ctx.beginPath();
    ctx.moveTo(leftTop + i * swT, y);
    ctx.lineTo(leftTop + (i + 1) * swT, y);
    ctx.lineTo(leftBot + (i + 1) * swB, y + h + 14);
    ctx.lineTo(leftBot + i * swB, y + h + 14);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  path();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.6;
  ctx.stroke();
}

export function signBoard(ctx, x, y, w, h, text, opts = {}) {
  const {
    bg = CREAM, fg = INK, size = 24, sub = null, subColor = null, border = INK, radius = 8,
    shadow = true, bulbs = false, weight = 800, font = FONT.display, align = 'center',
  } = opts;
  ctx.save();
  if (shadow) {
    fillRoundRect(ctx, x + 5, y + 6, w, h, radius, colorWithAlpha(INK, 0.3));
  }
  fillRoundRect(ctx, x, y, w, h, radius, bg, border, 3.6);
  if (bulbs) {
    const gap = 16;
    ctx.fillStyle = '#ffe1a1';
    for (let bx = x + 10; bx <= x + w - 10; bx += gap) {
      circle(ctx, bx, y + 5, 1.9, '#ffe1a1');
      circle(ctx, bx, y + h - 5, 1.9, '#ffe1a1');
    }
  }
  const tx = align === 'center' ? x + w / 2 : x + 16;
  if (sub) {
    txt(ctx, text, tx, y + h * 0.4, `${weight} ${size}px ${font}`, fg, align);
    txt(ctx, sub, tx, y + h * 0.76, `700 ${Math.max(8, size * 0.4)}px ${FONT.body}`, subColor || fg, align);
  } else {
    txt(ctx, text, tx, y + h / 2 + 1, `${weight} ${size}px ${font}`, fg, align);
  }
  ctx.restore();
}

export function drawSky(ctx) {
  const g = ctx.createLinearGradient(0, 0, 0, 640);
  g.addColorStop(0, '#465b96');
  g.addColorStop(0.24, '#7169a3');
  g.addColorStop(0.46, '#c27d98');
  g.addColorStop(0.63, '#ee9780');
  g.addColorStop(0.8, '#f9ba7e');
  g.addColorStop(1, '#ffe0a8');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, 660);

  // Sun + radial glow
  const sx = 2070;
  const sy = 250;
  const glow = ctx.createRadialGradient(sx, sy, 18, sx, sy, 450);
  glow.addColorStop(0, 'rgba(255,240,194,.98)');
  glow.addColorStop(0.16, 'rgba(255,214,150,.65)');
  glow.addColorStop(0.46, 'rgba(255,170,128,.22)');
  glow.addColorStop(1, 'rgba(255,150,120,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sx - 480, sy - 480, 960, 960);

  // Retro sun stripes
  circle(ctx, sx, sy, 92, '#ffe7b0');
  ctx.save();
  ctx.globalAlpha = 0.3;
  for (let i = 0; i < 5; i++) {
    ellipse(ctx, sx, sy + 38 + i * 12, 92, 4 + i * 1.6, '#f2957e');
  }
  ctx.restore();

  // Stylised clouds
  const cloud = (x, y, s, alpha, color = '#ffe2bd') => {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(x - 92 * s, y - 8 * s, 184 * s, 26 * s, 14 * s);
    ctx.roundRect(x - 58 * s, y - 27 * s, 104 * s, 32 * s, 18 * s);
    ctx.roundRect(x - 20 * s, y - 46 * s, 72 * s, 44 * s, 22 * s);
    ctx.roundRect(x + 30 * s, y - 22 * s, 76 * s, 26 * s, 14 * s);
    ctx.fill();
    ctx.restore();
  };
  cloud(280, 196, 1.35, 0.22, '#ffd9c0');
  cloud(760, 136, 0.95, 0.3, '#ffd2c2');
  cloud(1180, 240, 1.5, 0.24, '#ffe2ba');
  cloud(1640, 152, 0.8, 0.26, '#ffcfae');
  cloud(2420, 180, 1.15, 0.2, '#ffe6bd');
  cloud(2820, 100, 1.25, 0.22, '#ffd8b8');
  cloud(120, 92, 0.8, 0.18, '#ffd6bc');
  cloud(1960, 318, 1.1, 0.22, '#ffe9b9');
  cloud(sx, sy - 8, 1.9, 0.42, '#ffd59b');

  // Birds
  ctx.strokeStyle = 'rgba(48,36,64,.62)';
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  const birds = [[1480, 180, 9], [1520, 162, 7], [1560, 190, 8], [890, 262, 7], [920, 248, 6], [2640, 212, 8], [2675, 226, 6]];
  for (const [bx, by, bs] of birds) {
    ctx.beginPath();
    ctx.moveTo(bx - bs, by);
    ctx.quadraticCurveTo(bx - bs * 0.4, by - bs * 0.8, bx, by);
    ctx.quadraticCurveTo(bx + bs * 0.4, by - bs * 0.8, bx + bs, by);
    ctx.stroke();
  }
}

function skylineBlock(ctx, x, w, top, color, opts = {}) {
  const { winColor = '#ffe0a3', winAlpha = 0.5, seededRnd = Math.random, roof = 'flat' } = opts;
  ctx.fillStyle = color;
  ctx.beginPath();
  if (roof === 'slant') {
    ctx.moveTo(x, BASE);
    ctx.lineTo(x, top + 10);
    ctx.lineTo(x + w * 0.5, top - 16);
    ctx.lineTo(x + w, top + 12);
    ctx.lineTo(x + w, BASE);
  } else if (roof === 'step') {
    ctx.moveTo(x, BASE);
    ctx.lineTo(x, top + 16);
    ctx.lineTo(x + w * 0.18, top + 16);
    ctx.lineTo(x + w * 0.18, top);
    ctx.lineTo(x + w * 0.82, top);
    ctx.lineTo(x + w * 0.82, top + 16);
    ctx.lineTo(x + w, top + 16);
    ctx.lineTo(x + w, BASE);
  } else {
    ctx.rect(x, top, w, BASE - top + 4);
  }
  ctx.closePath();
  ctx.fill();

  // Windows
  const cols = Math.max(2, Math.floor((w - 10) / 15));
  const rows = Math.max(2, Math.floor((BASE - top - 26) / 19));
  const padX = (w - cols * 10) / 2 + 2;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (seededRnd() < 0.42) continue;
      ctx.fillStyle = colorWithAlpha(winColor, winAlpha * (0.55 + seededRnd() * 0.45));
      ctx.fillRect(x + padX + c * 12, top + 16 + r * 19, 5.5, 8);
    }
  }

  // Roof furniture
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  if (roof === 'flat') {
    ctx.fillRect(x + w * 0.2, top - 9, w * 0.3, 9);
    if (seededRnd() > 0.55) {
      ctx.beginPath();
      ctx.moveTo(x + w * 0.65, top);
      ctx.lineTo(x + w * 0.65, top - 30);
      ctx.stroke();
    }
  }
  if (roof === 'step' && seededRnd() > 0.3) {
    ctx.beginPath();
    ctx.moveTo(x + w * 0.5, top);
    ctx.lineTo(x + w * 0.5, top - 34);
    ctx.stroke();
  }
}

export function drawSkyline(ctx) {
  // Soft haze behind everything
  const haze = ctx.createLinearGradient(0, 280, 0, 600);
  haze.addColorStop(0, 'rgba(255,196,140,0)');
  haze.addColorStop(1, 'rgba(255,206,150,.42)');
  ctx.fillStyle = haze;
  ctx.fillRect(0, 250, W, 360);

  // Far, hazy layer
  const r1 = seeded(1337);
  ctx.save();
  ctx.globalAlpha = 0.74;
  let x = -30;
  while (x < W + 60) {
    const w = 42 + r1() * 66;
    const top = 402 + r1() * 100 - (r1() > 0.85 ? 60 : 0);
    const roof = r1() > 0.75 ? 'step' : r1() > 0.5 ? 'slant' : 'flat';
    skylineBlock(ctx, x, w, top, '#c47e93', { winColor: '#ffe7c0', winAlpha: 0.42, seededRnd: r1, roof });
    x += w + 3 + r1() * 8;
  }
  ctx.restore();

  // Closer silhouette layer
  const r2 = seeded(4242);
  ctx.save();
  ctx.globalAlpha = 0.94;
  x = -40;
  while (x < W + 80) {
    const w = 56 + r2() * 78;
    const big = r2() > 0.84;
    const top = 472 + r2() * 76 - (big ? 90 : 0);
    const roof = big ? 'step' : r2() > 0.72 ? 'slant' : 'flat';
    skylineBlock(ctx, x, w, top, '#80517a', { winColor: '#ffd998', winAlpha: 0.72, seededRnd: r2, roof });
    x += w + 2 + r2() * 10;
  }
  ctx.restore();

  // Iconic clock tower (drawn separately so it feels intentional)
  const tx = 2216;
  const tt = 302;
  ctx.fillStyle = '#6c456f';
  ctx.fillRect(tx, tt, 72, BASE - tt + 2);
  fillRoundRect(ctx, tx - 6, tt - 10, 84, 16, 3, '#6c456f');
  ctx.fillRect(tx + 20, tt - 50, 32, 42);
  ctx.beginPath();
  ctx.moveTo(tx + 16, tt - 50);
  ctx.lineTo(tx + 36, tt - 88);
  ctx.lineTo(tx + 56, tt - 50);
  ctx.closePath();
  ctx.fillStyle = '#6c456f';
  ctx.fill();
  ctx.strokeStyle = '#6c456f';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(tx + 36, tt - 88);
  ctx.lineTo(tx + 36, tt - 108);
  ctx.stroke();
  circle(ctx, tx + 36, tt - 32, 17, '#f6dca4', '#5b3964', 4);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(tx + 36, tt - 32);
  ctx.lineTo(tx + 36, tt - 43);
  ctx.moveTo(tx + 36, tt - 32);
  ctx.lineTo(tx + 45, tt - 28);
  ctx.stroke();
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = 'rgba(255,222,158,.65)';
    ctx.fillRect(tx + 14 + (i % 2) * 28, tt + 30 + Math.floor(i / 2) * 44, 12, 18);
  }

  // A few warm window lights in the far layer (city waking up at dusk)
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const r3 = seeded(99);
  for (let i = 0; i < 70; i++) {
    const lx = r3() * W;
    const ly = 470 + r3() * 94;
    circle(ctx, lx, ly, 1.4 + r3() * 1.8, 'rgba(255,211,134,.25)');
  }
  ctx.restore();
}
