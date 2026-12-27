// Sidewalk, road and all the street furniture that makes Maple Street feel lived in.
import { WORLD, FONT, CROSSWALKS } from './constants.js';
import { roundRectPath, fillRoundRect, line, circle, ellipse, colorWithAlpha, clamp } from './utils.js';
import { INK, CREAM, W, H, BASE, seeded, txt } from './city-sky.js';

const CURB = WORLD.CURB_Y;

export function drawSidewalk(ctx) {
  const g = ctx.createLinearGradient(0, BASE, 0, CURB - 12);
  g.addColorStop(0, '#eed7b3');
  g.addColorStop(1, '#d9b98c');
  ctx.fillStyle = g;
  ctx.fillRect(0, BASE, W, CURB - 12 - BASE);

  // shadow cast by the buildings
  const sh = ctx.createLinearGradient(0, BASE, 0, BASE + 26);
  sh.addColorStop(0, 'rgba(33,25,48,.3)');
  sh.addColorStop(1, 'rgba(33,25,48,0)');
  ctx.fillStyle = sh;
  ctx.fillRect(0, BASE, W, 26);

  // paving lines
  ctx.strokeStyle = 'rgba(33,25,48,.11)';
  ctx.lineWidth = 2;
  const rows = [BASE + 23, BASE + 46, 645];
  for (const y of rows) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }
  for (let r = 0; r < rows.length; r++) {
    const top = r === 0 ? BASE + 1 : rows[r - 1];
    const bot = rows[r];
    const offset = r % 2 === 0 ? 0 : 47;
    for (let x = offset; x < W; x += 94) {
      ctx.beginPath();
      ctx.moveTo(x + (r === 0 ? 0 : 0), top);
      ctx.lineTo(x + (r === 2 ? -4 : 0), bot);
      ctx.stroke();
    }
  }
  // tiny cracks and pebbles
  const rnd = seeded(88);
  for (let i = 0; i < 45; i++) {
    const cx = rnd() * W;
    const cy = BASE + 20 + rnd() * 64;
    line(ctx, cx, cy, cx + 5 + rnd() * 10, cy + (rnd() - 0.5) * 6, 'rgba(33,25,48,.12)', 1.5);
  }

  // curb
  const cg = ctx.createLinearGradient(0, CURB - 12, 0, CURB + 2);
  cg.addColorStop(0, '#f6e5c7');
  cg.addColorStop(0.65, '#e7cda7');
  cg.addColorStop(1, '#bfa07a');
  ctx.fillStyle = cg;
  ctx.fillRect(0, CURB - 12, W, 14);
  line(ctx, 0, CURB - 12, W, CURB - 12, 'rgba(33,25,48,.38)', 2.2);
  line(ctx, 0, CURB + 1, W, CURB + 1, INK, 3.4);
  // curb joints
  ctx.strokeStyle = 'rgba(33,25,48,.2)';
  ctx.lineWidth = 1.8;
  for (let x = 60; x < W; x += 150) {
    ctx.beginPath();
    ctx.moveTo(x, CURB - 11);
    ctx.lineTo(x - 2, CURB);
    ctx.stroke();
  }
}

export function drawRoad(ctx) {
  const top = WORLD.ROAD_Y;
  const g = ctx.createLinearGradient(0, top, 0, H);
  g.addColorStop(0, '#4d4d65');
  g.addColorStop(0.28, '#42435b');
  g.addColorStop(1, '#33344b');
  ctx.fillStyle = g;
  ctx.fillRect(0, top, W, H - top);

  // gutter shadow under the curb
  const gut = ctx.createLinearGradient(0, top, 0, top + 24);
  gut.addColorStop(0, 'rgba(16,14,28,.55)');
  gut.addColorStop(1, 'rgba(16,14,28,0)');
  ctx.fillStyle = gut;
  ctx.fillRect(0, top, W, 24);

  // lane sheen + asphalt texture
  const sheen = ctx.createLinearGradient(0, 700, 0, 800);
  sheen.addColorStop(0, 'rgba(255,205,160,0)');
  sheen.addColorStop(0.5, 'rgba(255,205,160,.07)');
  sheen.addColorStop(1, 'rgba(255,205,160,0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 690, W, 120);

  const rnd = seeded(2024);
  for (let i = 0; i < 520; i++) {
    const x = rnd() * W;
    const y = top + 16 + rnd() * (H - top - 20);
    ctx.fillStyle = rnd() > 0.5 ? 'rgba(255,244,224,.055)' : 'rgba(8,8,20,.12)';
    ctx.fillRect(x, y, 1.5 + rnd() * 2.5, 1.5);
  }
  // a few tar seams
  ctx.strokeStyle = 'rgba(16,14,28,.34)';
  ctx.lineWidth = 3;
  for (const [sx, sy, ex, ey] of [[180, 844, 420, 848], [980, 702, 1180, 698], [1540, 880, 1690, 882], [2320, 704, 2500, 710], [2750, 846, 2940, 842]]) {
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.quadraticCurveTo((sx + ex) / 2, sy + 5, ex, ey);
    ctx.stroke();
  }

  // centre dashed line between the two lanes
  ctx.fillStyle = 'rgba(248,233,202,.58)';
  for (let x = 26; x < W; x += 98) {
    fillRoundRect(ctx, x, 806, 56, 6, 3, 'rgba(248,233,202,.58)');
  }

  // gutter markings
  ctx.fillStyle = 'rgba(248,233,202,.25)';
  for (let x = 12; x < W; x += 34) {
    ctx.fillRect(x, top + 22, 15, 3);
  }

  // painted SLOW marks
  ctx.save();
  ctx.font = `800 30px ${FONT.display}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(247,231,200,.16)';
  for (const sx of [452, 1130, 2080, 2820]) {
    ctx.save();
    ctx.translate(sx, 886);
    ctx.transform(1, 0, -0.16, 0.72, 0, 0);
    ctx.fillText('S L O W', 0, 0);
    ctx.restore();
  }
  ctx.restore();

  // crosswalks (ladder style)
  for (const cx of CROSSWALKS) {
    for (let i = 0; i < 5; i++) {
      const by = 684 + i * 40;
      fillRoundRect(ctx, cx - 62, by + 3, 124, 15, 4, 'rgba(14,12,26,.32)');
      fillRoundRect(ctx, cx - 62, by, 124, 15, 4, 'rgba(250,236,211,.82)', 'rgba(33,29,46,.35)', 1.6);
      ctx.fillStyle = 'rgba(255,255,255,.2)';
      ctx.fillRect(cx - 50, by + 3, 80, 2.5);
    }
  }

  // manholes
  for (const [mx, my, mr] of [[1010, 772, 24], [1900, 886, 22], [2818, 738, 23]]) {
    ellipse(ctx, mx, my, mr, mr * 0.4, '#2d2e44', INK, 3);
    ellipse(ctx, mx, my, mr - 5, (mr - 5) * 0.4, null, 'rgba(190,180,200,.35)', 2);
    for (let i = -2; i <= 2; i++) {
      line(ctx, mx + i * 6, my - 6, mx + i * 6, my + 6, 'rgba(190,180,200,.28)', 1.6);
    }
  }
}

// ---------------------------------------------------------------------------
// STREET FURNITURE
// ---------------------------------------------------------------------------
function drawTree(ctx, x, s = 1, palette = 0) {
  const baseY = 650;
  ctx.save();
  ctx.translate(x, baseY);
  ctx.scale(s, s);

  // planter + shadow
  ellipse(ctx, 14, 3, 52, 11, 'rgba(24,18,40,.2)');
  fillRoundRect(ctx, -27, -15, 54, 18, 3, '#b58863', INK, 3.2);
  fillRoundRect(ctx, -21, -16, 42, 5, 2, '#6f4c3b', INK, 2);

  // trunk
  ctx.beginPath();
  ctx.moveTo(-7, -13);
  ctx.quadraticCurveTo(-4, -54, -9, -92);
  ctx.lineTo(10, -92);
  ctx.quadraticCurveTo(6, -52, 8, -13);
  ctx.closePath();
  ctx.fillStyle = '#7a5140';
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.4;
  ctx.stroke();
  // branches
  line(ctx, 0, -66, -30, -96, INK, 6);
  line(ctx, 0, -66, -30, -96, '#7a5140', 2.5);
  line(ctx, 2, -72, 36, -102, INK, 6);
  line(ctx, 2, -72, 36, -102, '#7a5140', 2.5);
  ctx.strokeStyle = 'rgba(33,25,48,.3)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-2, -28);
  ctx.quadraticCurveTo(2, -44, -2, -62);
  ctx.stroke();

  const palettes = [
    ['#2b6554', '#397b64', '#5c9c78', '#84b98a'],
    ['#2d6a63', '#3c817a', '#63a38f', '#d7a654'],
    ['#4a6b47', '#648255', '#89a064', '#e2a252'],
  ];
  const [c0, c1, c2, c3] = palettes[palette % palettes.length];
  const blobs = [
    [-38, -108, 30, c0], [40, -112, 31, c0], [0, -132, 39, c1],
    [-22, -148, 27, c2], [24, -146, 29, c2], [-42, -134, 21, c1],
    [36, -132, 22, c1], [2, -104, 34, c1], [-12, -160, 20, c3],
  ];
  for (const [bx, by, br, col] of blobs) {
    circle(ctx, bx, by, br, col, INK, 3.6);
  }
  // leaf speckles and highlights
  const rnd = seeded(Math.round(x * 17 + palette * 31 + 5));
  for (let i = 0; i < 14; i++) {
    const a = rnd() * Math.PI * 2;
    const r = rnd() * 48;
    const lx = Math.cos(a) * r;
    const ly = -124 + Math.sin(a) * r * 0.55;
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(rnd() * Math.PI);
    ellipse(ctx, 0, 0, 6, 3, i % 3 === 0 ? colorWithAlpha(c3, 0.92) : colorWithAlpha('#b7d6a5', 0.32));
    ctx.restore();
  }
  ctx.restore();
}

function drawLamp(ctx, x, color = '#e85d47', banner = 'MAPLE') {
  const baseY = 650;
  ctx.save();
  ctx.translate(x, baseY);

  // shadow
  ellipse(ctx, 20, 2, 46, 8, 'rgba(24,18,40,.2)');

  // glow behind lantern
  const lanternX = 34, lanternY = -170;
  const glow = ctx.createRadialGradient(lanternX, lanternY + 4, 2, lanternX, lanternY + 4, 86);
  glow.addColorStop(0, 'rgba(255,220,148,.55)');
  glow.addColorStop(0.5, 'rgba(255,198,112,.18)');
  glow.addColorStop(1, 'rgba(255,190,110,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(lanternX, lanternY + 4, 86, 0, Math.PI * 2);
  ctx.fill();

  // base plinth
  fillRoundRect(ctx, -11, -18, 22, 18, 3, '#263248', INK, 3.2);
  fillRoundRect(ctx, -7, -28, 14, 11, 3, '#263248', INK, 3);

  // pole
  ctx.beginPath();
  ctx.moveTo(-4, -26);
  ctx.lineTo(-3, -186);
  ctx.lineTo(3, -186);
  ctx.lineTo(4, -26);
  ctx.closePath();
  ctx.fillStyle = '#263248';
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.2;
  ctx.stroke();
  // finial
  circle(ctx, 0, -193, 5.5, '#f3b53f', INK, 3);

  // curved arm
  ctx.beginPath();
  ctx.moveTo(0, -178);
  ctx.quadraticCurveTo(30, -192, 34, -170);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.strokeStyle = '#263248';
  ctx.lineWidth = 2.4;
  ctx.stroke();

  // hanging banner
  ctx.beginPath();
  ctx.moveTo(-6, -164);
  ctx.lineTo(6, -164);
  ctx.lineTo(6, -118);
  ctx.lineTo(-6, -118);
  ctx.closePath();
  ctx.fillStyle = '#263248';
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;
  ctx.stroke();
  // banner cloth
  ctx.beginPath();
  ctx.moveTo(-28, -160);
  ctx.lineTo(8, -160);
  ctx.lineTo(8, -98);
  ctx.lineTo(-10, -88);
  ctx.lineTo(-28, -98);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.stroke();
  // emblem on banner
  circle(ctx, -10, -137, 10, '#fff3df', INK, 2.2);
  // tiny ragdoll sprawl glyph
  circle(ctx, -12, -141, 3, color, INK, 1.4);
  line(ctx, -12, -138, -8, -134, INK, 2);
  line(ctx, -8, -134, -3, -131, INK, 2);
  line(ctx, -8, -134, -9, -127, INK, 2);
  line(ctx, -10, -137, -16, -132, INK, 2);
  txt(ctx, 'MAPLE ST', -10, -108, `800 6.2px ${FONT.body}`, '#fff3df');

  // lantern cap + glass
  ctx.beginPath();
  ctx.moveTo(lanternX - 15, lanternY - 8);
  ctx.quadraticCurveTo(lanternX, lanternY - 24, lanternX + 15, lanternY - 8);
  ctx.closePath();
  ctx.fillStyle = '#263248';
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(lanternX - 10, lanternY - 8);
  ctx.lineTo(lanternX + 10, lanternY - 8);
  ctx.lineTo(lanternX + 13, lanternY + 10);
  ctx.lineTo(lanternX - 13, lanternY + 10);
  ctx.closePath();
  const lg = ctx.createLinearGradient(0, lanternY - 8, 0, lanternY + 10);
  lg.addColorStop(0, '#fff3c2');
  lg.addColorStop(1, '#ffc66f');
  ctx.fillStyle = lg;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.stroke();
  fillRoundRect(ctx, lanternX - 11, lanternY + 9, 22, 5, 2, '#263248', INK, 2.4);
  line(ctx, lanternX, lanternY - 8, lanternX, lanternY + 9, 'rgba(33,29,46,.35)', 1.6);
  ctx.restore();
}

function drawHydrant(ctx, x) {
  ctx.save();
  ctx.translate(x, 644);
  ellipse(ctx, 0, 3, 17, 5, 'rgba(24,18,40,.22)');
  fillRoundRect(ctx, -11, -5, 22, 7, 2, '#b23f31', INK, 2.6);
  fillRoundRect(ctx, -8, -28, 16, 24, 5, '#e6543f', INK, 2.8);
  ellipse(ctx, 0, -28, 8, 7, '#e6543f', INK, 2.8);
  circle(ctx, 0, -36, 3.2, '#f3b53f', INK, 2);
  fillRoundRect(ctx, -15, -22, 7, 8, 2.5, '#c94e3b', INK, 2.4);
  fillRoundRect(ctx, 8, -22, 7, 8, 2.5, '#c94e3b', INK, 2.4);
  fillRoundRect(ctx, -8, -17, 16, 4, 1.5, '#f6e3c1', INK, 1.8);
  ctx.restore();
}

function drawBench(ctx, x) {
  ctx.save();
  ctx.translate(x, 648);
  ellipse(ctx, 0, 3, 52, 8, 'rgba(24,18,40,.2)');
  // back
  for (let i = 0; i < 3; i++) {
    fillRoundRect(ctx, -42, -48 + i * 12, 84, 8, 3, '#bd7a49', INK, 2.6);
  }
  // seat
  fillRoundRect(ctx, -45, -20, 90, 9, 3, '#c98b58', INK, 2.8);
  fillRoundRect(ctx, -45, -12, 90, 6, 2, '#a4663e', INK, 2.4);
  // iron sides
  for (const sx of [-37, 37]) {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(sx, -44);
    ctx.lineTo(sx, 1);
    ctx.moveTo(sx, -19);
    ctx.lineTo(sx + 10, -24);
    ctx.stroke();
  }
  ctx.restore();
}

function drawMailbox(ctx, x) {
  ctx.save();
  ctx.translate(x, 648);
  ellipse(ctx, 0, 3, 24, 6, 'rgba(24,18,40,.2)');
  fillRoundRect(ctx, -15, -34, 7, 36, 2, '#355a91', INK, 2.8);
  fillRoundRect(ctx, 8, -34, 7, 36, 2, '#355a91', INK, 2.8);
  ctx.beginPath();
  ctx.moveTo(-20, -34);
  ctx.lineTo(-20, -58);
  ctx.quadraticCurveTo(-20, -76, 0, -76);
  ctx.quadraticCurveTo(20, -76, 20, -58);
  ctx.lineTo(20, -34);
  ctx.closePath();
  ctx.fillStyle = '#3f71b5';
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.2;
  ctx.stroke();
  fillRoundRect(ctx, -11, -61, 22, 7, 3.5, '#1e2b4a', INK, 2.2);
  txt(ctx, 'MAIL', 0, -44, `800 8px ${FONT.body}`, '#fff3df');
  ctx.restore();
}

function drawTrash(ctx, x, color = '#3f6173') {
  ctx.save();
  ctx.translate(x, 646);
  ellipse(ctx, 0, 3, 19, 5, 'rgba(24,18,40,.22)');
  ctx.beginPath();
  ctx.moveTo(-14, -36);
  ctx.lineTo(14, -36);
  ctx.lineTo(11, 0);
  ctx.lineTo(-11, 0);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.stroke();
  fillRoundRect(ctx, -17, -43, 34, 9, 4, '#2c3f52', INK, 3);
  fillRoundRect(ctx, -5, -50, 10, 8, 3, '#2c3f52', INK, 2.6);
  for (const lx of [-6, 0, 6]) {
    line(ctx, lx, -31, lx * 0.82, -6, 'rgba(33,29,46,.35)', 2);
  }
  ctx.restore();
}

function drawAFrame(ctx, x, headline, lines, accent = '#f3b53f') {
  ctx.save();
  ctx.translate(x, 645);
  ellipse(ctx, 4, 4, 32, 7, 'rgba(24,18,40,.22)');
  // legs
  line(ctx, -22, 0, -14, -60, INK, 6);
  line(ctx, 22, 0, 14, -60, INK, 6);
  line(ctx, -22, 0, -14, -60, '#bd8755', 2.4);
  line(ctx, 22, 0, 14, -60, '#bd8755', 2.4);
  // board
  ctx.save();
  ctx.rotate(-0.035);
  fillRoundRect(ctx, -22, -58, 44, 50, 4, '#27433f', INK, 3.2);
  fillRoundRect(ctx, -18, -54, 36, 42, 2, null, 'rgba(246,227,193,.28)', 1.6);
  txt(ctx, headline, 0, -44, `700 13px ${FONT.hand}`, accent);
  for (let i = 0; i < lines.length; i++) {
    txt(ctx, lines[i], -12, -32 + i * 9, `700 7px ${FONT.body}`, 'rgba(255,243,223,.85)', 'left');
  }
  ctx.restore();
  ctx.restore();
}

function drawBike(ctx, x) {
  ctx.save();
  ctx.translate(x, 644);
  ctx.rotate(-0.04);
  ellipse(ctx, 0, 4, 34, 6, 'rgba(24,18,40,.2)');
  for (const wx of [-20, 22]) {
    circle(ctx, wx, -15, 15, null, INK, 3.4);
    circle(ctx, wx, -15, 15, null, '#d8cdbb', 1.4);
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 6;
      line(ctx, wx - Math.cos(a) * 13, -15 - Math.sin(a) * 13, wx + Math.cos(a) * 13, -15 + Math.sin(a) * 13, 'rgba(33,29,46,.35)', 1.2);
    }
    circle(ctx, wx, -15, 3, INK);
  }
  // frame
  const frame = '#2b9792';
  const seg = (x1, y1, x2, y2, w = 4) => {
    line(ctx, x1, y1, x2, y2, INK, w + 3);
    line(ctx, x1, y1, x2, y2, frame, w);
  };
  seg(-20, -15, -6, -38);
  seg(-6, -38, 14, -38);
  seg(14, -38, -20, -15);
  seg(-6, -38, 2, -15);
  seg(2, -15, 14, -38);
  seg(2, -15, 22, -15);
  seg(22, -15, 14, -50);
  seg(-6, -38, -10, -46);
  fillRoundRect(ctx, -18, -49, 18, 5, 2.5, '#3c2f36', INK, 2.2);
  line(ctx, 10, -50, 24, -52, INK, 5);
  line(ctx, 10, -50, 24, -52, '#d8cdbb', 2);
  // basket
  fillRoundRect(ctx, 21, -46, 19, 15, 3, '#c9965d', INK, 2.6);
  line(ctx, 24, -40, 37, -40, INK, 1.6);
  line(ctx, 24, -35, 37, -35, INK, 1.6);
  // little bell
  circle(ctx, 16, -44, 3, '#f3b53f', INK, 1.8);
  ctx.restore();
}

function drawStreetSign(ctx, x, label1 = 'MAPLE ST', label2 = '5TH AVE', showLight = true) {
  ctx.save();
  ctx.translate(x, 650);
  ellipse(ctx, 3, 2, 18, 5, 'rgba(24,18,40,.2)');
  fillRoundRect(ctx, -7, -10, 14, 11, 2, '#263248', INK, 2.8);
  ctx.beginPath();
  ctx.moveTo(-3, -9);
  ctx.lineTo(-3, -190);
  ctx.lineTo(3, -190);
  ctx.lineTo(3, -9);
  ctx.closePath();
  ctx.fillStyle = '#263248';
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.stroke();

  // street blades
  const blade = (bx, by, w, h, text, bg) => {
    ctx.save();
    ctx.translate(bx, by);
    ctx.beginPath();
    ctx.moveTo(-w / 2 + 6, -h / 2);
    ctx.lineTo(w / 2 - 4, -h / 2);
    ctx.lineTo(w / 2 + 3, 0);
    ctx.lineTo(w / 2 - 4, h / 2);
    ctx.lineTo(-w / 2 + 6, h / 2);
    ctx.lineTo(-w / 2 - 1, 0);
    ctx.closePath();
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.8;
    ctx.stroke();
    txt(ctx, text, 0, 1, `800 10px ${FONT.body}`, '#fff7e6');
    ctx.restore();
  };
  blade(-16, -178, 74, 20, label1, '#2d7b67');
  blade(18, -157, 72, 20, label2, '#2d7b67');

  if (showLight) {
    // small pedestrian signal
    fillRoundRect(ctx, -12, -132, 24, 42, 7, '#263248', INK, 3);
    circle(ctx, 0, -119, 6.5, '#ff6a55', INK, 2);
    ctx.save();
    ctx.shadowColor = '#8ef0b3';
    ctx.shadowBlur = 14;
    circle(ctx, 0, -101, 6.5, '#8ef0b3', INK, 2);
    ctx.restore();
    // walking figure
    circle(ctx, 0, -103.5, 1.8, INK);
    line(ctx, 0, -101, 0, -99, INK, 2);
    line(ctx, -3, -98, 3, -99, INK, 2);
  } else {
    fillRoundRect(ctx, -5, -128, 10, 30, 3, '#f3b53f', INK, 2.6);
    txt(ctx, 'P', 0, -113, `800 10px ${FONT.display}`, INK);
  }
  ctx.restore();
}

function drawCafeSet(ctx, x) {
  ctx.save();
  ctx.translate(x, 647);
  ellipse(ctx, 0, 3, 34, 7, 'rgba(24,18,40,.2)');
  // chairs
  for (const dir of [-1, 1]) {
    const cx = dir * 26;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - 7, -20);
    ctx.lineTo(cx - 7, 0);
    ctx.moveTo(cx + 7, -20);
    ctx.lineTo(cx + 7, 0);
    ctx.moveTo(cx - 7 * dir - 6 * dir, -30);
    ctx.lineTo(cx - 7 * dir, -20);
    ctx.stroke();
    fillRoundRect(ctx, cx - 10, -23, 20, 5, 2.5, '#e85d47', INK, 2.4);
  }
  // table
  line(ctx, 0, -28, 0, -2, INK, 5);
  line(ctx, 0, -28, 0, -2, '#3f6173', 2);
  ellipse(ctx, 0, -1, 16, 4, '#3f6173', INK, 2.6);
  ellipse(ctx, 0, -30, 23, 7, '#f6e3c1', INK, 3);
  // cups
  fillRoundRect(ctx, -10, -41, 9, 10, 2.5, '#fff7e8', INK, 2);
  fillRoundRect(ctx, 4, -40, 8, 9, 2.5, '#f3b53f', INK, 2);
  ctx.beginPath();
  ctx.arc(14, -35, 3.5, -1.2, 1.2);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

function drawFruitCrates(ctx, x) {
  ctx.save();
  ctx.translate(x, 645);
  ellipse(ctx, 6, 4, 78, 9, 'rgba(24,18,40,.2)');
  const crate = (cx, cy, w, h, fruitColors, label) => {
    // fruit pile behind front slats
    let fi = 0;
    for (let row = 0; row < 2; row++) {
      const count = row === 0 ? Math.floor(w / 14) : Math.floor(w / 16);
      for (let i = 0; i < count; i++) {
        const fx = cx - w / 2 + 9 + i * ((w - 18) / Math.max(1, count - 1));
        const fy = cy - h - 2 + row * 9;
        circle(ctx, fx, fy, 7.2, fruitColors[fi % fruitColors.length], INK, 2.2);
        if (fi % 3 === 0) circle(ctx, fx - 2, fy - 2, 1.8, 'rgba(255,255,255,.45)');
        fi++;
      }
    }
    fillRoundRect(ctx, cx - w / 2, cy - h + 6, w, h, 3, '#c7955f', INK, 3);
    for (let sy = cy - h + 14; sy < cy; sy += 9) {
      line(ctx, cx - w / 2 + 3, sy, cx + w / 2 - 3, sy, 'rgba(80,48,36,.45)', 2.2);
    }
    fillRoundRect(ctx, cx - 16, cy - h + 12, 32, 12, 3, '#f6e3c1', INK, 2);
    txt(ctx, label, cx, cy - h + 18.5, `800 7px ${FONT.body}`, '#7b3d2f');
  };
  crate(-35, 0, 68, 28, ['#f3943f', '#f9ae4b', '#e88137'], 'ORANGES');
  crate(36, 0, 64, 28, ['#e85343', '#d83f37', '#f06a55'], 'APPLES');
  crate(0, -26, 62, 21, ['#6aa663', '#87b96d', '#54915a'], 'GREENS');
  ctx.restore();
}

function drawRopePosts(ctx, x0, x1) {
  ctx.save();
  // red runner rug
  fillRoundRect(ctx, x0 - 4, 645, x1 - x0 + 8, 12, 2, '#b8402f', INK, 2.8);
  fillRoundRect(ctx, x0 + 4, 647.5, x1 - x0 - 8, 6, 1.5, null, '#f3c85c', 1.8);
  const posts = [x0, x1];
  for (const px of posts) {
    ellipse(ctx, px + 3, 650, 11, 4, 'rgba(24,18,40,.22)');
    fillRoundRect(ctx, px - 7, 639, 14, 6, 2.5, '#f3c85c', INK, 2.6);
    line(ctx, px, 640, px, 615, INK, 6);
    line(ctx, px, 640, px, 615, '#f3c85c', 2.4);
    circle(ctx, px, 612, 6, '#f3c85c', INK, 2.6);
  }
  // velvet rope
  ctx.strokeStyle = INK;
  ctx.lineWidth = 6.5;
  ctx.beginPath();
  ctx.moveTo(x0, 627);
  ctx.quadraticCurveTo((x0 + x1) / 2, 652, x1, 627);
  ctx.stroke();
  ctx.strokeStyle = '#e85d47';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x0, 627);
  ctx.quadraticCurveTo((x0 + x1) / 2, 652, x1, 627);
  ctx.stroke();
  ctx.restore();
}

function drawPigeon(ctx, x, y, flip = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(flip, 1);
  ellipse(ctx, 2, 5, 9, 4, 'rgba(24,18,40,.18)');
  ellipse(ctx, 0, 0, 8, 5.5, '#7a8794', INK, 2);
  circle(ctx, 7, -5, 4.4, '#8e9aa6', INK, 2);
  ctx.beginPath();
  ctx.moveTo(11, -5);
  ctx.lineTo(15, -4);
  ctx.lineTo(11, -2.5);
  ctx.closePath();
  ctx.fillStyle = '#f3b53f';
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.4;
  ctx.stroke();
  circle(ctx, 8, -6, 1, INK);
  line(ctx, -1, 0, -5, -1, INK, 2.4);
  line(ctx, 1, 5, 1, 9, '#e8704e', 1.8);
  line(ctx, -2, 5, -2, 9, '#e8704e', 1.8);
  ctx.restore();
}

export function drawProps(ctx) {
  // Soft furniture first (everything sits on the sidewalk in front of the shops)
  drawRopePosts(ctx, 2716, 2916);
  drawFruitCrates(ctx, 2320);
  drawCafeSet(ctx, 2052);
  drawBench(ctx, 1078);
  drawBench(ctx, 2136);
  drawBike(ctx, 1172);
  drawMailbox(ctx, 1418);
  drawHydrant(ctx, 706);
  drawHydrant(ctx, 1637);
  drawHydrant(ctx, 2578);
  drawTrash(ctx, 762, '#3f6173');
  drawTrash(ctx, 1806, '#7a4d48');
  drawTrash(ctx, 2450, '#3d6d58');
  drawTrash(ctx, 2976, '#3f6173');
  drawAFrame(ctx, 698, 'PIE of the day!', ['apple • cherry', 'lemon meringue', '$3 a slice'], '#ffd36b');
  drawAFrame(ctx, 976, 'Staff picks', ['The Long Fall', 'Where the Pigeons', 'Go — 20% off'], '#f3b53f');
  drawAFrame(ctx, 1888, 'Fresh roast!', ['Maple latte', 'Cold brew', 'Oat milk +50c'], '#ffd36b');
  drawAFrame(ctx, 2530, 'Today only', ['Plums 2 for $1', 'Ripe tomatoes', 'Sweet corn!'], '#ffd36b');

  // Pigeons pecking about
  drawPigeon(ctx, 2290, 640, 1);
  drawPigeon(ctx, 2305, 646, -1);
  drawPigeon(ctx, 1648, 638, 1);
  drawPigeon(ctx, 900, 648, -1);

  // Crosswalk signals
  drawStreetSign(ctx, 788, 'MAPLE ST', '5TH AVE', true);
  drawStreetSign(ctx, 1550, 'MAPLE ST', 'RUSH HOUR', true);
  drawStreetSign(ctx, 2668, 'MAPLE ST', 'STARLITE WAY', true);

  // Trees
  drawTree(ctx, 46, 1.02, 0);
  drawTree(ctx, 838, 0.94, 2);
  drawTree(ctx, 1092, 0.88, 1);
  drawTree(ctx, 1512, 0.95, 0);
  drawTree(ctx, 1792, 0.86, 2);
  drawTree(ctx, 2212, 0.92, 1);
  drawTree(ctx, 2612, 0.9, 0);
  drawTree(ctx, 2972, 0.96, 2);

  // Lamps (drawn after trees so their warm lanterns glow in front)
  drawLamp(ctx, 330, '#e85d47');
  drawLamp(ctx, 742, '#2b9792');
  drawLamp(ctx, 1042, '#e85d47');
  drawLamp(ctx, 1450, '#2b9792');
  drawLamp(ctx, 1742, '#f3b53f');
  drawLamp(ctx, 2152, '#e85d47');
  drawLamp(ctx, 2552, '#2b9792');
  drawLamp(ctx, 2888, '#e85d47');
}

export function drawAtmosphere(ctx) {
  // Warm light wash from the sun side
  ctx.save();
  const g = ctx.createLinearGradient(1600, 0, 3000, 0);
  g.addColorStop(0, 'rgba(255,185,110,0)');
  g.addColorStop(0.62, 'rgba(255,191,116,.1)');
  g.addColorStop(1, 'rgba(255,153,104,.2)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();

  // Soft vignette edges baked in
  const v = ctx.createLinearGradient(0, 0, W, 0);
  v.addColorStop(0, 'rgba(21,17,42,.22)');
  v.addColorStop(0.035, 'rgba(21,17,42,0)');
  v.addColorStop(0.965, 'rgba(21,17,42,0)');
  v.addColorStop(1, 'rgba(21,17,42,.22)');
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, W, H);

  // Fine paper grain
  const rnd = seeded(707);
  for (let i = 0; i < 2600; i++) {
    ctx.fillStyle = rnd() > 0.5 ? 'rgba(255,244,224,.035)' : 'rgba(15,12,28,.04)';
    ctx.fillRect(rnd() * W, rnd() * H, 1.6, 1.6);
  }
}
