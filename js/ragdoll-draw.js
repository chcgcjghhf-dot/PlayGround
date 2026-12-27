// Hand-drawn style rendering for ragdolls, their speech bubbles and status icons.
import { FONT, PAPER } from './constants.js';
import { clamp, lerp, easeOutBack, wrapText, fillRoundRect, roundRectPath, circle, ellipse, line, colorWithAlpha, shade } from './utils.js';

const INK = '#211d2e';
const BANDAGE = '#fff7e7';

function limb(ctx, a, b, w, fill, outline = INK, ow = 3.1) {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  if (outline) {
    ctx.strokeStyle = outline;
    ctx.lineWidth = w + ow * 2;
    ctx.stroke();
  }
  ctx.strokeStyle = fill;
  ctx.lineWidth = w;
  ctx.stroke();
  ctx.restore();
}

function lerpPt(a, b, t) {
  return { x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t) };
}

function addPt(a, dx, dy) {
  return { x: a.x + dx, y: a.y + dy };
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
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = sw; ctx.stroke(); }
}

function drawShoe(ctx, foot, dir, color, scale = 1) {
  ctx.save();
  ctx.lineCap = 'round';
  const len = 10 * scale;
  ctx.beginPath();
  ctx.moveTo(foot.x - dir * 2, foot.y - 1);
  ctx.lineTo(foot.x + dir * (len - 2), foot.y - 1.5);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 9 * scale + 5;
  ctx.stroke();
  ctx.strokeStyle = color;
  ctx.lineWidth = 9 * scale;
  ctx.stroke();
  ctx.restore();
  // sole highlight
  ctx.strokeStyle = 'rgba(255,255,255,.22)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(foot.x, foot.y - 4.2 * scale);
  ctx.lineTo(foot.x + dir * (len - 4), foot.y - 4.4 * scale);
  ctx.stroke();
}

function drawArm(ctx, p, sh, el, hand, look, isFront, r) {
  const sleeve = isFront ? look.top : shade(look.top, -0.15);
  const skin = isFront ? look.skin : shade(look.skin, -0.13);
  limb(ctx, p[sh], p[el], 9.2, sleeve, INK, 3.1);
  limb(ctx, p[el], p[hand], 8.4, sleeve, INK, 3.1);
  // cuff
  const cuff = lerpPt(p[el], p[hand], 0.82);
  limb(ctx, cuff, p[hand], 8.6, isFront ? shade(look.accent || look.top, -0.05) : shade(look.top, -0.22), null, 0);
  // hand
  circle(ctx, p[hand].x, p[hand].y, 5.6, skin, INK, 2.9);
  // bandaged arm
  if (look.role !== 'paramedic' && look.role !== 'doctor' && r.bandagePart === 'arm' && isFront) {
    const a = lerpPt(p[el], p[hand], 0.3);
    const b = lerpPt(p[el], p[hand], 0.72);
    limb(ctx, a, b, 9.6, BANDAGE, INK, 2.7);
    const m = lerpPt(a, b, 0.5);
    line(ctx, m.x - 2, m.y - 4, m.x + 2, m.y + 4, 'rgba(33,29,46,.35)', 1.4);
  }
}

function drawLeg(ctx, p, hip, knee, foot, look, isFront, r) {
  const col = isFront ? look.bottom : shade(look.bottom, -0.17);
  const skin = isFront ? look.skin : shade(look.skin, -0.12);
  const bare = look.topStyle === 'dress' && look.bareLegs;
  limb(ctx, p[hip], p[knee], 11.2, bare ? skin : col, INK, 3.2);
  limb(ctx, p[knee], p[foot], 9.8, bare ? skin : col, INK, 3.2);
  // sock
  const sockA = lerpPt(p[knee], p[foot], 0.84);
  limb(ctx, sockA, p[foot], 10, '#fff3df', null, 0);
  drawShoe(ctx, p[foot], r.dir, isFront ? look.shoes : shade(look.shoes, -0.2));
  // bandaged shin
  if (r.bandagePart === 'leg' && isFront) {
    const a = lerpPt(p[knee], p[foot], 0.28);
    const b = lerpPt(p[knee], p[foot], 0.78);
    limb(ctx, a, b, 10.6, BANDAGE, INK, 2.7);
    const m1 = lerpPt(a, b, 0.35);
    const m2 = lerpPt(a, b, 0.68);
    line(ctx, m1.x - 4.5, m1.y - 2, m1.x + 4.5, m1.y + 2, 'rgba(33,29,46,.34)', 1.5);
    line(ctx, m2.x - 4.5, m2.y - 2, m2.x + 4.5, m2.y + 2, 'rgba(33,29,46,.34)', 1.5);
  }
}

function drawHead(ctx, p, look, r, now, dizzy) {
  const neck = p[1];
  const head = p[0];
  const dir = r.dir;
  // neck stub
  limb(ctx, neck, lerpPt(neck, head, 0.52), 8, look.skin, INK, 2.9);

  const ang = Math.atan2(head.y - neck.y, head.x - neck.x) + Math.PI / 2;
  ctx.save();
  ctx.translate(head.x, head.y);
  ctx.rotate(ang);
  ctx.scale(dir >= 0 ? 1 : -1, 1);

  const hair = look.hair;
  const style = look.hairStyle;
  const hasHat = style === 'cap' || style === 'beanie';

  // --- hair behind head ---
  if (style === 'long') {
    ctx.beginPath();
    ctx.moveTo(-9, -9);
    ctx.quadraticCurveTo(-21, -1, -18, 15);
    ctx.quadraticCurveTo(-11, 20, -5, 14);
    ctx.lineTo(-4, 0);
    ctx.closePath();
    ctx.fillStyle = hair;
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.8;
    ctx.stroke();
  } else if (style === 'ponytail') {
    ctx.save();
    ctx.translate(-15, 2);
    ctx.rotate(-0.3);
    ellipse(ctx, 0, 7, 6, 13, hair, INK, 2.8);
    ctx.restore();
  } else if (style === 'bob') {
    fillRoundRect(ctx, -16, -8, 10, 18, 5, hair, INK, 2.8);
  }

  // ear
  circle(ctx, -9, 2, 3.8, shade(look.skin, -0.06), INK, 2.2);

  // head
  circle(ctx, 0, 0, 14.6, look.skin, INK, 3.4);

  // cheek blush
  ellipse(ctx, 4.6, 4.8, 3.2, 2.1, 'rgba(236,110,95,.36)');

  // --- hair on top ---
  ctx.lineJoin = 'round';
  const capHair = (extraFringe = false) => {
    ctx.beginPath();
    ctx.moveTo(-12, -5);
    ctx.quadraticCurveTo(-15, -21, 1, -15);
    ctx.quadraticCurveTo(12, -15, 13, -6);
    if (extraFringe) {
      ctx.quadraticCurveTo(8, -2, 4, -7);
      ctx.quadraticCurveTo(-2, -9, -8, -1);
    } else {
      ctx.quadraticCurveTo(5, -11, -3, -9);
      ctx.quadraticCurveTo(-9, -8, -12, -5);
    }
    ctx.closePath();
    ctx.fillStyle = hair;
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.8;
    ctx.stroke();
  };

  if (style === 'short' || style === 'bun' || style === 'long' || style === 'ponytail') {
    capHair(style === 'ponytail');
  } else if (style === 'bob') {
    ctx.beginPath();
    ctx.moveTo(-14, 4);
    ctx.quadraticCurveTo(-19, -18, 2, -15);
    ctx.quadraticCurveTo(14, -15, 15, -4);
    ctx.quadraticCurveTo(10, -1, 5, -6);
    ctx.quadraticCurveTo(-3, -8, -7, 5);
    ctx.closePath();
    ctx.fillStyle = hair;
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.8;
    ctx.stroke();
  } else if (style === 'spiky') {
    ctx.beginPath();
    ctx.moveTo(-12, -2);
    ctx.lineTo(-15, -14);
    ctx.lineTo(-6, -11);
    ctx.lineTo(-5, -22);
    ctx.lineTo(2, -14);
    ctx.lineTo(10, -22);
    ctx.lineTo(11, -12);
    ctx.lineTo(18, -13);
    ctx.lineTo(13, -4);
    ctx.quadraticCurveTo(4, -11, -4, -8);
    ctx.closePath();
    ctx.fillStyle = hair;
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.8;
    ctx.stroke();
  } else if (style === 'bald') {
    ctx.beginPath();
    ctx.arc(0, 0, 14.6, 0.55 * Math.PI, 1.35 * Math.PI);
    ctx.strokeStyle = hair;
    ctx.lineWidth = 4.2;
    ctx.stroke();
  } else if (style === 'cap') {
    // cap crown
    ctx.beginPath();
    ctx.moveTo(-15, -5);
    ctx.quadraticCurveTo(-13, -24, 3, -19);
    ctx.quadraticCurveTo(15, -19, 16, -6);
    ctx.closePath();
    ctx.fillStyle = look.hat || '#3c5680';
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.9;
    ctx.stroke();
    // brim
    ctx.beginPath();
    ctx.moveTo(8, -8);
    ctx.quadraticCurveTo(24, -10, 26, -3);
    ctx.quadraticCurveTo(18, -2, 8, -5);
    ctx.closePath();
    ctx.fillStyle = shade(look.hat || '#3c5680', -0.24);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.7;
    ctx.stroke();
    // badge
    if (look.hatAccent) {
      circle(ctx, 1, -12, 3.6, look.hatAccent, INK, 1.8);
      if (look.role === 'paramedic') {
        fillRoundRect(ctx, -0.7, -14, 1.6, 4.2, 0.6, '#fff3df');
        fillRoundRect(ctx, -2.1, -12.6, 4.2, 1.6, 0.6, '#fff3df');
      }
    }
  } else if (style === 'beanie') {
    ctx.beginPath();
    ctx.moveTo(-15, -5);
    ctx.quadraticCurveTo(-15, -24, 2, -22);
    ctx.quadraticCurveTo(17, -21, 16, -5);
    ctx.closePath();
    ctx.fillStyle = look.hat || '#3d7f5e';
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.9;
    ctx.stroke();
    // cuff
    fillRoundRect(ctx, -15.5, -9, 31.5, 6, 2.6, shade(look.hat || '#3d7f5e', 0.16), INK, 2.6);
    for (let bx = -10; bx < 13; bx += 6) line(ctx, bx, -8.2, bx, -3.8, colorWithAlpha(INK, 0.3), 1.3);
    // pom-pom
    circle(ctx, 1, -23, 4.4, '#fff3df', INK, 2.4);
  }
  if (style === 'bun') {
    circle(ctx, -10, -14, 6.4, hair, INK, 2.7);
    ctx.beginPath();
    ctx.arc(-10, -14, 3.2, 0.2, 2.2);
    ctx.strokeStyle = 'rgba(255,255,255,.22)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }
  // hair highlight
  if (!hasHat && style !== 'bald') {
    ctx.beginPath();
    ctx.arc(-1, -3, 10.5, -2.5, -1.55);
    ctx.strokeStyle = 'rgba(255,255,255,.22)';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.stroke();
  }

  // --- face ---
  if (dizzy) {
    // X eyes
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.1;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(3.8, -4.2); ctx.lineTo(8.8, 0.6);
    ctx.moveTo(8.8, -4.2); ctx.lineTo(3.8, 0.6);
    ctx.stroke();
  } else {
    circle(ctx, 6.4, -2.2, 1.95, INK);
    circle(ctx, 7.1, -2.8, 0.65, '#fff9ee');
    // eyebrow
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (r.state === 'limp' || r.injured) {
      ctx.moveTo(3.2, -6.4); ctx.lineTo(8.8, -7.6);
    } else {
      ctx.moveTo(3.4, -6.8); ctx.lineTo(8.8, -6.3);
    }
    ctx.stroke();
  }
  if (look.glasses) {
    circle(ctx, 6, -2, 5.3, 'rgba(255,255,255,.2)', INK, 1.9);
    line(ctx, 0.8, -2.5, -6.5, -3.5, INK, 1.7);
  }
  if (look.eyeShadow) ellipse(ctx, 6.4, -5.6, 3.4, 1.2, 'rgba(120,70,110,.35)');

  // mouth
  ctx.strokeStyle = INK;
  ctx.lineCap = 'round';
  if (dizzy) {
    ellipse(ctx, 6.2, 6, 2.4, 2.9, '#6a2f3d', INK, 1.7);
  } else if (r.state === 'limp' || r.injured) {
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(3.6, 6.4);
    ctx.quadraticCurveTo(5.2, 4.8, 6.6, 6.2);
    ctx.quadraticCurveTo(7.6, 7.2, 9, 5.8);
    ctx.stroke();
  } else if (r.state === 'run') {
    ellipse(ctx, 6.3, 6, 2.3, 2.2, '#6a2f3d', INK, 1.7);
  } else {
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(6, 4.2, 3, 0.25, Math.PI - 0.45);
    ctx.stroke();
  }

  // moustache / beard
  if (look.moustache) {
    ctx.strokeStyle = hair;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(2.5, 3.8);
    ctx.quadraticCurveTo(5.6, 2.2, 8.2, 4);
    ctx.stroke();
  }
  if (look.beard) {
    ctx.beginPath();
    ctx.moveTo(-10, 3);
    ctx.quadraticCurveTo(-8, 16, 3, 15);
    ctx.quadraticCurveTo(12, 13, 13, 3);
    ctx.quadraticCurveTo(8, 8, 4, 6);
    ctx.quadraticCurveTo(-2, 7, -10, 3);
    ctx.closePath();
    ctx.fillStyle = hair;
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.stroke();
    if (!dizzy) {
      circle(ctx, 6.4, -2.2, 1.8, INK);
      circle(ctx, 7.0, -2.7, 0.55, '#fff9ee');
    }
  }

  // head bandage
  if (r.bandagePart === 'head' && r.bandaged) {
    fillRoundRect(ctx, -14.6, -11.2, 29.4, 6.4, 3, BANDAGE, INK, 2.3);
    line(ctx, -10, -8, 10, -8, 'rgba(33,29,46,.25)', 1.2);
    fillRoundRect(ctx, 6.4, -11, 2, 5, 0.6, '#e4483b');
    fillRoundRect(ctx, 4.9, -9.5, 5, 2, 0.6, '#e4483b');
  }

  ctx.restore();
}

function drawTorso(ctx, p, look, r) {
  const chest = p[2];
  const pelvis = p[3];
  const topColor = look.top;
  const isDoc = look.role === 'doctor' || look.coat;
  const isMedic = look.role === 'paramedic' || look.hiVis;

  // long coat tails (doctor) / skirt (dress)
  if (isDoc) {
    const tail = lerpPt(p[10], p[11], 0.62);
    limb(ctx, p[3], { x: tail.x - r.dir * 2, y: tail.y - 4 }, 21, topColor, INK, 3.3);
    // front coat flap
    const tailF = lerpPt(p[13], p[14], 0.48);
    limb(ctx, p[3], { x: tailF.x + r.dir * 1, y: tailF.y }, 17, topColor, INK, 3.2);
  } else if (look.topStyle === 'dress') {
    const midKnee = lerpPt(p[14], p[11], 0.5);
    const skirtB = { x: midKnee.x, y: midKnee.y - 4 };
    limb(ctx, p[3], skirtB, 30, topColor, INK, 3.4);
    // hem line
    const k = 0.8;
    line(ctx, lerp(p[3].x, skirtB.x, k) - 13, lerp(p[3].y, skirtB.y, k), lerp(p[3].x, skirtB.x, k) + 13, lerp(p[3].y, skirtB.y, k), colorWithAlpha(INK, 0.25), 2);
  }

  // main torso capsule
  const c1 = { x: chest.x, y: chest.y + 1 };
  const c2 = { x: pelvis.x, y: pelvis.y - 1 };
  limb(ctx, c1, c2, 25.5, topColor, INK, 3.4);

  // inner shirt / accent panel on open jackets
  const along = (t, side = 0) => {
    const m = lerpPt(c1, c2, t);
    const dx = c2.x - c1.x;
    const dy = c2.y - c1.y;
    const len = Math.hypot(dx, dy) || 1;
    return { x: m.x + (-dy / len) * side, y: m.y + (dx / len) * side };
  };
  if (look.topStyle === 'jacket' || isDoc) {
    const a = along(0.12, 0);
    const b = along(0.62, 0);
    limb(ctx, a, b, 5.4, look.accent || '#f6e3c1', null, 0);
    const side = r.dir >= 0 ? -1 : 1;
    const a2 = along(0.14, side * 3.2);
    const b2 = along(0.6, side * 3.2);
    line(ctx, a2.x, a2.y, b2.x, b2.y, colorWithAlpha(INK, 0.38), 1.6);
  } else if (look.topStyle === 'hoodie') {
    // kangaroo pocket + strings
    const pk = along(0.68, 0);
    fillRoundRect(ctx, pk.x - 7, pk.y - 3, 14, 8, 3, colorWithAlpha(INK, 0.16), colorWithAlpha(INK, 0.28), 1.4);
    const s1 = along(0.2, 3.2), s2 = along(0.2, -2);
    line(ctx, s1.x, s1.y, s1.x, s1.y + 8, '#fff3df', 1.8);
    line(ctx, s2.x, s2.y, s2.x, s2.y + 7, '#fff3df', 1.8);
  } else if (look.topStyle === 'tee') {
    // chest stripe on some tees
    if (look.accent) {
      const a = along(0.38, -10.5);
      const b = along(0.38, 10.5);
      line(ctx, a.x, a.y, b.x, b.y, look.accent, 4);
    }
  }

  if (isMedic) {
    // hi-vis bands across the chest
    for (const t of [0.36, 0.68]) {
      const a = along(t, -11.5);
      const b = along(t, 11.5);
      line(ctx, a.x, a.y, b.x, b.y, INK, 6);
      line(ctx, a.x, a.y, b.x, b.y, look.accent || '#f3c43f', 4);
      line(ctx, a.x, a.y, b.x, b.y, 'rgba(255,250,230,.65)', 1.2);
    }
    // shoulder badge
    const side = r.dir >= 0 ? 1 : -1;
    const bp = along(0.2, side * 7);
    fillRoundRect(ctx, bp.x - 4.5, bp.y - 4.5, 9, 9, 2.5, '#fff3df', INK, 1.8);
    fillRoundRect(ctx, bp.x - 1, bp.y - 3, 2, 6, 0.5, '#e4483b');
    fillRoundRect(ctx, bp.x - 3, bp.y - 1, 6, 2, 0.5, '#e4483b');
  }

  if (look.stethoscope) {
    const a = { x: p[1].x + r.dir * 4, y: p[1].y + 3 };
    const b = { x: chest.x + r.dir * 6.5, y: chest.y + 15 };
    ctx.save();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.quadraticCurveTo(a.x + r.dir * 8, chest.y + 7, b.x, b.y);
    ctx.stroke();
    ctx.strokeStyle = '#2b8c87';
    ctx.lineWidth = 2.2;
    ctx.stroke();
    circle(ctx, b.x, b.y + 1, 4.2, '#dfe8e8', INK, 2.1);
    circle(ctx, b.x, b.y + 1, 1.7, '#8ba3a8');
    ctx.restore();
  }
}

function drawSplats(ctx, p, r) {
  for (const s of r.splats) {
    const a = p[s.idx];
    if (!a) continue;
    const x = a.x + (s.ox || 0);
    const y = a.y + (s.oy || 0);
    ctx.save();
    ctx.globalAlpha = 0.94;
    circle(ctx, x, y, s.r, s.color, INK, 2);
    circle(ctx, x - s.r * 0.7, y + s.r * 0.3, s.r * 0.42, s.color, INK, 1.8);
    circle(ctx, x + s.r * 0.65, y - s.r * 0.25, s.r * 0.36, s.color, INK, 1.8);
    circle(ctx, x + s.r * 0.2, y + s.r * 0.78, s.r * 0.26, s.color, INK, 1.6);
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
      const sx = orbitCx + Math.cos(a) * 17;
      const sy = orbitCy + Math.sin(a) * 5.5;
      ctx.save();
      ctx.globalAlpha = 0.5 + 0.5 * Math.sin(a * 1.3 + 1);
      starShape(ctx, sx, sy, 5.4, 2.3, 4, a, '#ffd45c', INK, 1.8);
      ctx.restore();
    }
  }

  // Critical pin
  if (!r.isResponder && r.critical && r.state === 'down' && !r.beingTreatedBy) {
    const bob = Math.sin(now * 5 + r.id) * 3;
    const px = cx;
    const py = topY - 28 + bob;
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
    circle(ctx, px, py, 9.5, '#ffd15c', INK, 2.5);
    fillRoundRect(ctx, px - 1.6, py - 5.8, 3.2, 7.2, 1.6, INK);
    circle(ctx, px, py + 4.4, 1.8, INK);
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
    const by = topY - 34;
    fillRoundRect(ctx, bx + 2, by + 3, tw, 21, 7, colorWithAlpha(INK, 0.28));
    fillRoundRect(ctx, bx, by, tw, 21, 7, PAPER, INK, 2.2);
    ctx.fillStyle = r.look.title === 'DOCTOR' ? '#167a76' : r.look.title === 'PARAMEDIC' ? '#315f92' : INK;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, bx + tw / 2, by + 11.5);
    ctx.restore();
  }
}

export function drawRagdoll(ctx, r, now) {
  const p = r.pts;
  if (!p || p.length < 16) return;
  const look = r.look;
  const fy = r.depthY;
  const dyn = r.state === 'ragdoll' || r.state === 'down' || r.state === 'gettingUp';
  const cx = (p[0].x + p[2].x + p[3].x) / 3;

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
    ellipse(ctx, r.x + r.dir * 2, fy + 1.5, 24, 6.4, 'rgba(18,14,34,.22)');
  }
  ctx.restore();

  // backpack / satchel (behind everything)
  if (look.backpack) {
    const a = lerpPt(p[2], p[3], 0.35);
    ctx.save();
    ctx.translate(a.x, a.y);
    ctx.rotate(Math.atan2(p[3].y - p[2].y, p[3].x - p[2].x) - Math.PI / 2);
    fillRoundRect(ctx, -r.dir * 18 - 8, -13, 17, 28, 6, look.backpack, INK, 3.1);
    fillRoundRect(ctx, -r.dir * 18 - 5, -5, 11, 11, 3, shade(look.backpack, 0.22), INK, 2);
    ctx.restore();
  }
  if (look.satchel && !look.backpack) {
    const hip = { x: p[3].x - r.dir * 13, y: p[3].y - 1 };
    fillRoundRect(ctx, hip.x - 7, hip.y - 6, 16, 17, 4, '#a87342', INK, 2.8);
    line(ctx, p[2].x - r.dir * 5, p[2].y + 4, hip.x - r.dir * 2, hip.y - 2, INK, 3);
  }

  // back limbs
  drawArm(ctx, p, 4, 5, 6, look, false, r);
  drawLeg(ctx, p, 10, 11, 12, look, false, r);

  // torso + coat/skirt
  drawTorso(ctx, p, look, r);

  // scarf
  if (look.scarf) {
    const ang = Math.atan2(p[2].y - p[1].y, p[2].x - p[1].x) + Math.PI / 2;
    ctx.save();
    ctx.translate(p[1].x, p[1].y + 1);
    ctx.rotate(ang);
    fillRoundRect(ctx, -12.5, -4.5, 25, 8, 4, look.scarf, INK, 2.5);
    ctx.restore();
    const t1 = { x: p[1].x + r.dir * 8, y: p[1].y + 5 };
    const t2 = { x: p[1].x + r.dir * 11, y: p[1].y + 21 };
    limb(ctx, t1, t2, 6.5, look.scarf, INK, 2.4);
  }

  // front leg
  drawLeg(ctx, p, 13, 14, 15, look, true, r);

  // head
  const dizzy = r.state === 'ragdoll' || r.state === 'down' || r.state === 'gettingUp';
  drawHead(ctx, p, look, r, now, dizzy);

  // front arm
  drawArm(ctx, p, 7, 8, 9, look, true, r);

  // paint splats on top
  drawSplats(ctx, p, r);

  // status overlays (stars, pins, progress, hover)
  drawStatus(ctx, r, now);
}

function headerColor(r) {
  if (r.role === 'doctor') return '#157a76';
  if (r.role === 'paramedic') return '#2e5f93';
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
