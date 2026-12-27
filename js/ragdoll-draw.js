// Hand-drawn style rendering for ragdolls, their speech bubbles and status icons.
import { FONT, PAPER } from './constants.js';
import { clamp, lerp, easeOutBack, wrapText, fillRoundRect, roundRectPath, circle, ellipse, line, colorWithAlpha, shade } from './utils.js';

const INK = '#211d2e';
const BANDAGE = '#fff7e7';
const HALO = '#fff6e3';
const HALO_PAD = 2.6;

// During the silhouette pass every body part is painted in HALO a bit wider than
// its outline, so each ragdoll gets a crisp paper-sticker border that pops off
// the busy street artwork. Detail work (faces, patterns, stitching) is skipped.
let SIL = false;

function paint(ctx, fill, stroke = INK, lw = 2.4, grow = HALO_PAD) {
  if (SIL) {
    if (fill) {
      ctx.fillStyle = HALO;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = HALO;
      ctx.lineWidth = lw + grow * 2;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.stroke();
    } else if (fill) {
      ctx.strokeStyle = HALO;
      ctx.lineWidth = grow * 2;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.stroke();
    }
    return;
  }
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lw;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.stroke();
  }
}

function inkCircle(ctx, x, y, r, fill, stroke = INK, lw = 2.6) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  paint(ctx, fill, stroke, lw);
}

function inkRR(ctx, x, y, w, h, rad, fill, stroke = INK, lw = 2.6) {
  roundRectPath(ctx, x, y, w, h, rad);
  paint(ctx, fill, stroke, lw);
}

function inkStroke(ctx, pathFn, color, lw = 3, ow = 2) {
  ctx.beginPath();
  pathFn(ctx);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (SIL) {
    ctx.strokeStyle = HALO;
    ctx.lineWidth = lw + (ow + HALO_PAD) * 2;
    ctx.stroke();
    return;
  }
  ctx.strokeStyle = INK;
  ctx.lineWidth = lw + ow * 2;
  ctx.stroke();
  ctx.strokeStyle = color;
  ctx.lineWidth = lw;
  ctx.stroke();
}

function limb(ctx, a, b, w, fill, outline = INK, ow = 3.1) {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  if (!outline) {
    if (!SIL) {
      ctx.strokeStyle = fill;
      ctx.lineWidth = w;
      ctx.stroke();
    }
    ctx.restore();
    return;
  }
  if (SIL) {
    ctx.strokeStyle = HALO;
    ctx.lineWidth = w + (ow + HALO_PAD) * 2;
    ctx.stroke();
    ctx.restore();
    return;
  }
  ctx.strokeStyle = outline;
  ctx.lineWidth = w + ow * 2;
  ctx.stroke();
  ctx.strokeStyle = fill;
  ctx.lineWidth = w;
  ctx.stroke();
  ctx.restore();
}

function lerpPt(a, b, t) {
  return { x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t) };
}

function starShape(ctx, x, y, outer, inner, points, rot, fill, stroke, sw = 2) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const a = rot + (i * Math.PI) / points;
    const r = i % 2 === 0 ? outer : inner;
    const px = x + Math.cos(a) * r;
    const py = y + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = sw; ctx.lineJoin = 'round'; ctx.stroke(); }
}

// ---------------------------------------------------------------------------
// Shoes, limbs and hands
// ---------------------------------------------------------------------------

function drawShoe(ctx, foot, dir, color) {
  ctx.save();
  ctx.translate(foot.x, foot.y);
  ctx.scale(dir, 1);
  // Upper: a rounded sneaker wedge from heel to toe.
  ctx.beginPath();
  ctx.moveTo(-7.2, 0.8);
  ctx.quadraticCurveTo(-8.4, -4.4, -4.2, -6.6);
  ctx.quadraticCurveTo(-1.4, -7.8, 0.8, -6.4);
  ctx.quadraticCurveTo(3.6, -5.4, 5.2, -2.6);
  ctx.quadraticCurveTo(8.4, -2.6, 10.6, -1.2);
  ctx.quadraticCurveTo(12.2, -0.2, 11.8, 1.4);
  ctx.lineTo(-7.2, 1.4);
  ctx.closePath();
  paint(ctx, color, INK, 2.6);
  // Cream midsole grounds the foot and separates dark shoes from dark trousers.
  roundRectPath(ctx, -8.2, 1.0, 20.6, 3.4, 1.7);
  paint(ctx, '#f8efdb', INK, 2.2);
  if (SIL) { ctx.restore(); return; }
  // Toe cap seam
  ctx.beginPath();
  ctx.moveTo(5.8, -2.4);
  ctx.quadraticCurveTo(7.8, -0.2, 7.2, 1.0);
  ctx.strokeStyle = colorWithAlpha(INK, 0.32);
  ctx.lineWidth = 1.4;
  ctx.stroke();
  // Laces
  line(ctx, 1.4, -4.9, 3.6, -3.8, '#fff6e4', 1.5);
  line(ctx, 2.6, -3.2, 4.8, -2.3, '#fff6e4', 1.5);
  // Sheen on the heel
  ctx.beginPath();
  ctx.moveTo(-5.2, -4.4);
  ctx.quadraticCurveTo(-3.6, -6.0, -1.0, -6.1);
  ctx.strokeStyle = 'rgba(255,255,255,.28)';
  ctx.lineWidth = 1.6;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();
}

function drawArm(ctx, p, sh, el, hand, look, isFront, r) {
  const sleeve = isFront ? look.top : shade(look.top, -0.16);
  const skin = isFront ? look.skin : shade(look.skin, -0.13);
  limb(ctx, p[sh], p[el], 9.6, sleeve, 3.1);
  limb(ctx, p[el], p[hand], 8.8, sleeve, 3.1);

  // Gold police shoulder patch on the upper sleeve.
  if (look.role === 'police' && !SIL) {
    const m = lerpPt(p[sh], p[el], 0.4);
    const dx = p[el].x - p[sh].x;
    const dy = p[el].y - p[sh].y;
    const dl = Math.hypot(dx, dy) || 1;
    const px = -dy / dl;
    const py = dx / dl;
    const ox = m.x + px * 3.1;
    const oy = m.y + py * 3.1;
    inkCircle(ctx, ox, oy, 3.5, isFront ? '#f3c43f' : '#c59a2c', INK, 1.6);
    starShape(ctx, ox, oy, 2.1, 0.95, 5, -Math.PI / 2, '#fff3c9', null);
  }

  // Reflective sleeve band for paramedics
  if (look.hiVis) {
    const bandCol = isFront ? (look.accent || '#f3c43f') : shade(look.accent || '#f3c43f', -0.16);
    const b1 = lerpPt(p[el], p[hand], 0.34);
    const b2 = lerpPt(p[el], p[hand], 0.5);
    limb(ctx, b1, b2, 9.2, bandCol, null, 0);
    if (!SIL) {
      const m = lerpPt(b1, b2, 0.5);
      const dx = b2.x - b1.x;
      const dy = b2.y - b1.y;
      const dl = Math.hypot(dx, dy) || 1;
      const nx = -dy / dl;
      const ny = dx / dl;
      line(ctx, m.x - nx * 4.0, m.y - ny * 4.0, m.x + nx * 4.0, m.y + ny * 4.0, 'rgba(255,250,235,.85)', 1.4);
    }
  }

  // Cuff
  const cuffCol = look.accent || shade(look.top, -0.14);
  const cuffA = lerpPt(p[el], p[hand], 0.84);
  limb(ctx, cuffA, p[hand], 9.0, isFront ? cuffCol : shade(cuffCol, -0.16), null, 0);

  // Steel handcuff band for arrested suspects.
  if (r.cuffed && !SIL) {
    const ca = lerpPt(p[el], p[hand], 0.8);
    const cb = lerpPt(p[el], p[hand], 0.97);
    limb(ctx, ca, cb, 9.8, '#cfd8e5', INK, 2.4);
    const cm = lerpPt(ca, cb, 0.5);
    line(ctx, cm.x - 1.6, cm.y - 1.2, cm.x + 1.2, cm.y + 1.2, 'rgba(255,255,255,.7)', 1.2);
  }

  // Bandaged forearm
  if (r.bandaged && r.bandagePart === 'arm' && isFront) {
    const a = lerpPt(p[el], p[hand], 0.2);
    const b = lerpPt(p[el], p[hand], 0.76);
    limb(ctx, a, b, 10.2, BANDAGE, INK, 2.6);
    if (!SIL) {
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dl = Math.hypot(dx, dy) || 1;
      const px = -dy / dl;
      const py = dx / dl;
      for (const t of [0.3, 0.55, 0.78]) {
        const m = lerpPt(a, b, t);
        line(
          ctx,
          m.x - px * 4.2 + (dx / dl) * 1.6, m.y - py * 4.2 + (dy / dl) * 1.6,
          m.x + px * 4.2 - (dx / dl) * 1.6, m.y + py * 4.2 - (dy / dl) * 1.6,
          'rgba(33,29,46,.28)', 1.3,
        );
      }
    }
  }

  // Hand with a little thumb bump
  inkCircle(ctx, p[hand].x, p[hand].y, 5.7, skin, INK, 2.9);
  if (!SIL) {
    const dx = p[hand].x - p[el].x;
    const dy = p[hand].y - p[el].y;
    const dl = Math.hypot(dx, dy) || 1;
    const side = r.dir >= 0 ? 1 : -1;
    const ux = dx / dl;
    const uy = dy / dl;
    const px = uy * side;
    const py = -ux * side;
    const tx = p[hand].x + px * 4.0 + ux * 1.0;
    const ty = p[hand].y + py * 4.0 + uy * 1.0;
    ellipse(ctx, tx, ty, 3.2, 2.3, skin, INK, 2.5, Math.atan2(py, px));
    // knuckle crease
    line(ctx, p[hand].x - px * 1.2, p[hand].y - py * 1.2, p[hand].x + ux * 1.8 - px * 1.0, p[hand].y + uy * 1.8 - py * 1.0, colorWithAlpha(INK, 0.28), 1.3);
  }
}

function drawLeg(ctx, p, hip, knee, foot, look, isFront, r) {
  const col = isFront ? look.bottom : shade(look.bottom, -0.18);
  const skin = isFront ? look.skin : shade(look.skin, -0.12);
  const bare = look.topStyle === 'dress' && look.bareLegs;
  const legCol = bare ? skin : col;
  limb(ctx, p[hip], p[knee], 11.8, legCol, 3.2);
  limb(ctx, p[knee], p[foot], 10.2, legCol, 3.2);

  if (!SIL) {
    // Soft trouser crease down the thigh
    const a = lerpPt(p[hip], p[knee], 0.2);
    const b = lerpPt(p[hip], p[knee], 0.78);
    line(ctx, a.x, a.y - 1.5, b.x, b.y - 1.5, 'rgba(255,255,255,.14)', 2.2);
  }

  // Bandaged shin
  if (r.bandaged && r.bandagePart === 'leg' && isFront) {
    const a = lerpPt(p[knee], p[foot], 0.2);
    const b = lerpPt(p[knee], p[foot], 0.8);
    limb(ctx, a, b, 10.6, BANDAGE, INK, 2.6);
    if (!SIL) {
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dl = Math.hypot(dx, dy) || 1;
      const px = -dy / dl;
      const py = dx / dl;
      for (const t of [0.3, 0.55, 0.8]) {
        const m = lerpPt(a, b, t);
        line(
          ctx,
          m.x - px * 4.6 + (dx / dl) * 1.8, m.y - py * 4.6 + (dy / dl) * 1.8,
          m.x + px * 4.6 - (dx / dl) * 1.8, m.y + py * 4.6 - (dy / dl) * 1.8,
          'rgba(33,29,46,.28)', 1.3,
        );
      }
    }
  }

  // Sock
  const sock = lerpPt(p[knee], p[foot], 0.86);
  limb(ctx, sock, p[foot], 10.4, isFront ? '#fff4e2' : '#e9dcc6', null, 0);

  drawShoe(ctx, p[foot], r.dir, isFront ? look.shoes : shade(look.shoes, -0.2));
}

// ---------------------------------------------------------------------------
// Head & face
// ---------------------------------------------------------------------------

function drawHead(ctx, p, look, r, now, dizzy) {
  const neck = p[1];
  const head = p[0];
  const dir = r.dir;
  // neck stub
  limb(ctx, neck, lerpPt(neck, head, 0.52), 8.4, look.skin, INK, 2.9);

  const ang = Math.atan2(head.y - neck.y, head.x - neck.x) + Math.PI / 2;
  ctx.save();
  ctx.translate(head.x, head.y);
  ctx.rotate(ang);
  ctx.scale(dir >= 0 ? 1 : -1, 1);

  const hair = look.hair;
  const style = look.hairStyle || 'short';
  const R = 15.2;
  const hasCap = style === 'cap' || !!look.cap;
  const capColor = look.cap || look.hat || '#3c5680';
  const isBeanie = style === 'beanie';
  const bareHead = hasCap || isBeanie;

  // --- 1. hair behind the head -------------------------------------------
  if (style === 'long') {
    ctx.beginPath();
    ctx.moveTo(-8, -11);
    ctx.quadraticCurveTo(-21, -6, -20, 8);
    ctx.quadraticCurveTo(-19.5, 19, -12, 23);
    ctx.quadraticCurveTo(-5, 22, -3.5, 14);
    ctx.lineTo(-4, 2);
    ctx.closePath();
    paint(ctx, hair, INK, 2.8);
  } else if (style === 'ponytail') {
    ctx.save();
    ctx.translate(-14, -3);
    ctx.rotate(-0.55);
    ctx.beginPath();
    ctx.moveTo(0, -4);
    ctx.quadraticCurveTo(-9, 6, -5, 20);
    ctx.quadraticCurveTo(0, 24, 6, 16);
    ctx.quadraticCurveTo(9, 6, 3, -3);
    ctx.closePath();
    paint(ctx, hair, INK, 2.8);
    ctx.restore();
  } else if (style === 'bob') {
    inkRR(ctx, -18, -8, 11, 21, 5.5, hair, INK, 2.8);
    ctx.beginPath();
    ctx.moveTo(-14, 9);
    ctx.quadraticCurveTo(-10, 17, -2, 15);
    ctx.quadraticCurveTo(-4, 10, -6, 6);
    ctx.closePath();
    paint(ctx, hair, INK, 2.8);
  } else if (style === 'bun') {
    inkCircle(ctx, -9.5, -15.5, 6.6, hair, INK, 2.8);
  }

  // --- 2. ear ------------------------------------------------------------
  inkCircle(ctx, -5.2, 2.2, 4.1, shade(look.skin, -0.08), INK, 2.4);

  // --- 3. head + nose bump -----------------------------------------------
  inkCircle(ctx, 0, 0, R, look.skin, INK, 3.4);
  ctx.beginPath();
  ctx.arc(13.6, 2.2, 3.6, 0, Math.PI * 2);
  paint(ctx, look.skin, null);
  if (!SIL) {
    ctx.beginPath();
    ctx.arc(13.6, 2.2, 3.6, -Math.PI * 0.46, Math.PI * 0.62);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.stroke();
    // tiny nostril hint
    line(ctx, 15.2, 3.6, 14.2, 4.0, colorWithAlpha(INK, 0.4), 1.4);
  }

  // --- 4. hair on top / hats --------------------------------------------
  if (style === 'short' || style === 'bun' || style === 'long' || style === 'ponytail') {
    ctx.beginPath();
    ctx.moveTo(-13.6, -2.5);
    ctx.quadraticCurveTo(-16, -17.5, -3, -22.2);
    ctx.quadraticCurveTo(9.5, -24.5, 14.6, -12.5);
    ctx.quadraticCurveTo(15.6, -9.5, 14.8, -5.6);
    ctx.quadraticCurveTo(11.5, -6.4, 9.2, -9.8);
    ctx.quadraticCurveTo(5.8, -12.6, 1.6, -12.2);
    ctx.quadraticCurveTo(-4.5, -11.6, -8.2, -6.2);
    ctx.quadraticCurveTo(-10.5, -3.8, -13.6, -2.5);
    ctx.closePath();
    paint(ctx, hair, INK, 2.8);
    if (style === 'short' && r.id % 3 === 0) {
      ctx.beginPath();
      ctx.moveTo(-1.5, -21.6);
      ctx.quadraticCurveTo(3.4, -28.2, 8.4, -21.6);
      ctx.quadraticCurveTo(4.2, -22.8, 0.4, -19.2);
      ctx.closePath();
      paint(ctx, hair, INK, 2.6);
    }
    if (style === 'long') {
      ctx.beginPath();
      ctx.moveTo(-13.2, -4.5);
      ctx.quadraticCurveTo(-17.8, 5, -13.6, 16.5);
      ctx.quadraticCurveTo(-10.2, 18, -8.4, 12.5);
      ctx.quadraticCurveTo(-9.6, 4, -8.2, -2.8);
      ctx.closePath();
      paint(ctx, hair, INK, 2.7);
    }
    if (style === 'ponytail') {
      inkCircle(ctx, -12.6, -6.4, 2.8, look.accent || '#f3b53f', INK, 1.9);
    }
  } else if (style === 'bob') {
    ctx.beginPath();
    ctx.moveTo(-16.8, 6.5);
    ctx.quadraticCurveTo(-19.5, -12, -5, -20.6);
    ctx.quadraticCurveTo(9.5, -24.5, 15.3, -11.5);
    ctx.quadraticCurveTo(16.2, -8, 15.2, -4.6);
    ctx.quadraticCurveTo(11.5, -4.6, 8.2, -8.8);
    ctx.quadraticCurveTo(4.4, -12, 0.2, -10.2);
    ctx.quadraticCurveTo(-5.4, -7.4, -8.2, 2.4);
    ctx.quadraticCurveTo(-9.8, 8.4, -12.2, 11);
    ctx.quadraticCurveTo(-15.8, 10.5, -16.8, 6.5);
    ctx.closePath();
    paint(ctx, hair, INK, 2.8);
  } else if (style === 'spiky') {
    ctx.beginPath();
    ctx.moveTo(-13.4, -2.6);
    ctx.lineTo(-16, -14);
    ctx.lineTo(-7, -11.6);
    ctx.lineTo(-6.2, -23.4);
    ctx.lineTo(0.8, -16.2);
    ctx.lineTo(7.8, -24.6);
    ctx.lineTo(11.2, -14.8);
    ctx.lineTo(18.6, -14.2);
    ctx.lineTo(14.4, -5.4);
    ctx.quadraticCurveTo(7.4, -11, 0.8, -10.6);
    ctx.quadraticCurveTo(-7, -9.8, -13.4, -2.6);
    ctx.closePath();
    paint(ctx, hair, INK, 2.8);
  } else if (style === 'bald') {
    // side fringe + a couple of wisps
    ctx.beginPath();
    ctx.arc(0, 0, 14.8, Math.PI * 0.52, Math.PI * 1.08);
    if (SIL) {
      ctx.strokeStyle = HALO;
      ctx.lineWidth = 9;
      ctx.lineCap = 'round';
      ctx.stroke();
    } else {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 7.2;
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.strokeStyle = hair;
      ctx.lineWidth = 4.4;
      ctx.stroke();
    }
  }

  if (hasCap) {
    // baseball cap crown
    ctx.beginPath();
    ctx.moveTo(-15.6, -4.6);
    ctx.bezierCurveTo(-16.6, -19.5, -8.5, -25.8, 1.5, -25.2);
    ctx.bezierCurveTo(11, -24.8, 16.4, -17.4, 15.8, -5.6);
    ctx.closePath();
    paint(ctx, capColor, INK, 3.0);
    // brim
    ctx.beginPath();
    ctx.moveTo(6.8, -8.6);
    ctx.quadraticCurveTo(17.5, -11.6, 26.5, -4.6);
    ctx.quadraticCurveTo(20.5, -0.8, 11.8, -3.4);
    ctx.quadraticCurveTo(8.2, -4.6, 6.8, -8.6);
    ctx.closePath();
    paint(ctx, shade(capColor, -0.24), INK, 2.8);
    inkCircle(ctx, 1.6, -25, 2.3, shade(capColor, -0.12), INK, 2.0);
    const badgeCol = look.role === 'paramedic' ? '#f05b45' : look.role === 'police' ? '#f3c43f' : (look.hatAccent || shade(capColor, 0.3));
    inkCircle(ctx, 2.4, -13.8, 4.2, badgeCol, INK, 2.0);
    if (!SIL) {
      if (look.role === 'paramedic') {
        fillRoundRect(ctx, 1.65, -16.2, 1.5, 4.8, 0.5, '#fff8ea');
        fillRoundRect(ctx, 0.45, -15.0, 3.9, 1.5, 0.5, '#fff8ea');
      } else if (look.role === 'police') {
        starShape(ctx, 2.4, -13.8, 3.1, 1.4, 5, -Math.PI / 2, '#fff3c9', INK, 1.0);
      } else {
        circle(ctx, 2.4, -13.8, 1.5, 'rgba(255,248,234,.85)');
      }
      // cap seam
      ctx.beginPath();
      ctx.moveTo(1.4, -24.5);
      ctx.quadraticCurveTo(3.4, -16, 4.2, -9.5);
      ctx.strokeStyle = colorWithAlpha(INK, 0.32);
      ctx.lineWidth = 1.4;
      ctx.stroke();
      if (look.role === 'police') {
        // gold cap band
        ctx.beginPath();
        ctx.moveTo(-14.4, -8.0);
        ctx.quadraticCurveTo(0.0, -11.0, 14.8, -8.0);
        ctx.strokeStyle = INK;
        ctx.lineWidth = 4.0;
        ctx.lineCap = 'round';
        ctx.stroke();
        ctx.strokeStyle = '#f3c43f';
        ctx.lineWidth = 2.0;
        ctx.stroke();
      }
    }
  } else if (isBeanie) {
    // peek of hair under the cuff
    ctx.beginPath();
    ctx.moveTo(9.5, -8);
    ctx.quadraticCurveTo(15.5, -7.5, 15.0, -1.5);
    ctx.quadraticCurveTo(11.5, -3.5, 9, -5);
    ctx.closePath();
    paint(ctx, hair, INK, 2.4);
    const hat = look.hat || '#3d7f5e';
    ctx.beginPath();
    ctx.moveTo(-15.8, -5.2);
    ctx.bezierCurveTo(-16.2, -22, -8, -27.8, 1.2, -27.2);
    ctx.bezierCurveTo(10.8, -26.8, 16.8, -20, 16.2, -5.2);
    ctx.closePath();
    paint(ctx, hat, INK, 3.0);
    inkRR(ctx, -16.6, -10.4, 33.4, 7.6, 3.6, shade(hat, 0.16), INK, 2.7);
    inkCircle(ctx, 1.0, -28.4, 5.2, '#fff3df', INK, 2.5);
    if (!SIL) {
      for (let bx = -11.5; bx < 14; bx += 5.6) line(ctx, bx, -9.4, bx, -3.8, colorWithAlpha(INK, 0.28), 1.4);
      for (const [x0, x1] of [[-7, -9.5], [-2, -3], [3, 3.5], [8, 9.5]]) {
        line(ctx, x0, -22.5, x1, -12.5, colorWithAlpha(INK, 0.16), 1.4);
      }
      // pom-pom fluff
      ctx.beginPath();
      ctx.arc(1.0, -28.4, 2.6, 3.4, 5.4);
      ctx.strokeStyle = colorWithAlpha(INK, 0.25);
      ctx.lineWidth = 1.3;
      ctx.stroke();
    }
  }

  // --- 5. headphones ------------------------------------------------------
  if (look.headphones) {
    ctx.beginPath();
    ctx.arc(-1.5, -2.5, 15.8, Math.PI * 1.03, Math.PI * 1.86);
    ctx.lineCap = 'round';
    if (SIL) {
      ctx.strokeStyle = HALO;
      ctx.lineWidth = 6 + 4.2 + HALO_PAD * 2;
      ctx.stroke();
    }
    inkRR(ctx, -10.2, -4.2, 9.6, 13.0, 4.4, look.headphones, INK, 2.6);
    if (!SIL) {
      ctx.beginPath();
      ctx.arc(-1.5, -2.5, 15.8, Math.PI * 1.03, Math.PI * 1.86);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 6.0;
      ctx.stroke();
      ctx.strokeStyle = look.headphones;
      ctx.lineWidth = 3.0;
      ctx.stroke();
      inkRR(ctx, -8.2, -1.6, 5.4, 7.6, 2.4, shade(look.headphones, 0.26), INK, 1.8);
      // tiny music note
      circle(ctx, -6.2, 3.4, 1.4, '#fff8ea');
    }
  }

  // --- 6. beard ------------------------------------------------------------
  if (look.beard) {
    ctx.beginPath();
    ctx.moveTo(-12.4, 1.5);
    ctx.quadraticCurveTo(-13.6, 11, -5.5, 16.4);
    ctx.quadraticCurveTo(2, 19.2, 8.6, 15.8);
    ctx.quadraticCurveTo(13.6, 12.8, 14.2, 6.2);
    ctx.quadraticCurveTo(11.5, 7.6, 9.2, 8.6);
    ctx.quadraticCurveTo(4, 10, -1, 8.8);
    ctx.quadraticCurveTo(-7, 7.5, -12.4, 1.5);
    ctx.closePath();
    paint(ctx, hair, INK, 2.4);
  }

  // --- 7. head bandage ------------------------------------------------------
  if (r.bandaged && r.bandagePart === 'head') {
    inkRR(ctx, -15.2, -12.6, 30.6, 6.6, 3.2, BANDAGE, INK, 2.3);
    inkRR(ctx, 5.4, -13.6, 7.2, 7.6, 2.0, '#fffdf6', INK, 1.8);
    if (!SIL) {
      fillRoundRect(ctx, 8.2, -12.9, 1.6, 6.2, 0.5, '#e4483b');
      fillRoundRect(ctx, 6.2, -11.2, 5.6, 1.6, 0.5, '#e4483b');
      line(ctx, -11.5, -9.3, -3, -9.3, 'rgba(33,29,46,.22)', 1.2);
    }
  }

  if (SIL) {
    ctx.restore();
    return;
  }

  // --- 8. normal-pass details ----------------------------------------------
  // ear fold
  ctx.beginPath();
  ctx.arc(-5.2, 2.2, 2.0, -0.9, 1.3);
  ctx.strokeStyle = colorWithAlpha(INK, 0.4);
  ctx.lineWidth = 1.3;
  ctx.lineCap = 'round';
  ctx.stroke();

  // hair highlight
  if (!bareHead && style !== 'bald') {
    ctx.beginPath();
    ctx.arc(-1, -2, 12, -2.35, -1.75);
    ctx.strokeStyle = 'rgba(255,255,255,.26)';
    ctx.lineWidth = 2.0;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  if (style === 'bald') {
    ctx.beginPath();
    ctx.arc(1, -1, 11.5, -1.3, -0.75);
    ctx.strokeStyle = 'rgba(255,255,255,.5)';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  if (style === 'bun') {
    ctx.beginPath();
    ctx.arc(-9.5, -15.5, 3.6, 0.2, 2.2);
    ctx.strokeStyle = 'rgba(255,255,255,.26)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    inkCircle(ctx, -11.6, -10.8, 1.9, look.accent || '#f3b53f', INK, 1.4);
  }

  // blush + freckles
  ellipse(ctx, 4.8, 5.8, 3.3, 2.1, 'rgba(236,110,95,.34)');
  if (r.id % 5 === 0 && !look.beard) {
    for (const [fx, fy] of [[4.2, 3.4], [6.2, 4.2], [8.1, 3.3]]) {
      ctx.beginPath();
      ctx.arc(fx, fy, 0.75, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(120,62,42,.45)';
      ctx.fill();
    }
  }

  // domino eye mask
  if (look.mask === 'domino') {
    const mc = look.maskColor || '#23202c';
    line(ctx, -2.0, -4.2, -11.6, -1.2, INK, 3.8);
    line(ctx, -2.0, -4.2, -11.6, -1.2, mc, 1.9);
    ctx.beginPath();
    ctx.moveTo(-2.4, -8.4);
    ctx.quadraticCurveTo(8.2, -11.2, 14.8, -6.2);
    ctx.quadraticCurveTo(15.8, -2.2, 13.2, 1.6);
    ctx.quadraticCurveTo(7.4, 3.6, 3.6, 0.2);
    ctx.quadraticCurveTo(0.6, -1.6, -2.4, -0.8);
    ctx.closePath();
    paint(ctx, mc, INK, 2.2);
    ctx.beginPath();
    ctx.moveTo(1.2, -7.2);
    ctx.quadraticCurveTo(7.6, -8.4, 12.4, -5.2);
    ctx.strokeStyle = 'rgba(255,255,255,.16)';
    ctx.lineWidth = 1.5;
    ctx.lineCap = 'round';
    ctx.stroke();
  }

  // eye shadow
  if (look.eyeShadow) ellipse(ctx, 7.2, -4.6, 4.2, 1.9, 'rgba(120,70,110,.32)');

  // eye
  if (dizzy) {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(4.6, -5.0);
    ctx.lineTo(9.8, 0.2);
    ctx.moveTo(9.8, -5.0);
    ctx.lineTo(4.6, 0.2);
    ctx.stroke();
  } else {
    // white of the eye
    ctx.beginPath();
    ctx.ellipse(7.2, -2.6, 3.4, 4.1, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#fffdf6';
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.9;
    ctx.stroke();
    // pupil looks forward
    ctx.beginPath();
    ctx.arc(8.4, -2.1, 1.9, 0, Math.PI * 2);
    ctx.fillStyle = INK;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(9.0, -2.8, 0.68, 0, Math.PI * 2);
    ctx.fillStyle = '#fffdf6';
    ctx.fill();
    // eyebrow
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.0;
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (r.state === 'limp' || r.injured || r.state === 'cuffed') {
      ctx.moveTo(3.6, -8.0);
      ctx.quadraticCurveTo(7.0, -10.2, 11.0, -8.6);
    } else if (r.state === 'run') {
      ctx.moveTo(3.4, -8.8);
      ctx.quadraticCurveTo(7.2, -9.2, 11.2, -7.8);
    } else if (r.state === 'menace') {
      ctx.moveTo(3.2, -8.8);
      ctx.quadraticCurveTo(7.4, -7.0, 11.4, -9.2);
    } else {
      ctx.moveTo(3.8, -8.4);
      ctx.quadraticCurveTo(7.2, -9.8, 11.0, -8.4);
    }
    ctx.stroke();
  }

  // sunglasses
  if (look.sunglasses) {
    ctx.beginPath();
    ctx.moveTo(2.2, -6.6);
    ctx.quadraticCurveTo(8.0, -8.8, 13.2, -5.8);
    ctx.quadraticCurveTo(14.6, -0.6, 11.6, 2.2);
    ctx.quadraticCurveTo(6.4, 2.8, 3.2, -0.8);
    ctx.closePath();
    paint(ctx, '#252331', INK, 2.3);
    line(ctx, 2.8, -4.4, 12.2, -4.4, 'rgba(255,255,255,.35)', 1.5);
    line(ctx, 1.8, -4.2, -5.8, -1.6, INK, 2.2);
  }

  // glasses
  if (look.glasses) {
    ctx.beginPath();
    ctx.arc(7.2, -2.6, 5.7, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,.18)';
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.stroke();
    line(ctx, 1.6, -3.2, -5.8, -1.2, INK, 2.0);
    line(ctx, 5.8, -6.2, 8.0, -5.4, 'rgba(255,255,255,.65)', 1.5);
  }

  // moustache
  if (look.moustache) {
    ctx.strokeStyle = hair;
    ctx.lineWidth = 2.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(7.2, 4.9);
    ctx.quadraticCurveTo(9.8, 3.4, 12.4, 4.7);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(7.2, 4.9);
    ctx.quadraticCurveTo(6.2, 4.0, 5.4, 4.6);
    ctx.stroke();
  }
  if (look.beard) {
    // moustache over the beard line
    ctx.beginPath();
    ctx.moveTo(7.0, 5.2);
    ctx.quadraticCurveTo(9.6, 3.8, 12.6, 5.0);
    ctx.strokeStyle = shade(hair, 0.16);
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.stroke();
    // beard highlight
    ctx.beginPath();
    ctx.arc(0, 2, 12.2, 1.15, 1.62);
    ctx.strokeStyle = 'rgba(255,255,255,.16)';
    ctx.lineWidth = 2.0;
    ctx.stroke();
  }

  // mouth
  if (dizzy) {
    ctx.beginPath();
    ctx.ellipse(10.2, 7.6, 2.2, 2.6, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#6a2f3d';
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.7;
    ctx.stroke();
  } else if (r.state === 'limp' || r.injured || r.state === 'cuffed') {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(7.4, 7.2);
    ctx.quadraticCurveTo(8.8, 5.8, 10.2, 7.1);
    ctx.quadraticCurveTo(11.4, 8.0, 12.6, 6.5);
    ctx.stroke();
  } else if (r.state === 'run' || r.state === 'menace') {
    ctx.beginPath();
    ctx.ellipse(10.0, 7.0, 2.0, 2.4, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#6a2f3d';
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.7;
    ctx.stroke();
  } else {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(9.6, 5.6, 3.0, 0.25, Math.PI - 0.42);
    ctx.stroke();
    // little smile dimple
    line(ctx, 12.5, 6.0, 13.2, 5.3, colorWithAlpha(INK, 0.55), 1.4);
  }

  // bandana pulled up over the nose and mouth
  if (look.mask === 'bandana') {
    const mc = look.maskColor || '#d94f4f';
    // knot tails behind the head
    ctx.beginPath();
    ctx.moveTo(-9.4, 5.0);
    ctx.lineTo(-18.8, 3.2);
    ctx.lineTo(-16.2, 9.6);
    ctx.lineTo(-9.8, 10.4);
    ctx.closePath();
    paint(ctx, shade(mc, -0.14), INK, 2.2);
    // cloth over lower face
    ctx.beginPath();
    ctx.moveTo(-10.6, 2.0);
    ctx.quadraticCurveTo(-2.0, -4.8, 8.4, -3.4);
    ctx.quadraticCurveTo(13.2, -2.6, 15.4, 1.4);
    ctx.quadraticCurveTo(14.8, 10.4, 8.2, 15.2);
    ctx.quadraticCurveTo(0.2, 18.0, -6.8, 12.6);
    ctx.quadraticCurveTo(-10.8, 8.8, -10.6, 2.0);
    ctx.closePath();
    paint(ctx, mc, INK, 2.5);
    // folds and little dots
    ctx.beginPath();
    ctx.moveTo(-7.2, 3.0);
    ctx.quadraticCurveTo(2.6, 0.4, 11.4, 2.2);
    ctx.strokeStyle = colorWithAlpha(INK, 0.28);
    ctx.lineWidth = 1.4;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-2.0, 11.6);
    ctx.quadraticCurveTo(4.4, 9.8, 9.8, 10.4);
    ctx.stroke();
    for (const [dx, dy] of [[-3.2, 7.6], [2.2, 4.8], [7.2, 8.2], [11.2, 4.8]]) {
      ctx.beginPath();
      ctx.arc(dx, dy, 1.1, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,248,233,.8)';
      ctx.fill();
    }
  }

  ctx.restore();
}

// ---------------------------------------------------------------------------
// Torso, clothing and accessories
// ---------------------------------------------------------------------------

function torsoFrame(chest, pelvis, dir) {
  const dx = pelvis.x - chest.x;
  const dy = pelvis.y - chest.y;
  const L = Math.hypot(dx, dy) || 1;
  return { ang: Math.atan2(dy, dx) - Math.PI / 2, L, dirSign: dir >= 0 ? 1 : -1 };
}

function torsoShape(ctx, L) {
  const sh = 13.6, waist = 11.4, hem = 12.8, top = -6.5;
  ctx.beginPath();
  ctx.moveTo(-sh + 4.5, top);
  ctx.lineTo(sh - 4.5, top);
  ctx.quadraticCurveTo(sh + 0.6, top, sh + 0.4, top + 5);
  ctx.quadraticCurveTo(sh - 1.4, L * 0.4, waist + 0.6, L * 0.56);
  ctx.quadraticCurveTo(waist + 0.2, L * 0.8, hem, L + 2.5);
  ctx.quadraticCurveTo(4, L + 4.2, 0, L + 4.2);
  ctx.quadraticCurveTo(-4, L + 4.2, -hem, L + 2.5);
  ctx.quadraticCurveTo(-waist - 0.2, L * 0.8, -waist - 0.6, L * 0.56);
  ctx.quadraticCurveTo(-sh + 1.4, L * 0.4, -sh - 0.4, top + 5);
  ctx.quadraticCurveTo(-sh - 0.6, top, -sh + 4.5, top);
  ctx.closePath();
}

function drawBackpack(ctx, p, look, r) {
  const fr = torsoFrame(p[2], p[3], r.dir);
  ctx.save();
  ctx.translate(p[2].x, p[2].y);
  ctx.rotate(fr.ang);
  ctx.scale(fr.dirSign, 1);
  const bx = -24.8, by = 1.2, bw = 16.2, bh = 25.5;
  inkRR(ctx, bx, by, bw, bh, 6, look.backpack, INK, 2.9);
  if (!SIL) {
    inkRR(ctx, bx + 2.2, by + 12, bw - 4.6, 10.4, 3, shade(look.backpack, 0.2), INK, 2.0);
    line(ctx, bx + 3.2, by + 8.2, bx + bw - 3.2, by + 8.2, colorWithAlpha(INK, 0.5), 1.6);
    line(ctx, bx + bw * 0.5, by + 13.5, bx + bw * 0.5, by + 21.5, colorWithAlpha(INK, 0.35), 1.5);
    ctx.beginPath();
    ctx.moveTo(bx + 4.2, by + 1.0);
    ctx.quadraticCurveTo(bx + bw * 0.5, by - 5.4, bx + bw - 3.6, by + 1.0);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.8;
    ctx.stroke();
    ctx.strokeStyle = shade(look.backpack, -0.12);
    ctx.lineWidth = 1.8;
    ctx.stroke();
  }
  ctx.restore();
}

function drawStethoscope(ctx, p, look, r) {
  const neck = p[1], chest = p[2], dir = r.dir;
  const b = { x: chest.x + dir * 6.0, y: chest.y + 14.5 };
  ctx.save();
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(neck.x - dir * 4.4, neck.y + 2.4);
  ctx.quadraticCurveTo(neck.x - dir * 6.5, chest.y + 7.5, b.x, b.y);
  ctx.moveTo(neck.x + dir * 4.4, neck.y + 2.4);
  ctx.quadraticCurveTo(neck.x + dir * 10, chest.y + 5.5, b.x, b.y);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 5.6;
  ctx.stroke();
  ctx.strokeStyle = '#2a8f8a';
  ctx.lineWidth = 2.8;
  ctx.stroke();
  inkCircle(ctx, b.x + dir * 0.8, b.y + 1.6, 4.4, '#eef3ee', INK, 2.2);
  circle(ctx, b.x + dir * 0.8, b.y + 1.6, 1.8, '#9ab3b6');
  circle(ctx, b.x + dir * 0.4, b.y + 1.0, 1.0, 'rgba(255,255,255,.85)');
  ctx.restore();
}

function drawScarf(ctx, p, look, r) {
  const neck = p[1], chest = p[2];
  const dir = r.dir;
  // trailing tails behind the shoulder
  const t1 = { x: neck.x - dir * 6.5, y: neck.y + 5 };
  const t2 = { x: neck.x - dir * 10.5, y: neck.y + 19 };
  limb(ctx, t1, t2, 6.4, shade(look.scarf, -0.1), INK, 2.3);
  const f1 = { x: neck.x + dir * 6.5, y: neck.y + 6 };
  const f2 = { x: neck.x + dir * 8.8, y: neck.y + 19 };
  limb(ctx, f1, f2, 6.6, look.scarf, INK, 2.3);
  if (!SIL) {
    line(ctx, f2.x - 3.2, f2.y + 2.2, f2.x - 2.4, f2.y + 5.6, INK, 1.5);
    line(ctx, f2.x + 0.2, f2.y + 2.8, f2.x + 0.8, f2.y + 5.8, INK, 1.5);
    line(ctx, t2.x - 3.0, t2.y + 1.8, t2.x - 2.6, t2.y + 5.0, INK, 1.5);
  }
  // wrap around neck
  const ang = Math.atan2(chest.y - neck.y, chest.x - neck.x) + Math.PI / 2;
  ctx.save();
  ctx.translate(neck.x, neck.y + 1.5);
  ctx.rotate(ang);
  inkRR(ctx, -12.8, -5.2, 25.6, 9.4, 4.7, look.scarf, INK, 2.5);
  if (!SIL) {
    ctx.beginPath();
    ctx.moveTo(-8, -1.2);
    ctx.quadraticCurveTo(0, 1.4, 8, -1.4);
    ctx.strokeStyle = colorWithAlpha(INK, 0.22);
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }
  ctx.restore();
}

function drawTorso(ctx, p, look, r) {
  const chest = p[2];
  const pelvis = p[3];
  const fr = torsoFrame(chest, pelvis, r.dir);
  const L = fr.L;
  const topColor = look.top;
  const isDoc = look.role === 'doctor' || look.coat;
  const isPolice = look.role === 'police';
  const isMedic = look.role === 'paramedic' || (look.hiVis && !isPolice);
  const style = look.topStyle || 'tee';
  const hem = 12.8, waist = 11.4, sh = 13.6;

  ctx.save();
  ctx.translate(chest.x, chest.y);
  ctx.rotate(fr.ang);
  ctx.scale(fr.dirSign, 1);

  // hood bunched behind the neck
  if (style === 'hoodie') {
    ctx.beginPath();
    ctx.moveTo(-11, -4);
    ctx.quadraticCurveTo(-17.5, -7, -15.5, -13.5);
    ctx.quadraticCurveTo(-10, -18.5, -2, -15.2);
    ctx.quadraticCurveTo(5, -12.4, 9, -7);
    ctx.closePath();
    paint(ctx, look.accent ? shade(look.accent, -0.04) : shade(topColor, -0.1), INK, 2.8);
  }

  // long coat tails (doctor)
  if (isDoc) {
    ctx.beginPath();
    ctx.moveTo(-waist - 1, L * 0.6);
    ctx.quadraticCurveTo(-hem - 3.5, L + 10, -hem - 4.5, L + 24);
    ctx.quadraticCurveTo(-hem + 2.5, L + 27.2, -2, L + 24.5);
    ctx.lineTo(-1, L + 2);
    ctx.closePath();
    paint(ctx, shade(topColor, -0.07), INK, 3.2);
    ctx.beginPath();
    ctx.moveTo(waist + 0.5, L * 0.6);
    ctx.quadraticCurveTo(hem + 2.5, L + 10, hem + 6, L + 21.5);
    ctx.quadraticCurveTo(hem - 1.8, L + 25.5, 2.5, L + 23.5);
    ctx.lineTo(1, L + 2);
    ctx.closePath();
    paint(ctx, topColor, INK, 3.2);
    if (!SIL) {
      ctx.beginPath();
      ctx.moveTo(-hem - 3.6, L + 21.5);
      ctx.quadraticCurveTo(-hem + 2, L + 24.4, -2.5, L + 22);
      ctx.strokeStyle = look.accent || '#2b9792';
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      ctx.stroke();
    }
  } else if (style === 'dress') {
    // flared skirt
    ctx.beginPath();
    ctx.moveTo(-waist - 1.5, L * 0.62);
    ctx.quadraticCurveTo(-hem - 5, L + 8, -hem - 7, L + 19);
    ctx.quadraticCurveTo(0, L + 24, hem + 7, L + 19);
    ctx.quadraticCurveTo(hem + 5, L + 8, waist + 1.5, L * 0.62);
    ctx.closePath();
    paint(ctx, shade(topColor, -0.06), INK, 3.2);
    if (!SIL) {
      ctx.beginPath();
      ctx.moveTo(-hem - 4.6, L + 16.2);
      ctx.quadraticCurveTo(0, L + 20.6, hem + 4.6, L + 16.2);
      ctx.strokeStyle = look.accent || '#f3b53f';
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-2, L * 0.7);
      ctx.quadraticCurveTo(-4, L + 8, -5.5, L + 15);
      ctx.strokeStyle = colorWithAlpha(INK, 0.16);
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
  }

  // main torso
  torsoShape(ctx, L);
  paint(ctx, topColor, INK, 3.3);

  if (!SIL) {
    ctx.save();
    torsoShape(ctx, L);
    ctx.clip();

    // back-side shade + front rim light
    ctx.fillStyle = colorWithAlpha(INK, 0.1);
    ctx.fillRect(-22, -12, 8.2, L + 26);
    ctx.beginPath();
    ctx.moveTo(sh - 3.4, -2.5);
    ctx.quadraticCurveTo(sh - 1.6, L * 0.4, sh - 4.6, L * 0.74);
    ctx.strokeStyle = 'rgba(255,255,255,.2)';
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.stroke();

    if (style === 'tee' || style === 'dress') {
      // bold horizontal stripes for burglars and striped tees
      if (look.striped) {
        const sc = look.striped === true ? '#2b2531' : look.striped;
        ctx.fillStyle = sc;
        for (let sy = -10; sy < L + 7; sy += 8.2) ctx.fillRect(-22, sy, 44, 3.6);
      }
      // scoop neckline
      ctx.beginPath();
      ctx.moveTo(-5.4, -7.5);
      ctx.quadraticCurveTo(0, 0.6, 5.4, -7.5);
      ctx.closePath();
      paint(ctx, look.skin, INK, 2.1);
      if (style === 'tee') {
        if (look.accent) {
          ctx.fillStyle = look.accent;
          ctx.fillRect(-20, L * 0.36 - 2.5, 40, 5.0);
          ctx.fillStyle = 'rgba(255,255,255,.16)';
          ctx.fillRect(-20, L * 0.36 - 2.5, 40, 1.3);
        }
        line(ctx, -hem, L + 1.2, hem, L + 1.2, colorWithAlpha(INK, 0.22), 1.6);
      } else {
        // dress belt
        ctx.fillStyle = look.accent || '#f3b53f';
        ctx.fillRect(-20, L * 0.5 - 2.1, 40, 4.2);
        line(ctx, -20, L * 0.5 - 2.1, 20, L * 0.5 - 2.1, INK, 1.5);
        line(ctx, -20, L * 0.5 + 2.1, 20, L * 0.5 + 2.1, INK, 1.5);
        inkRR(ctx, 3.2, L * 0.5 - 2.9, 4.6, 5.8, 1.3, '#f6d18b', INK, 1.3);
      }
    } else if (style === 'jacket') {
      // inner shirt panel
      const inner = look.accent || '#f6e3c1';
      ctx.fillStyle = inner;
      ctx.fillRect(-4.7, -10, 9.4, L + 18);
      ctx.fillStyle = colorWithAlpha(INK, 0.12);
      ctx.fillRect(-4.7, -10, 2.2, L + 18);
      line(ctx, -4.7, -6, -4.1, L + 4, INK, 2.2);
      line(ctx, 4.7, -6, 4.1, L + 4, INK, 2.2);
      // shirt neckline
      ctx.beginPath();
      ctx.moveTo(-3.2, -7);
      ctx.quadraticCurveTo(0, -1, 3.2, -7);
      ctx.closePath();
      paint(ctx, look.skin, INK, 1.8);
      // lapels
      ctx.beginPath();
      ctx.moveTo(-4.8, -6.5);
      ctx.lineTo(-11.2, 1.4);
      ctx.lineTo(-5.2, 4.6);
      ctx.closePath();
      paint(ctx, shade(topColor, 0.08), INK, 2.1);
      ctx.beginPath();
      ctx.moveTo(4.8, -6.5);
      ctx.lineTo(11.4, 1.4);
      ctx.lineTo(5.4, 4.8);
      ctx.closePath();
      paint(ctx, shade(topColor, 0.14), INK, 2.1);
      // buttons
      inkCircle(ctx, 6.0, L * 0.48, 1.7, '#f3c43f', INK, 1.3);
      inkCircle(ctx, 5.7, L * 0.7, 1.7, '#f3c43f', INK, 1.3);
      // pocket flap
      ctx.beginPath();
      ctx.moveTo(5.0, L * 0.78);
      ctx.quadraticCurveTo(8.6, L * 0.86, 10.6, L * 0.74);
      ctx.strokeStyle = colorWithAlpha(INK, 0.42);
      ctx.lineWidth = 1.8;
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.fillStyle = colorWithAlpha(INK, 0.12);
      ctx.fillRect(-20, L + 0.4, 40, 5);
    } else if (style === 'hoodie') {
      // kangaroo pocket
      inkRR(ctx, -7.8, L * 0.54, 15.8, L * 0.34, 3.2, colorWithAlpha(INK, 0.14), INK, 2.0);
      line(ctx, 0, L * 0.58, 0, L * 0.84, colorWithAlpha(INK, 0.3), 1.5);
      // drawstrings with aglets
      for (const sx of [-2.7, 2.5]) {
        const len = sx < 0 ? 8.6 : 10.2;
        line(ctx, sx, -4.5, sx + 0.7, -4.5 + len, INK, 3.6);
        line(ctx, sx, -4.5, sx + 0.7, -4.5 + len, '#fff4e2', 1.9);
        inkCircle(ctx, sx + 0.7, -3.9 + len, 1.7, look.accent || '#f3b53f', INK, 1.2);
      }
      ctx.fillStyle = look.accent ? shade(look.accent, -0.1) : colorWithAlpha(INK, 0.14);
      ctx.fillRect(-20, L + 0.4, 40, 5);
    } else if (isMedic) {
      // zipper
      line(ctx, 0, -4, 0, L + 3, colorWithAlpha(INK, 0.42), 1.8);
      // hi-vis bands
      for (const t of [0.38, 0.7]) {
        const by = L * t - 2.8;
        ctx.fillStyle = look.accent || '#f3c43f';
        ctx.fillRect(-22, by, 44, 5.6);
        ctx.fillStyle = 'rgba(255,247,226,.88)';
        ctx.fillRect(-22, by + 2.0, 44, 1.7);
        line(ctx, -22, by, 22, by, colorWithAlpha(INK, 0.4), 1.2);
        line(ctx, -22, by + 5.6, 22, by + 5.6, colorWithAlpha(INK, 0.4), 1.2);
      }
      // v collar
      ctx.beginPath();
      ctx.moveTo(-5.6, -7.5);
      ctx.lineTo(0, 1.6);
      ctx.lineTo(5.6, -7.5);
      ctx.closePath();
      paint(ctx, shade(topColor, 0.16), INK, 2.2);
      ctx.beginPath();
      ctx.moveTo(-2.6, -7.5);
      ctx.lineTo(0, -2.6);
      ctx.lineTo(2.6, -7.5);
      ctx.closePath();
      paint(ctx, look.skin, null);
      // shoulder badge
      inkRR(ctx, 6.0, 0.2, 8.0, 7.8, 2.0, '#fff4e0', INK, 1.7);
      fillRoundRect(ctx, 9.2, 1.2, 1.6, 5.4, 0.5, '#e4483b');
      fillRoundRect(ctx, 7.3, 3.1, 5.4, 1.6, 0.5, '#e4483b');
      // hem
      ctx.fillStyle = colorWithAlpha(INK, 0.16);
      ctx.fillRect(-20, L + 0.4, 40, 5);
    } else if (isPolice) {
      // crisp white undershirt V and collar
      ctx.beginPath();
      ctx.moveTo(-5.6, -7.6);
      ctx.lineTo(0, 1.4);
      ctx.lineTo(5.6, -7.6);
      ctx.closePath();
      paint(ctx, '#eef3f8', INK, 2.0);
      ctx.beginPath();
      ctx.moveTo(-2.8, -7.6);
      ctx.lineTo(0, -2.4);
      ctx.lineTo(2.8, -7.6);
      ctx.closePath();
      paint(ctx, look.skin, null);
      // uniform collar flats
      ctx.beginPath();
      ctx.moveTo(-5.4, -7.5);
      ctx.lineTo(-9.0, -2.6);
      ctx.lineTo(-3.4, 0.2);
      ctx.closePath();
      paint(ctx, shade(topColor, 0.13), INK, 1.8);
      ctx.beginPath();
      ctx.moveTo(5.4, -7.5);
      ctx.lineTo(9.0, -2.6);
      ctx.lineTo(3.4, 0.2);
      ctx.closePath();
      paint(ctx, shade(topColor, 0.07), INK, 1.8);
      // button placket
      line(ctx, 0.9, -3, 0.9, L + 2.5, colorWithAlpha(INK, 0.36), 1.8);
      inkCircle(ctx, 1.1, L * 0.34, 1.6, '#f3c43f', INK, 1.1);
      inkCircle(ctx, 1.1, L * 0.56, 1.6, '#f3c43f', INK, 1.1);
      // gold star badge
      starShape(ctx, 7.6, 10.0, 4.9, 2.25, 5, -Math.PI / 2, '#f3c43f', INK, 1.7);
      circle(ctx, 7.6, 10.0, 1.15, '#fff3c9', INK, 1.0);
      // shoulder radio with stubby antenna
      line(ctx, -8.0, 3.0, -8.0, 0.2, INK, 2.8);
      line(ctx, -8.0, 3.0, -8.0, 0.2, '#c8d0da', 1.3);
      inkRR(ctx, -10.6, 3.0, 5.2, 7.8, 1.6, '#262c3d', INK, 1.6);
      circle(ctx, -8.0, 7.4, 1.25, '#e4483b');
      // duty belt with pouches and buckle
      ctx.fillStyle = '#1f2433';
      ctx.fillRect(-22, L - 3.4, 44, 6.6);
      line(ctx, -22, L - 3.4, 22, L - 3.4, INK, 1.4);
      line(ctx, -22, L + 3.2, 22, L + 3.2, INK, 1.4);
      inkRR(ctx, 5.2, L - 4.6, 6.4, 8.2, 1.6, '#30374c', INK, 1.5);
      inkRR(ctx, -12.6, L - 4.2, 5.4, 7.2, 1.6, '#30374c', INK, 1.5);
      inkRR(ctx, -2.6, L - 3.8, 5.2, 7.0, 1.4, '#f3c43f', INK, 1.5);
      ctx.fillStyle = '#262c3d';
      ctx.fillRect(-0.8, L - 1.8, 1.6, 3.0);
      // hem shadow
      ctx.fillStyle = colorWithAlpha(INK, 0.1);
      ctx.fillRect(-20, L + 2.0, 40, 4);
    } else if (isDoc) {
      // inner top (teal)
      ctx.fillStyle = look.accent || '#2b9792';
      ctx.fillRect(-4.2, -10, 8.4, L + 20);
      ctx.fillStyle = colorWithAlpha(INK, 0.14);
      ctx.fillRect(-4.2, -10, 2.0, L + 20);
      line(ctx, -4.2, -6, -3.6, L + 4, INK, 2.2);
      line(ctx, 4.2, -6, 3.6, L + 4, INK, 2.2);
      // neckline
      ctx.beginPath();
      ctx.moveTo(-3.0, -7);
      ctx.quadraticCurveTo(0, -1.2, 3.0, -7);
      ctx.closePath();
      paint(ctx, look.skin, INK, 1.8);
      // lapels
      ctx.beginPath();
      ctx.moveTo(-4.3, -6.5);
      ctx.lineTo(-11.6, 2.2);
      ctx.lineTo(-5.0, 6.4);
      ctx.lineTo(-3.6, 1.2);
      ctx.closePath();
      paint(ctx, shade(topColor, 0.05), INK, 2.2);
      ctx.beginPath();
      ctx.moveTo(4.3, -6.5);
      ctx.lineTo(11.6, 2.2);
      ctx.lineTo(5.4, 6.8);
      ctx.lineTo(3.6, 1.2);
      ctx.closePath();
      paint(ctx, topColor, INK, 2.2);
      // teal lapel piping
      line(ctx, -10.2, 2.2, -4.8, 5.5, look.accent || '#2b9792', 1.8);
      line(ctx, 10.2, 2.2, 5.1, 5.8, look.accent || '#2b9792', 1.8);
      // buttons
      inkCircle(ctx, 5.4, 15.5, 1.8, look.accent || '#2b9792', INK, 1.3);
      inkCircle(ctx, 5.0, 23.0, 1.8, look.accent || '#2b9792', INK, 1.3);
      // chest pocket with pens
      inkRR(ctx, 4.4, 8.4, 8.4, 8.4, 1.8, '#eef6f2', INK, 1.8);
      fillRoundRect(ctx, 6.8, 3.8, 2.0, 5.6, 0.6, '#f05b45', INK, 1.0);
      fillRoundRect(ctx, 9.6, 4.4, 2.0, 5.0, 0.6, '#2b9792', INK, 1.0);
      // lower patch pocket + hem
      inkRR(ctx, -10.5, L - 6.5, 8.4, 8.2, 2.0, topColor, INK, 1.7);
      ctx.fillStyle = colorWithAlpha(INK, 0.1);
      ctx.fillRect(-20, L + 0.6, 40, 5);
    }

    // backpack straps
    if (look.backpack) {
      inkStroke(ctx, (c) => {
        c.moveTo(4.2, -9);
        c.quadraticCurveTo(9.8, 0, 4.8, 13);
      }, look.backpack, 3.2, 1.7);
      inkStroke(ctx, (c) => {
        c.moveTo(-8.0, -9);
        c.quadraticCurveTo(-11.2, 2, -8.0, 13);
      }, shade(look.backpack, -0.14), 3.2, 1.7);
      inkRR(ctx, 4.4, 4.0, 5.0, 3.6, 1.0, '#f3c43f', INK, 1.2);
    }

    ctx.restore();

    // crisp outline back on top of clipped fills
    torsoShape(ctx, L);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.3;
    ctx.lineJoin = 'round';
    ctx.stroke();
  }

  // shoulder bag / medic kit on the back hip with strap across torso
  const bagColor = look.kit ? '#f8efe0' : look.bag;
  if (bagColor) {
    const bw = look.kit ? 16.6 : 14.6;
    const bh = look.kit ? 13.6 : 13.0;
    const bx = -14.0 - bw * 0.52;
    const by = L - 6.5;
    inkStroke(ctx, (c) => {
      c.moveTo(6.4, -5.5);
      c.quadraticCurveTo(0.5, L * 0.44, bx + bw * 0.5, by + 1.5);
    }, look.kit ? shade(topColor, 0.22) : bagColor, 3.0, 1.7);
    inkRR(ctx, bx, by, bw, bh, 4.2, bagColor, INK, 2.8);
    if (!SIL) {
      ctx.beginPath();
      ctx.moveTo(bx + 1.5, by + 1.5);
      ctx.lineTo(bx + bw - 1.5, by + 1.5);
      ctx.lineTo(bx + bw - 2.5, by + 6.0);
      ctx.quadraticCurveTo(bx + bw * 0.5, by + 8.4, bx + 2.5, by + 6.0);
      ctx.closePath();
      paint(ctx, shade(bagColor, -0.16), INK, 1.8);
      if (look.kit) {
        const cx2 = bx + bw * 0.5;
        const cy2 = by + 8.6;
        fillRoundRect(ctx, cx2 - 1.7, cy2 - 4.4, 3.4, 8.8, 0.8, '#e4483b');
        fillRoundRect(ctx, cx2 - 4.4, cy2 - 1.7, 8.8, 3.4, 0.8, '#e4483b');
      } else {
        circle(ctx, bx + bw * 0.5, by + 6.2, 1.8, '#f3c43f', INK, 1.3);
      }
    }
  }

  ctx.restore();

  if (look.stethoscope && !SIL) drawStethoscope(ctx, p, look, r);
}

// ---------------------------------------------------------------------------
// Paint splats, status icons and the ragdoll itself
// ---------------------------------------------------------------------------

function drawSplats(ctx, p, r) {
  for (const s of r.splats) {
    const a = p[s.idx];
    if (!a) continue;
    const x = a.x + (s.ox || 0);
    const y = a.y + (s.oy || 0);
    ctx.save();
    ctx.globalAlpha = 0.94;
    inkCircle(ctx, x, y, s.r, s.color, INK, 2);
    inkCircle(ctx, x - s.r * 0.7, y + s.r * 0.3, s.r * 0.42, s.color, INK, 1.8);
    inkCircle(ctx, x + s.r * 0.65, y - s.r * 0.25, s.r * 0.36, s.color, INK, 1.8);
    inkCircle(ctx, x + s.r * 0.2, y + s.r * 0.78, s.r * 0.26, s.color, INK, 1.6);
    circle(ctx, x - s.r * 0.25, y - s.r * 0.28, s.r * 0.2, 'rgba(255,255,255,.55)');
    ctx.restore();
  }
}

function drawStatus(ctx, r, now) {
  const p = r.pts;
  const topY = Math.min(...p.map((q) => q.y));
  const head = p[0];
  let cx = 0;
  for (const q of p) cx += q.x;
  cx /= 16;

  // Dizzy stars over a sprawled body
  if (r.state === 'down' || r.state === 'ragdoll') {
    const orbitCx = r.state === 'down' ? cx : head.x;
    const orbitCy = Math.min(topY - 14, (r.state === 'down' ? r.groundTop ?? topY : head.y) - 12);
    for (let i = 0; i < 3; i++) {
      const a = now * 2.4 + r.id * 0.7 + (i * Math.PI * 2) / 3;
      const sx = orbitCx + Math.cos(a) * 18;
      const sy = orbitCy + Math.sin(a) * 5.5;
      ctx.save();
      ctx.globalAlpha = 0.5 + 0.5 * Math.sin(a * 1.3 + 1);
      starShape(ctx, sx, sy, 7.2, 3.4, 4, a, HALO, HALO, 5.4);
      starShape(ctx, sx, sy, 5.4, 2.3, 4, a, '#ffd45c', INK, 1.8);
      ctx.restore();
    }
  }

  // Critical pin
  if (!r.isResponder && r.critical && r.state === 'down' && !r.beingTreatedBy) {
    const bob = Math.sin(now * 5 + r.id) * 3;
    const px = cx;
    const py = topY - 30 + bob;
    const pulse = 1 + ((Math.sin(now * 5 + r.id) + 1) / 2) * 4;
    circle(ctx, px, py, 15 + pulse, 'rgba(228,72,59,.18)');
    circle(ctx, px, py, 12.5, '#fff7e7', INK, 2.6);
    circle(ctx, px, py, 10, '#e4483b', INK, 1.8);
    fillRoundRect(ctx, px - 2.2, py - 6.2, 4.4, 12.4, 1.5, '#fff7e7');
    fillRoundRect(ctx, px - 6.2, py - 2.2, 12.4, 4.4, 1.5, '#fff7e7');
  } else if (!r.isResponder && !r.critical && !r.bandaged && r.injury > 0.15 && r.state === 'limp') {
    // small amber "needs a look" badge for limping walkers
    const bob = Math.sin(now * 4 + r.id) * 2;
    const px = head.x + r.dir * 4;
    const py = topY - 24 + bob;
    circle(ctx, px, py, 12.4, HALO);
    circle(ctx, px, py, 9.5, '#ffd15c', INK, 2.5);
    fillRoundRect(ctx, px - 1.6, py - 5.8, 3.2, 7.2, 1.6, INK);
    circle(ctx, px, py + 4.4, 1.8, INK);
  }

  // Tiny handcuff badge over cuffed suspects.
  if (r.cuffed && r.state !== 'ragdoll' && r.state !== 'down' && r.state !== 'gettingUp') {
    const bob = Math.sin(now * 4 + r.id) * 1.4;
    const px = head.x;
    const py = topY - 24 + bob;
    circle(ctx, px, py, 12.2, HALO);
    circle(ctx, px, py, 9.2, '#e5ecf4', INK, 2.3);
    ctx.save();
    ctx.strokeStyle = '#56647e';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(px - 3.2, py, 2.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(px + 3.2, py, 2.5, 0, Math.PI * 2);
    ctx.stroke();
    line(ctx, px - 0.8, py, px + 0.8, py, '#56647e', 2.0);
    ctx.restore();
  }

  // Healer progress bar
  const healer = r.beingTreatedBy;
  if (healer && healer.state === 'treat' && healer.treating === r) {
    const w = 58;
    const h = 10;
    const bx = cx - w / 2;
    const by = Math.min(topY - 20, r.depthY - 120);
    ctx.save();
    fillRoundRect(ctx, bx - 2, by - 2, w + 4, h + 4, 6, '#fff7e7', INK, 2.4);
    const fw = Math.max(3, (w * clamp(healer.treatProgress || 0, 0, 1)));
    fillRoundRect(ctx, bx, by, fw, h, 4.5, healer.role === 'doctor' ? '#2b9792' : '#f05b45');
    ctx.restore();
  }

  // Hover name tag
  if (r.hovered && !r.bubble) {
    const label = r.name + (r.look.title ? ` · ${r.look.title}` : '');
    ctx.save();
    ctx.font = `800 11px ${FONT.display}`;
    const tw = ctx.measureText(label).width + 18;
    const bx = clamp(head.x - tw / 2, 8, 2992 - tw);
    const by = topY - 36;
    fillRoundRect(ctx, bx + 2, by + 3, tw, 21, 7, colorWithAlpha(INK, 0.28));
    fillRoundRect(ctx, bx, by, tw, 21, 7, PAPER, INK, 2.2);
    ctx.fillStyle = r.look.title === 'DOCTOR' || r.look.title === 'PARAMEDIC' || r.look.title === 'POLICE' || r.look.title === 'SUSPECT'
      ? headerColor(r)
      : INK;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, bx + tw / 2, by + 11.5);
    ctx.restore();
  }
}

function drawLootBag(ctx, p, r) {
  const fr = torsoFrame(p[2], p[3], r.dir);
  ctx.save();
  ctx.translate(p[2].x, p[2].y);
  ctx.rotate(fr.ang);
  ctx.scale(fr.dirSign, 1);
  const bx = -28.5, by = 2.0, bw = 20.0, bh = 22.5;
  // bulging burlap sack
  ctx.beginPath();
  ctx.moveTo(bx + 5.2, by + 5.4);
  ctx.quadraticCurveTo(bx - 1.2, by + 9.6, bx + 1.0, by + 17.6);
  ctx.quadraticCurveTo(bx + 2.4, by + bh + 1.8, bx + bw * 0.55, by + bh + 1.8);
  ctx.quadraticCurveTo(bx + bw - 0.8, by + bh + 1.8, bx + bw + 0.2, by + 16.4);
  ctx.quadraticCurveTo(bx + bw + 1.6, by + 8.8, bx + bw - 4.2, by + 5.4);
  ctx.closePath();
  paint(ctx, '#d9ae67', INK, 2.9);
  // tied neck
  inkRR(ctx, bx + 4.2, by + 0.4, bw - 8.4, 5.4, 2.3, '#c4934c', INK, 2.2);
  if (!SIL) {
    line(ctx, bx + 6.0, by + 3.0, bx + bw - 6.2, by + 3.0, colorWithAlpha(INK, 0.4), 1.4);
    // stitched patch
    inkRR(ctx, bx + 2.6, by + 15.4, 6.2, 5.2, 1.4, '#c79a55', INK, 1.4);
    line(ctx, bx + 3.4, by + 17.6, bx + 8.0, by + 17.6, colorWithAlpha(INK, 0.35), 1.1);
    // gold coin emblem
    const cxp = bx + bw * 0.58, cyp = by + 12.4;
    inkCircle(ctx, cxp, cyp, 4.5, '#f3c43f', INK, 1.8);
    line(ctx, cxp, cyp - 2.4, cxp, cyp + 2.4, INK, 1.2);
    ctx.beginPath();
    ctx.moveTo(cxp - 1.8, cyp - 1.2);
    ctx.quadraticCurveTo(cxp + 1.8, cyp - 2.4, cxp + 1.4, cyp - 0.2);
    ctx.quadraticCurveTo(cxp - 1.6, cyp + 0.4, cxp - 1.2, cyp + 2.2);
    ctx.quadraticCurveTo(cxp + 1.4, cyp + 2.6, cxp + 2.0, cyp + 1.0);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.25;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  ctx.restore();
}

function drawBody(ctx, r, p, now) {
  const look = r.look;
  const cuffed = !!r.cuffed;
  // backpack / loot sack sits behind everything
  if (look.backpack) drawBackpack(ctx, p, look, r);
  if (r.loot && (look.role === 'criminal' || look.role === 'police')) drawLootBag(ctx, p, r);
  // back limbs (cuffed suspects keep both hands behind their back)
  if (cuffed) {
    drawLeg(ctx, p, 10, 11, 12, look, false, r);
    drawArm(ctx, p, 4, 5, 6, look, false, r);
    drawArm(ctx, p, 7, 8, 9, look, false, r);
  } else {
    drawArm(ctx, p, 4, 5, 6, look, false, r);
    drawLeg(ctx, p, 10, 11, 12, look, false, r);
  }
  // torso + coat / skirt / bag
  drawTorso(ctx, p, look, r);
  // scarf
  if (look.scarf) drawScarf(ctx, p, look, r);
  // front leg
  drawLeg(ctx, p, 13, 14, 15, look, true, r);
  // head
  const dizzy = r.state === 'ragdoll' || r.state === 'down' || r.state === 'gettingUp';
  drawHead(ctx, p, look, r, now, dizzy);
  // front arm (hidden behind the back when cuffed)
  if (!cuffed) drawArm(ctx, p, 7, 8, 9, look, true, r);
}

export function drawRagdoll(ctx, r, now) {
  const p = r.pts;
  if (!p || p.length < 16) return;
  const fy = r.depthY;
  const dyn = typeof r.isDynamic === 'function'
    ? r.isDynamic()
    : (r.state === 'ragdoll' || r.state === 'down' || r.state === 'gettingUp');

  // Ground shadow
  ctx.save();
  if (dyn) {
    let minX = Infinity, maxX = -Infinity;
    for (const q of p) { minX = Math.min(minX, q.x); maxX = Math.max(maxX, q.x); }
    const rx = clamp((maxX - minX) / 2 + 10, 24, 64);
    const mx = clamp((minX + maxX) / 2, rx, 3000 - rx);
    ellipse(ctx, mx, fy + 2, rx, 7, 'rgba(18,14,34,.22)');
    ellipse(ctx, mx, fy + 1.5, rx * 0.62, 4, 'rgba(18,14,34,.16)');
  } else {
    ellipse(ctx, r.x + r.dir * 2, fy + 1.8, 26, 6.2, 'rgba(18,14,34,.2)');
    ellipse(ctx, r.x + r.dir * 2, fy + 1.5, 15, 3.6, 'rgba(18,14,34,.17)');
  }
  ctx.restore();

  // Pass 1: cream paper-sticker silhouette
  SIL = true;
  try {
    drawBody(ctx, r, p, now);
  } finally {
    SIL = false;
  }
  // Pass 2: full detail
  drawBody(ctx, r, p, now);

  // Paint splats on top
  if (r.splats && r.splats.length) drawSplats(ctx, p, r);

  // Status overlays (stars, pins, progress, hover)
  drawStatus(ctx, r, now);
}

function headerColor(r) {
  if (r.role === 'doctor') return '#157a76';
  if (r.role === 'paramedic') return '#2e5f93';
  if (r.role === 'police') return '#1f4f8f';
  if (r.role === 'criminal') return '#8a2f62';
  if (r.role === 'driver' || r.role === 'delivery') return '#8b5a1c';
  return '#b04434';
}

export function drawRagdollBubble(ctx, r, camX, viewW, camY = 0) {
  const b = r.bubble;
  if (!b) return;
  const p = r.pts;
  if (!p) return;
  const inT = clamp(b.t / 0.13, 0, 1);
  const outT = clamp((b.ttl - b.t) / 0.2, 0, 1);
  if (inT <= 0 || outT <= 0) return;
  const s = lerp(0.7, 1, easeOutBack(inT));
  const alpha = Math.min(1, outT);

  const font = `700 13.4px ${FONT.body}`;
  const headerFont = `800 9.4px ${FONT.display}`;
  ctx.save();
  ctx.font = font;
  let lines = wrapText(ctx, b.text, 192);
  if (lines.length > 3) {
    lines = lines.slice(0, 3);
    lines[2] = lines[2].replace(/\s+\S*$/, '') + '…';
  }
  let maxLine = 0;
  for (const l of lines) maxLine = Math.max(maxLine, ctx.measureText(l).width);
  ctx.font = headerFont;
  const header = (r.name + (r.look.title ? `  ·  ${r.look.title}` : '')).toUpperCase();
  const headerW = ctx.measureText(header).width;
  const padX = 12;
  const boxW = Math.max(70, Math.min(226, Math.max(maxLine, headerW) + padX * 2));
  const headerH = 14;
  const lineH = 17.5;
  const boxH = 8 + headerH + lines.length * lineH + 7;

  // anchor above the highest body point
  let topY = Infinity;
  for (const q of p) topY = Math.min(topY, q.y);
  const anchorX = p[0].x;
  const ax = clamp(anchorX, camX + 24, camX + viewW - 24);
  let bx = ax - boxW / 2;
  bx = clamp(bx, camX + 8, Math.max(camX + 8, camX + viewW - boxW - 8));
  let by = topY - 30 - boxH;
  by = Math.max(by, camY + 10);
  const tailTop = by + boxH - 1;
  const tipY = Math.min(tailTop + 34, Math.max(topY - 8, tailTop + 14));
  const tipX = clamp(ax, bx + 16, bx + boxW - 16);

  ctx.globalAlpha = alpha;
  ctx.translate(ax, tailTop);
  ctx.scale(s, s);
  ctx.translate(-ax, -tailTop);

  // tail
  ctx.beginPath();
  ctx.moveTo(tipX - 8, tailTop - 2);
  ctx.lineTo(tipX + 7, tailTop - 2);
  ctx.lineTo(tipX + 1, tipY);
  ctx.closePath();
  ctx.fillStyle = PAPER;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;
  ctx.lineJoin = 'round';
  ctx.stroke();
  // fill the seam so the tail flows into the box
  ctx.fillStyle = PAPER;
  ctx.beginPath();
  ctx.rect(tipX - 5.5, tailTop - 4, 11, 5);
  ctx.fill();

  // box shadow + box
  fillRoundRect(ctx, bx + 3, by + 4, boxW, boxH, 11, 'rgba(20,16,36,.24)');
  fillRoundRect(ctx, bx, by, boxW, boxH, 11, PAPER, INK, 2.7);

  // header
  ctx.fillStyle = headerColor(r);
  ctx.beginPath();
  ctx.arc(bx + 14, by + 8 + headerH / 2, 2.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.font = headerFont;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = headerColor(r);
  ctx.fillText(header, bx + 21, by + 8 + headerH / 2 + 0.5, boxW - 32);

  // text
  ctx.font = font;
  ctx.fillStyle = INK;
  const startY = by + 8 + headerH + 9;
  for (let i = 0; i < lines.length; i++) {
    ctx.fillText(lines[i], bx + padX, startY + i * lineH);
  }
  ctx.restore();
}
