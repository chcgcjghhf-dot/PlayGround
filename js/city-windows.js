// Reusable windows, doors and little facade pieces.
import { FONT } from './constants.js';
import { roundRectPath, fillRoundRect, line, circle, ellipse, colorWithAlpha, shade } from './utils.js';
import { INK, CREAM, windowBox, txt } from './city-sky.js';

export function aptWindow(ctx, x, y, w, h, opts = {}) {
  const {
    frame = CREAM, lit = true, arch = false, shutters = null, flower = false, ac = false,
    curtain = true, awningColors = null, glow = true, people = false, rnd = Math.random,
  } = opts;
  const r = arch ? w * 0.48 : 5;

  if (lit && glow) {
    ctx.save();
    ctx.shadowColor = 'rgba(255,196,104,.6)';
    ctx.shadowBlur = 26;
    fillRoundRect(ctx, x, y, w, h, r, '#f7c476');
    ctx.restore();
  }

  ctx.save();
  roundRectPath(ctx, x, y, w, h, r);
  ctx.clip();
  if (lit) {
    const g = ctx.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, '#ffedb8');
    g.addColorStop(0.55, '#fbd28b');
    g.addColorStop(1, '#eaa45e');
    ctx.fillStyle = g;
    ctx.fillRect(x, y, w, h);
    // soft lamp glow in some windows
    const lg = ctx.createRadialGradient(x + w * 0.5, y + h * 0.28, 2, x + w * 0.5, y + h * 0.3, w * 0.65);
    lg.addColorStop(0, 'rgba(255,252,224,.75)');
    lg.addColorStop(1, 'rgba(255,240,190,0)');
    ctx.fillStyle = lg;
    ctx.fillRect(x, y, w, h);
  } else {
    const g = ctx.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, '#6e91a9');
    g.addColorStop(1, '#2c435c');
    ctx.fillStyle = g;
    ctx.fillRect(x, y, w, h);
  }
  // glass sheen
  ctx.fillStyle = lit ? 'rgba(255,255,255,.24)' : 'rgba(211,236,246,.24)';
  ctx.beginPath();
  ctx.moveTo(x - 4, y + h * 0.74);
  ctx.lineTo(x + w * 0.56, y - 4);
  ctx.lineTo(x + w * 0.82, y - 4);
  ctx.lineTo(x + 10, y + h * 0.86);
  ctx.closePath();
  ctx.fill();

  if (lit && curtain) {
    ctx.fillStyle = 'rgba(255,241,210,.55)';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + w * 0.3, y);
    ctx.quadraticCurveTo(x + w * 0.11, y + h * 0.5, x + w * 0.06, y + h);
    ctx.lineTo(x, y + h);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x + w, y);
    ctx.lineTo(x + w * 0.72, y);
    ctx.quadraticCurveTo(x + w * 0.9, y + h * 0.48, x + w * 0.95, y + h);
    ctx.lineTo(x + w, y + h);
    ctx.closePath();
    ctx.fill();
  }
  if (lit && people) {
    ctx.fillStyle = 'rgba(94,52,43,.55)';
    circle(ctx, x + w * 0.58, y + h * 0.62, w * 0.11, 'rgba(80,48,48,.55)');
    ctx.beginPath();
    ctx.ellipse(x + w * 0.58, y + h * 0.98, w * 0.24, h * 0.22, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // frame
  roundRectPath(ctx, x, y, w, h, r);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.2;
  ctx.stroke();
  // inner frame / mullions
  ctx.strokeStyle = frame;
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(x + w / 2, y + 2);
  ctx.lineTo(x + w / 2, y + h - 2);
  ctx.moveTo(x + 2, y + h * 0.48);
  ctx.lineTo(x + w - 2, y + h * 0.48);
  ctx.stroke();
  ctx.strokeStyle = colorWithAlpha(INK, 0.55);
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(x + w / 2 - 2, y + 2);
  ctx.lineTo(x + w / 2 - 2, y + h - 2);
  ctx.moveTo(x + 2, y + h * 0.48 - 2);
  ctx.lineTo(x + w - 2, y + h * 0.48 - 2);
  ctx.stroke();

  // sill
  fillRoundRect(ctx, x - 6, y + h - 1, w + 12, 8, 2.5, frame, INK, 2.8);

  if (shutters) {
    for (const sx of [x - 13, x + w + 4]) {
      fillRoundRect(ctx, sx, y + 1, 10, h - 2, 2, shutters, INK, 2.4);
      ctx.strokeStyle = colorWithAlpha(INK, 0.35);
      ctx.lineWidth = 1.2;
      for (let sy = y + 9; sy < y + h - 6; sy += 8) {
        ctx.beginPath();
        ctx.moveTo(sx + 2.5, sy);
        ctx.lineTo(sx + 7.5, sy);
        ctx.stroke();
      }
    }
  }

  if (flower) {
    // move the flower box slightly down so it sits under the sill
    windowBox(ctx, x, y + 1, w, h + 1, frame, lit, true);
  }
  if (ac) {
    fillRoundRect(ctx, x + w - 30, y + h - 22, 34, 26, 3, '#d9d4ca', INK, 2.6);
    ctx.strokeStyle = 'rgba(33,29,46,.45)';
    ctx.lineWidth = 1.4;
    for (let ly = y + h - 16; ly < y + h + 1; ly += 4.5) {
      ctx.beginPath();
      ctx.moveTo(x + w - 25, ly);
      ctx.lineTo(x + w - 2, ly);
      ctx.stroke();
    }
  }
  if (awningColors) {
    // tiny window awning
    const ax = x - 7, ay = y - 1, aw = w + 14, ah = 13;
    const path = () => {
      ctx.beginPath();
      ctx.moveTo(ax + 5, ay);
      ctx.lineTo(ax + aw - 5, ay);
      ctx.lineTo(ax + aw, ay + ah);
      ctx.lineTo(ax, ay + ah);
      ctx.closePath();
    };
    path();
    ctx.fillStyle = awningColors[0];
    ctx.fill();
    ctx.save();
    path();
    ctx.clip();
    ctx.fillStyle = awningColors[1];
    for (let i = 0; i < 7; i++) {
      if (i % 2 === 0) ctx.fillRect(ax + (i * aw) / 7, ay, aw / 7, ah);
    }
    ctx.restore();
    path();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.stroke();
  }
}

export function archedWindow(ctx, x, y, w, h, frame = '#f3c85c', lit = true) {
  const r = w / 2;
  if (lit) {
    ctx.save();
    ctx.shadowColor = 'rgba(255,196,104,.6)';
    ctx.shadowBlur = 24;
    fillRoundRect(ctx, x, y, w, h, r, '#f6c478');
    ctx.restore();
  }
  ctx.save();
  roundRectPath(ctx, x, y, w, h, r);
  ctx.clip();
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, lit ? '#ffecb4' : '#63819d');
  g.addColorStop(1, lit ? '#e69a5b' : '#2f4763');
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = 'rgba(255,255,255,.22)';
  ctx.beginPath();
  ctx.moveTo(x + 2, y + h * 0.82);
  ctx.lineTo(x + w * 0.72, y);
  ctx.lineTo(x + w, y);
  ctx.lineTo(x + 18, y + h);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  roundRectPath(ctx, x, y, w, h, r);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.4;
  ctx.stroke();
  ctx.strokeStyle = frame;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(x + w / 2, y + 2);
  ctx.lineTo(x + w / 2, y + h - 2);
  ctx.moveTo(x + 2, y + h * 0.5);
  ctx.lineTo(x + w - 2, y + h * 0.5);
  ctx.stroke();
  fillRoundRect(ctx, x - 7, y + h - 2, w + 14, 8, 2.5, frame, INK, 2.8);
}

export function smallLabel(ctx, text, x, y, opts = {}) {
  const { color = CREAM, size = 10, rotate = 0, align = 'center', font = FONT.display, stroke = null, weight = 800 } = opts;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotate);
  txt(ctx, text, 0, 0, `${weight} ${size}px ${font}`, color, align, 'middle', stroke, stroke ? 3 : 0);
  ctx.restore();
}

export function globeLamp(ctx, x, y, r = 7, glow = 28) {
  const g = ctx.createRadialGradient(x, y, 1, x, y, glow);
  g.addColorStop(0, 'rgba(255,229,164,.75)');
  g.addColorStop(1, 'rgba(255,210,140,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, glow, 0, Math.PI * 2);
  ctx.fill();
  circle(ctx, x, y, r, '#ffe4a5', INK, 2.4);
  circle(ctx, x - r * 0.25, y - r * 0.25, r * 0.32, '#fff8dc');
}
