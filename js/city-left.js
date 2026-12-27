// Left half of Maple Street: the Lofts, Maple Diner and Pocket Books.
import { FONT } from './constants.js';
import { fillRoundRect, line, circle, ellipse, colorWithAlpha } from './utils.js';
import { INK, CREAM, BASE, brickWall, cornice, awning, signBoard, txt } from './city-sky.js';
import { aptWindow, smallLabel, globeLamp } from './city-windows.js';

function drawLofts(ctx) {
  const x = -12, w = 367, top = 188;

  // Rooftop water tower
  ctx.save();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(250, 150);
  ctx.lineTo(242, 194);
  ctx.moveTo(302, 150);
  ctx.lineTo(312, 194);
  ctx.moveTo(262, 150);
  ctx.lineTo(278, 192);
  ctx.moveTo(292, 150);
  ctx.lineTo(274, 192);
  ctx.stroke();
  fillRoundRect(ctx, 232, 100, 90, 56, 16, '#c98462', INK, 4);
  ctx.fillStyle = colorWithAlpha('#6b3d2e', 0.35);
  for (let ly = 112; ly < 152; ly += 13) ctx.fillRect(236, ly, 82, 2.5);
  ctx.beginPath();
  ctx.moveTo(224, 104);
  ctx.lineTo(277, 66);
  ctx.lineTo(330, 104);
  ctx.closePath();
  ctx.fillStyle = '#a54f40';
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.stroke();
  circle(ctx, 277, 57, 5, '#f3b53f', INK, 3);
  txt(ctx, 'MAPLE', 277, 130, `800 14px ${FONT.display}`, '#f6e3c1');
  ctx.restore();

  // Chimney
  fillRoundRect(ctx, 46, 150, 30, 44, 3, '#a04f42', INK, 4);
  fillRoundRect(ctx, 40, 144, 42, 12, 3, '#f3dfbd', INK, 3.5);

  brickWall(ctx, x, top, w, BASE - top, '#b65b49');
  cornice(ctx, x, top, w, '#f4e2c1');

  // Curved words above the windows
  txt(ctx, 'THE MAPLE LOFTS', x + w / 2, top + 21, `800 14px ${FONT.display}`, '#ffe9c4');

  // Windows
  const cols = [16, 128, 240];
  const rows = [222, 318, 414];
  const litMap = [
    [true, false, true],
    [false, true, true],
    [true, true, false],
  ];
  cols.forEach((wx, ci) => {
    rows.forEach((wy, ri) => {
      aptWindow(ctx, wx, wy, 68, 78, {
        frame: '#f6e3c1', lit: litMap[ri][ci], ac: (ci === 0 && ri === 0) || (ci === 2 && ri === 1),
        flower: (ri === 2 && ci !== 1) || (ri === 1 && ci === 0), people: ri === 2 && ci === 0,
      });
    });
  });

  // Fire escape on the middle column
  ctx.save();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(126, 401);
  ctx.lineTo(220, 401);
  ctx.moveTo(126, 375);
  ctx.lineTo(220, 375);
  ctx.stroke();
  ctx.lineWidth = 2.6;
  for (let bx = 130; bx <= 218; bx += 14) {
    ctx.beginPath();
    ctx.moveTo(bx, 375);
    ctx.lineTo(bx, 401);
    ctx.stroke();
  }
  // ladder
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(168, 401);
  ctx.lineTo(186, 484);
  ctx.moveTo(184, 401);
  ctx.lineTo(202, 484);
  ctx.stroke();
  ctx.lineWidth = 2.2;
  for (let i = 1; i < 7; i++) {
    const t = i / 7;
    ctx.beginPath();
    ctx.moveTo(168 + (186 - 168) * t, 401 + 83 * t);
    ctx.lineTo(184 + (202 - 184) * t, 401 + 83 * t);
    ctx.stroke();
  }
  ctx.restore();

  // Ground floor: Spin Laundry
  signBoard(ctx, 10, 486, 330, 31, 'SPIN LAUNDRY', { bg: '#f6e3c1', fg: '#273550', size: 21, radius: 6 });
  awning(ctx, 10, 519, 332, 18, '#2b3a5c', '#f3e2c4');
  fillRoundRect(ctx, 8, 527, 334, 56, 3, '#26344f', INK, 3.6);

  // Window with washing machines
  ctx.save();
  fillRoundRect(ctx, 16, 534, 184, 44, 6, '#ffdf9f', INK, 3);
  ctx.beginPath();
  ctx.rect(18, 536, 180, 40);
  ctx.clip();
  const wg = ctx.createLinearGradient(0, 536, 0, 576);
  wg.addColorStop(0, '#fff0c1');
  wg.addColorStop(1, '#efb068');
  ctx.fillStyle = wg;
  ctx.fillRect(18, 536, 180, 40);
  for (let i = 0; i < 3; i++) {
    const mx = 42 + i * 58;
    fillRoundRect(ctx, mx, 540, 40, 38, 4, '#f6f0e3', INK, 2.6);
    circle(ctx, mx + 20, 561, 12, i === 1 ? '#e5f4f4' : '#bfe1e4', INK, 2.6);
    circle(ctx, mx + 20, 561, 7, i === 1 ? '#9fd8d4' : '#7ab8c4');
    ctx.strokeStyle = '#f6f0e3';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(mx + 20, 561, 8.5, 0.3, 2.4);
    ctx.stroke();
    circle(ctx, mx + 11, 544, 1.8, '#e85d47');
    circle(ctx, mx + 18, 544, 1.8, '#2b9792');
    // bubbles
    circle(ctx, mx + 34, 541 - (i % 2) * 3, 3, '#ffffff');
    circle(ctx, mx + 28, 536, 1.8, '#ffffff');
  }
  ctx.restore();

  // Door
  fillRoundRect(ctx, 236, 530, 82, 51, 4, '#f2d9aa', INK, 3.2);
  ctx.save();
  ctx.beginPath();
  ctx.rect(246, 536, 48, 39);
  ctx.clip();
  const dg = ctx.createLinearGradient(0, 536, 0, 575);
  dg.addColorStop(0, '#c9e6e6');
  dg.addColorStop(1, '#6ea9b8');
  ctx.fillStyle = dg;
  ctx.fillRect(246, 536, 48, 39);
  ctx.fillStyle = 'rgba(255,255,255,.4)';
  ctx.beginPath();
  ctx.moveTo(246, 566);
  ctx.lineTo(280, 536);
  ctx.lineTo(292, 536);
  ctx.lineTo(252, 575);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;
  ctx.strokeRect(246, 536, 48, 39);
  txt(ctx, 'OPEN', 303, 548, `800 10px ${FONT.display}`, '#ffe0a0', 'center');
  circle(ctx, 308, 560, 3, '#e85d47', INK, 1.8);
  fillRoundRect(ctx, 236, 574, 82, 7, 2, '#f4e2c1', INK, 2.4);
}

function dinerInterior(ctx, x, y, w, h) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, '#ffe7b0');
  g.addColorStop(1, '#f1a763');
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);
  // back wall panels
  ctx.fillStyle = 'rgba(255,247,220,.42)';
  ctx.fillRect(x, y, w, h * 0.34);
  ctx.fillStyle = 'rgba(33,29,46,.14)';
  ctx.fillRect(x, y + h * 0.62, w, 3);
  // pendant lamps
  for (let i = 0; i < 3; i++) {
    const lx = x + w * (0.22 + i * 0.28);
    line(ctx, lx, y, lx, y + 17, INK, 2.4);
    ctx.beginPath();
    ctx.moveTo(lx - 11, y + 25);
    ctx.quadraticCurveTo(lx - 8, y + 13, lx, y + 13);
    ctx.quadraticCurveTo(lx + 8, y + 13, lx + 11, y + 25);
    ctx.closePath();
    ctx.fillStyle = '#e85d47';
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.stroke();
    ellipse(ctx, lx, y + 27, 6, 3, '#fff6d6');
  }
  // counter + stools
  ctx.fillStyle = '#f9ebd0';
  ctx.fillRect(x, y + h - 26, w, 9);
  ctx.fillStyle = INK;
  ctx.fillRect(x, y + h - 17, w, 3.5);
  for (let i = 0; i < 3; i++) {
    const sx = x + w * (0.2 + i * 0.3);
    ctx.fillStyle = '#d94f3d';
    ctx.beginPath();
    ctx.ellipse(sx, y + h - 7, 10, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.stroke();
    line(ctx, sx, y + h - 4, sx, y + h + 8, INK, 3);
  }
  // coffee pot on counter
  fillRoundRect(ctx, x + w * 0.42, y + h - 42, 15, 17, 4, '#3d3143', INK, 2.2);
  ctx.beginPath();
  ctx.moveTo(x + w * 0.42 + 15, y + h - 36);
  ctx.quadraticCurveTo(x + w * 0.42 + 25, y + h - 33, x + w * 0.42 + 15, y + h - 28);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;
  ctx.stroke();
  // cake dome
  ctx.beginPath();
  ctx.arc(x + w * 0.75, y + h - 36, 14, Math.PI, 0);
  ctx.closePath();
  ctx.fillStyle = 'rgba(255,255,255,.36)';
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;
  ctx.stroke();
  fillRoundRect(ctx, x + w * 0.75 - 9, y + h - 36, 18, 10, 3, '#f6b7a0', INK, 2.2);
  circle(ctx, x + w * 0.75, y + h - 52, 3, '#e85d47', INK, 1.8);
  ctx.restore();
}

function drawDiner(ctx) {
  const x = 355, w = 410, top = 322;

  // Rooftop sign supports
  ctx.strokeStyle = INK;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(440, 316);
  ctx.lineTo(440, 284);
  ctx.moveTo(680, 316);
  ctx.lineTo(680, 284);
  ctx.moveTo(410, 306);
  ctx.lineTo(710, 306);
  ctx.stroke();
  ctx.save();
  ctx.shadowColor = 'rgba(255,178,80,.8)';
  ctx.shadowBlur = 26;
  signBoard(ctx, 424, 262, 292, 48, 'MAPLE DINER', { bg: '#22314d', fg: '#ffd36b', size: 29, border: '#f6e3c1', bulbs: true });
  ctx.restore();
  // little stars on the rooftop sign
  const star = (sx, sy, r, fill) => {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const rr = i % 2 === 0 ? r : r * 0.45;
      ctx.lineTo(sx + Math.cos(a) * rr, sy + Math.sin(a) * rr);
    }
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
  };
  star(400, 282, 9, '#ffd36b');
  star(738, 282, 9, '#ffd36b');

  // Main cream facade
  fillRoundRect(ctx, x, top, w, BASE - top + 2, 1, '#f2debb', INK, 4);
  ctx.strokeStyle = 'rgba(33,29,46,.09)';
  ctx.lineWidth = 2;
  for (let ly = top + 24; ly < 470; ly += 19) {
    ctx.beginPath();
    ctx.moveTo(x + 6, ly);
    ctx.lineTo(x + w - 6, ly);
    ctx.stroke();
  }

  // Roof band
  fillRoundRect(ctx, x - 5, top - 10, w + 10, 19, 3, '#e45a44', INK, 4);
  fillRoundRect(ctx, x + 4, top + 9, w - 8, 6, 2, '#f6e3c1', INK, 2.6);

  // Upper capsule windows
  const wx = [382, 478, 574, 670];
  wx.forEach((px, i) => {
    aptWindow(ctx, px, 352, 56, 50, { frame: '#2b8c87', lit: i !== 2, arch: true, curtain: i % 2 === 0, people: i === 1 });
  });

  // Chrome strip
  fillRoundRect(ctx, x + 8, 418, w - 16, 9, 4, '#dcd4c6', INK, 2.6);
  for (let rx = x + 28; rx < x + w - 20; rx += 46) circle(ctx, rx, 422.5, 2, '#8d857f');

  // Neon EAT blade sign
  ctx.save();
  ctx.shadowColor = '#ff6a55';
  ctx.shadowBlur = 16;
  fillRoundRect(ctx, 714, 342, 38, 82, 8, '#26344f', '#f6e3c1', 3.2);
  ctx.restore();
  ['E', 'A', 'T'].forEach((ch, i) => {
    txt(ctx, ch, 733, 360 + i * 24, `800 20px ${FONT.display}`, '#ff7b62');
  });
  ctx.strokeStyle = '#ff7b62';
  ctx.lineWidth = 2.2;
  ctx.strokeRect(719, 347, 28, 72);

  // Awning
  awning(ctx, 364, 434, 392, 24, '#2b918b', '#f7e7c9');

  // Storefront base
  fillRoundRect(ctx, 366, 458, 388, 122, 3, '#2b827e', INK, 4);
  fillRoundRect(ctx, 366, 458, 388, 15, 3, '#246f6c', INK, 3);

  // Windows
  fillRoundRect(ctx, 376, 478, 124, 86, 8, '#f8c67c', INK, 3.6);
  dinerInterior(ctx, 376, 478, 124, 86);
  fillRoundRect(ctx, 600, 478, 124, 86, 8, '#f8c67c', INK, 3.6);
  dinerInterior(ctx, 600, 478, 124, 86);
  ctx.strokeStyle = '#f6e3c1';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(438, 479);
  ctx.lineTo(438, 563);
  ctx.moveTo(662, 479);
  ctx.lineTo(662, 563);
  ctx.stroke();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(441.5, 479);
  ctx.lineTo(441.5, 563);
  ctx.moveTo(665.5, 479);
  ctx.lineTo(665.5, 563);
  ctx.stroke();

  // Door
  fillRoundRect(ctx, 512, 470, 76, 94, 6, '#245f5e', INK, 3.6);
  fillRoundRect(ctx, 518, 478, 64, 78, 6, '#ffe2a8', INK, 3);
  fillRoundRect(ctx, 523, 484, 54, 48, 5, '#ffd893', INK, 2.4);
  fillRoundRect(ctx, 523, 538, 54, 14, 3, '#f8c67c', INK, 2.4);
  line(ctx, 580, 514, 580, 538, '#f6e3c1', 5);
  line(ctx, 580, 514, 580, 538, INK, 1.6);
  fillRoundRect(ctx, 540, 498, 22, 15, 3, '#e85d47', INK, 2.4);
  txt(ctx, 'OPEN', 551, 506.5, `800 8.5px ${FONT.display}`, '#fff3df');

  // Checkerboard base
  for (let i = 0; i < 24; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#f6e3c1' : '#26344f';
    ctx.fillRect(371 + i * 16, 570, 16, 9);
  }
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.strokeRect(368, 566, 384, 13);
}

function drawBooks(ctx) {
  const x = 765, w = 335, top = 248;

  // Giant books on the roof
  ctx.save();
  const drawBook = (bx, by, bw, bh, color, rot) => {
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(rot);
    fillRoundRect(ctx, -bw / 2, -bh, bw, bh, 4, color, INK, 3.6);
    fillRoundRect(ctx, -bw / 2 + 7, -bh + 3, bw - 14, 3.4, 1.5, 'rgba(255,244,222,.65)');
    ctx.fillStyle = colorWithAlpha(INK, 0.25);
    ctx.fillRect(-bw / 2 + 12, -bh + 2, 3, bh - 4);
    ctx.restore();
  };
  drawBook(1016, top - 2, 88, 17, '#e85d47', -0.05);
  drawBook(1010, top - 18, 78, 16, '#ecb443', 0.055);
  drawBook(1004, top - 33, 66, 15, '#2b9792', -0.03);
  ctx.restore();

  brickWall(ctx, x, top, w, BASE - top, '#2c6b67', 'light');
  cornice(ctx, x, top, w, '#f4e2c1');

  // Upper windows
  const cols = [803, 902, 1001];
  cols.forEach((wx, ci) => {
    aptWindow(ctx, wx, 282, 58, 68, { frame: '#f6e3c1', lit: ci !== 1, flower: ci === 1, people: ci === 2 && false });
    aptWindow(ctx, wx, 376, 58, 68, { frame: '#f6e3c1', lit: ci !== 2, flower: ci === 0 || ci === 2, ac: ci === 2 && false, shutters: '#1e504d' });
  });

  // Carved open-book emblem
  ctx.save();
  ctx.translate(932, 506); // drawn before sign band, mostly hidden as ornament
  ctx.restore();

  // Sign band
  signBoard(ctx, 780, 458, 304, 46, 'POCKET BOOKS', { bg: '#f6e3c1', fg: '#214c49', size: 27, radius: 6, bulbs: false });
  // tiny book glyphs on sign
  fillRoundRect(ctx, 792, 475, 15, 12, 2, '#e85d47', INK, 2.2);
  fillRoundRect(ctx, 1058, 475, 15, 12, 2, '#ecb443', INK, 2.2);

  // Awning
  awning(ctx, 774, 504, 316, 20, '#1f514e', '#f6e3c1');

  // Ground facade
  fillRoundRect(ctx, 770, 522, 324, 58, 3, '#1e4c49', INK, 3.8);

  // Bay window
  fillRoundRect(ctx, 780, 532, 180, 44, 5, '#ffe0a0', INK, 3.2);
  ctx.save();
  ctx.beginPath();
  ctx.rect(782, 534, 176, 40);
  ctx.clip();
  const g = ctx.createLinearGradient(0, 534, 0, 576);
  g.addColorStop(0, '#fff0c2');
  g.addColorStop(1, '#e9a561');
  ctx.fillStyle = g;
  ctx.fillRect(782, 534, 176, 40);
  // shelves and books
  ctx.fillStyle = 'rgba(92,52,44,.35)';
  ctx.fillRect(782, 548, 176, 3);
  ctx.fillRect(782, 566, 176, 3);
  const bookCols = ['#e85d47', '#2b9792', '#ecb443', '#50659c', '#b45980', '#f6e3c1', '#5e9160'];
  let bx = 790;
  let bi = 0;
  while (bx < 910) {
    const bw = 5 + ((bi * 7) % 5);
    const bh = 9 + ((bi * 5) % 7);
    ctx.fillStyle = bookCols[bi % bookCols.length];
    ctx.fillRect(bx, 548 - bh, bw, bh);
    bx += bw + 2;
    bi++;
  }
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = bookCols[(i + 2) % bookCols.length];
    ctx.fillRect(790 + i * 11, 552 + i * 1.8, 42 - i * 5, 5);
  }
  // sleepy shop cat
  ctx.fillStyle = '#2c2333';
  ellipse(ctx, 922, 558, 13, 8.5, '#2c2333');
  circle(ctx, 936, 551, 7.5, '#2c2333');
  ctx.beginPath();
  ctx.moveTo(930, 547);
  ctx.lineTo(931, 539);
  ctx.lineTo(936, 544);
  ctx.moveTo(938, 544);
  ctx.lineTo(943, 539);
  ctx.lineTo(943, 547);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#2c2333';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(910, 560);
  ctx.quadraticCurveTo(900, 560, 900, 550);
  ctx.stroke();
  circle(ctx, 937, 551, 1.3, '#ffe8a8');
  circle(ctx, 940.5, 551, 1.3, '#ffe8a8');
  ctx.restore();
  // window mullions
  ctx.strokeStyle = '#1f514e';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(840, 534);
  ctx.lineTo(840, 574);
  ctx.moveTo(900, 534);
  ctx.lineTo(900, 574);
  ctx.stroke();

  // Door
  fillRoundRect(ctx, 974, 526, 72, 54, 5, '#2a625d', INK, 3.2);
  fillRoundRect(ctx, 983, 532, 42, 40, 5, '#ffdf9f', INK, 2.6);
  fillRoundRect(ctx, 990, 537, 28, 16, 3, '#f6c67e', INK, 2);
  line(ctx, 1032, 548, 1032, 564, '#ecb443', 3.4);
  circle(ctx, 1035, 553, 2.5, '#f6e3c1', INK, 1.5);
  fillRoundRect(ctx, 1028, 540, 13, 17, 2, '#f6e3c1', INK, 2);
  txt(ctx, 'READ', 1034.5, 546, `800 6.3px ${FONT.display}`, '#214c49');
  txt(ctx, 'MORE', 1034.5, 552.5, `800 6.3px ${FONT.display}`, '#c94e3b');
}

export function drawLeftBuildings(ctx) {
  drawLofts(ctx);
  drawDiner(ctx);
  drawBooks(ctx);
}
