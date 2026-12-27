// A procedural walking character that can turn into a floppy Verlet ragdoll,
// lie down, get back up, limp, be carried around, and be patched up.
import {
  WORLD, SKIN_TONES, HAIR_COLORS, TOPS, BOTTOMS, SHOES, CURATED_LOOKS, ROLE_LOOKS,
  AMBIENT_LINES, IDLE_LINES, HIT_LINES, LIMP_LINES, RECOVERED_LINES, DOWN_LINES, DOCTOR_IDLE_LINES,
} from './constants.js';
import { clamp, lerp, rand, pick, chance, smoothstep, dist } from './utils.js';
import { drawRagdoll, drawRagdollBubble } from './ragdoll-draw.js';

const STEP = 1 / 60;
const GRAV = 2000;

// Point order (16 particles)
export const P = {
  HEAD: 0, NECK: 1, CHEST: 2, PELVIS: 3,
  SHB: 4, ELB: 5, HAB: 6, SHF: 7, ELF: 8, HAF: 9,
  HIPB: 10, KNB: 11, FTB: 12, HIPF: 13, KNF: 14, FTF: 15,
};

const CONSTRAINTS = [
  [0, 1, 13, 1], [1, 2, 9, 1], [2, 3, 31, 1],
  [2, 4, 9.5, 0.95], [4, 5, 20, 1], [5, 6, 19, 1],
  [2, 7, 9.5, 0.95], [7, 8, 20, 1], [8, 9, 19, 1],
  [3, 10, 5, 1], [10, 11, 23.5, 1], [11, 12, 24, 1],
  [3, 13, 5, 1], [13, 14, 23.5, 1], [14, 15, 24, 1],
  // soft braces keep the body from folding into a pretzel
  [3, 4, 32, 0.3], [3, 7, 32, 0.3], [2, 10, 33, 0.28], [2, 13, 33, 0.28],
  [1, 3, 40, 0.22], [0, 2, 22, 0.35], [10, 13, 8, 0.7], [4, 7, 8, 0.55],
  [6, 2, 42, 0.06], [9, 2, 42, 0.06], [4, 11, 38, 0.06], [7, 14, 38, 0.06],
  [0, 3, 53, 0.08],
];

function resolveLook(role, override, variant) {
  let raw;
  if (role === 'doctor') raw = { ...ROLE_LOOKS.doctor };
  else if (role === 'paramedic') raw = { ...(variant === 'B' ? ROLE_LOOKS.paramedicB : ROLE_LOOKS.paramedicA) };
  else if (role === 'driver') raw = { ...pick(ROLE_LOOKS.driver) };
  else if (role === 'delivery') raw = { ...ROLE_LOOKS.delivery };
  else if (role === 'police') {
    const list = ROLE_LOOKS.police;
    const i = Number.isInteger(variant) ? ((variant % list.length) + list.length) % list.length : Math.floor(Math.random() * list.length);
    raw = { ...list[i] };
  } else if (role === 'criminal') {
    const list = ROLE_LOOKS.criminal;
    const i = Number.isInteger(variant) ? ((variant % list.length) + list.length) % list.length : Math.floor(Math.random() * list.length);
    raw = { ...list[i] };
  } else raw = { ...pick(CURATED_LOOKS) };
  raw = { ...raw, ...(override || {}) };
  const col = (v, arr) => (typeof v === 'number' ? arr[((v % arr.length) + arr.length) % arr.length] : v);
  const fallbackTitle = role === 'doctor' ? 'DOCTOR' : role === 'paramedic' ? 'PARAMEDIC' : role === 'police' ? 'POLICE' : role === 'criminal' ? 'SUSPECT' : null;
  return {
    ...raw,
    skin: col(raw.skin, SKIN_TONES),
    hair: col(raw.hair, HAIR_COLORS),
    top: col(raw.top, TOPS),
    bottom: col(raw.bottom, BOTTOMS),
    shoes: col(raw.shoes, SHOES),
    hairStyle: raw.hairStyle || 'short',
    topStyle: raw.topStyle || 'tee',
    title: raw.title || fallbackTitle,
  };
}

function ik2(hip, target, l1, l2, dir) {
  let dx = target.x - hip.x;
  let dy = target.y - hip.y;
  let d = Math.hypot(dx, dy) || 0.001;
  const maxD = l1 + l2 - 0.4;
  if (d > maxD) {
    dx *= maxD / d;
    dy *= maxD / d;
    d = maxD;
  }
  const ux = dx / d;
  const uy = dy / d;
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  return {
    x: hip.x + ux * a + uy * dir * h,
    y: hip.y + uy * a - ux * dir * h,
  };
}

export class Ragdoll {
  constructor(game, opts = {}) {
    this.game = game;
    this.id = ++game.idCounter;
    this.role = opts.role || 'citizen';
    this.isResponder = this.role === 'doctor' || this.role === 'paramedic' || this.role === 'police';
    this.isSuspect = this.role === 'criminal';
    this.look = resolveLook(this.role, opts.look, opts.variant);
    this.name = opts.name || this.look.name || 'Ragdoll';
    this.x = opts.x ?? 500;
    this.depthY = opts.depthY ?? WORLD.SIDEWALK_Y;
    this.dir = opts.dir ?? (chance(0.5) ? 1 : -1);
    this.baseSpeed = opts.speed ?? rand(38, 26);
    this.speed = this.baseSpeed;
    this.homeMin = opts.homeMin ?? clamp(this.x - 190, 46, WORLD.W - 46);
    this.homeMax = opts.homeMax ?? clamp(this.x + 190, 46, WORLD.W - 46);
    this.state = opts.state || 'walk';
    this.phase = rand(Math.PI * 2);
    this.idleTimer = rand(3, 1);
    this.walkTimer = rand(5, 2);
    this.special = !!opts.special;
    this.ambulance = opts.ambulance || null;

    // health / story flags
    this.injury = 0;
    this.critical = false;
    this.needsHelp = false;
    this.dead = false;
    this.deathCause = null;
    this.deadTimer = 0;
    this.bleedTimer = 0;
    this.bleedDur = 0;
    this.bandaged = false;
    this.bandagePart = null;
    this.bandageTimer = 0;
    this.injuredSide = chance(0.5) ? 'F' : 'B';
    this.limpTimer = 0;
    this.safeBonus = false;
    this.splats = [];
    this.hitCooldown = 0;
    this.eventWalker = false;
    this.panicked = false;
    this.panicTimer = 0;
    this.panicFromX = null;
    this.robCooldown = 0;
    this.cuffed = false;
    this.arrested = false;
    this.loot = false;
    this.wanted = false;
    this.beingRobbedBy = null;
    this.escort = null;

    // state timers
    this.ragdollTimer = 0;
    this.downTimer = 0;
    this.getupDelay = 2;
    this.getupT = 0;
    this.getupDur = 0.82;
    this.getupFrom = null;
    this.holdStill = false;
    this.treatedBy = null;
    this.beingTreatedBy = null;
    this.treating = null;
    this.aiState = opts.aiState || 'patrol';
    this.aiWait = 0;
    this.treatProgress = 0;

    // physics
    this.accum = 0;
    this.energy = 0;
    this.grabbed = false;
    this.grabIdx = -1;
    this.grab = { x: 0, y: 0 };
    this.removed = false;
    this.boarded = false;

    // speech
    this.bubble = null;
    this.nextChat = game.time + rand(11, 1.5);
    this.bubbleCooldown = 0;
    this.hovered = false;
    this.claimedBy = null;
    this.rescueGrace = 0;

    // Optional crosswalk route: walk to x, cross the road, linger, then climb back.
    this.cross = null;
    if (opts.cross) {
      this.cross = {
        x: opts.cross.x,
        y: opts.cross.y ?? WORLD.NEAR_FLOOR - 2,
        phase: opts.cross.phase || 'approach',
        wait: opts.cross.wait ?? rand(1.1, 0.3),
        speed: opts.cross.speed ?? 94,
        baseY: opts.cross.baseY ?? this.depthY,
      };
    }

    this.pts = this.computePose(this.state === 'ragdoll' || this.state === 'down' ? 'idle' : this.state);
  }

  // -------------------------------------------------------------------------
  // POSE
  // -------------------------------------------------------------------------
  computePose(mode = this.state) {
    const pts = new Array(16);
    const dir = this.dir;
    const fy = this.depthY;
    const t = this.phase;
    const x = this.x;

    if (mode === 'treat') {
      pts[3] = { x: x, y: fy - 33 };
      pts[13] = { x: x + dir * 2, y: fy - 31.5 };
      pts[10] = { x: x - dir * 2, y: fy - 31.5 };
      pts[14] = { x: x + dir * 17, y: fy - 26 };
      pts[15] = { x: x + dir * 16, y: fy - 3.5 };
      pts[11] = { x: x - dir * 7, y: fy - 8.5 };
      pts[12] = { x: x - dir * 30, y: fy - 3.5 };
      pts[2] = { x: x + dir * 9, y: fy - 62.5 };
      pts[1] = { x: x + dir * 12, y: fy - 71 };
      pts[0] = { x: x + dir * 15, y: fy - 83.5 };
      pts[4] = { x: x + dir * 6, y: fy - 61 };
      pts[5] = { x: x + dir * 15, y: fy - 51 };
      pts[6] = { x: x + dir * 27, y: fy - 40 };
      pts[7] = { x: x + dir * 12, y: fy - 60 };
      pts[8] = { x: x + dir * 23, y: fy - 51 };
      pts[9] = { x: x + dir * 37, y: fy - 42 + Math.sin(this.game.time * 9 + this.id) * 1.6 };
      return pts;
    }

    const cuffed = mode === 'cuffed';
    const menacing = mode === 'menace';
    const moving = mode === 'walk' || mode === 'run' || mode === 'limp' || cuffed;
    const running = mode === 'run';
    const limping = mode === 'limp';
    const amp = running ? 21.5 : limping ? 14 : cuffed ? 11.5 : 15.5;
    const bob = moving
      ? Math.abs(Math.sin(t)) * (limping ? 2.6 : running ? 3 : cuffed ? 1.4 : 2.2)
      : Math.sin(this.game.time * 1.7 + this.id * 1.3) * 0.9;
    const pelvisX = x;
    const pelvisY = fy - (limping ? 46.2 : menacing ? 44.6 : 47) - bob;
    let lean = dir * (running ? 8 : limping ? 5.5 : menacing ? 7.5 : cuffed ? 1.5 : moving ? 2.4 : 1.0);
    if (limping) lean += Math.sin(t) * 2.3;
    if (cuffed) lean -= dir * (Math.sin(t) * 0.8 + 1.2);
    const chest = { x: pelvisX + lean, y: pelvisY - 31 };
    const neck = { x: chest.x + dir * 1.2, y: chest.y - 9 };
    const head = {
      x: neck.x + dir * 1.8 + (limping ? dir * 1.2 : 0),
      y: neck.y - 13 + (limping ? 1.4 : 0),
    };
    pts[3] = { x: pelvisX, y: pelvisY };
    pts[2] = chest;
    pts[1] = neck;
    pts[0] = head;

    // legs
    const legFor = (isFront) => {
      const hip = { x: pelvisX + dir * (isFront ? 1.7 : -1.7), y: pelvisY + 1.5 };
      const ph = isFront ? t : t + Math.PI;
      const injured = limping && (this.injuredSide === 'F') === isFront;
      let stride = 0;
      let lift = 0;
      if (moving) {
        if (running) {
          stride = Math.sin(ph) * amp;
          lift = Math.max(0, Math.cos(ph)) * 11;
        } else if (limping) {
          stride = Math.sin(ph) * amp * (injured ? 0.22 : 1.0);
          lift = Math.max(0, Math.cos(ph)) * (injured ? 0.5 : 6.0);
        } else {
          stride = Math.sin(ph) * amp;
          lift = Math.max(0, Math.cos(ph)) * 7;
        }
      }
      const fx = x + dir * ((isFront ? 4.5 : -3.5) + stride);
      const footY = fy - 3.5 - lift;
      const knee = ik2(hip, { x: fx, y: footY }, 23.2, 24, dir);
      return { hip, knee, foot: { x: fx, y: footY } };
    };
    const backL = legFor(false);
    const frontL = legFor(true);
    pts[10] = backL.hip; pts[11] = backL.knee; pts[12] = backL.foot;
    pts[13] = frontL.hip; pts[14] = frontL.knee; pts[15] = frontL.foot;

    // arms
    const armFor = (isFront) => {
      const sh = { x: chest.x + dir * (isFront ? 3.2 : -3.2), y: chest.y + 2 };
      let a1;
      let bend;
      if (running && this.panicked) {
        // Arms flailing overhead while fleeing.
        a1 = 2.4 + (isFront ? 0.12 : -0.1) + Math.sin(t * 2.1 + (isFront ? 0 : Math.PI)) * 0.22;
        bend = 0.3;
      } else if (menacing) {
        // Grabby hands reaching forward.
        const wave = Math.sin(this.game.time * 9 + this.id + (isFront ? 0 : 1.3));
        a1 = 1.15 + (isFront ? 0.12 : -0.08) + wave * 0.16;
        bend = 0.56 + wave * 0.18;
      } else if (running) {
        a1 = -0.08 + Math.sin(t + (isFront ? Math.PI : 0)) * 0.95;
        bend = 1.1;
      } else if (limping) {
        // The arm on the injured side clutches the sore ribs while the other swings.
        if ((this.injuredSide === 'F') === isFront) {
          a1 = 0.34 + Math.sin(t) * 0.05;
          bend = 1.08;
        } else {
          a1 = -0.08 + Math.sin(t + Math.PI) * 0.22;
          bend = 0.28;
        }
      } else if (moving) {
        const sw = Math.sin(t + (isFront ? Math.PI : 0));
        a1 = 0.02 + sw * 0.5;
        bend = 0.24 + Math.max(0, sw) * 0.22 + Math.max(0, -sw) * 0.06;
      } else {
        a1 = (isFront ? 0.1 : -0.04) + Math.sin(this.game.time * 1.5 + this.id + (isFront ? 1 : 0)) * 0.05;
        bend = 0.15 + Math.sin(this.game.time * 1.2 + this.id * 2) * 0.03;
      }
      const el = { x: sh.x + dir * Math.sin(a1) * 20, y: sh.y + Math.cos(a1) * 20 };
      const a2 = a1 + bend;
      const ha = { x: el.x + dir * Math.sin(a2) * 19, y: el.y + Math.cos(a2) * 19 };
      return { sh, el, ha };
    };
    const armB = armFor(false);
    const armF = armFor(true);
    pts[4] = armB.sh; pts[5] = armB.el; pts[6] = armB.ha;
    pts[7] = armF.sh; pts[8] = armF.el; pts[9] = armF.ha;
    if (cuffed) {
      // Hands cuffed behind the back.
      const cuffArm = (isFront) => {
        const sh = { x: chest.x + dir * (isFront ? 2.8 : -2.8), y: chest.y + 2.6 };
        const el = { x: chest.x - dir * (isFront ? 12.2 : 15.4), y: chest.y + 12.4 + (isFront ? 1.6 : 0) };
        const ha = { x: pelvisX - dir * (isFront ? 10.4 : 14.2), y: pelvisY - 1.2 + (isFront ? 2.2 : 0) };
        return { sh, el, ha };
      };
      const cB = cuffArm(false);
      const cF = cuffArm(true);
      pts[4] = cB.sh; pts[5] = cB.el; pts[6] = cB.ha;
      pts[7] = cF.sh; pts[8] = cF.el; pts[9] = cF.ha;
    }
    return pts;
  }

  isDynamic() {
    return this.state === 'ragdoll' || this.state === 'down' || this.state === 'gettingUp';
  }

  // Cuffed suspects and ordinary responders shake off serious trauma, but
  // Dr. Wren is just as accident-prone as the neighbours she patches up.
  canBeCritical() {
    return (!this.isResponder || this.role === 'doctor') && !this.cuffed && !this.arrested;
  }

  isCriticalDown() {
    return !this.dead && this.critical && this.canBeCritical();
  }

  startBleedout(rehit = false) {
    if (this.dead || !this.critical) return;
    const severity = clamp(this.injury || 0.4, 0.25, 1);
    const dur = clamp(36 - severity * 14, 22, 36);
    if (rehit && this.bleedDur > 0) {
      this.bleedTimer = Math.max(4, Math.min(this.bleedTimer - 5, dur));
      this.bleedDur = Math.max(this.bleedDur, this.bleedTimer);
    } else if (this.bleedDur <= 0) {
      this.bleedDur = dur;
      this.bleedTimer = dur;
    } else {
      this.bleedTimer = Math.min(this.bleedTimer, dur);
      this.bleedDur = Math.max(this.bleedDur, this.bleedTimer);
    }
  }

  die(cause = 'injuries') {
    if (this.dead || this.removed) return false;
    this.dead = true;
    this.deathCause = cause;
    this.deadTimer = 0;
    this.critical = false;
    this.needsHelp = false;
    this.holdStill = false;
    this.bleedTimer = 0;
    this.bleedDur = 0;
    this.panicked = false;
    this.panicTimer = 0;
    this.getupDelay = 999;
    this.downTimer = 0;
    this.bubble = null;
    if (this.beingRobbedBy) {
      if (this.beingRobbedBy.victim === this) this.beingRobbedBy.victim = null;
      this.beingRobbedBy = null;
    }
    if (this.victim) {
      if (this.victim.beingRobbedBy === this) this.victim.beingRobbedBy = null;
      this.victim = null;
    }
    if (this.treating || this.claimedTarget) this.game.cancelHealerAction(this);
    if (this.claimedBy || this.beingTreatedBy) this.game.cancelClaimFor(this);
    if (this.grabbed) this.releaseDrag(0, 0);
    if (this.game.drag && this.game.drag.r === this) this.game.endDrag(false);
    if (this.state === 'gettingUp') {
      this.getupFrom = null;
      this.state = 'ragdoll';
    } else if (!this.isDynamic()) {
      this.activateRagdoll(rand(-30, 30), -80, { spin: rand(2, -2), depthY: this.depthY });
    }
    this.getupDelay = 999;
    this.game.onRagdollDied(this, cause);
    return true;
  }

  bodyCenter() {
    const p = this.pts;
    return {
      x: (p[0].x + p[2].x + p[3].x) / 3,
      y: (p[0].y + p[2].y + p[3].y) / 3,
    };
  }

  hitTest(wx, wy) {
    const p = this.pts;
    if (!p || p.length < 16) return false;
    if (wx < this.x - 105 || wx > this.x + 105) {
      // flying bodies may be far from this.x; still check bounds below
      if (this.isDynamic()) {
        const minX = Math.min(...p.map((q) => q.x));
        const maxX = Math.max(...p.map((q) => q.x));
        if (wx < minX - 24 || wx > maxX + 24) return false;
      } else return false;
    }
    // head
    if (dist(wx, wy, p[0].x, p[0].y) < 25) return true;
    // torso
    if (distToSegment(wx, wy, p[1].x, p[1].y, p[3].x, p[3].y) < 24) return true;
    // limbs & any particle
    for (let i = 4; i < 16; i++) {
      if (dist(wx, wy, p[i].x, p[i].y) < 17) return true;
    }
    return false;
  }

  nearestGrabIndex(wx, wy) {
    const p = this.pts;
    let best = 2;
    let bestD = Infinity;
    for (let i = 0; i < 16; i++) {
      const d = dist(wx, wy, p[i].x, p[i].y);
      // Prefer torso/head so we pick the body up cleanly.
      const weight = i === 0 || i === 2 || i === 3 ? 0.55 : i === 1 ? 0.7 : 1.08;
      if (d * weight < bestD) {
        bestD = d * weight;
        best = i;
      }
    }
    return best;
  }

  // -------------------------------------------------------------------------
  // SPEECH
  // -------------------------------------------------------------------------
  say(text, opts = {}) {
    const priority = opts.priority ?? 2;
    if (this.bubble && this.bubble.priority > priority && this.bubble.t < this.bubble.ttl - 0.2) return;
    const ttl = opts.ttl ?? clamp(1.6 + String(text).length * 0.042, 2.1, 4.4);
    this.bubble = { text: String(text), ttl, t: 0, priority };
  }

  // -------------------------------------------------------------------------
  // PHYSICS
  // -------------------------------------------------------------------------
  activateRagdoll(jx = 0, jy = 0, opts = {}) {
    const wasDyn = this.isDynamic() && this.pts && this.pts.length === 16;
    if (!wasDyn) this.pts = this.computePose(this.state);
    const points = this.pts.map((p) => ({ x: p.x, y: p.y, px: p.x, py: p.y }));
    if (opts.depthY != null && opts.depthY !== this.depthY) {
      const dy = opts.depthY - this.depthY;
      for (const p of points) {
        p.y += dy;
        p.py += dy;
      }
      this.depthY = opts.depthY;
    }
    let cx = 0;
    let cy = 0;
    for (const p of points) { cx += p.x; cy += p.y; }
    cx /= 16; cy /= 16;
    const spin = opts.spin || 0;
    const rnd = opts.rnd ?? 1;
    for (const p of points) {
      const rx = p.x - cx;
      const ry = p.y - cy;
      const vx = jx * (0.86 + Math.random() * 0.28) - ry * spin * 0.55;
      const vy = jy * (0.8 + Math.random() * 0.28 + (rnd - 1) * 0.1) + rx * spin * 0.38;
      p.px = p.x - vx * STEP;
      p.py = p.y - vy * STEP;
    }
    this.pts = points;
    this.state = 'ragdoll';
    this.ragdollTimer = 0;
    this.accum = 0;
    this.energy = 1;
    this.grabbed = false;
    this.grabIdx = -1;
    this.getupFrom = null;
    this.panicked = false;
    this.panicTimer = 0;
    if (this.beingRobbedBy) {
      if (this.beingRobbedBy.victim === this) this.beingRobbedBy.victim = null;
      this.beingRobbedBy = null;
    }
    this.bubble && (this.bubble = null);
  }

  beginDrag(idx, gx, gy) {
    if (this.isDynamic() && this.grabbed) return;
    if (!this.isDynamic()) {
      this.pts = this.computePose(this.state);
      // copy pose into dynamic particles without any launch velocity
      this.activateRagdoll(0, 0, { depthY: this.depthY });
    } else if (this.state === 'gettingUp') {
      // cancel the getup blend and resume ragdoll physics
      this.state = 'ragdoll';
      this.getupFrom = null;
      this.accum = 0;
    }
    this.state = 'ragdoll';
    this.ragdollTimer = 0;
    this.grabbed = true;
    this.grabIdx = clamp(idx, 0, 15);
    this.grab = { x: gx, y: gy };
    this.downTimer = 0;
    this.getupDelay = 999;
  }

  dragTo(gx, gy, depthY) {
    if (!this.grabbed) return;
    if (depthY !== this.depthY) this.depthY = depthY;
    this.grab.x = clamp(gx, 34, WORLD.W - 34);
    this.grab.y = clamp(gy, 130, this.depthY + 4);
  }

  releaseDrag(vx, vy) {
    if (!this.grabbed) return;
    this.grabbed = false;
    const cx = this.pts[this.grabIdx].x;
    const cy = this.pts[this.grabIdx].y;
    const svx = clamp(vx, -1500, 1500);
    const svy = clamp(vy, -1250, 950);
    for (const p of this.pts) {
      const rx = (p.x - cx) * 0.85;
      const ry = (p.y - cy) * 0.85;
      p.px = p.x - (svx * 0.82 + rx) * STEP;
      p.py = p.y - (svy * 0.68 + ry) * STEP;
    }
    this.ragdollTimer = 0.1;
    this.accum = 0;
    this.grabIdx = -1;
  }

  solveConstraints(stiffnessScale = 1) {
    const p = this.pts;
    for (let k = 0; k < CONSTRAINTS.length; k++) {
      const c = CONSTRAINTS[k];
      const a = p[c[0]];
      const b = p[c[1]];
      let dx = b.x - a.x;
      let dy = b.y - a.y;
      const d = Math.hypot(dx, dy) || 0.0001;
      const diff = ((d - c[2]) / d) * 0.5 * c[3] * stiffnessScale;
      dx *= diff;
      dy *= diff;
      a.x += dx; a.y += dy;
      b.x -= dx; b.y -= dy;
    }
  }

  clampToWorld(friction = true) {
    const p = this.pts;
    for (let i = 0; i < 16; i++) {
      const q = p[i];
      if (q.y > this.depthY) {
        const vx = q.x - q.px;
        q.y = this.depthY;
        q.py = q.y;
        if (friction) q.px = q.x - vx * 0.74;
      }
      if (q.x < 26) {
        q.x = 26;
        q.px = q.x - (q.x - q.px) * (friction ? -0.35 : 0.2);
      } else if (q.x > WORLD.W - 26) {
        q.x = WORLD.W - 26;
        q.px = q.x - (q.x - q.px) * (friction ? -0.35 : 0.2);
      }
      if (q.y < 90) {
        q.y = 90;
        if (friction) q.py = q.y - (q.y - q.py) * 0.4;
      }
    }
  }

  substep(s) {
    const p = this.pts;
    const g = GRAV * s * s;
    for (let i = 0; i < 16; i++) {
      const q = p[i];
      const vx = (q.x - q.px) * 0.995;
      const vy = (q.y - q.py) * 0.995;
      q.px = q.x;
      q.py = q.y;
      q.x += vx;
      q.y += vy + g;
    }
    if (this.grabbed && this.grabIdx >= 0) {
      const q = p[this.grabIdx];
      q.x += (this.grab.x - q.x) * 0.42;
      q.y += (this.grab.y - q.y) * 0.42;
    }
    for (let k = 0; k < 5; k++) this.solveConstraints(1);
    this.clampToWorld(true);
    if (this.grabbed && this.grabIdx >= 0) {
      const q = p[this.grabIdx];
      q.x += (this.grab.x - q.x) * 0.5;
      q.y += (this.grab.y - q.y) * 0.5;
      for (let k = 0; k < 2; k++) this.solveConstraints(1);
      this.clampToWorld(false);
    }
    let e = 0;
    for (let i = 0; i < 16; i++) {
      const q = p[i];
      const vx = q.x - q.px;
      const vy = q.y - q.py;
      e += vx * vx + vy * vy;
    }
    this.energy = e;
  }

  physicsStep(dt) {
    this.accum = Math.min(this.accum + dt, 0.1);
    let n = 0;
    while (this.accum >= STEP && n < 4) {
      this.substep(STEP);
      this.accum -= STEP;
      n++;
    }
  }

  enterDown() {
    this.state = 'down';
    this.downTimer = 0;
    this.ragdollTimer = 0;
    if (this.dead) {
      this.needsHelp = false;
      this.getupDelay = 999;
    } else if (this.isCriticalDown()) {
      this.needsHelp = true;
      this.getupDelay = 999;
    } else {
      this.getupDelay = this.isResponder ? rand(1.25, 0.85) : rand(2.5, 1.45);
    }
    if (!this.bubble && !this.dead && !this.isResponder && chance(0.6)) {
      this.say(pick(DOWN_LINES), { priority: 1, ttl: 2.3 });
    }
  }

  startGetUp() {
    if (this.dead || this.isCriticalDown()) return;
    // Stand up where most of the body came to rest.
    let cx = 0;
    for (const p of this.pts) cx += p.x;
    this.x = clamp(cx / 16, 46, WORLD.W - 46);
    this.getupFrom = this.pts.map((p) => ({ x: p.x, y: p.y }));
    this.getupT = 0;
    this.getupDur = this.isResponder ? 0.62 : 0.86;
    this.state = 'gettingUp';
    this.needsHelp = false;
    this.grabbed = false;
    this.downTimer = 0;
  }

  finishGetUp() {
    this.getupFrom = null;
    const hurt = this.injury > 0.12 || this.limpTimer > 0;
    if (hurt) {
      this.state = 'limp';
      this.injuredSide = this.injuredSide || 'F';
      this.limpTimer = Math.max(this.limpTimer, this.bandaged ? 7 : 17);
    } else {
      this.state = this.isResponder ? 'idle' : 'walk';
    }
    this.phase = 0;
    this.walkTimer = rand(7, 3);
    if (this.isResponder) {
      this.aiState = 'wait';
    } else if (this.bubble == null) {
      if (this.bandaged) this.say('Good as new! Mostly.', { priority: 1, ttl: 2.2 });
      else if (hurt) this.say(pick(LIMP_LINES), { priority: 1, ttl: 2.2 });
    }
    this.pts = this.computePose(this.state);
  }

  // -------------------------------------------------------------------------
  // INJURIES & TREATMENT
  // -------------------------------------------------------------------------
  hitByCar(car, opts = {}) {
    if (this.removed || this.dead || this.hitCooldown > 0) return false;
    const power = Math.abs(opts.power ?? car?.speed ?? 220);
    const dir = opts.dir ?? car?.dir ?? 1;
    const wasCritical = this.critical;
    this.hitCooldown = 1.0;
    this.eventWalker = false;
    this.bandaged = false;
    this.bandagePart = null;
    this.safeBonus = false;
    this.holdStill = false;
    this.cross = null;
    this.bubble = null;
    this.panicked = false;
    this.panicTimer = 0;
    const critical = this.canBeCritical()
      ? !!(opts.critical ?? (power > 235 || wasCritical || chance(0.32)))
      : false;
    this.critical = critical;
    this.needsHelp = critical;
    this.injury = clamp(this.injury + power / 430 + 0.18, 0.25, 1);
    if (this.isResponder && this.role !== 'doctor') this.injury = Math.min(this.injury, 0.48);
    if (critical) this.startBleedout(wasCritical);
    else { this.bleedTimer = 0; this.bleedDur = 0; }

    const jx = dir * (85 + power * 0.76) + rand(70, -55);
    const jy = -(opts.jump ?? clamp(150 + power * 0.62, 190, 480));
    this.activateRagdoll(jx, jy, {
      spin: dir * (opts.spin ?? rand(11, 5)),
      depthY: WORLD.NEAR_FLOOR,
    });
    this.say(pick(HIT_LINES), { priority: 4, ttl: 2.1 });
    this.game.onPatientHit(this, { cause: opts.cause || 'car', car });
    return true;
  }

  paintHit(color, dir = 1, opts = {}) {
    if (this.removed || this.dead || this.hitCooldown > 0) return false;
    const wasCritical = this.critical;
    this.hitCooldown = 0.85;
    this.eventWalker = false;
    this.bandaged = false;
    this.bandagePart = null;
    this.safeBonus = false;
    this.holdStill = false;
    this.cross = null;
    this.bubble = null;
    this.panicked = false;
    this.panicTimer = 0;
    const critical = this.canBeCritical()
      ? !!(opts.critical ?? (chance(0.24) || wasCritical))
      : false;
    this.critical = critical;
    this.needsHelp = critical;
    this.injury = clamp(this.injury + 0.34, 0.25, 0.95);
    if (this.isResponder && this.role !== 'doctor') this.injury = Math.min(this.injury, 0.45);
    if (critical) this.startBleedout(wasCritical);
    else { this.bleedTimer = 0; this.bleedDur = 0; }
    // paint splats stick to body parts
    for (const idx of [0, 2, 3, 14]) {
      if (chance(0.72)) this.splats.push({ idx, color, r: idx === 0 ? 7 : rand(11, 7), ox: rand(8, -8), oy: rand(6, -6) });
    }
    if (this.splats.length > 10) this.splats.splice(0, this.splats.length - 10);
    const jx = dir * (opts.power ?? rand(200, 130)) + rand(60, -40);
    const jy = -rand(340, 260);
    this.activateRagdoll(jx, jy, { spin: dir * rand(9, 4), depthY: WORLD.NEAR_FLOOR });
    this.game.onPatientHit(this, { cause: 'paint', color });
    return true;
  }

  receiveTreatment(healer) {
    if (this.removed || this.cuffed || this.dead) return;
    this.bandaged = true;
    this.critical = false;
    this.needsHelp = false;
    this.bleedTimer = 0;
    this.bleedDur = 0;
    this.holdStill = false;
    this.panicked = false;
    this.panicTimer = 0;
    if (!this.bandagePart) this.bandagePart = pick(['head', 'arm', 'leg']);
    this.bandageTimer = 48;
    this.injury = clamp(Math.max(this.injury, 0.28), 0.28, 0.6);
    this.limpTimer = Math.max(this.limpTimer, 7.5);
    this.critical = false;
    this.rescueGrace = this.game.time + 5.5;
    if (!this.isResponder && this.depthY > 700 && !this.cross) {
      // After getting patched up in the road, head back to the sidewalk.
      this.cross = {
        x: this.x,
        y: this.depthY,
        phase: 'up',
        wait: 0,
        speed: 62,
        baseY: 646 + (this.id % 6),
      };
    }
    if (this.state === 'down') {
      this.getupDelay = 0.45;
      this.downTimer = 0.2;
    } else if (['walk', 'idle', 'limp', 'run'].includes(this.state)) {
      this.state = 'limp';
    }
  }

  // Called by the game when a car taps an ambient walker, etc.
  recover() {
    if (this.dead) return;
    this.injury = 0;
    this.critical = false;
    this.needsHelp = false;
    this.bleedTimer = 0;
    this.bleedDur = 0;
    this.limpTimer = 0;
    if (this.state === 'limp') this.state = this.isResponder ? 'idle' : 'walk';
  }

  // -------------------------------------------------------------------------
  // MOVEMENT HELPERS (used by AI)
  // -------------------------------------------------------------------------
  moveToward(tx, ty, speed, dt) {
    const dx = tx - this.x;
    const step = speed * dt;
    let moving = false;
    if (Math.abs(dx) > 2) {
      this.dir = dx > 0 ? 1 : -1;
      this.x += this.dir * Math.min(Math.abs(dx), step);
      moving = true;
    }
    const dy = ty - this.depthY;
    if (Math.abs(dy) > 1) {
      this.depthY += clamp(dy, -speed * 1.35 * dt, speed * 1.35 * dt);
      moving = true;
    }
    this.phase += dt * (speed / 9.2);
    this.state = 'run';
    if (moving && Math.abs(dx) <= 2 && Math.abs(dy) > 1) {
      // sidestepping down/up the curb: keep feet oriented sensibly
      this.phase += dt * 3;
    }
    this.pts = this.computePose('run');
  }

  // -------------------------------------------------------------------------
  // CROSSWALK ROUTE
  // -------------------------------------------------------------------------
  updateCross(dt) {
    const c = this.cross;
    if (!c) return;
    const hurt = this.injury > 0.12 || this.limpTimer > 0 || this.state === 'limp';
    const movingState = hurt ? 'limp' : 'walk';
    const sp = c.speed ?? 94;
    const stepWalk = dt * (hurt ? 4.8 : 6.1);

    if (c.phase === 'approach') {
      const dx = c.x - this.x;
      if (Math.abs(dx) > 4) {
        this.dir = dx > 0 ? 1 : -1;
        this.x += this.dir * Math.min(Math.abs(dx), this.baseSpeed * 1.35 * dt);
        this.state = movingState;
        this.phase += stepWalk;
      } else {
        c.phase = 'pause';
        c.wait = rand(1.2, 0.35);
        this.state = hurt ? 'limp' : 'idle';
      }
    } else if (c.phase === 'pause') {
      this.state = hurt ? 'limp' : 'idle';
      c.wait -= dt;
      if (c.wait <= 0) {
        c.phase = 'down';
        if (!this.bubble && chance(0.35)) this.say('Crossing!', { priority: 1, ttl: 1.6 });
      }
    } else if (c.phase === 'down') {
      this.x += (c.x - this.x) * Math.min(1, dt * 12);
      this.depthY = Math.min(c.y, this.depthY + sp * dt);
      this.state = movingState;
      this.phase += stepWalk * 1.05;
      if (this.depthY >= c.y - 0.4) {
        this.depthY = c.y;
        c.phase = 'linger';
        c.wait = rand(1.3, 0.5);
      }
    } else if (c.phase === 'linger') {
      this.state = hurt ? 'limp' : 'idle';
      c.wait -= dt;
      if (c.wait <= 0) c.phase = 'up';
    } else if (c.phase === 'up') {
      this.x += (c.x - this.x) * Math.min(1, dt * 12);
      this.depthY = Math.max(c.baseY, this.depthY - sp * 1.05 * dt);
      this.state = movingState;
      this.phase += stepWalk * 1.05;
      if (this.depthY <= c.baseY + 0.4) {
        this.depthY = c.baseY;
        this.cross = null;
        this.state = movingState;
        this.dir = chance(0.5) ? 1 : -1;
        this.homeMin = clamp(this.x - 220, 46, WORLD.W - 46);
        this.homeMax = clamp(this.x + 220, 46, WORLD.W - 46);
        this.walkTimer = rand(6, 2.5);
      }
    } else {
      this.cross = null;
    }
  }

  // -------------------------------------------------------------------------
  // UPDATE
  // -------------------------------------------------------------------------
  update(dt, time) {
    if (this.removed) return;
    if (this.hitCooldown > 0) this.hitCooldown = Math.max(0, this.hitCooldown - dt);
    if (this.robCooldown > 0) this.robCooldown = Math.max(0, this.robCooldown - dt);
    if (this.bubble) {
      this.bubble.t += dt;
      if (this.bubble.t >= this.bubble.ttl) this.bubble = null;
    }

    // The dead stay down; their bodies still settle under physics.
    if (this.dead) {
      this.deadTimer += dt;
      if (this.state === 'ragdoll' || this.state === 'down') {
        this.physicsStep(dt);
        if (this.state === 'ragdoll') {
          this.ragdollTimer += dt;
          if (!this.grabbed && (this.ragdollTimer > 2.35 || (this.ragdollTimer > 0.42 && this.energy < 0.015))) {
            this.enterDown();
          }
        } else if (!this.grabbed) {
          this.downTimer += dt;
        }
      }
      return;
    }

    // Critical injuries bleed out unless a healer stabilises them in time.
    if (this.critical && !this.bandaged) {
      if (this.bleedDur <= 0) this.startBleedout();
      if (!this.holdStill) {
        this.bleedTimer = Math.max(0, this.bleedTimer - dt);
        if (this.bleedTimer <= 0) {
          this.die('injuries');
          return;
        }
      }
    }

    // Physics states
    if (this.state === 'ragdoll' || this.state === 'down') {
      this.physicsStep(dt);
      if (this.state === 'ragdoll') {
        this.ragdollTimer += dt;
        if (!this.grabbed && (this.ragdollTimer > 2.35 || (this.ragdollTimer > 0.42 && this.energy < 0.015))) {
          this.enterDown();
        }
      } else if (this.state === 'down') {
        this.downTimer += dt;
        if (!this.grabbed && !this.needsHelp && !this.isCriticalDown() && this.downTimer >= this.getupDelay) {
          this.startGetUp();
        }
      }
      return;
    }

    if (this.state === 'gettingUp') {
      this.getupT += dt / this.getupDur;
      const e = smoothstep(clamp(this.getupT, 0, 1));
      const target = this.computePose(this.injury > 0.12 || this.limpTimer > 0 ? 'limp' : 'idle');
      const arc = Math.sin(Math.PI * clamp(this.getupT, 0, 1));
      const out = new Array(16);
      for (let i = 0; i < 16; i++) {
        const a = this.getupFrom ? this.getupFrom[i] : target[i];
        const lift = i <= 2 ? 12 * arc : i <= 9 ? 5 * arc : 0;
        out[i] = { x: lerp(a.x, target[i].x, e), y: lerp(a.y, target[i].y, e) - lift };
      }
      this.pts = out;
      if (this.getupT >= 1) this.finishGetUp();
      return;
    }

    // Injury timers while on foot
    if (this.limpTimer > 0) {
      this.limpTimer = Math.max(0, this.limpTimer - dt);
      if (this.limpTimer === 0 && !this.holdStill) {
        this.injury = 0;
        if (this.state === 'limp') {
          this.state = 'walk';
          if (!this.isResponder && !this.special && chance(0.5)) {
            this.say(pick(RECOVERED_LINES), { priority: 1, ttl: 2.2 });
          }
        }
      }
    }
    if (this.bandageTimer > 0) {
      this.bandageTimer -= dt;
      if (this.bandageTimer <= 0) {
        this.bandaged = false;
        this.bandagePart = null;
      }
    }

    // Being treated: stand (or lie) still and let the healer work
    if (this.holdStill) {
      this.pts = this.computePose(this.state === 'down' ? 'idle' : 'idle');
      return;
    }

    // Terrorised pedestrians scatter with their arms in the air.
    if (this.panicTimer > 0 && !this.isResponder && !this.isSuspect) {
      this.panicTimer = Math.max(0, this.panicTimer - dt);
      if (this.panicTimer > 0) {
        this.panicked = true;
        this.cross = null;
        let pdir = this.panicFromX != null ? (this.x >= this.panicFromX ? 1 : -1) : (this.dir || 1);
        if (this.x < 74) pdir = 1;
        else if (this.x > WORLD.W - 74) pdir = -1;
        this.dir = pdir;
        this.state = 'run';
        this.x = clamp(this.x + pdir * 104 * dt, 40, WORLD.W - 40);
        this.depthY += clamp(646 - this.depthY, -90 * dt, 90 * dt);
        this.phase += dt * 13.5;
        this.pts = this.computePose('run');
        return;
      }
      this.panicked = false;
      if (this.state === 'run') this.state = this.injury > 0.15 ? 'limp' : 'walk';
      // Keep their stroll range around wherever they fled to, so they don't teleport home.
      this.homeMin = clamp(Math.min(this.homeMin, this.x - 150), 46, WORLD.W - 46);
      this.homeMax = clamp(Math.max(this.homeMax, this.x + 150), 46, WORLD.W - 46);
    }

    // Responder and suspect AI takes over their own movement and poses.
    if (this.isResponder || this.isSuspect) {
      const mode = this.state;
      if (mode === 'treat' || mode === 'run' || mode === 'walk' || mode === 'limp' || mode === 'menace' || mode === 'cuffed') {
        this.pts = this.computePose(mode);
      } else {
        this.pts = this.computePose('idle');
      }
      return;
    }

    // Scripted or ambient crosswalk route takes priority over sidewalk strolling.
    if (this.cross) {
      this.updateCross(dt);
      this.pts = this.computePose(this.state);
      return;
    }

    // Citizens, drivers and delivery folks
    if (this.state === 'walk' || this.state === 'limp' || this.state === 'run') {
      const limping = this.state === 'limp';
      const sp = limping ? Math.min(this.baseSpeed * 0.62, 22) : this.state === 'run' ? this.baseSpeed : this.baseSpeed;
      this.x += this.dir * sp * dt;
      this.phase += dt * (this.state === 'run' ? 12.5 : limping ? 4.3 : 5.6 * (this.baseSpeed / 32));
      if (!this.special) {
        if (this.x >= this.homeMax) { this.x = this.homeMax; this.dir = -1; }
        else if (this.x <= this.homeMin) { this.x = this.homeMin; this.dir = 1; }
        // Ambling people stop to look in windows and chat.
        if (this.state !== 'run') {
          this.walkTimer -= dt;
          if (this.walkTimer <= 0) {
            this.walkTimer = rand(8, 3.5);
            if (chance(0.42)) {
              this.state = 'idle';
              this.idleTimer = rand(3.8, 1.5);
              if (chance(0.5) && !this.bubble) {
                this.say(pick(IDLE_LINES), { priority: 1, ttl: 2.4 });
              }
            }
          }
        }
      }
      if (this.x > WORLD.W - 40) { this.x = WORLD.W - 40; this.dir = -1; }
      if (this.x < 40) { this.x = 40; this.dir = 1; }
    } else if (this.state === 'idle') {
      this.idleTimer -= dt;
      if (this.idleTimer <= 0) {
        this.state = this.injury > 0.15 ? 'limp' : 'walk';
        this.dir = chance(0.5) ? 1 : -1;
      }
    }

    // Ambient chatter (only while upright and not in a special scripted role)
    if (!this.special && time > this.nextChat && !this.bubble && (this.state === 'walk' || this.state === 'idle' || this.state === 'limp')) {
      this.nextChat = time + rand(17, 8);
      let line;
      if (this.role === 'doctor') line = pick(DOCTOR_IDLE_LINES);
      else if (this.state === 'limp') line = pick(LIMP_LINES);
      else if (this.state === 'idle') line = pick(IDLE_LINES);
      else line = pick(AMBIENT_LINES);
      this.game.ambientSay(this, line, 1);
    }

    this.pts = this.computePose(this.state);
  }

  draw(ctx, now, camX, viewW) {
    drawRagdoll(ctx, this, now);
  }

  drawBubble(ctx, camX, viewW) {
    drawRagdollBubble(ctx, this, camX, viewW);
  }
}

function distToSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const len2 = dx * dx + dy * dy || 1;
  let t = ((px - ax) * dx + (py - ay) * dy) / len2;
  t = clamp(t, 0, 1);
  return Math.hypot(px - (ax + dx * t), py - (ay + dy * t));
}
