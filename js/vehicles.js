// Cars, taxis, vans and the heroic little ambulance. Everything is drawn vector-style.
import { WORLD, FONT } from './constants.js';
import { clamp, rand, pick, chance, fillRoundRect, roundRectPath, line, circle, ellipse, colorWithAlpha, shade } from './utils.js';

const INK = '#211d2e';
export const CAR_COLORS = ['#e85d47', '#2b9792', '#ecb443', '#50659c', '#b45980', '#5e9160', '#e7d7b8', '#d97848', '#3d466d', '#7cb9b2', '#c84f6e', '#8f6bb0'];
export const CAR_NAMES = ['Betsy', 'The Rust Bucket', 'Lil\' Red', 'Sir Honksalot', 'Mabel', 'The Yellow Dart', 'Bean', 'Clover', 'Pickle', 'Big Blue', 'Peach', 'Nugget'];

export class Car {
  constructor(o = {}) {
    this.id = ++Car.nextId;
    this.lane = o.lane || 'near';
    this.groundY = o.groundY ?? (this.lane === 'near' ? WORLD.NEAR_GROUND : WORLD.FAR_GROUND);
    this.scale = o.scale ?? (this.lane === 'near' ? 1 : 0.84);
    this.dir = o.dir ?? 1;
    this.type = o.type || pick(['sedan', 'hatch', 'taxi', 'van', 'sport']);
    const Ls = { sedan: 172, hatch: 150, taxi: 174, van: 190, sport: 176 };
    this.L = Ls[this.type] || 172;
    this.color = o.color || (this.type === 'taxi' ? '#f3c43f' : pick(CAR_COLORS));
    this.accent = o.accent || '#f6e3c1';
    this.role = o.role || 'ambient';
    this.speed = o.speed ?? 0;
    this.baseSpeed = o.baseSpeed ?? o.speed ?? 110;
    this.targetSpeed = o.targetSpeed ?? this.baseSpeed;
    this.x = o.x ?? 0;
    this.wheelAngle = rand(6.28);
    this.bob = rand(6.28);
    this.wrecked = !!o.wrecked;
    this.smokeT = 0;
    this.honkCd = 0;
    this.age = 0;
    this.wreckTimer = 0;
    this.leaving = false;
    this.eventName = o.eventName || null;
    this.emergencyStop = false;
    this.plate = o.plate || `${pick(['MG', 'RB', 'KX', 'PL', 'ZP'])}-${String(Math.floor(rand(899, 100)) + 100)}`;
    this.darkGlass = !!o.darkGlass;
    this.crashedAt = null;
    this.hitPlayer = false;
  }

  get halfW() {
    return (this.L * this.scale) / 2;
  }
}

Car.nextId = 0;

function bodyConfig(car) {
  const L = car.L;
  const P = L / 2;
  switch (car.type) {
    case 'hatch':
      return { P, roofR: -P * 0.74, roofF: P * 0.13, roofY: -91, windBase: P * 0.48, beltY: -57, hoodX: P * 0.72, hoodY: -54, shoulderY: -88 };
    case 'van':
      return { P, roofR: -P + 9, roofF: P * 0.24, roofY: -93, windBase: P * 0.54, beltY: -58, hoodX: P * 0.75, hoodY: -54, shoulderY: -90 };
    case 'sport':
      return { P, roofR: -P * 0.14, roofF: P * 0.12, roofY: -80, windBase: P * 0.36, beltY: -55, hoodX: P * 0.66, hoodY: -52, shoulderY: -48 };
    case 'taxi':
      return { P, roofR: -P * 0.2, roofF: P * 0.13, roofY: -90, windBase: P * 0.34, beltY: -57, hoodX: P * 0.62, hoodY: -53, shoulderY: -51 };
    default:
      return { P, roofR: -P * 0.2, roofF: P * 0.13, roofY: -89, windBase: P * 0.34, beltY: -57, hoodX: P * 0.62, hoodY: -53, shoulderY: -51 };
  }
}

function carPath(ctx, c) {
  const { P, roofR, roofF, roofY, windBase, beltY, hoodX, hoodY, shoulderY } = c;
  ctx.beginPath();
  ctx.moveTo(-P + 7, -22);
  ctx.quadraticCurveTo(-P + 1, -23, -P + 1, -34);
  ctx.quadraticCurveTo(-P - 1, -44, -P + 9, shoulderY);
  ctx.quadraticCurveTo(roofR - 1, roofY + 2, roofR + 6, roofY);
  ctx.lineTo(roofF - 3, roofY);
  ctx.quadraticCurveTo(roofF + 3, roofY, roofF + 7, roofY + 5);
  ctx.lineTo(windBase, beltY);
  ctx.lineTo(hoodX, hoodY);
  ctx.quadraticCurveTo(P - 3, hoodY - 1, P, -37);
  ctx.quadraticCurveTo(P + 1, -23, P - 7, -22);
  ctx.closePath();
}

function drawWheel(ctx, x, y, r, angle, flat = false) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, flat ? 0.86 : 1);
  circle(ctx, 0, 0, r, '#23232f', INK, 3.2);
  ctx.strokeStyle = 'rgba(255,255,255,.1)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, r - 4, -2.6, -1.2);
  ctx.stroke();
  circle(ctx, 0, 0, r * 0.52, '#d9d2c3', INK, 2.3);
  circle(ctx, 0, 0, r * 0.19, '#8f8981', INK, 1.6);
  ctx.save();
  ctx.rotate(angle);
  ctx.strokeStyle = 'rgba(33,29,46,.55)';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  for (let i = 0; i < 5; i++) {
    const a = (i * Math.PI * 2) / 5;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r * 0.22, Math.sin(a) * r * 0.22);
    ctx.lineTo(Math.cos(a) * r * 0.46, Math.sin(a) * r * 0.46);
    ctx.stroke();
  }
  ctx.restore();
  ctx.restore();
}

function speedLines(ctx, x, y, len, alpha) {
  ctx.strokeStyle = `rgba(255,240,214,${alpha})`;
  ctx.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    ctx.lineWidth = 3 - i * 0.5;
    ctx.beginPath();
    ctx.moveTo(x - i * 8, y + i * 13);
    ctx.lineTo(x - len - i * 14, y + i * 13);
    ctx.stroke();
  }
}

function drawCarDamage(ctx, car, c) {
  const { P, roofY, windBase, beltY, hoodX, hoodY } = c;
  // popped hood
  ctx.save();
  ctx.translate(hoodX - 12, hoodY - 4);
  ctx.rotate(-0.28);
  fillRoundRect(ctx, -26, -5, 46, 8, 4, shade(car.color, -0.08), INK, 2.8);
  ctx.restore();
  // crumple zig-zag
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(P - 18, -24);
  ctx.lineTo(P - 26, -34);
  ctx.lineTo(P - 20, -42);
  ctx.lineTo(P - 32, -50);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-P + 28, -24);
  ctx.lineTo(-P + 34, -33);
  ctx.lineTo(-P + 27, -41);
  ctx.lineTo(-P + 36, -48);
  ctx.stroke();
  // cracked window star
  const cx = (windBase + c.roofF) / 2 + 4;
  const cy = (roofY + beltY) / 2 + 2;
  ctx.strokeStyle = 'rgba(255,250,236,.85)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 5; i++) {
    const a = i * 1.3;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a) * 11, cy + Math.sin(a) * 9);
    ctx.stroke();
  }
  // headlight X
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(P - 17, -46); ctx.lineTo(P - 8, -37);
  ctx.moveTo(P - 8, -46); ctx.lineTo(P - 17, -37);
  ctx.stroke();
  // little smoke/steam puffs
  for (let i = 0; i < 3; i++) {
    const t = (car.age * 1.9 + i * 0.37) % 1;
    ctx.globalAlpha = 0.42 * (1 - t);
    circle(ctx, P - 24 - i * 6 + Math.sin((car.age + i) * 4) * 5, hoodY - 16 - t * 42, 8 + t * 13, '#e9e1d4', 'rgba(33,29,46,.4)', 2);
  }
  ctx.globalAlpha = 1;
  // bandage cross on the door
  ctx.save();
  ctx.translate(-P * 0.1, -64);
  ctx.rotate(-0.2);
  fillRoundRect(ctx, -11, -4.5, 22, 9, 3, '#fff3df', INK, 2.2);
  fillRoundRect(ctx, -9, -1.5, 9, 3, 1, '#e85d47');
  fillRoundRect(ctx, -6, -4.5, 3, 9, 1, '#e85d47');
  ctx.restore();
}

function drawGunner(ctx, car, time, c) {
  const { P, roofR, roofY, roofF } = c;
  const gx = roofR + 28;
  const gy = roofY - 2;
  // torso
  ctx.save();
  ctx.strokeStyle = INK;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(gx - 6, roofY + 18);
  ctx.lineTo(gx + 4, gy + 8);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 20;
  ctx.stroke();
  ctx.strokeStyle = '#3a3f5d';
  ctx.lineWidth = 14;
  ctx.stroke();
  // head with balaclava
  circle(ctx, gx + 2, gy - 5, 10.5, '#eec19a', INK, 2.8);
  ctx.fillStyle = '#26334f';
  ctx.beginPath();
  ctx.arc(gx + 2, gy - 6, 10.6, Math.PI, Math.PI * 2);
  ctx.lineTo(gx + 12.2, gy - 7);
  ctx.lineTo(gx + 5, gy - 10);
  ctx.lineTo(gx - 8.6, gy - 7);
  ctx.closePath();
  ctx.fill();
  circle(ctx, gx + 8, gy - 4, 1.6, INK);
  // bandit eye mask stripe
  fillRoundRect(ctx, gx - 5, gy - 7.5, 16, 4.5, 2, '#26334f');
  circle(ctx, gx + 8.2, gy - 5.3, 1.3, '#fff3df');
  // paint blaster
  const bx = gx + 16;
  const by = gy + 1;
  ctx.save();
  ctx.translate(bx, by);
  ctx.rotate(-0.08);
  fillRoundRect(ctx, -6, -6, 32, 10, 4, '#f3b53f', INK, 2.6);
  fillRoundRect(ctx, 24, -4, 14, 5, 2, '#2e344a', INK, 2.2);
  circle(ctx, 0, 4, 6.5, '#f05b45', INK, 2.4);
  fillRoundRect(ctx, 2, 6, 10, 9, 3, '#26334f', INK, 2.4);
  circle(ctx, 18, -1, 3.2, '#fff3df', INK, 1.8);
  ctx.restore();
  // arm holding it
  ctx.beginPath();
  ctx.moveTo(gx + 6, gy + 6);
  ctx.lineTo(bx - 1, by + 2);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 9.5;
  ctx.stroke();
  ctx.strokeStyle = '#3a3f5d';
  ctx.lineWidth = 5;
  ctx.stroke();
  circle(ctx, bx - 1, by + 2, 4.6, '#eec19a', INK, 2.4);
  // muzzle sparkle
  const fl = (Math.sin(time * 24) + 1) / 2;
  ctx.globalAlpha = 0.5 + fl * 0.5;
  circle(ctx, bx + 41, by - 2, 3.2, '#ff5d8f', INK, 1.6);
  ctx.restore();
}

export function drawCar(ctx, car, time) {
  const cfg = bodyConfig(car);
  const { P, roofR, roofF, roofY, windBase, beltY, hoodX, hoodY } = cfg;
  const moving = Math.abs(car.speed) > 20;

  // ground shadow (in world coords before scaling)
  ctx.save();
  ctx.translate(car.x, car.groundY);
  ctx.scale(car.scale, car.scale);
  ellipse(ctx, 2, 3, P + 10, 10, 'rgba(14,12,26,.34)');
  ellipse(ctx, 2, 2.5, P * 0.76, 6.5, 'rgba(14,12,26,.22)');
  ctx.restore();

  ctx.save();
  ctx.translate(car.x, car.groundY);
  ctx.scale(car.dir * car.scale, car.scale);
  if (moving) ctx.translate(0, Math.sin(time * 21 + car.bob) * 0.8);

  // fast-car streaks behind
  if (Math.abs(car.speed) > 260) {
    const a = clamp((Math.abs(car.speed) - 240) / 180, 0.2, 0.7);
    speedLines(ctx, -P - 10, -30, 26 + Math.sin(time * 25 + car.id) * 9, a);
  }

  // wheels
  drawWheel(ctx, -P * 0.58, -17, 16.5, car.wheelAngle, car.wrecked);
  drawWheel(ctx, P * 0.6, -17, 16.5, car.wheelAngle, car.wrecked);

  // Body fill + stroke
  carPath(ctx, cfg);
  ctx.fillStyle = car.color;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.8;
  ctx.lineJoin = 'round';
  ctx.stroke();

  // Clip everything else to the body silhouette
  ctx.save();
  carPath(ctx, cfg);
  ctx.clip();

  // lower shade and highlight
  const sh = ctx.createLinearGradient(0, roofY, 0, -20);
  sh.addColorStop(0, 'rgba(255,255,255,.1)');
  sh.addColorStop(0.55, 'rgba(255,255,255,0)');
  sh.addColorStop(1, 'rgba(20,15,35,.28)');
  ctx.fillStyle = sh;
  ctx.fillRect(-P - 4, roofY - 4, car.L + 8, 90);
  // rocker panel
  ctx.fillStyle = 'rgba(20,15,35,.24)';
  ctx.fillRect(-P - 4, -31, car.L + 8, 12);
  // body shine
  ctx.strokeStyle = 'rgba(255,255,255,.36)';
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-P + 14, beltY + 3);
  ctx.lineTo(hoodX - 6, hoodY + 2);
  ctx.stroke();

  // glass
  ctx.beginPath();
  ctx.moveTo(-P - 4, roofY + 4);
  ctx.lineTo(windBase + 10, roofY + 4);
  ctx.lineTo(windBase + 16, beltY - 2);
  ctx.lineTo(-P - 4, beltY - 2);
  ctx.closePath();
  const gg = ctx.createLinearGradient(0, roofY, 0, beltY);
  if (car.darkGlass) {
    gg.addColorStop(0, '#3f506c');
    gg.addColorStop(1, '#1d2a40');
  } else {
    gg.addColorStop(0, '#c8e9ea');
    gg.addColorStop(0.55, '#93c3d1');
    gg.addColorStop(1, '#54879f');
  }
  ctx.fillStyle = gg;
  ctx.fill();
  // reflection
  ctx.fillStyle = 'rgba(255,255,255,.3)';
  ctx.beginPath();
  ctx.moveTo(-P * 0.35, beltY - 2);
  ctx.lineTo(roofR + 22, roofY + 4);
  ctx.lineTo(roofR + 36, roofY + 4);
  ctx.lineTo(-P * 0.2, beltY - 2);
  ctx.closePath();
  ctx.fill();

  // driver silhouette in the front window
  if (car.type !== 'van') {
    const dx = (roofF + windBase) / 2 - 1;
    const dy = (roofY + beltY) / 2 + 9;
    circle(ctx, dx, dy - 11, 7, 'rgba(37,30,50,.62)');
    ctx.beginPath();
    ctx.ellipse(dx, dy + 5, 11.5, 14, 0, Math.PI, 0);
    ctx.fillStyle = 'rgba(37,30,50,.62)';
    ctx.fill();
  }

  // pillars and cargo panel (painted in body colour)
  const bPillar = car.type === 'van' ? roofF - 6 : car.type === 'hatch' ? roofR + (roofF - roofR) * 0.66 : roofR + (roofF - roofR) * 0.52 + 3;
  ctx.strokeStyle = car.color;
  ctx.lineCap = 'round';
  ctx.lineWidth = car.type === 'van' ? 12 : 8.5;
  // B pillar
  ctx.beginPath();
  ctx.moveTo(bPillar, roofY);
  ctx.lineTo(bPillar - 2, beltY - 3);
  ctx.stroke();
  // A pillar
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(roofF + 2, roofY);
  ctx.lineTo(windBase - 1, beltY - 3);
  ctx.stroke();
  if (car.type === 'van') {
    // cargo panel covering the back
    ctx.fillStyle = car.color;
    ctx.fillRect(-P - 4, roofY - 6, (bPillar - 2) - (-P - 4), 52);
    // little rear cargo window
    fillRoundRect(ctx, -P + 12, roofY + 9, 24, 17, 4, '#a9d3dc', INK, 2.2);
    // logo + lettering
    circle(ctx, -P + 28, -63, 12, '#fff3df', INK, 2.2);
    ctx.fillStyle = car.color;
    ctx.beginPath();
    ctx.arc(-P + 28, -63, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.translate(-P + 67, -65);
    ctx.scale(car.dir, 1);
    ctx.font = `800 11px ${FONT.display}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fff3df';
    ctx.fillText('RAGDOLL CO.', 0, 0);
    ctx.restore();
    // roof rack cargo
    fillRoundRect(ctx, -P + 14, roofY - 12, 40, 14, 4, '#b9824e', INK, 2.6);
    ctx.beginPath();
    ctx.moveTo(-P + 20, roofY - 5);
    ctx.lineTo(-P + 48, roofY - 5);
    ctx.strokeStyle = 'rgba(33,29,46,.4)';
    ctx.lineWidth = 1.8;
    ctx.stroke();
  }
  // window outlines redrawn inside clip so glass has crisp edges
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.2;
  if (car.type !== 'van') {
    ctx.beginPath();
    ctx.moveTo(roofR + 7, roofY + 5);
    ctx.lineTo(bPillar - 5, roofY + 5);
    ctx.lineTo(bPillar - 5, beltY - 3);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(bPillar + 5, roofY + 5);
    ctx.lineTo(roofF - 5, roofY + 5);
    ctx.lineTo(windBase - 6, beltY - 3);
    ctx.lineTo(bPillar + 3, beltY - 3);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(bPillar + 5, roofY + 6);
    ctx.lineTo(roofF - 4, roofY + 6);
    ctx.lineTo(windBase - 7, beltY - 3);
    ctx.lineTo(bPillar + 3, beltY - 3);
    ctx.closePath();
    ctx.stroke();
  }

  // taxi checker + stripe
  if (car.type === 'taxi') {
    for (let i = 0; i < 18; i++) {
      const tx = -P + 12 + i * 9;
      for (let r = 0; r < 2; r++) {
        ctx.fillStyle = (i + r) % 2 === 0 ? '#fff7e7' : '#262a3a';
        ctx.fillRect(tx, -44 + r * 5, 9, 5);
      }
    }
  } else if (car.type === 'sport') {
    ctx.fillStyle = '#fff3df';
    ctx.fillRect(-P + 16, -44, 38, 6);
    ctx.fillRect(P - 52, -44, 26, 6);
  } else if (car.type !== 'van') {
    ctx.strokeStyle = 'rgba(255,255,255,.42)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-P + 29, -41);
    ctx.lineTo(P - 21, -41);
    ctx.stroke();
  }

  // door seam
  ctx.strokeStyle = colorWithAlpha(INK, 0.6);
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(bPillar + 8, beltY + 6);
  ctx.quadraticCurveTo(bPillar + 13, -40, bPillar + 5, -25);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(bPillar - 36, beltY + 6);
  ctx.lineTo(bPillar - 38, -25);
  ctx.stroke();

  ctx.restore(); // end body clip

  // body outline crisp on top
  carPath(ctx, cfg);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.8;
  ctx.stroke();

  // door handles
  fillRoundRect(ctx, bPillar - 10, beltY + 9, 9, 4.5, 2, car.color, INK, 2);
  fillRoundRect(ctx, bPillar + 14, beltY + 9, 9, 4.5, 2, car.color, INK, 2);

  // bumpers
  fillRoundRect(ctx, P - 6, -33, 10, 11, 4, '#d9d2c3', INK, 2.8);
  fillRoundRect(ctx, -P - 4, -33, 10, 11, 4, '#d9d2c3', INK, 2.8);
  // lights
  fillRoundRect(ctx, P - 15, -49, 12, 9, 4, '#ffe6a0', INK, 2.6);
  fillRoundRect(ctx, -P + 6, -47, 8, 10, 3.5, car.emergencyStop || !moving ? '#ff5a47' : '#d9463d', INK, 2.6);
  if (car.emergencyStop || (moving && car.role === 'ambient' && car.speed < car.baseSpeed * 0.6)) {
    ctx.save();
    ctx.globalAlpha = 0.55;
    circle(ctx, -P + 8, -42, 16, '#ff5a47', null, 0);
    ctx.restore();
  }
  // headlight beam
  ctx.save();
  const hb = ctx.createRadialGradient(P + 2, -42, 2, P + 24, -42, 50);
  hb.addColorStop(0, 'rgba(255,224,150,.42)');
  hb.addColorStop(1, 'rgba(255,224,150,0)');
  ctx.fillStyle = hb;
  ctx.beginPath();
  ctx.arc(P + 4, -42, 50, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // license plate
  fillRoundRect(ctx, -P + 12, -31, 24, 9, 2, '#f3e6c8', INK, 2);
  ctx.save();
  ctx.translate(-P + 24, -26.2);
  ctx.scale(car.dir, 1);
  ctx.font = `800 6.5px ${FONT.body}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = INK;
  ctx.fillText(car.plate, 0, 0.3);
  ctx.restore();

  // taxi roof sign
  if (car.type === 'taxi') {
    fillRoundRect(ctx, roofR + 4, roofY - 16, 34, 17, 5, '#fff2c4', INK, 2.8);
    ctx.save();
    ctx.translate(roofR + 21, roofY - 7.2);
    ctx.scale(car.dir, 1);
    ctx.font = `800 10px ${FONT.display}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = INK;
    ctx.fillText('TAXI', 0, 0.4);
    ctx.restore();
    circle(ctx, roofR + 12, roofY - 12, 2.2, '#e85d47', INK, 1.5);
    circle(ctx, roofR + 30, roofY - 12, 2.2, '#2b9792', INK, 1.5);
  }
  // sport spoiler
  if (car.type === 'sport') {
    fillRoundRect(ctx, -P + 2, -63, 24, 7, 3, shade(car.color, -0.18), INK, 2.6);
    line(ctx, -P + 10, -58, -P + 10, -50, INK, 3);
  }

  // crashed damage
  if (car.wrecked) drawCarDamage(ctx, car, cfg);

  // masked paintball gunner leaning out
  if (car.role === 'driveby') drawGunner(ctx, car, time, cfg);

  // wheel arches over the tires (dark half rings)
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.arc(-P * 0.58, -17, 19.5, Math.PI * 1.03, Math.PI * 1.97);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(P * 0.6, -17, 19.5, Math.PI * 1.03, Math.PI * 1.97);
  ctx.stroke();
  // re-draw visible tire bottoms over body bottom edge so wheels read crisply
  drawWheel(ctx, -P * 0.58, -17, 16.5, car.wheelAngle, car.wrecked);
  drawWheel(ctx, P * 0.6, -17, 16.5, car.wheelAngle, car.wrecked);

  ctx.restore();
}

// ---------------------------------------------------------------------------
// AMBULANCE
// ---------------------------------------------------------------------------
export class Ambulance {
  constructor() {
    this.x = -400;
    this.dir = 1;
    this.scale = 1.06;
    this.groundY = WORLD.NEAR_GROUND;
    this.state = 'off'; // off | enroute | parked | departing
    this.targetX = 600;
    this.focusX = 600;
    this.speed = 0;
    this.cooldown = 0;
    this.sirenHigh = false;
    this.wheelAngle = 0;
    this.bob = rand(6.28);
    this.parkedAt = 0;
    this.L = 228;
    this.medics = [];
    this.id = 9000;
  }

  get active() {
    return this.state !== 'off';
  }

  get available() {
    return this.state === 'off' && this.cooldown <= 0;
  }
}

export function drawAmbulance(ctx, amb, time) {
  const P = 114;
  const siren = amb.state === 'enroute' || amb.state === 'departing';
  const blink = Math.floor(time * 9) % 2 === 0;
  const bounce = Math.abs(amb.speed) > 20 ? Math.sin(time * 22 + amb.bob) * 0.9 : 0;

  // shadow
  ctx.save();
  ctx.translate(amb.x, amb.groundY);
  ctx.scale(amb.scale, amb.scale);
  ellipse(ctx, 2, 4, P + 10, 12, 'rgba(14,12,26,.36)');
  ellipse(ctx, 2, 3, P * 0.8, 7.5, 'rgba(14,12,26,.22)');
  ctx.restore();

  ctx.save();
  ctx.translate(amb.x, amb.groundY);
  ctx.scale(amb.dir * amb.scale, amb.scale);
  ctx.translate(0, bounce);

  // siren light halo (behind body)
  if (siren || amb.state === 'parked') {
    const r = 84;
    const redOn = siren ? blink : blink;
    const blueOn = siren ? !blink : !blink;
    if (redOn) {
      const g = ctx.createRadialGradient(22, -114, 2, 22, -114, r);
      g.addColorStop(0, 'rgba(255,86,70,.55)');
      g.addColorStop(1, 'rgba(255,86,70,0)');
      ctx.fillStyle = g;
      ctx.fillRect(22 - r, -114 - r, r * 2, r * 2);
    }
    if (blueOn) {
      const g = ctx.createRadialGradient(48, -114, 2, 48, -114, r);
      g.addColorStop(0, 'rgba(84,164,255,.55)');
      g.addColorStop(1, 'rgba(84,164,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(48 - r, -114 - r, r * 2, r * 2);
    }
  }

  // speed streaks
  if (Math.abs(amb.speed) > 220) speedLines(ctx, -P - 4, -36, 34 + Math.sin(time * 26) * 8, 0.55);

  // wheels
  drawWheel(ctx, -66, -19, 19.5, amb.wheelAngle);
  drawWheel(ctx, 64, -19, 19.5, amb.wheelAngle);

  // body silhouette
  const body = () => {
    ctx.beginPath();
    ctx.moveTo(-110, -24);
    ctx.quadraticCurveTo(-112, -24, -112, -32);
    ctx.lineTo(-112, -92);
    ctx.quadraticCurveTo(-112, -101, -102, -101);
    ctx.lineTo(24, -101);
    ctx.quadraticCurveTo(34, -101, 40, -94);
    ctx.lineTo(64, -65);
    ctx.quadraticCurveTo(68, -60, 76, -59);
    ctx.lineTo(100, -55);
    ctx.quadraticCurveTo(112, -52, 112, -40);
    ctx.lineTo(112, -30);
    ctx.quadraticCurveTo(112, -24, 104, -24);
    ctx.closePath();
  };
  body();
  ctx.fillStyle = '#fff8ea';
  ctx.fill();
  ctx.save();
  body();
  ctx.clip();

  // red stripe
  ctx.fillStyle = '#e85744';
  ctx.fillRect(-116, -48, 234, 15);
  ctx.fillStyle = '#f3b53f';
  ctx.fillRect(-116, -33, 234, 3.5);
  // roof shading
  const bs = ctx.createLinearGradient(0, -104, 0, -22);
  bs.addColorStop(0, 'rgba(255,255,255,.25)');
  bs.addColorStop(0.5, 'rgba(255,255,255,0)');
  bs.addColorStop(1, 'rgba(20,15,35,.2)');
  ctx.fillStyle = bs;
  ctx.fillRect(-116, -106, 234, 88);

  // rear chevrons
  for (let i = 0; i < 4; i++) {
    ctx.save();
    ctx.translate(-108 + i * 11, -24);
    ctx.rotate(0.5);
    ctx.fillStyle = i % 2 === 0 ? '#f3b53f' : '#e85744';
    ctx.fillRect(-4, -10, 5.5, 16);
    ctx.restore();
  }
  // rear door seam
  ctx.strokeStyle = colorWithAlpha(INK, 0.55);
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-78, -98);
  ctx.lineTo(-78, -26);
  ctx.stroke();
  // small rear window
  fillRoundRect(ctx, -104, -94, 20, 25, 5, '#a9d4dd', INK, 2.4);

  // cab window
  ctx.beginPath();
  ctx.moveTo(40, -94);
  ctx.lineTo(62, -65);
  ctx.lineTo(96, -59);
  ctx.lineTo(91, -86);
  ctx.quadraticCurveTo(90, -94, 80, -94);
  ctx.closePath();
  const wg = ctx.createLinearGradient(0, -96, 0, -58);
  wg.addColorStop(0, '#ccebea');
  wg.addColorStop(1, '#5b93ac');
  ctx.fillStyle = wg;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.8;
  ctx.stroke();
  // driver silhouette
  circle(ctx, 70, -79, 7, 'rgba(37,30,50,.58)');
  ctx.beginPath();
  ctx.ellipse(69, -66, 11, 11, 0, Math.PI, 0);
  ctx.fillStyle = 'rgba(37,30,50,.58)';
  ctx.fill();
  ctx.restore();

  body();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.lineJoin = 'round';
  ctx.stroke();

  // red cross roundel
  circle(ctx, -36, -71, 21, '#fff8ea', INK, 3);
  fillRoundRect(ctx, -41, -62, 10, 27, 2, '#e4483b');
  fillRoundRect(ctx, -46, -57, 20, 10, 2, '#e4483b');

  // lettering (kept readable even when the van faces left)
  ctx.save();
  ctx.translate(26, -67);
  ctx.scale(amb.dir, 1);
  ctx.font = `800 15px ${FONT.display}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#211d2e';
  ctx.fillText('AMBULANCE', 0, 0);
  ctx.font = `700 8px ${FONT.body}`;
  ctx.fillStyle = 'rgba(33,29,46,.65)';
  ctx.fillText('MAPLE ST. EMS  ·  DIAL 911', 0, 13);
  ctx.restore();

  // cab details
  line(ctx, 58, -60, 47, -88, INK, 3.2);
  fillRoundRect(ctx, 78, -66, 12, 9, 3, '#fff8ea', INK, 2.4);
  fillRoundRect(ctx, 99, -47, 12, 10, 4, '#ffe7a0', INK, 2.6);
  fillRoundRect(ctx, -114, -46, 8, 11, 3, '#d9463d', INK, 2.6);
  fillRoundRect(ctx, 104, -34, 11, 12, 4, '#d9d2c3', INK, 2.8);
  fillRoundRect(ctx, -115, -34, 11, 12, 4, '#d9d2c3', INK, 2.8);

  // roof light bar
  fillRoundRect(ctx, 12, -109, 54, 9, 4, '#263248', INK, 2.8);
  const redOn = siren ? blink : blink;
  const blueOn = siren ? !blink : !blink;
  fillRoundRect(ctx, 15, -119, 22, 12, 4, redOn ? '#ff6a57' : '#9c3d35', INK, 2.6);
  fillRoundRect(ctx, 41, -119, 22, 12, 4, blueOn ? '#62a7ff' : '#315587', INK, 2.6);
  if (redOn) circle(ctx, 22, -113, 3, 'rgba(255,255,255,.7)');
  if (blueOn) circle(ctx, 48, -113, 3, 'rgba(255,255,255,.7)');
  line(ctx, 0, -100, 0, -108, INK, 3);

  // wheel arches + wheels again for crisp foreground tires
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.arc(-66, -19, 22.5, Math.PI * 1.02, Math.PI * 1.98);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(64, -19, 22.5, Math.PI * 1.02, Math.PI * 1.98);
  ctx.stroke();
  drawWheel(ctx, -66, -19, 19.5, amb.wheelAngle);
  drawWheel(ctx, 64, -19, 19.5, amb.wheelAngle);

  if (amb.state === 'parked') {
    // open rear door
    ctx.save();
    ctx.translate(-111, -92);
    ctx.rotate(-0.72);
    fillRoundRect(ctx, -26, 0, 27, 66, 5, '#fff8ea', INK, 3.2);
    fillRoundRect(ctx, -21, 7, 17, 24, 4, '#a9d4dd', INK, 2.2);
    ctx.fillStyle = '#e85744';
    ctx.fillRect(-25, 38, 25, 8);
    ctx.restore();
  }

  ctx.restore();
}
