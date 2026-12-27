// Right end of Maple Street: Fresh Market and the Starlite Cinema.
import { FONT } from './constants.js';
import { fillRoundRect, roundRectPath, line, circle, ellipse, colorWithAlpha } from './utils.js';
import { INK, CREAM, BASE, brickWall, cornice, awning, signBoard, txt } from './city-sky.js';
import { aptWindow, archedWindow, smallLabel, globeLamp } from './city-windows.js';

function leaf(ctx, cx, cy, s, color) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-0.5);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(s * 0.7, -s * 0.8, s * 1.8, 0);
  ctx.quadraticCurveTo(s * 0.7, s * 0.8, 0, 0);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

function drawMarket(ctx) {
  const x = 2180, w = 390, top = 258;

  // Rooftop water tank + vent
  fillRoundRect(ctx, 2242, 188, 62, 42, 10, '#7b8f90', INK, 3.6);
  ctx.beginPath();
  ctx.moveTo(2236, 190);
  ctx.lineTo(2273, 166);
  ctx.lineTo(2310, 190);
  ctx.closePath();
  ctx.fillStyle = '#5f777a';
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.6;
  ctx.stroke();
  line(ctx, 2252, 230, 2252, 262, INK, 4);
  line(ctx, 2294, 230, 2294, 262, INK, 4);
  fillRoundRect(ctx, 2472, 228, 26, 32, 3, '#9c5a4f', INK, 3.6);
  fillRoundRect(ctx, 2466, 222, 38, 10, 3, '#f2dfbd', INK, 3);
  // Pigeons on the roof
  for (const [px, py] of [[2390, 244], [2408, 246]]) {
    ellipse(ctx, px, py, 6, 4.5, '#f5ead8', INK, 2);
    circle(ctx, px + 5, py - 4, 3.2, '#f5ead8', INK, 1.8);
    circle(ctx, px + 6, py - 4, 0.8, INK);
    line(ctx, px - 5, py, px - 9, py - 2, INK, 1.8);
  }

  brickWall(ctx, x, top, w, BASE - top, '#627e72', 'light');
  cornice(ctx, x, top, w, '#f4e2c1');

  // Upper windows
  const cols = [2208, 2328, 2448];
  const litRows = [[true, false, true], [false, true, true]];
  cols.forEach((wx, ci) => {
    aptWindow(ctx, wx, 288, 64, 64, { frame: '#f4e2c1', lit: litRows[0][ci], shutters: '#315a4b', awningColors: ci === 1 ? ['#3f7d5c', '#f4e2c1'] : null, people: ci === 2 && false });
    aptWindow(ctx, wx, 376, 64, 64, { frame: '#f4e2c1', lit: litRows[1][ci], shutters: '#315a4b', flower: ci !== 1 });
  });

  // Sign band
  signBoard(ctx, 2210, 474, 330, 39, 'FRESH MARKET', { bg: '#f5e2bd', fg: '#245341', size: 28, radius: 6 });
  leaf(ctx, 2228, 493, 7, '#3f8a5f');
  leaf(ctx, 2518, 493, -7, '#3f8a5f');

  awning(ctx, 2191, 512, 368, 21, '#3f7d5c', '#f5e2bd');

  // Open market front
  fillRoundRect(ctx, 2188, 528, 372, 52, 3, '#2a5442', INK, 3.8);

  // Window with produce interior
  fillRoundRect(ctx, 2199, 538, 198, 38, 6, '#ffe2a6', INK, 3.2);
  ctx.save();
  roundRectPath(ctx, 2201, 540, 194, 34, 4);
  ctx.clip();
  const g = ctx.createLinearGradient(0, 540, 0, 574);
  g.addColorStop(0, '#fff0c2');
  g.addColorStop(1, '#e9a660');
  ctx.fillStyle = g;
  ctx.fillRect(2201, 540, 194, 34);
  // interior produce shelves
  ctx.fillStyle = 'rgba(70,41,37,.3)';
  ctx.fillRect(2201, 553, 194, 2.5);
  ctx.fillRect(2201, 565, 194, 2.5);
  const produce = ['#e85d47', '#f3b53f', '#5d9e61', '#b05a7d', '#f08b3e'];
  for (let row = 0; row < 2; row++) {
    for (let i = 0; i < 14; i++) {
      const pc = produce[(i + row * 2) % produce.length];
      circle(ctx, 2210 + i * 13.5, (row === 0 ? 548 : 560) + (i % 2) * 1.5, 4.6, pc, INK, 1.6);
    }
  }
  // hanging scale
  line(ctx, 2285, 540, 2285, 547, INK, 2.2);
  fillRoundRect(ctx, 2277, 547, 16, 10, 3, '#f5e2bd', INK, 2.2);
  // shopkeeper
  circle(ctx, 2370, 549, 7.5, '#c98b62', INK, 2.2);
  ctx.beginPath();
  ctx.ellipse(2370, 569, 13, 16, 0, Math.PI, 0);
  ctx.fillStyle = '#e85d47';
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.2;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(2370, 547, 8.5, Math.PI, 0);
  ctx.fillStyle = '#f5e2bd';
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
  // mullions
  ctx.strokeStyle = '#2a5442';
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(2264, 539);
  ctx.lineTo(2264, 575);
  ctx.moveTo(2332, 539);
  ctx.lineTo(2332, 575);
  ctx.stroke();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(2264, 539);
  ctx.lineTo(2264, 575);
  ctx.moveTo(2332, 539);
  ctx.lineTo(2332, 575);
  ctx.stroke();

  // Door
  fillRoundRect(ctx, 2426, 530, 78, 50, 6, '#1f4436', INK, 3.4);
  fillRoundRect(ctx, 2434, 536, 46, 38, 5, '#ffe2a8', INK, 2.6);
  ctx.save();
  roundRectPath(ctx, 2436, 538, 42, 34, 4);
  ctx.clip();
  ctx.fillStyle = 'rgba(255,255,255,.26)';
  ctx.beginPath();
  ctx.moveTo(2436, 566);
  ctx.lineTo(2464, 538);
  ctx.lineTo(2474, 538);
  ctx.lineTo(2444, 572);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  line(ctx, 2486, 537, 2486, 574, '#1f4436', 4);
  fillRoundRect(ctx, 2494, 550, 4.5, 15, 2.2, '#f3b53f', INK, 1.6);
  txt(ctx, 'OPEN', 2507, 546, `800 10px ${FONT.display}`, '#ffe9bd');
  circle(ctx, 2507, 559, 5, '#f3b53f', INK, 1.8);

  // Little poster on the wall
  fillRoundRect(ctx, 2516, 540, 32, 36, 3, '#f5e2bd', INK, 2.4);
  leaf(ctx, 2524, 555, 6, '#3f8a5f');
  line(ctx, 2520, 566, 2544, 566, '#245341', 2);
  line(ctx, 2524, 570, 2538, 570, '#245341', 2);

  // Low picket trim
  fillRoundRect(ctx, 2190, 577, 368, 6, 2, '#1f4436', INK, 2.4);
}

function drawCinema(ctx) {
  const x = 2570, w = 450, top = 222;

  // Rooftop STARLITE sign
  line(ctx, 2730, 224, 2730, 208, INK, 5);
  line(ctx, 2940, 224, 2940, 208, INK, 5);
  ctx.save();
  ctx.shadowColor = 'rgba(255,193,92,.55)';
  ctx.shadowBlur = 24;
  signBoard(ctx, 2688, 164, 300, 48, 'STARLITE', { bg: '#2a2140', fg: '#ffe3a5', size: 33, border: '#f3c85c', bulbs: true, radius: 6 });
  ctx.restore();
  // little stars
  for (const [sx, sy, r] of [[2652, 188, 10], [3020, 188, 10]]) {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const rr = i % 2 === 0 ? r : r * 0.45;
      ctx.lineTo(sx + Math.cos(a) * rr, sy + Math.sin(a) * rr);
    }
    ctx.closePath();
    ctx.fillStyle = '#f3c85c';
    ctx.fill();
  }

  // Main facade
  fillRoundRect(ctx, x, top, w, BASE - top + 2, 1, '#573b66', INK, 4);
  // Art deco pilasters and rays
  ctx.save();
  ctx.beginPath();
  ctx.rect(x + 3, top + 6, w - 6, 440);
  ctx.clip();
  for (let i = 0; i < 6; i++) {
    const px = x + 96 + i * 62;
    ctx.fillStyle = 'rgba(146,104,164,.4)';
    ctx.fillRect(px, top, 12, 450);
    ctx.fillStyle = 'rgba(243,200,92,.36)';
    ctx.fillRect(px + 12, top, 3, 450);
  }
  ctx.restore();
  cornice(ctx, x, top, w, '#f3c85c');

  // Upper arched windows
  const cols = [2676, 2792, 2908];
  const litRows = [[true, false, true], [false, true, true]];
  cols.forEach((wx, ci) => {
    archedWindow(ctx, wx, 254, 58, 80, '#f3c85c', litRows[0][ci]);
    archedWindow(ctx, wx, 350, 58, 80, '#f3c85c', litRows[1][ci]);
  });
  // Gold medallions between the rows
  for (const mx of [2705, 2821, 2937]) {
    ctx.save();
    ctx.translate(mx, 342);
    ctx.rotate(Math.PI / 4);
    fillRoundRect(ctx, -7, -7, 14, 14, 2, '#f3c85c', INK, 2.4);
    ctx.restore();
  }

  // Vertical CINEMA blade sign
  ctx.save();
  ctx.shadowColor = 'rgba(243,181,63,.5)';
  ctx.shadowBlur = 18;
  fillRoundRect(ctx, 2588, 248, 42, 196, 8, '#f3b53f', INK, 3.8);
  ctx.restore();
  line(ctx, 2588, 266, 2572, 258, INK, 4);
  line(ctx, 2588, 424, 2572, 440, INK, 4);
  fillRoundRect(ctx, 2593, 258, 32, 176, 5, null, '#7e3f2c', 2);
  'CINEMA'.split('').forEach((ch, i) => {
    txt(ctx, ch, 2609, 276 + i * 25, `800 21px ${FONT.display}`, '#2a2140');
  });
  for (let i = 0; i < 8; i++) {
    circle(ctx, 2593, 260 + i * 24, 2, '#fff3d2');
    circle(ctx, 2625, 260 + i * 24, 2, '#fff3d2');
  }

  // Horizontal marquee
  ctx.save();
  ctx.fillStyle = 'rgba(20,14,34,.35)';
  roundRectPath(ctx, 2642, 462, 350, 62, 9);
  ctx.fill();
  ctx.restore();
  fillRoundRect(ctx, 2632, 452, 350, 60, 9, '#f5e2bd', INK, 4.2);
  fillRoundRect(ctx, 2640, 458, 334, 13, 5, '#e85d47', INK, 2.4);
  // marquee bulbs
  for (let bx = 2648; bx <= 2966; bx += 17) {
    circle(ctx, bx, 464.5, 2.6, '#ffe9a8', '#8e3a28', 1);
    circle(ctx, bx, 506, 2.6, '#ffe9a8', INK, 1.1);
  }
  txt(ctx, 'NOW SHOWING', 2807, 480, `800 9px ${FONT.body}`, '#b33f33');
  txt(ctx, 'RAGDOLLS IN LOVE', 2807, 495, `800 25px ${FONT.display}`, '#2a2140');
  // tiny dangling stars
  for (const [sx, sy] of [[2664, 482], [2950, 482]]) {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const rr = i % 2 === 0 ? 7 : 3.2;
      ctx.lineTo(sx + Math.cos(a) * rr, sy + Math.sin(a) * rr);
    }
    ctx.closePath();
    ctx.fillStyle = '#f3b53f';
    ctx.fill();
  }

  // Grand entrance block
  fillRoundRect(ctx, 2714, 512, 204, 68, 5, '#352146', INK, 3.8);
  // three glowing doors
  for (let i = 0; i < 3; i++) {
    const dx = 2722 + i * 64;
    fillRoundRect(ctx, dx, 520, 56, 60, 5, '#f5c77e', INK, 3.2);
    ctx.save();
    roundRectPath(ctx, dx + 3, 523, 50, 54, 3);
    ctx.clip();
    const dg = ctx.createLinearGradient(0, 523, 0, 577);
    dg.addColorStop(0, '#fff0c2');
    dg.addColorStop(1, '#e7a25d');
    ctx.fillStyle = dg;
    ctx.fillRect(dx + 3, 523, 50, 54);
    ctx.fillStyle = 'rgba(255,255,255,.24)';
    ctx.beginPath();
    ctx.moveTo(dx + 3, 570);
    ctx.lineTo(dx + 40, 523);
    ctx.lineTo(dx + 53, 523);
    ctx.lineTo(dx + 9, 577);
    ctx.closePath();
    ctx.fill();
    // silhouette in the middle door
    if (i === 1) {
      circle(ctx, dx + 28, 546, 6, 'rgba(72,43,58,.6)');
      ctx.beginPath();
      ctx.ellipse(dx + 28, 568, 12, 16, 0, Math.PI, 0);
      ctx.fillStyle = 'rgba(72,43,58,.6)';
      ctx.fill();
    }
    ctx.restore();
    line(ctx, dx + 28, 522, dx + 28, 577, '#352146', 3.4);
    fillRoundRect(ctx, dx + 23, 546, 3.5, 14, 1.8, '#f3c85c', INK, 1.4);
  }
  // gold lintel
  fillRoundRect(ctx, 2708, 510, 216, 8, 3, '#f3c85c', INK, 2.6);

  // Poster cases
  const poster = (px, py, pw, ph, bg, title, sub, mode) => {
    fillRoundRect(ctx, px, py, pw, ph, 5, '#f3c85c', INK, 3.2);
    fillRoundRect(ctx, px + 5, py + 5, pw - 10, ph - 10, 3, bg, INK, 2.2);
    if (mode === 0) {
      // The Great Fall: falling silhouette over a sunburst
      const cx = px + pw / 2;
      ctx.save();
      ctx.beginPath();
      ctx.rect(px + 8, py + 8, pw - 16, ph - 36);
      ctx.clip();
      for (let i = 0; i < 7; i++) {
        ctx.save();
        ctx.translate(cx, py + ph - 30);
        ctx.rotate(-0.9 + i * 0.3);
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,214,120,.5)' : 'rgba(255,240,200,.35)';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(-9, -80);
        ctx.lineTo(9, -80);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
      circle(ctx, cx - 8, py + ph - 52, 6, '#ffe9bd', INK, 2);
      line(ctx, cx - 8, py + ph - 45, cx + 4, py + ph - 34, INK, 5);
      line(ctx, cx + 4, py + ph - 34, cx + 16, py + ph - 44, INK, 4);
      line(ctx, cx + 4, py + ph - 34, cx + 2, py + ph - 20, INK, 4);
      line(ctx, cx - 8, py + ph - 44, cx - 18, py + ph - 32, INK, 3.2);
    } else {
      // abstract romance poster
      const cx = px + pw / 2;
      circle(ctx, cx - 6, py + 24, 9, '#ffe9bd', INK, 2);
      circle(ctx, cx + 9, py + 27, 9, '#f3b53f', INK, 2);
      ctx.beginPath();
      ctx.moveTo(cx, py + 35);
      ctx.bezierCurveTo(cx - 24, py + 12, cx - 26, py + 48, cx, py + 58);
      ctx.bezierCurveTo(cx + 26, py + 48, cx + 24, py + 12, cx, py + 35);
      ctx.closePath();
      ctx.fillStyle = '#f05b45';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      ctx.stroke();
    }
    const lines = title.split(' ');
    lines.forEach((w2, i) => {
      txt(ctx, w2, px + pw / 2, py + ph - 22 + i * 8, `800 ${w2.length > 8 ? 6.2 : 7.5}px ${FONT.display}`, '#fff2d8');
    });
  };
  poster(2608, 524, 86, 58, '#d85645', 'THE GREAT FALL', '', 0);
  poster(2926, 524, 86, 58, '#2f7674', 'RAGDOLLS IN LOVE', '', 1);

  // Gold base band
  fillRoundRect(ctx, 2572, 575, 346, 7, 2, '#f3c85c', INK, 2.6);
  fillRoundRect(ctx, 2710, 575, 216, 7, 2, '#e85d47', INK, 2.6);
}

export function drawRightBuildings(ctx) {
  drawMarket(ctx);
  drawCinema(ctx);
}
