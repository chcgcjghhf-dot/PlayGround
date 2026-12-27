// Middle buildings: Maple St. Clinic, Hot Slice Pizza and The Daily Grind.
import { FONT } from './constants.js';
import { fillRoundRect, roundRectPath, line, circle, ellipse, colorWithAlpha } from './utils.js';
import { INK, CREAM, BASE, brickWall, cornice, awning, signBoard, txt } from './city-sky.js';
import { aptWindow, smallLabel, globeLamp } from './city-windows.js';

function redCross(ctx, cx, cy, s, color = '#e4483b', bg = null, r = 4) {
  if (bg) fillRoundRect(ctx, cx - s * 0.72, cy - s * 0.72, s * 1.44, s * 1.44, r, bg, INK, 2.6);
  fillRoundRect(ctx, cx - s * 0.18, cy - s * 0.55, s * 0.36, s * 1.1, 2, color);
  fillRoundRect(ctx, cx - s * 0.55, cy - s * 0.18, s * 1.1, s * 0.36, 2, color);
}

function drawClinic(ctx) {
  const x = 1105, w = 360, top = 204;

  // Flagpole + clinic pennant
  line(ctx, x + 180, top - 18, x + 180, top - 72, INK, 4);
  ctx.beginPath();
  ctx.moveTo(x + 180, top - 70);
  ctx.lineTo(x + 226, top - 59);
  ctx.lineTo(x + 180, top - 46);
  ctx.closePath();
  ctx.fillStyle = '#e85d47';
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.2;
  ctx.stroke();
  circle(ctx, x + 180, top - 74, 4.5, '#f3b53f', INK, 2.4);

  fillRoundRect(ctx, x, top, w, BASE - top + 2, 1, '#f2e7d2', INK, 4);
  // subtle siding lines
  ctx.strokeStyle = 'rgba(33,29,46,.08)';
  ctx.lineWidth = 2;
  for (let ly = top + 30; ly < 470; ly += 22) {
    ctx.beginPath();
    ctx.moveTo(x + 4, ly);
    ctx.lineTo(x + w - 4, ly);
    ctx.stroke();
  }
  cornice(ctx, x, top, w, '#2e928c');

  // Main sign panel
  ctx.save();
  ctx.shadowColor = 'rgba(33,29,46,.18)';
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 5;
  fillRoundRect(ctx, x + 46, 222, 268, 52, 11, '#1f7b78', INK, 3.8);
  ctx.restore();
  redCross(ctx, x + 76, 248, 15, '#e4483b', '#fff4dd', 7);
  txt(ctx, 'MAPLE ST. CLINIC', x + 199, 245, `800 23px ${FONT.display}`, '#fff6e3');
  txt(ctx, 'WALK-INS WELCOME  ·  OPEN LATE', x + 199, 264, `700 8.5px ${FONT.body}`, '#c4ece4');

  // Upper windows
  const cols = [1138, 1254, 1370];
  const litRows = [[true, true, false], [false, true, true]];
  cols.forEach((wx, ci) => {
    aptWindow(ctx, wx, 294, 58, 62, { frame: '#2f817d', lit: litRows[0][ci], awningColors: ['#2b9792', '#f6e3c1'], flower: ci === 1 && false, people: ci === 0 });
    aptWindow(ctx, wx, 382, 58, 62, { frame: '#2f817d', lit: litRows[1][ci], flower: ci !== 1, ac: ci === 2 && false });
  });

  // Small teal wall lights either side of the sign
  globeLamp(ctx, x + 32, 252, 4.5, 18);
  globeLamp(ctx, x + w - 32, 252, 4.5, 18);

  // Ground floor storefront
  fillRoundRect(ctx, 1115, 474, 340, 106, 5, '#2a8b86', INK, 4);

  // Window
  fillRoundRect(ctx, 1125, 504, 206, 72, 9, '#ffe2a6', INK, 3.5);
  ctx.save();
  roundRectPath(ctx, 1127, 506, 202, 68, 7);
  ctx.clip();
  const g = ctx.createLinearGradient(0, 506, 0, 574);
  g.addColorStop(0, '#fff2c8');
  g.addColorStop(1, '#efb26c');
  ctx.fillStyle = g;
  ctx.fillRect(1127, 506, 202, 68);
  ctx.fillStyle = 'rgba(255,250,234,.55)';
  ctx.fillRect(1127, 506, 202, 20);
  // reception desk
  fillRoundRect(ctx, 1127, 548, 78, 30, 4, '#f7ead1', INK, 2.6);
  fillRoundRect(ctx, 1127, 540, 82, 10, 4, '#55a8a0', INK, 2.4);
  // wall cross poster
  redCross(ctx, 1256, 528, 10, '#e4483b', '#fff7e6', 4);
  // waiting chairs
  for (let i = 0; i < 3; i++) {
    const cx = 1280 + i * 18;
    fillRoundRect(ctx, cx, 546, 14, 16, 3, '#e85d47', INK, 2.2);
    line(ctx, cx + 3, 562, cx + 3, 571, INK, 2.6);
    line(ctx, cx + 11, 562, cx + 11, 571, INK, 2.6);
  }
  // plant
  fillRoundRect(ctx, 1218, 548, 15, 14, 3, '#c96a4c', INK, 2.2);
  ellipse(ctx, 1222, 540, 7, 11, '#4b8a60', INK, 2.2);
  ellipse(ctx, 1231, 537, 6, 12, '#5e9b6e', INK, 2.2);
  // doctor silhouette with clipboard
  ctx.fillStyle = '#4b4f72';
  circle(ctx, 1181, 524, 9, '#eab68d', INK, 2.2);
  ctx.beginPath();
  ctx.ellipse(1181, 546, 16, 20, 0, Math.PI, 0);
  ctx.fillStyle = '#fff8ea';
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;
  ctx.stroke();
  fillRoundRect(ctx, 1188, 532, 14, 19, 2, '#e2b24c', INK, 2.2);
  // pendant lights
  for (const lx of [1158, 1240, 1306]) {
    line(ctx, lx, 506, lx, 514, INK, 2);
    circle(ctx, lx, 517, 4.5, '#fff6d8', INK, 2);
  }
  ctx.restore();
  // mullions
  ctx.strokeStyle = '#2a8b86';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(1198, 506);
  ctx.lineTo(1198, 574);
  ctx.moveTo(1270, 506);
  ctx.lineTo(1270, 574);
  ctx.stroke();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(1198, 506);
  ctx.lineTo(1198, 574);
  ctx.moveTo(1270, 506);
  ctx.lineTo(1270, 574);
  ctx.stroke();

  // Window planter box
  fillRoundRect(ctx, 1324, 544, 16, 30, 3, '#d27355', INK, 2.6);
  ellipse(ctx, 1328, 534, 6, 13, '#4f8f64', INK, 2.2);
  ellipse(ctx, 1337, 530, 6, 15, '#64a271', INK, 2.2);
  ellipse(ctx, 1332, 520, 5, 11, '#447f58', INK, 2.2);

  // Canopy over the door
  signBoard(ctx, 1344, 472, 108, 27, 'WALK-INS', { bg: '#e85d47', fg: '#fff3df', size: 15.5, radius: 9 });
  // Door
  fillRoundRect(ctx, 1350, 505, 96, 71, 8, '#23625f', INK, 3.5);
  fillRoundRect(ctx, 1357, 512, 82, 43, 6, '#ffe4ab', INK, 2.6);
  ctx.save();
  roundRectPath(ctx, 1359, 514, 78, 39, 5);
  ctx.clip();
  const dg = ctx.createLinearGradient(0, 514, 0, 553);
  dg.addColorStop(0, '#fff0c3');
  dg.addColorStop(1, '#e8a65f');
  ctx.fillStyle = dg;
  ctx.fillRect(1359, 514, 78, 39);
  ctx.fillStyle = 'rgba(255,255,255,.26)';
  ctx.beginPath();
  ctx.moveTo(1359, 546);
  ctx.lineTo(1398, 513);
  ctx.lineTo(1414, 513);
  ctx.lineTo(1368, 553);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  redCross(ctx, 1382, 532, 6.5, '#e4483b', null, 2);
  line(ctx, 1398, 515, 1398, 553, '#23625f', 4);
  fillRoundRect(ctx, 1420, 526, 5, 18, 2.5, '#f3b53f', INK, 1.8);
  fillRoundRect(ctx, 1357, 558, 82, 12, 3, '#2a8b86', INK, 2.2);
  txt(ctx, 'CLINIC', 1398, 564.5, `800 8.5px ${FONT.display}`, '#fff3df');

  // Bottom teal plinth
  fillRoundRect(ctx, 1112, 575, 346, 7, 2, '#1f6d6a', INK, 2.6);
}

function drawPizza(ctx) {
  const x = 1465, w = 335, top = 268;

  // Rooftop sign
  ctx.strokeStyle = INK;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(1560, 264);
  ctx.lineTo(1560, 240);
  ctx.moveTo(1708, 264);
  ctx.lineTo(1708, 240);
  ctx.stroke();
  signBoard(ctx, 1548, 214, 172, 40, 'HOT SLICE', { bg: '#25334f', fg: '#ffd66b', size: 24, border: '#f6e3c1', bulbs: true });

  brickWall(ctx, x, top, w, BASE - top, '#b54c3e');
  cornice(ctx, x, top, w, '#f4e2c1');

  // Decorative diamond tiles
  for (let i = 0; i < 9; i++) {
    const dx = x + 34 + i * 34;
    ctx.save();
    ctx.translate(dx, 288);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = i % 2 === 0 ? '#f6e3c1' : '#e8b24c';
    ctx.fillRect(-4, -4, 8, 8);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.strokeRect(-4, -4, 8, 8);
    ctx.restore();
  }

  // Upper windows with shutters
  const cols = [1494, 1596, 1698];
  const litRows = [[true, false, true], [false, true, false]];
  cols.forEach((wx, ci) => {
    aptWindow(ctx, wx, 302, 56, 62, { frame: '#f6e3c1', lit: litRows[0][ci], shutters: '#3d6d57', flower: ci === 1, people: ci === 0 });
    aptWindow(ctx, wx, 388, 56, 62, { frame: '#f6e3c1', lit: litRows[1][ci], shutters: '#3d6d57', flower: ci !== 1, ac: ci === 2 && false });
  });

  // Sign band
  signBoard(ctx, 1485, 458, 296, 38, 'HOT SLICE PIZZA', { bg: '#f6e3c1', fg: '#b23f31', size: 25, radius: 6 });
  // tiny pizza slice on each side of sign text
  const slice = (cx, cy, s) => {
    ctx.beginPath();
    ctx.moveTo(cx, cy - s);
    ctx.lineTo(cx + s * 0.85, cy + s * 0.75);
    ctx.quadraticCurveTo(cx, cy + s * 0.35, cx - s * 0.85, cy + s * 0.75);
    ctx.closePath();
    ctx.fillStyle = '#f3b53f';
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.stroke();
    circle(ctx, cx - s * 0.2, cy + s * 0.25, s * 0.16, '#e4483b');
    circle(ctx, cx + s * 0.24, cy + s * 0.38, s * 0.15, '#e4483b');
  };
  slice(1501, 477, 8.5);
  slice(1765, 477, 8.5);

  awning(ctx, 1473, 496, 320, 23, '#e0543f', '#f6e3c1');

  // Storefront
  fillRoundRect(ctx, 1471, 515, 324, 65, 4, '#7c3c30', INK, 3.8);

  // Window with pizza counter
  fillRoundRect(ctx, 1481, 526, 186, 48, 7, '#ffe1a4', INK, 3.2);
  ctx.save();
  roundRectPath(ctx, 1483, 528, 182, 44, 6);
  ctx.clip();
  const g = ctx.createLinearGradient(0, 528, 0, 572);
  g.addColorStop(0, '#fff0c0');
  g.addColorStop(1, '#eaa35c');
  ctx.fillStyle = g;
  ctx.fillRect(1483, 528, 182, 44);
  ctx.fillStyle = 'rgba(255,250,236,.4)';
  ctx.fillRect(1483, 528, 182, 16);
  // shelves with jars / tomatoes
  ctx.fillStyle = 'rgba(70,41,37,.35)';
  ctx.fillRect(1483, 545, 182, 2.5);
  for (let i = 0; i < 7; i++) {
    fillRoundRect(ctx, 1492 + i * 15, 537, 8, 8, 2, i % 2 === 0 ? '#e4483b' : '#5c8f5f', INK, 1.7);
  }
  // pizzas on the counter
  for (let i = 0; i < 2; i++) {
    const px = 1522 + i * 58;
    ellipse(ctx, px, 562, 23, 6.5, '#f7ead0', INK, 2.4);
    ellipse(ctx, px, 558, 21, 7.5, '#f3b53f', INK, 2.4);
    ellipse(ctx, px, 557.5, 16, 5, '#ffd166');
    const pepps = [[-9, 0], [-2, 2], [6, -1], [11, 2], [-4, -2], [2, 1]];
    pepps.forEach(([ox, oy]) => circle(ctx, px + ox, 557.5 + oy, 2.6, '#d64b3a'));
    ctx.strokeStyle = 'rgba(33,29,46,.3)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(px, 558);
    ctx.lineTo(px + 7, 562);
    ctx.stroke();
  }
  // chef silhouette with hat, tossing dough
  ctx.fillStyle = '#fff8ea';
  circle(ctx, 1638, 541, 8.5, '#eab68d', INK, 2.2);
  fillRoundRect(ctx, 1625, 527, 26, 10, 4, '#fff8ea', INK, 2.2);
  ellipse(ctx, 1638, 522, 12, 7, '#fff8ea', INK, 2.2);
  ctx.beginPath();
  ctx.ellipse(1638, 565, 14, 17, 0, Math.PI, 0);
  ctx.fillStyle = '#fff8ea';
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.3;
  ctx.stroke();
  line(ctx, 1638, 553, 1638, 568, '#e4483b', 4);
  line(ctx, 1629, 548, 1616, 536, '#fff8ea', 6);
  line(ctx, 1629, 548, 1616, 536, INK, 1.6);
  ctx.restore();
  // window mullion
  line(ctx, 1580, 527, 1580, 573, '#7c3c30', 4.5);
  line(ctx, 1580, 527, 1580, 573, INK, 1.4);

  // Door
  fillRoundRect(ctx, 1680, 519, 100, 60, 6, '#5f2d27', INK, 3.2);
  fillRoundRect(ctx, 1688, 526, 84, 46, 5, '#ffe0a2', INK, 2.6);
  ctx.save();
  roundRectPath(ctx, 1690, 528, 80, 42, 4);
  ctx.clip();
  ctx.fillStyle = 'rgba(255,255,255,.26)';
  ctx.beginPath();
  ctx.moveTo(1690, 568);
  ctx.lineTo(1736, 528);
  ctx.lineTo(1752, 528);
  ctx.lineTo(1704, 572);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  line(ctx, 1730, 527, 1730, 571, '#5f2d27', 4);
  fillRoundRect(ctx, 1748, 543, 5, 17, 2.5, '#f3b53f', INK, 1.8);
  txt(ctx, 'OPEN', 1714, 540, `800 11px ${FONT.display}`, '#b23f31');
  fillRoundRect(ctx, 1688, 560, 84, 11, 3, '#e0543f', INK, 2.2);

  // Italian tricolor strip
  ctx.fillStyle = '#4f9b5f';
  ctx.fillRect(1514, 579, 26, 4);
  ctx.fillStyle = '#f6e3c1';
  ctx.fillRect(1540, 579, 26, 4);
  ctx.fillStyle = '#e4483b';
  ctx.fillRect(1566, 579, 26, 4);
}

function drawCafe(ctx) {
  const x = 1800, w = 380, top = 230;

  // Rooftop sign
  ctx.strokeStyle = INK;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(1886, 226);
  ctx.lineTo(1886, 200);
  ctx.moveTo(2100, 226);
  ctx.lineTo(2100, 200);
  ctx.stroke();
  signBoard(ctx, 1852, 176, 282, 48, 'THE DAILY GRIND', { bg: '#24314d', fg: '#ffe0a2', size: 25, border: '#f3b53f', bulbs: true });
  // Giant cup perched on the sign's left corner
  ctx.save();
  ctx.translate(1838, 198);
  ctx.rotate(-0.08);
  ctx.beginPath();
  ctx.moveTo(-20, -12);
  ctx.lineTo(18, -12);
  ctx.quadraticCurveTo(16, 20, -1, 22);
  ctx.quadraticCurveTo(-18, 20, -20, -12);
  ctx.closePath();
  ctx.fillStyle = '#fff3df';
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.6;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(20, 2, 11, -1.2, 1.2);
  ctx.stroke();
  // coffee + steam
  ellipse(ctx, -1, -12, 19, 5, '#7a4a32', INK, 2.6);
  ctx.strokeStyle = '#fff3df';
  ctx.lineWidth = 3;
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 10, -22);
    ctx.bezierCurveTo(i * 10 - 7, -30, i * 10 + 7, -36, i * 10, -45);
    ctx.stroke();
  }
  ctx.restore();

  brickWall(ctx, x, top, w, BASE - top, '#e2aa4e');
  cornice(ctx, x, top, w, '#f5e2bd');

  // Teal belt course
  fillRoundRect(ctx, x + 4, 430, w - 8, 8, 3, '#2f6f67', INK, 2.6);

  // Windows
  const cols = [1828, 1942, 2056];
  const litRows = [[true, false, true], [false, true, true]];
  cols.forEach((wx, ci) => {
    aptWindow(ctx, wx, 258, 64, 70, { frame: '#27524c', lit: litRows[0][ci], people: ci === 0 });
    aptWindow(ctx, wx, 346, 64, 70, { frame: '#27524c', lit: litRows[1][ci], flower: true, ac: false });
  });

  // Balcony flower boxes on lower row are baked into aptWindow flowers.

  // Sign band
  signBoard(ctx, 1840, 456, 300, 38, 'THE DAILY GRIND', { bg: '#2f4a3f', fg: '#fbe8c3', size: 24, radius: 7, border: INK });
  ctx.save();
  ctx.strokeStyle = '#fbe8c3';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(1858, 477, 6, 0, Math.PI);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(2122, 477, 6, 0, Math.PI);
  ctx.stroke();
  ctx.restore();

  awning(ctx, 1828, 494, 324, 22, '#3f5a48', '#f5e2bd');

  // Storefront
  fillRoundRect(ctx, 1806, 512, 368, 68, 4, '#2b443a', INK, 3.8);

  // Window
  fillRoundRect(ctx, 1818, 523, 214, 50, 7, '#ffe0a1', INK, 3.2);
  ctx.save();
  roundRectPath(ctx, 1820, 525, 210, 46, 6);
  ctx.clip();
  const g = ctx.createLinearGradient(0, 525, 0, 571);
  g.addColorStop(0, '#fff1c5');
  g.addColorStop(1, '#e9a35f');
  ctx.fillStyle = g;
  ctx.fillRect(1820, 525, 210, 46);
  // back shelves
  ctx.fillStyle = 'rgba(255,250,236,.4)';
  ctx.fillRect(1820, 525, 210, 14);
  ctx.fillStyle = 'rgba(70,41,37,.3)';
  ctx.fillRect(1820, 544, 210, 2.5);
  ctx.fillRect(1820, 558, 210, 2.5);
  for (let i = 0; i < 9; i++) {
    fillRoundRect(ctx, 1828 + i * 20, 534, 10, 10, 3, i % 3 === 0 ? '#f6e3c1' : i % 3 === 1 ? '#e85d47' : '#3f8b84', INK, 1.8);
  }
  // espresso machine
  fillRoundRect(ctx, 1870, 545, 46, 26, 4, '#3d3143', INK, 2.6);
  fillRoundRect(ctx, 1877, 550, 14, 10, 2, '#f6e3c1', INK, 1.8);
  circle(ctx, 1903, 555, 6, '#f6e3c1', INK, 2);
  circle(ctx, 1903, 555, 2.2, '#e85d47');
  fillRoundRect(ctx, 1884, 562, 8, 8, 2, '#f6e3c1', INK, 1.8);
  // barista
  circle(ctx, 1960, 540, 9.5, '#c98b62', INK, 2.4);
  ctx.beginPath();
  ctx.ellipse(1960, 564, 16, 20, 0, Math.PI, 0);
  ctx.fillStyle = '#3f5a48';
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(1960, 538, 10, Math.PI, 0);
  ctx.fillStyle = '#2b443a';
  ctx.fill();
  fillRoundRect(ctx, 1949, 531, 22, 5, 2.5, '#f3b53f', INK, 2);
  // cups on the counter
  for (let i = 0; i < 3; i++) {
    fillRoundRect(ctx, 1860 + i * 12, 561, 9, 8, 2, '#fff7e6', INK, 1.8);
  }
  // pendant lamps
  for (const lx of [1846, 1928, 2010]) {
    line(ctx, lx, 525, lx, 530, INK, 2);
    circle(ctx, lx, 533, 4.2, '#fff6da', INK, 2);
  }
  ctx.restore();
  line(ctx, 1918, 524, 1918, 572, '#2b443a', 5);
  line(ctx, 1918, 524, 1918, 572, INK, 1.4);
  line(ctx, 1976, 524, 1976, 572, '#2b443a', 5);
  line(ctx, 1976, 524, 1976, 572, INK, 1.4);

  // A-frame style menu board mounted on wall by the door
  fillRoundRect(ctx, 2040, 528, 20, 30, 3, '#24314d', INK, 2.4);
  for (let i = 0; i < 4; i++) {
    line(ctx, 2044, 535 + i * 5, 2056 - (i % 2) * 4, 535 + i * 5, i === 0 ? '#f3b53f' : '#f6e3c1', 1.8);
  }

  // Door
  fillRoundRect(ctx, 2072, 516, 92, 65, 7, '#233b32', INK, 3.4);
  fillRoundRect(ctx, 2079, 523, 78, 42, 6, '#ffe1a5', INK, 2.6);
  ctx.save();
  roundRectPath(ctx, 2081, 525, 74, 38, 5);
  ctx.clip();
  const dg = ctx.createLinearGradient(0, 525, 0, 563);
  dg.addColorStop(0, '#fff0c2');
  dg.addColorStop(1, '#e7a35d');
  ctx.fillStyle = dg;
  ctx.fillRect(2081, 525, 74, 38);
  ctx.fillStyle = 'rgba(255,255,255,.25)';
  ctx.beginPath();
  ctx.moveTo(2081, 556);
  ctx.lineTo(2116, 525);
  ctx.lineTo(2130, 525);
  ctx.lineTo(2090, 563);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  circle(ctx, 2118, 545, 11, 'rgba(255,247,230,.5)', INK, 2.2);
  txt(ctx, 'OPEN', 2118, 545.5, `800 7.5px ${FONT.display}`, '#7c3c30');
  fillRoundRect(ctx, 2149, 540, 5, 17, 2.5, '#f3b53f', INK, 1.8);
  fillRoundRect(ctx, 2079, 566, 78, 9, 2.5, '#3f5a48', INK, 2.2);
}

export function drawMidtBuildings(ctx) {
  drawClinic(ctx);
  drawPizza(ctx);
  drawCafe(ctx);
}
