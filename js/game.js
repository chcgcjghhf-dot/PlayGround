// Ragdoll City — central game loop, incident director, medics, input and UI.
import {
  WORLD, SHIFT_LENGTH, TARGET_RESCUES, CROSSWALKS, DOCTOR_HOME, FONT, INK, PAPER,
  CURATED_LOOKS, ROLE_LOOKS, BYSTANDER_LINES, DOCTOR_LINES, DOCTOR_IDLE_LINES,
  MEDIC_LINES, MEDIC_ARRIVE_LINES, DRIVER_CRASH_LINES, DRIVEBY_LINES, PAINT_COLORS,
  SKIN_TONES, HAIR_COLORS, TOPS, BOTTOMS, SHOES,
  POLICE_PATROL_LINES, POLICE_CHASE_LINES, POLICE_ARREST_LINES, CRIMINAL_LINES,
  CRIMINAL_CRIME_LINES, CRIMINAL_CAUGHT_LINES, CITIZEN_ROBBED_LINES,
  CITIZEN_BUSTED_LINES, CITIZEN_PANIC_LINES,
} from './constants.js';
import {
  clamp, lerp, rand, randInt, pick, chance, sign, dist, smoothstep, easeOutBack,
  shuffled, colorWithAlpha, shade, formatTime,
} from './utils.js';
import { Ragdoll } from './ragdoll.js';
import { Car, Ambulance, drawCar, drawAmbulance, CAR_COLORS, CAR_NAMES } from './vehicles.js';
import { buildCityBackground } from './city.js';

const GRAVITY = 1700;
const MIN_VIEW_W = 1550;

function nowSec() {
  return performance.now() / 1000;
}

export class Game {
  constructor(canvas, sfx) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.sfx = sfx;

    this.state = 'menu';
    this.time = 0;
    this.realTime = 0;
    this.idCounter = 0;
    this.lastTs = 0;
    this.raf = 0;

    this.bg = null;
    this.dpr = 1;
    this.cssW = 1;
    this.cssH = 1;
    this.viewScale = 1;
    this.viewW = 1440;
    this.viewH = 900;
    this.camX = 760;
    this.camY = 0;

    this.ragdolls = [];
    this.cars = [];
    this.particles = [];
    this.floaters = [];
    this.amb = new Ambulance();
    this.doctor = null;
    this.doctorRespawnTimer = 0;
    this.doctorRespawnDelay = 5;
    this.deaths = 0;

    this.rescues = 0;
    this.assists = 0;
    this.score = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.best = this.loadBest();

    this.eventTimer = 0;
    this.firstEventDone = false;
    this.eventCount = 0;
    this.lastEventType = null;
    this.crossTimer = 3;
    this.spawnNear = 0;
    this.spawnFar = 0;
    this.hornCd = 0;
    this.sirenTimer = 0;
    this.sirenHigh = false;
    this.shake = 0;
    this.paused = false;

    // Police / crime wave state.
    this.arrests = 0;
    this.crimeTimer = 7.5;
    this.crimeCount = 0;
    this.backupCd = 0;
    this.chaseBlipCd = 0;
    this.toastAt = -99;
    this.variantUses = { police: {}, criminal: {} };

    this.pointer = { x: 0, y: 0, wx: 0, wy: 0, down: false, id: null, mode: null };
    this.drag = null;
    this.pan = null;
    this.hovered = null;
    this.keys = new Set();
    this.camHold = 0;
    this.camHoldDir = 0;

    this.tickerTimeout = 0;
    this.uiCache = {};
    this.prevUi = {};

    this.ui = {};
    const ids = [
      'timer', 'timerFill', 'rescuePips', 'rescueCount', 'arrestCount', 'score', 'ticker',
      'muteBtn', 'pauseBtn', 'doctorBtn', 'doctorSub', 'doctorCd', 'ambulanceBtn',
      'ambulanceSub', 'ambulanceCd', 'minimap', 'minimapCanvas', 'camLeft', 'camRight',
      'startOverlay', 'pauseOverlay', 'endOverlay', 'startBtn', 'resumeBtn',
      'restartBtn', 'playAgainBtn', 'bestStart', 'endKicker', 'endTitle', 'endMsg',
      'endRescues', 'endArrests', 'endScore', 'endBest', 'endRating', 'best',
    ];
    for (const id of ids) this.ui[id] = document.getElementById(id);

    this.bindEvents();
  }

  // -------------------------------------------------------------------------
  // BOOT / LIFECYCLE
  // -------------------------------------------------------------------------
  boot() {
    this.bg = buildCityBackground(2);
    this.resize();
    this.buildMinimapBase();
    this.buildWorld();
    this.updateHud(true);
    if (this.ui.bestStart) {
      this.ui.bestStart.textContent = this.best > 0 ? `${this.best} pts` : '—';
    }
    this.render();
    this.lastTs = performance.now();
    const loop = (ts) => {
      this.raf = requestAnimationFrame(loop);
      const dt = Math.min(0.035, Math.max(0, (ts - this.lastTs) / 1000));
      this.lastTs = ts;
      this.frame(dt, ts / 1000);
    };
    this.raf = requestAnimationFrame(loop);
  }

  frame(dt, real) {
    if (this.state === 'playing') {
      this.update(dt, real);
    } else if (this.state === 'menu') {
      // Gentle living background while the menu is open.
      this.realTime = real;
      this.updateIdleAmbient(dt);
    } else {
      this.realTime = real;
    }
    this.render();
  }

  updateIdleAmbient(dt) {
    // Let ambient citizens and traffic drift slowly in menu preview.
    this.time += dt;
    const fakeDt = dt;
    for (const r of this.ragdolls) r.update(fakeDt, this.time);
    for (const c of this.cars) {
      c.age += fakeDt;
      if (!c.wrecked) {
        c.x += c.dir * c.speed * dt;
        c.wheelAngle += (c.dir * c.speed * dt) / 16.5;
      }
    }
    this.camX = clamp(this.camX + dt * 2.2, 0, Math.max(0, WORLD.W - this.viewW));
  }

  startShift() {
    this.sfx.unlock();
    this.sfx.click();
    this.clearOverlays();
    this.resetWorld();
    this.state = 'playing';
    this.ui.startOverlay.classList.add('hidden');
    this.lastTs = performance.now();
    this.startFirstIncident();
    this.showToast('Maple Street · 100 seconds', 'info', 'SHIFT START');
    this.updateHud(true);
  }

  resetWorld() {
    this.time = 0;
    this.rescues = 0;
    this.assists = 0;
    this.score = 0;
    this.deaths = 0;
    this.doctorRespawnTimer = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.eventTimer = 0;
    this.eventDone = false;
    this.firstEventDone = false;
    this.eventCount = 0;
    this.lastEventType = null;
    this.crossTimer = rand(5.5, 3.2);
    this.spawnNear = rand(2.4, 1.2);
    this.spawnFar = rand(3.2, 1.6);
    this.hornCd = 0;
    this.sirenTimer = 0;
    this.shake = 0;
    this.arrests = 0;
    this.crimeTimer = rand(8.5, 6.5);
    this.crimeCount = 0;
    this.backupCd = 0;
    this.chaseBlipCd = 0;
    this.toastAt = -99;
    this.variantUses = { police: {}, criminal: {} };
    this.drag = null;
    this.pan = null;
    this.hovered = null;
    this.particles = [];
    this.floaters = [];
    this.cars = [];
    this.ragdolls = [];
    this.idCounter = 0;
    this.camX = clamp(760, 0, Math.max(0, WORLD.W - this.viewW));
    this.amb = new Ambulance();
    this.ui.ticker.classList.remove('show');
    this.prevUi = {};
    this.buildWorld();
    this.updateHud(true);
  }

  spawnDoctor(opts = {}) {
    const doctor = new Ragdoll(this, {
      role: 'doctor', x: opts.x ?? 1368, depthY: opts.depthY ?? 647, dir: 1, special: true, speed: 30,
    });
    doctor.aiState = 'home';
    doctor.dispatched = false;
    doctor.treating = null;
    doctor.treatProgress = 0;
    doctor.treatDur = 2.15;
    doctor.cd = 0;
    doctor.cdMax = 4;
    doctor.forcedTarget = null;
    doctor.homeX = 1335;
    doctor.wanderX = 1368;
    doctor.wanderTimer = 4;
    doctor.nextChat = this.time + 6;
    this.doctor = doctor;
    this.ragdolls.push(doctor);
    return doctor;
  }

  respawnDoctor() {
    const old = this.doctor;
    if (old) {
      old.removed = true;
      if (this.hovered === old) this.clearHover();
      if (this.drag && this.drag.r === old) this.endDrag(false);
    }
    this.ragdolls = this.ragdolls.filter((r) => !r.removed);
    this.doctorRespawnTimer = 0;
    const doc = this.spawnDoctor();
    doc.say(pick(['Dr. Wren, reporting back for duty!', 'Did somebody call for a doctor?', "I'm back — who needs patching?"]), { priority: 4, ttl: 2.4 });
    this.showToast('Dr. Wren is back on duty!', 'info', 'DOCTOR BACK');
    this.sfx.pop();
    this.updateHud(true);
    return doc;
  }

  buildWorld() {
    this.idCounter = 0;

    // Dr. Wren outside the clinic.
    this.spawnDoctor();

    // Ambient neighbours with distinct curated looks.
    const looks = shuffled(CURATED_LOOKS);
    const spots = [250, 505, 875, 1110, 1310, 1570, 1755, 1985, 2260, 2555, 2835];
    spots.forEach((sx, i) => {
      const look = looks[i % looks.length];
      const r = new Ragdoll(this, {
        role: 'citizen', x: sx + rand(28, -28), depthY: rand(656, 634),
        dir: chance(0.5) ? 1 : -1, look, speed: rand(40, 27),
      });
      r.homeMin = clamp(r.x - rand(210, 100), 46, WORLD.W - 46);
      r.homeMax = clamp(r.x + rand(210, 100), 46, WORLD.W - 46);
      r.nextChat = rand(16, 2);
      this.ragdolls.push(r);
    });

    // Dashing Dan the delivery guy around the café.
    const dan = new Ragdoll(this, {
      role: 'delivery', x: 2160, depthY: 649, dir: -1, speed: 36,
      homeMin: 1870, homeMax: 2465, look: { ...ROLE_LOOKS.delivery },
    });
    dan.nextChat = rand(18, 6);
    this.ragdolls.push(dan);

    // Maple Street's finest and the neighbourhood's shadier characters.
    this.spawnInitialLawAndOrder();

    // Initial traffic.
    const nearSpeed = [96, 104, 90];
    const farSpeed = [84, 94, 80];
    const n1 = this.spawnCar({
      lane: 'near', dir: 1, x: 1995, type: 'taxi', baseSpeed: nearSpeed[0], speed: nearSpeed[0], role: 'ambient',
    });
    n1.impatient = true;
    this.spawnCar({ lane: 'near', dir: 1, x: 150, type: 'hatch', baseSpeed: nearSpeed[1], speed: nearSpeed[1], role: 'ambient', color: '#2b9792' });
    this.spawnCar({ lane: 'far', dir: -1, x: 1730, type: 'van', baseSpeed: farSpeed[0], speed: farSpeed[0], role: 'ambient', color: '#5e9160' });
    this.spawnCar({ lane: 'far', dir: -1, x: 980, type: 'sedan', baseSpeed: farSpeed[1], speed: farSpeed[1], role: 'ambient', color: '#e85d47' });
    this.spawnCar({ lane: 'far', dir: -1, x: 2860, type: 'hatch', baseSpeed: farSpeed[2], speed: farSpeed[2], role: 'ambient', color: '#50659c' });
  }

  clearOverlays() {
    this.ui.pauseOverlay.classList.add('hidden');
    this.ui.endOverlay.classList.add('hidden');
  }

  togglePause(force) {
    if (this.state !== 'playing' && this.state !== 'paused') return;
    const nextPause = typeof force === 'boolean' ? force : this.state === 'playing';
    if (nextPause && this.state === 'playing') {
      this.state = 'paused';
      this.ui.pauseOverlay.classList.remove('hidden');
      this.sfx.click();
    } else if (!nextPause && this.state === 'paused') {
      this.state = 'playing';
      this.ui.pauseOverlay.classList.add('hidden');
      this.lastTs = performance.now();
      this.sfx.click();
    }
  }

  endShift() {
    this.state = 'ended';
    const win = this.rescues >= TARGET_RESCUES;
    const newBest = this.score > this.best;
    if (newBest) {
      this.best = this.score;
      this.saveBest();
    }
    let rating = 'OFF-DUTY INTERN';
    if (this.rescues >= 10) rating = 'LEGENDARY LIFEGUARD';
    else if (this.rescues >= 7) rating = 'MAPLE STREET HERO';
    else if (this.rescues >= TARGET_RESCUES) rating = 'NEIGHBORHOOD HERO';
    else if (this.rescues >= 3) rating = 'NEIGHBORHOOD HELPER';
    this.ui.endKicker.textContent = win ? 'SHIFT COMPLETE' : 'SHIFT OVER';
    this.ui.endTitle.textContent = win ? (this.rescues >= 8 ? 'Maple Street Legend!' : 'Maple Street Hero!') : 'So Close!';
    const arrestNote = this.arrests > 0
      ? ` Maple Street PD also made ${this.arrests} arrest${this.arrests === 1 ? '' : 's'}.`
      : ' Maple Street PD is still hunting for suspects.';
    this.ui.endMsg.textContent = (win
      ? `You rescued ${this.rescues} critical ragdolls. The bandage budget is maxed out.`
      : `You rescued ${this.rescues} of ${TARGET_RESCUES} critical ragdolls. Maple Street needs a hero!`) + arrestNote;
    this.ui.endRescues.textContent = `${this.rescues}/${TARGET_RESCUES}`;
    if (this.ui.endArrests) this.ui.endArrests.textContent = String(this.arrests);
    this.ui.endScore.textContent = this.score;
    this.ui.endBest.textContent = this.best;
    this.ui.endRating.textContent = rating;
    this.ui.endOverlay.querySelector('.end-card').classList.toggle('win', win);
    this.ui.endOverlay.classList.remove('hidden');
    if (win) this.sfx.fanfare();
    else this.sfx.sadTrombone();
  }

  loadBest() {
    try {
      return Number(localStorage.getItem('ragdoll-city-best') || 0) || 0;
    } catch {
      return 0;
    }
  }

  saveBest() {
    try {
      localStorage.setItem('ragdoll-city-best', String(this.best));
    } catch {
      /* ignore */
    }
  }

  // -------------------------------------------------------------------------
  // EVENTS / INPUT
  // -------------------------------------------------------------------------
  bindEvents() {
    window.addEventListener('resize', () => this.resize());
    window.addEventListener('orientationchange', () => setTimeout(() => this.resize(), 80));

    this.canvas.addEventListener('pointerdown', (e) => this.onPointerDown(e));
    this.canvas.addEventListener('pointermove', (e) => this.onPointerMove(e));
    this.canvas.addEventListener('pointerup', (e) => this.onPointerUp(e));
    this.canvas.addEventListener('pointercancel', (e) => this.onPointerUp(e));
    this.canvas.addEventListener('pointerleave', () => {
      if (!this.drag) {
        this.clearHover();
      }
    });
    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    window.addEventListener('wheel', (e) => this.onWheel(e), { passive: false });

    this.ui.startBtn.addEventListener('click', () => this.startShift());
    this.ui.playAgainBtn.addEventListener('click', () => this.startShift());
    this.ui.restartBtn.addEventListener('click', () => {
      this.clearOverlays();
      this.state = 'playing';
      this.startShift();
    });
    this.ui.resumeBtn.addEventListener('click', () => this.togglePause(false));
    this.ui.pauseBtn.addEventListener('click', () => this.togglePause());
    this.ui.muteBtn.addEventListener('click', () => this.toggleMute());
    this.ui.doctorBtn.addEventListener('click', () => this.dispatchDoctor());
    this.ui.ambulanceBtn.addEventListener('click', () => this.callAmbulance());

    this.ui.minimap.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      this.minimapJump(e);
    });
    this.ui.minimap.addEventListener('pointermove', (e) => {
      if (e.buttons) this.minimapJump(e);
    });

    for (const [btn, dir] of [[this.ui.camLeft, -1], [this.ui.camRight, 1]]) {
      const press = (e) => {
        e.preventDefault();
        this.camHoldDir = dir;
        this.camHold = 0.01;
        try { btn.setPointerCapture(e.pointerId); } catch { /* ignore */ }
      };
      const release = () => {
        if (this.camHoldDir === dir) this.camHoldDir = 0;
      };
      btn.addEventListener('pointerdown', press);
      btn.addEventListener('pointerup', release);
      btn.addEventListener('pointercancel', release);
      btn.addEventListener('pointerleave', release);
    }

    window.addEventListener('keydown', (e) => {
      const k = e.key.toLowerCase();
      if (k === 'arrowleft' || k === 'arrowright' || k === 'a' || k === 'd') {
        this.keys.add(k);
        if (this.state === 'playing') e.preventDefault();
      }
      if (e.repeat) return;
      if (k === ' ' || e.code === 'Space') {
        if (this.state === 'playing') {
          e.preventDefault();
          this.callAmbulance();
        } else if (this.state === 'menu') {
          e.preventDefault();
          this.startShift();
        } else if (this.state === 'ended') {
          e.preventDefault();
          this.startShift();
        }
      } else if (k === 'q') {
        if (this.state === 'playing') this.dispatchDoctor();
      } else if (k === 'p' || k === 'escape') {
        if (this.state === 'playing' || this.state === 'paused') this.togglePause();
      } else if (k === 'm') {
        this.toggleMute();
      } else if (k === 'enter') {
        if (this.state === 'paused') this.togglePause(false);
        else if (this.state === 'menu' || this.state === 'ended') this.startShift();
      }
    });
    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.key.toLowerCase());
    });
    window.addEventListener('blur', () => {
      this.keys.clear();
      this.camHoldDir = 0;
      if (this.state === 'playing') this.togglePause(true);
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && this.state === 'playing') this.togglePause(true);
    });
  }

  toggleMute() {
    this.sfx.unlock();
    const muted = !this.sfx.muted;
    this.sfx.setMuted(muted);
    this.ui.muteBtn.classList.toggle('muted', muted);
    this.ui.muteBtn.setAttribute('aria-label', muted ? 'Unmute sound' : 'Mute sound');
    if (!muted) this.sfx.click();
  }

  screenToWorld(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: this.camX + (clientX - rect.left) / this.viewScale,
      y: this.camY + (clientY - rect.top) / this.viewScale,
    };
  }

  refreshPointer(e) {
    const w = this.screenToWorld(e.clientX, e.clientY);
    this.pointer.x = e.clientX;
    this.pointer.y = e.clientY;
    this.pointer.wx = w.x;
    this.pointer.wy = w.y;
    return w;
  }

  ragdollAt(wx, wy) {
    let best = null;
    let bestScore = -Infinity;
    for (const r of this.ragdolls) {
      if (r.removed) continue;
      if (!r.hitTest(wx, wy)) continue;
      const score = r.depthY + Math.abs(r.x - wx) * 0.01;
      if (score > bestScore) {
        bestScore = score;
        best = r;
      }
    }
    return best;
  }

  clearHover() {
    if (this.hovered) this.hovered.hovered = false;
    this.hovered = null;
    if (!this.drag && !this.pan) this.canvas.classList.remove('hover-grab');
  }

  onPointerDown(e) {
    if (this.state !== 'playing') return;
    if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return;
    this.sfx.unlock();
    const w = this.refreshPointer(e);
    try { this.canvas.setPointerCapture(e.pointerId); } catch { /* ignore */ }
    this.pointer.down = true;
    this.pointer.id = e.pointerId;
    const hit = this.ragdollAt(w.x, w.y);
    if (hit) {
      const idx = hit.nearestGrabIndex(w.x, w.y);
      this.cancelClaimFor(hit);
      hit.beginDrag(idx, w.x, w.y);
      const floorY = clamp(w.y + 86, 648, WORLD.NEAR_FLOOR);
      hit.dragTo(w.x, w.y, floorY);
      hit.hovered = true;
      this.hovered = hit;
      this.drag = {
        r: hit,
        idx,
        offsetX: hit.pts[idx].x - w.x,
        offsetY: hit.pts[idx].y - w.y,
        lastX: w.x,
        lastY: w.y,
        vx: 0,
        vy: 0,
        lastT: nowSec(),
        moved: 0,
      };
      this.pointer.mode = 'drag';
      this.canvas.classList.add('dragging');
      this.canvas.classList.remove('hover-grab');
      this.sfx.grab();
      this.spawnDust(w.x, w.y, 4);
    } else {
      this.pan = {
        startClientX: e.clientX,
        startCamX: this.camX,
        moved: 0,
      };
      this.pointer.mode = 'pan';
      this.canvas.classList.add('panning');
    }
  }

  onPointerMove(e) {
    const w = this.refreshPointer(e);
    if (this.state !== 'playing') return;
    if (this.drag) {
      const d = this.drag;
      const r = d.r;
      if (r.removed) {
        this.endDrag(false);
        return;
      }
      const n = nowSec();
      const dt = Math.max(0.006, n - d.lastT);
      const tx = clamp(w.x + d.offsetX, 30, WORLD.W - 30);
      const ty = clamp(w.y + d.offsetY, 100, WORLD.NEAR_FLOOR - 4);
      const floorY = clamp(ty + 86, 648, WORLD.NEAR_FLOOR);
      r.dragTo(tx, ty, floorY);
      // Smooth velocity tracking in world units per second.
      const instVx = (tx - d.lastX) / dt;
      const instVy = (ty - d.lastY) / dt;
      d.vx = lerp(d.vx, clamp(instVx, -1700, 1700), 0.55);
      d.vy = lerp(d.vy, clamp(instVy, -1500, 1500), 0.55);
      d.lastX = tx;
      d.lastY = ty;
      d.lastT = n;
      d.moved += Math.abs(instVx) * dt + Math.abs(instVy) * dt;
      return;
    }
    if (this.pan) {
      const dx = e.clientX - this.pan.startClientX;
      this.pan.moved = Math.max(this.pan.moved, Math.abs(dx));
      this.setCamera(this.pan.startCamX - dx / this.viewScale);
      return;
    }
    if (this.pointer.down) return;
    const hit = this.ragdollAt(w.x, w.y);
    if (hit !== this.hovered) {
      if (this.hovered) this.hovered.hovered = false;
      this.hovered = hit;
      if (hit) hit.hovered = true;
      this.canvas.classList.toggle('hover-grab', !!hit);
    }
  }

  onPointerUp(e) {
    if (this.pointer.id !== null && e.pointerId !== this.pointer.id) return;
    if (this.drag) {
      const d = this.drag;
      const idle = nowSec() - d.lastT;
      const vx = idle > 0.11 ? 0 : d.vx;
      const vy = idle > 0.11 ? 0 : d.vy;
      this.endDrag(true, vx, vy);
    }
    if (this.pan) {
      this.pan = null;
      this.canvas.classList.remove('panning');
    }
    this.pointer.down = false;
    this.pointer.id = null;
    this.pointer.mode = null;
    try { this.canvas.releasePointerCapture(e.pointerId); } catch { /* ignore */ }
  }

  endDrag(release, vx = 0, vy = 0) {
    const d = this.drag;
    this.drag = null;
    this.canvas.classList.remove('dragging');
    if (!d) return;
    const r = d.r;
    if (release && !r.removed) {
      r.releaseDrag(vx, vy);
      if (Math.hypot(vx, vy) > 260) {
        this.sfx.whoosh();
        this.spawnDust(r.pts[0].x, r.pts[0].y, 5);
      }
      // Fast drop at the open ambulance door = speedy transport!
      this.tryAmbulanceDrop(r);
    }
    if (this.hovered === r) r.hovered = true;
  }

  endDragNoThrow() {
    if (this.drag) this.endDrag(true, 0, 0);
  }

  onWheel(e) {
    if (this.state !== 'playing') return;
    const dx = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    if (dx === 0) return;
    e.preventDefault();
    this.setCamera(this.camX + dx * 0.75 / this.viewScale * 1.2);
  }

  setCamera(x) {
    const max = Math.max(0, WORLD.W - this.viewW);
    this.camX = clamp(x, 0, max);
  }

  minimapJump(e) {
    const rect = this.ui.minimapCanvas.getBoundingClientRect();
    const t = clamp((e.clientX - rect.left) / rect.width, 0, 1);
    this.setCamera(t * WORLD.W - this.viewW / 2);
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    this.cssW = Math.max(1, window.innerWidth || rect.width);
    this.cssH = Math.max(1, window.innerHeight || rect.height);
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(this.cssW * this.dpr);
    this.canvas.height = Math.round(this.cssH * this.dpr);

    const rawScale = Math.max(this.cssW / MIN_VIEW_W, this.cssH / WORLD.H);
    this.viewScale = clamp(rawScale, 0.42, 1.7);
    this.viewW = this.cssW / this.viewScale;
    this.viewH = this.cssH / this.viewScale;

    // Lift the scene just enough that the near lane (where downed ragdolls rest)
    // sits above the action buttons instead of behind them, on every viewport.
    let lift = 0;
    const dock = document.querySelector('.bottom-bar .actions') || document.querySelector('.bottom-bar');
    if (dock) {
      const r = dock.getBoundingClientRect();
      if (r.height > 0) lift = Math.max(0, this.cssH - r.top + 8);
    }
    this.camY = Math.max(0, WORLD.H - this.viewH) + lift / this.viewScale;
    this.setCamera(this.camX);
  }

  // -------------------------------------------------------------------------
  // MAIN UPDATE
  // -------------------------------------------------------------------------
  update(dt, real) {
    if (this.state !== 'playing') return;
    this.time += dt;
    this.realTime = real;

    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 34);
    if (this.hornCd > 0) this.hornCd -= dt;
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.combo = 0;
    }
    if (this.doctor && this.doctor.cd > 0) this.doctor.cd = Math.max(0, this.doctor.cd - dt);
    if (this.doctorRespawnTimer > 0) {
      this.doctorRespawnTimer = Math.max(0, this.doctorRespawnTimer - dt);
      if (this.doctorRespawnTimer === 0) this.respawnDoctor();
    }

    this.updateCamera(dt);

    // 1. Physics and behaviours for every character.
    for (const r of this.ragdolls) r.update(dt, this.time);

    // 2. Responder AI (doctor + paramedics).
    this.updateHealers(dt);

    // 2b. Crooks, patrol officers, chases and arrests.
    this.updateLawAndOrder(dt);

    // 3. Traffic, collisions, drive-bys and incidents.
    this.updateTraffic(dt);
    this.updateEvents(dt);
    this.updateAmbientLife(dt);

    // 4. Ambulance state machine.
    this.updateAmbulance(dt);

    // 5. Clean up boarded paramedics.
    if (this.ragdolls.some((r) => r.removed)) {
      this.ragdolls = this.ragdolls.filter((r) => !r.removed);
    }

    // 6. Effects.
    this.updateEffects(dt);

    if (this.time >= SHIFT_LENGTH) {
      this.time = SHIFT_LENGTH;
      this.endShift();
      this.updateHud(false);
      return;
    }
    this.updateHud(false);
    this.drawMinimap();
  }

  updateCamera(dt) {
    let dir = 0;
    if (this.keys.has('arrowleft') || this.keys.has('a')) dir -= 1;
    if (this.keys.has('arrowright') || this.keys.has('d')) dir += 1;
    if (this.camHold > 0) {
      dir += this.camHoldDir;
      this.camHold -= dt;
      if (this.camHold <= 0) this.camHold = 0;
    }
    if (dir !== 0) this.setCamera(this.camX + dir * 620 * dt);
  }

  // -------------------------------------------------------------------------
  // TRAFFIC
  // -------------------------------------------------------------------------
  spawnCar(opts) {
    const car = new Car(opts);
    car.speed = opts.speed ?? car.baseSpeed;
    car.baseSpeed = opts.baseSpeed ?? car.speed;
    car.targetSpeed = car.baseSpeed;
    car.impatient = opts.impatient ?? chance(0.2);
    car.stopTimer = 0;
    car.fade = 1;
    car.shotTargets = new Set();
    car.shotCount = 0;
    car.hitSomeone = false;
    this.cars.push(car);
    return car;
  }

  updateTraffic(dt) {
    const near = [];
    const far = [];

    for (const car of this.cars) {
      car.age += dt;
      if (car.honkCd > 0) car.honkCd -= dt;

      if (car.wrecked) {
        car.wreckTimer -= dt;
        car.speed = Math.max(0, car.speed - 420 * dt);
        car.x += car.dir * car.speed * dt;
        if (car.wreckTimer < 1.4) car.fade = clamp(car.wreckTimer / 1.4, 0, 1);
        continue;
      }

      if (car.stopTimer > 0) {
        car.stopTimer -= dt;
        car.emergencyStop = true;
        car.speed = Math.max(0, car.speed - 520 * dt);
        car.x += car.dir * car.speed * dt;
        continue;
      }
      car.emergencyStop = false;

      // Follow slower traffic in the same lane.
      const laneArr = car.lane === 'near' ? near : far;
      laneArr.push(car);

      let target = car.baseSpeed;
      const eventCar = car.role === 'driveby' || car.eventName === 'speeder' || car.eventName === 'crashSpeeder';
      if (!eventCar) {
        // Look for the closest vehicle ahead in the lane.
        let gap = Infinity;
        let aheadSpeed = target;
        for (const other of this.cars) {
          if (other === car || other.lane !== car.lane) continue;
          const ahead = (other.x - car.x) * car.dir;
          if (ahead <= 0) continue;
          const edgeAhead = ahead - (other.halfW + car.halfW);
          if (edgeAhead < gap && ahead < 420) {
            gap = edgeAhead;
            aheadSpeed = other.wrecked ? 0 : other.speed;
          }
        }
        if (gap < 34) target = 0;
        else if (gap < 150) target = Math.min(target, aheadSpeed * clamp((gap - 20) / 130, 0, 0.94));
        else if (gap < 250) target = Math.min(target, aheadSpeed + (gap - 150) * 1.1);

        // Brake / honk for wobbly people in the roadway.
        const obs = this.roadObstacleFor(car);
        if (obs) {
          if (obs.brake) {
            target = 0;
            if (car.honkCd <= 0 && this.hornCd <= 0) {
              car.honkCd = rand(3.4, 1.8);
              this.hornCd = rand(1.5, 0.7);
              this.sfx.horn();
              this.sayAround(obs.x, 200, pick(['HONK!', 'Beep beep!', 'Outta the road!', 'Learn to walk!']), 1);
            }
          } else if (car.honkCd <= 0 && this.hornCd <= 0) {
            // Impatient driver just leans on the horn.
            car.honkCd = rand(4.5, 2.6);
            this.hornCd = rand(2.2, 1.2);
            this.sfx.horn();
          }
        }
      }

      // Smooth acceleration / braking.
      const accel = target > car.speed ? 135 : 430;
      if (car.speed < target) car.speed = Math.min(target, car.speed + accel * dt);
      else car.speed = Math.max(target, car.speed - accel * dt);

      car.x += car.dir * car.speed * dt;
      car.wheelAngle += (car.dir * car.speed * dt) / 16.5;
    }

    // Scripted speeding-car vs victim-car pile-ups.
    this.handleCarCrashes();

    // Natural collisions with pedestrians in the carriageway.
    this.handleCarPedCollisions();

    // Drive-by paintball shots.
    for (const car of this.cars) {
      if (car.role !== 'driveby' || car.wrecked) continue;
      this.handleDrivebyShots(car);
    }

    // Remove cars that left the map or finished fading.
    this.cars = this.cars.filter((car) => {
      if (car.wrecked) return car.wreckTimer > 0;
      return car.x > -340 && car.x < WORLD.W + 340;
    });
  }

  roadObstacleFor(car) {
    // Returns nearest obstacle ahead (downed body, or upright crosser for reckless drivers).
    let found = null;
    let best = Infinity;
    const halfW = car.halfW;
    for (const r of this.ragdolls) {
      if (r.removed || r.dead || r.isResponder) continue;
      if (r.depthY < WORLD.ROAD_Y + 18) continue;
      if (Math.abs(r.depthY - car.groundY) > 78) continue;
      const ahead = (r.x - car.x) * car.dir;
      if (ahead < -halfW * 0.2 || ahead > halfW + 150) continue;
      const down = r.state === 'ragdoll' || r.state === 'down' || r.state === 'gettingUp';
      const upright = r.state === 'walk' || r.state === 'limp' || r.state === 'idle' || r.state === 'run';
      if (!down && !upright) continue;
      if (r.grabbed) continue;
      if (this.time < r.rescueGrace) continue;
      let brake = true;
      if (upright && car.impatient && car.role === 'ambient') brake = false;
      if (upright && (car.role === 'ambient' || car.eventName === 'speeder')) {
        // Reckless / impatient cars ignore upright crossers; careful ones slow.
        if (car.impatient || chance(0.0)) brake = false;
        else brake = true;
      }
      if (upright && car.eventName === 'speeder') brake = false;
      const d = Math.max(0, ahead - halfW * 0.55);
      if (d < best && (brake || !brake)) {
        // Non-braking upright has no braking effect; return x for horn only.
        found = { x: r.x, r, brake };
        best = d;
      }
    }
    if (found) return found;

    // Wrecked cars in the lane.
    for (const other of this.cars) {
      if (other === car || other.lane !== car.lane || !other.wrecked) continue;
      const ahead = (other.x - car.x) * car.dir;
      const d = ahead - (halfW + other.halfW);
      if (ahead > 0 && d < 190 && d < best) {
        found = { x: other.x, brake: true };
        best = Math.max(0, d);
      }
    }
    return found;
  }

  handleCarCrashes() {
    for (const car of this.cars) {
      const target = car.crashTarget;
      if (!target || car.wrecked) continue;
      if (target.wrecked) {
        car.crashTarget = null;
        continue;
      }
      if (car.lane !== target.lane) continue;
      const gap = (target.x - car.x) * car.dir;
      if (gap > car.halfW + target.halfW - 14) continue;
      this.resolveCarCrash(car, target);
    }
  }

  resolveCarCrash(a, b) {
    a.crashTarget = null;
    b.crashTarget = null;
    const cx = a.x + a.dir * (a.halfW + b.halfW - 14) * 0.5;
    const dir = a.dir;
    a.wrecked = true;
    b.wrecked = true;
    a.wreckTimer = 7.5;
    b.wreckTimer = 7.5;
    a.baseSpeed = 0;
    b.baseSpeed = 0;
    a.speed = Math.max(60, a.speed * 0.22);
    b.speed = Math.max(70, b.speed * 0.8 + 30);
    a.crashTarget = null;

    this.sfx.crash();
    this.addShake(17);
    this.spawnImpactBurst(cx, b.groundY - 64, 16);
    this.spawnDebris(cx, b.groundY - 58, 16);
    this.spawnSmoke(cx, b.groundY - 62, 6, 1.3);
    this.addFloater(cx, b.groundY - 148, pick(['CRASH!', 'KA-BLAM!', 'SMASH!']), '#f05b45', 25);
    this.showToast('Two cars crumpled on Maple Street — driver ejected!', 'danger', 'PILE-UP');

    const ejectX = clamp(cx + dir * 92, 70, WORLD.W - 70);
    const driver = this.spawnCitizen({
      role: 'driver', x: ejectX, depthY: WORLD.NEAR_FLOOR, dir, special: true,
    });
    driver.special = true;
    driver.injury = 0.72;
    driver.critical = true;
    driver.needsHelp = true;
    driver.getupDelay = 999;
    driver.hitCooldown = 1.2;
    driver.homeMin = clamp(ejectX - 160, 46, WORLD.W - 46);
    driver.homeMax = clamp(ejectX + 160, 46, WORLD.W - 46);
    driver.activateRagdoll(dir * 280, -420, { spin: dir * 9, depthY: WORLD.NEAR_FLOOR });
    driver.say(pick(DRIVER_CRASH_LINES), { priority: 4, ttl: 2.4 });
    this.reactBystanders(driver, 2);
  }

  handleCarPedCollisions() {
    for (const car of this.cars) {
      if (car.wrecked || car.speed < 42) continue;
      const halfW = car.halfW;
      for (const r of this.ragdolls) {
        if (r.removed || r.dead || r.grabbed) continue;
        const doctor = r.role === 'doctor';
        if (r.isResponder && !doctor) continue;
        if (r.hitCooldown > 0) continue;
        // Scripted crosswalk victims only get hit by their own event car.
        if (r.eventWalker && car.eventName !== 'speeder' && car.eventName !== 'crashSpeeder') continue;
        if (this.time < r.rescueGrace) continue;
        const inTrafficState = ['walk', 'idle', 'limp', 'run'].includes(r.state) || (doctor && r.state === 'treat');
        if (!inTrafficState) continue;
        if (r.depthY < WORLD.ROAD_Y + 20) continue;
        if (Math.abs(r.depthY - car.groundY) > 64) continue;
        const overlap = Math.abs(r.x - car.x) < halfW + 12;
        if (!overlap) continue;
        if (r.cross && r.cross.phase !== 'down' && r.cross.phase !== 'linger' && r.depthY <= WORLD.ROAD_Y + 32) continue;

        const power = Math.abs(car.speed);
        const hit = r.hitByCar(car, {
          power,
          dir: car.dir,
          critical: power > 205 ? true : undefined,
          cause: car.role === 'driveby' ? 'paint' : 'car',
          car,
        });
        if (!hit) continue;

        this.onCarImpact(car, r, power);
        break;
      }
    }
  }

  onCarImpact(car, r, power) {
    const dir = car.dir;
    this.sfx.bump();
    this.addShake(clamp(power / 36, 4, 15));
    const cx = r.x + dir * 24;
    const cy = clamp(WORLD.NEAR_FLOOR - 60, 300, 760);
    this.spawnImpactBurst(cx, cy, 9);
    this.addFloater(r.x, WORLD.NEAR_FLOOR - 135, pick(['OOF!', 'BONK!', 'WHAM!', 'YIKES!']), '#f3b53f', 22);
    r.say(pick(['OOF!', 'MY LEG!', 'CALL 911!', 'Owwww!', 'NOT AGAIN!', "I'm okay... ish."]), { priority: 4, ttl: 2.2 });

    car.hitSomeone = true;
    const isHitAndRun = car.eventName === 'speeder' || car.role === 'driveby' || car.eventName === 'hitrun' || car.impatient || chance(0.4);
    if (isHitAndRun) {
      car.eventName = 'hitrun';
      car.speed = Math.max(car.speed * 0.8, 170);
      car.baseSpeed = Math.max(car.baseSpeed, 210);
      if (this.time - (car.lastHitToast || -99) > 2) {
        car.lastHitToast = this.time;
        this.showToast(`${r.name} got clipped on Maple Street!`, 'danger', 'HIT & RUN');
      }
      this.sfx.crash();
    } else {
      car.stopTimer = rand(4.8, 3.0);
      car.emergencyStop = true;
      this.showToast(`${r.name} was bumped by a car!`, 'warn', 'CRASH');
    }
    this.reactBystanders(r, 2);
  }

  handleDrivebyShots(car) {
    if (car.shotCount >= 3) return;
    const victims = [];
    for (const r of this.ragdolls) {
      if (r.removed || r.dead || r.isResponder || car.shotTargets.has(r)) continue;
      if (r.hitCooldown > 0) continue;
      if (this.time < r.rescueGrace) continue;
      if (r.depthY > WORLD.CURB_Y + 10) continue;
      if (!['walk', 'idle', 'limp', 'run'].includes(r.state)) continue;
      const ahead = (r.x - car.x) * car.dir;
      if (ahead < 26 || ahead > 210) continue;
      victims.push({ r, ahead });
    }
    victims.sort((a, b) => a.ahead - b.ahead);
    for (const v of victims) {
      if (car.shotCount >= 3) break;
      const r = v.r;
      car.shotTargets.add(r);
      car.shotCount++;
      const color = pick(PAINT_COLORS);
      const first = car.shotCount === 1;
      const hit = r.paintHit(color, car.dir, { critical: first ? true : undefined });
      if (hit) {
        this.onPaintImpact(car, r, color);
      }
    }
  }

  onPaintImpact(car, r, color) {
    this.sfx.splat();
    this.addShake(5);
    this.spawnPaintBurst(r.x + rand(16, -16), r.depthY - 54, color, 12);
    this.addFloater(r.x, r.depthY - 120, pick(['SPLAT!', 'SPLOOSH!', 'PAINT!']), color, 20);
    r.say(pick(DRIVEBY_LINES), { priority: 4, ttl: 2.5 });
    this.reactBystanders(r, 1, ['Did you see that?!', 'Paintballs?! Again?!', 'GET DOWN!']);
  }

  // -------------------------------------------------------------------------
  // INCIDENT DIRECTOR
  // -------------------------------------------------------------------------
  startFirstIncident() {
    // Immediate, reliable opening hit-and-run at the crosswalk near the clinic.
    const crossX = CROSSWALKS[1]; // 1480
    const speed = 560;
    const walker = this.spawnCitizen({
      x: crossX + rand(6, -6), depthY: 768, dir: 1, special: true,
      cross: { x: crossX, y: WORLD.NEAR_FLOOR - 3, phase: 'down', speed: 112 },
    });
    walker.eventWalker = true;
    walker.say('La la la, what a nice—', { priority: 2, ttl: 1.8 });
    walker.nextChat = 99;

    const speeder = this.spawnCar({
      lane: 'near', dir: 1, x: crossX - 88 - speed * 0.4, type: 'sport',
      baseSpeed: speed, speed, role: 'speeder', color: '#e4483b',
      eventName: 'speeder',
    });
    speeder.impatient = true;
    this.firstEventDone = true;
    this.eventTimer = 2.4;
    this.lastEventType = 'hitrun';
    this.ui.ticker.classList.remove('show');
  }

  spawnCitizen(opts = {}) {
    const look = opts.look || pick(CURATED_LOOKS);
    const x = opts.x ?? rand(WORLD.W - 120, 120);
    const r = new Ragdoll(this, {
      role: opts.role || 'citizen', x, depthY: opts.depthY ?? rand(654, 636),
      dir: opts.dir ?? (chance(0.5) ? 1 : -1), look, special: !!opts.special,
      speed: opts.speed ?? rand(40, 27), cross: opts.cross,
    });
    if (!opts.special && !opts.cross && opts.homeMin == null) {
      r.homeMin = clamp(x - rand(190, 90), 46, WORLD.W - 46);
      r.homeMax = clamp(x + rand(190, 90), 46, WORLD.W - 46);
    }
    this.ragdolls.push(r);
    return r;
  }

  updateEvents(dt) {
    // Ambient jaywalkers keep the street unpredictable.
    this.crossTimer -= dt;
    if (this.crossTimer <= 0) {
      this.crossTimer = rand(9.5, 5.5);
      this.spawnAmbientCrosser();
    }

    // Traffic spawning.
    this.spawnNear -= dt;
    this.spawnFar -= dt;
    if (this.spawnNear <= 0) {
      this.spawnNear = rand(3.8, 1.8);
      this.spawnAmbientCar('near');
    }
    if (this.spawnFar <= 0) {
      this.spawnFar = rand(4.4, 2.1);
      this.spawnAmbientCar('far');
    }

    // Scheduled incidents.
    this.eventTimer -= dt;
    if (this.eventTimer <= 0 && this.firstEventDone) {
      const gap = clamp(8.8 - this.time * 0.02, 5.2, 8.8);
      this.eventTimer = rand(gap + 1.4, gap - 1.2);
      this.triggerNextIncident();
    }
  }

  triggerNextIncident() {
    const types = ['hitrun', 'crash', 'driveby'];
    let type = pick(types);
    if (type === this.lastEventType) type = pick(types.filter((t) => t !== type));
    if (this.eventCount === 0) type = 'crash';
    else if (this.eventCount === 1) type = 'driveby';
    this.lastEventType = type;
    this.eventCount++;

    if (type === 'hitrun') this.triggerHitAndRun();
    else if (type === 'crash') this.triggerCrash();
    else this.triggerDriveby();
  }

  visibleCenter() {
    return clamp(this.camX + this.viewW / 2, 260, WORLD.W - 260);
  }

  pickCrosswalkNearView() {
    const center = this.visibleCenter();
    let best = CROSSWALKS[1];
    let bd = Infinity;
    for (const c of CROSSWALKS) {
      if (c < 160 || c > WORLD.W - 160) continue;
      const d = Math.abs(c - center);
      if (d < bd) {
        bd = d;
        best = c;
      }
    }
    return best;
  }

  triggerHitAndRun() {
    const crossX = this.pickCrosswalkNearView();
    const viewLeft = this.camX;
    const viewRight = this.camX + this.viewW;
    let dir = chance(0.5) ? 1 : -1;
    if (crossX - dir * 500 < 80) dir = 1;
    if (crossX - dir * 500 > WORLD.W - 80) dir = -1;

    const walker = this.spawnCitizen({
      x: crossX, depthY: rand(750, 716), dir, special: true,
      cross: { x: crossX, y: WORLD.NEAR_FLOOR - 3, phase: 'down', speed: 106 },
    });
    walker.eventWalker = true;
    walker.say(pick(DRIVEBY_LINES.concat(['Just crossing!', 'Lovely evening for a stroll!'])), { priority: 2, ttl: 1.9 });

    const speed = rand(500, 440);
    const type = pick(['sport', 'sport', 'sedan', 'taxi']);
    const speeder = this.spawnCar({
      lane: 'near', dir, x: crossX - dir * (90 + speed * 0.72), type,
      baseSpeed: speed, speed, role: 'speeder', eventName: 'speeder',
      color: type === 'taxi' ? '#f3c43f' : pick(['#e4483b', '#50659c', '#e85d47', '#8f6bb0']),
    });
    speeder.impatient = true;
    speeder.honkCd = 0.15;
    const onScreen = crossX > viewLeft - 40 && crossX < viewRight + 40;
    if (!onScreen) this.showToast('Speeder heading down Maple Street!', 'danger', 'WATCH OUT');
    else this.showToast('Speeder weaving through traffic!', 'danger', 'WATCH OUT');
  }

  triggerCrash() {
    const nearX = clamp(this.visibleCenter() + rand(240, -180), 420, WORLD.W - 420);
    // Clear space around the crash spot.
    const blocking = this.cars.some((c) => c.lane === 'near' && !c.wrecked && Math.abs(c.x - nearX) < 260);
    const cx = blocking ? clamp(nearX + 420, 420, WORLD.W - 420) : nearX;

    const victimSpeed = 92;
    const victim = this.spawnCar({
      lane: 'near', dir: 1, x: cx, type: pick(['sedan', 'taxi', 'hatch', 'van']),
      baseSpeed: victimSpeed, speed: victimSpeed, role: 'ambient', eventName: 'crashVictim',
    });
    victim.impatient = false;
    const speed = 355;
    const speeder = this.spawnCar({
      lane: 'near', dir: 1, x: cx - 470, type: pick(['sport', 'sport', 'sedan']),
      baseSpeed: speed, speed, role: 'speeder', eventName: 'crashSpeeder',
      color: pick(['#e4483b', '#3d466d', '#b45980', '#ecb443']),
    });
    speeder.impatient = true;
    speeder.crashTarget = victim;
    speeder.bob = rand(6.28);
    this.showToast('Speeding car closing in fast!', 'warn', 'HEADS UP');
  }

  triggerDriveby() {
    const dir = chance(0.62) ? 1 : -1;
    const x = dir === 1 ? -220 : WORLD.W + 220;
    const speed = rand(330, 270);
    const van = this.spawnCar({
      lane: 'near', dir, x, type: 'van', baseSpeed: speed, speed,
      role: 'driveby', eventName: 'driveby', color: '#2d3149', darkGlass: true,
    });
    van.impatient = true;
    this.showToast('Masked paintball van entering Maple Street!', 'danger', 'DRIVE-BY');
    this.sfx.horn();
    // A couple of sidewalk strollers may startle.
    this.sayAround(this.visibleCenter(), 420, 'GET DOWN!', 1);
  }

  spawnAmbientCrosser() {
    const crossX = this.pickCrosswalkNearView();
    if (this.ragdolls.some((r) => r.cross && Math.abs(r.cross.x - crossX) < 40)) return;
    const dir = chance(0.5) ? 1 : -1;
    const x = clamp(crossX - dir * rand(150, 55), 60, WORLD.W - 60);
    const r = this.spawnCitizen({
      x, depthY: rand(654, 640), dir, special: true,
      cross: { x: crossX + rand(10, -10), y: WORLD.NEAR_FLOOR - 2, phase: 'approach', speed: rand(100, 82) },
    });
    r.nextChat = 99;
  }

  spawnAmbientCar(lane) {
    const near = lane === 'near';
    const dir = near ? 1 : -1;
    const x = near ? -190 : WORLD.W + 190;
    if (this.cars.some((c) => c.lane === lane && !c.wrecked && Math.abs(c.x - x) < 270)) return null;
    const type = pick(['sedan', 'sedan', 'hatch', 'taxi', 'van', 'sport', 'hatch']);
    const base = near ? rand(138, 92) : rand(112, 78);
    const car = this.spawnCar({ lane, dir, x, type, baseSpeed: base, speed: base, role: 'ambient' });
    return car;
  }

  updateAmbientLife(dt) {
    // Occasionally top up the sidewalk crowd after chaos thins it out.
    const uprightCitizens = this.ragdolls.filter((r) => !r.isResponder && r.role === 'citizen' && !r.removed && !r.special && !r.cross).length;
    if (uprightCitizens < 8 && this.cars.length < 12 && chance(dt * 0.35)) {
      const fromLeft = chance(0.5);
      const r = this.spawnCitizen({ x: fromLeft ? 30 : WORLD.W - 30, depthY: rand(654, 638), dir: fromLeft ? 1 : -1 });
      r.x = fromLeft ? 46 : WORLD.W - 46;
    }
  }

  // -------------------------------------------------------------------------
  // EFFECTS STATE HELPERS
  // -------------------------------------------------------------------------
  addShake(v) {
    this.shake = Math.max(this.shake, v);
  }

  addFloater(x, y, text, color = '#fff8e9', size = 18) {
    this.floaters.push({ x, y, text, color, size, life: 1.15, maxLife: 1.15, vy: -46, wobble: rand(6.28) });
    if (this.floaters.length > 24) this.floaters.shift();
  }

  spawnRubberDuck() {}

  spawnDust(x, y, n = 5) {
    for (let i = 0; i < n; i++) {
      this.particles.push({
        type: 'dust', x: x + rand(14, -14), y: y + rand(12, -6),
        vx: rand(50, -50), vy: rand(-18, -60), gravity: -16,
        life: rand(0.58, 0.3), maxLife: 0.6, size: rand(7, 3), color: 'rgba(236,220,194,0.85)',
        rot: rand(6.28), vr: rand(2, -2),
      });
    }
  }

  spawnImpactBurst(x, y, n = 9) {
    const cols = ['#f3b53f', '#fff3df', '#f05b45', '#83d6b4'];
    for (let i = 0; i < n; i++) {
      const a = rand(Math.PI * 2);
      const sp = rand(310, 90);
      this.particles.push({
        type: i % 3 === 0 ? 'star' : 'spark',
        x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60,
        gravity: GRAVITY * 0.62, life: rand(0.62, 0.3), maxLife: 0.62,
        size: rand(8, 3.5), color: pick(cols), rot: a, vr: rand(9, -9),
      });
    }
  }

  spawnPaintBurst(x, y, color, n = 12) {
    for (let i = 0; i < n; i++) {
      const a = rand(Math.PI * 2);
      const sp = rand(250, 50);
      this.particles.push({
        type: 'paint', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 70,
        gravity: GRAVITY * 0.7, life: rand(0.7, 0.35), maxLife: 0.7,
        size: rand(8, 3), color, rot: a, vr: rand(5, -5),
      });
    }
  }

  spawnConfetti(x, y, n = 22) {
    const cols = ['#f3b53f', '#f05b45', '#1a9e98', '#83d6b4', '#b399d4', '#fff3df'];
    for (let i = 0; i < n; i++) {
      const a = rand(-Math.PI * 0.9, -Math.PI * 0.1);
      const sp = rand(290, 90);
      this.particles.push({
        type: 'confetti', x: x + rand(24, -24), y: y - 30 + rand(16, -16),
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        gravity: GRAVITY * 0.36, life: rand(1.45, 0.8), maxLife: 1.45,
        size: rand(9, 5), color: pick(cols), rot: rand(6.28), vr: rand(10, -10),
        sway: rand(6, 2),
      });
    }
  }

  spawnSmoke(x, y, n = 10, big = 1) {
    for (let i = 0; i < n; i++) {
      this.particles.push({
        type: 'smoke', x: x + rand(36, -36), y: y + rand(12, -18),
        vx: rand(38, -22), vy: rand(-38, -82), gravity: -18,
        life: rand(1.5, 0.7), maxLife: 1.5, size: rand(20, 9) * big, color: 'rgba(64,58,76,0.5)',
        rot: rand(6.28), vr: rand(1, -1),
      });
    }
  }

  spawnDebris(x, y, n = 12) {
    for (let i = 0; i < n; i++) {
      const a = rand(-Math.PI, -0.2);
      const sp = rand(330, 100);
      this.particles.push({
        type: 'debris', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        gravity: GRAVITY * 0.8, life: rand(0.9, 0.45), maxLife: 0.9,
        size: rand(11, 4), color: pick(['#4b4657', '#e9dfcb', '#f3b53f', '#f05b45', '#7c7a89']),
        rot: rand(6.28), vr: rand(12, -12),
      });
    }
  }

  updateEffects(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.vy += (p.gravity ?? GRAVITY) * dt;
      p.x += p.vx * dt + (p.type === 'smoke' ? Math.sin((p.life + p.rot) * 3.2) * 12 * dt : 0);
      p.y += p.vy * dt;
      if (p.type === 'confetti') p.x += Math.sin((p.life + p.rot) * 9) * (p.sway || 3) * 22 * dt;
      // Bounce simple particles on the ground plane.
      const floor = WORLD.NEAR_FLOOR + 4;
      if ((p.type === 'spark' || p.type === 'star' || p.type === 'debris' || p.type === 'paint') && p.y > floor && p.vy > 0) {
        p.y = floor;
        p.vy *= -0.36;
        p.vx *= 0.62;
      }
      if (p.type === 'dust' || p.type === 'smoke') p.size += dt * (p.type === 'smoke' ? 16 : 10);
      p.rot += (p.vr || 0) * dt;
    }
    for (let i = this.floaters.length - 1; i >= 0; i--) {
      const f = this.floaters[i];
      f.life -= dt;
      f.y += f.vy * dt;
      f.vy *= 0.965;
      if (f.life <= 0) this.floaters.splice(i, 1);
    }
    // Ambient smoke from wrecked cars.
    for (const car of this.cars) {
      if (car.wrecked && car.age > 0.25 && chance(dt * 6)) {
        this.particles.push({
          type: 'smoke', x: car.x + rand(30, -20) * car.dir, y: car.groundY - 70 * car.scale,
          vx: rand(24, -10), vy: rand(-26, -54), gravity: -10,
          life: rand(1.2, 0.6), maxLife: 1.2, size: rand(11, 5), color: 'rgba(76,70,86,0.42)',
          rot: rand(6.28), vr: rand(1, -1),
        });
      }
    }
  }

  removeRagdoll(r) {
    if (r === this.doctor && !r.dead) return;
    r.removed = true;
    if (this.hovered === r) this.clearHover();
  }

  // -------------------------------------------------------------------------
  // RAGDOLL / UI HOOKS
  // -------------------------------------------------------------------------
  ambientSay(r, line, priority = 1) {
    if (this.state !== 'playing') return;
    r.say(line, { priority, ttl: clamp(1.9 + line.length * 0.04, 2.1, 4.2) });
  }

  sayAround(x, radius, line, priority = 1) {
    const near = this.ragdolls.filter((r) => !r.removed && !r.dead && !r.isResponder && !r.isSuspect && !r.cuffed && Math.abs(r.x - x) < radius && !r.bubble);
    if (!near.length) return;
    pick(near).say(line, { priority, ttl: 2.2 });
  }

  reactBystanders(source, max = 2, lines = BYSTANDER_LINES) {
    const near = this.ragdolls
      .filter((r) => r !== source && !r.removed && !r.dead && !r.isResponder && !r.isSuspect && !r.cuffed && !r.grabbed &&
        ['walk', 'idle', 'limp', 'run', 'down', 'ragdoll'].includes(r.state) &&
        Math.abs(r.x - source.x) < 310)
      .sort((a, b) => Math.abs(a.x - source.x) - Math.abs(b.x - source.x));
    let said = 0;
    for (const r of near) {
      if (said >= max) break;
      if (r.state === 'ragdoll' || r.state === 'down') continue;
      if (r.bubble && r.bubble.priority > 2) continue;
      r.say(pick(lines), { priority: 3, ttl: 2.4 });
      r.nextChat = this.time + 5;
      said++;
    }
  }

  onPatientHit(patient, info = {}) {
    if (this.state !== 'playing') return;
    const cx = patient.isDynamic() ? patient.bodyCenter().x : patient.x;
    const cy = patient.isDynamic() ? patient.bodyCenter().y : patient.depthY - 50;

    if (info.cause === 'car') {
      this.spawnImpactBurst(cx, clamp(cy, 300, 800), 8);
      this.addShake(9);
      this.sfx.bump();
      this.addFloater(cx, cy - 58, pick(['OOF!', 'BONK!', 'WHAM!']), '#f3b53f', 20);
    } else if (info.cause === 'paint') {
      const color = info.color || pick(PAINT_COLORS);
      this.spawnPaintBurst(cx, clamp(cy, 300, 800), color, 12);
      this.addShake(4.5);
      this.sfx.splat();
      this.addFloater(cx, cy - 54, pick(['SPLAT!', 'SPLOOSH!']), color, 20);
    }

    // Interrupted healers drop what they were doing (Dr. Wren included).
    if (patient.treating || patient.claimedTarget) this.cancelHealerAction(patient);
    this.cancelClaimFor(patient);

    if (patient.critical && (!patient.isResponder || patient.role === 'doctor')) {
      if (patient.role === 'doctor') {
        this.showToast('Dr. Wren is down and needs help!', 'danger', 'DOCTOR DOWN');
      } else {
        this.showToast(`${patient.name} is down and needs help!`, 'danger', 'CRITICAL');
      }
    }
    this.reactBystanders(patient, 1);
  }

  onRagdollDied(r, cause = 'injuries') {
    if (!r || r.removed) return;
    this.deaths = (this.deaths || 0) + 1;
    const p = r.pts && r.pts[0] ? r.pts[0] : { x: r.x, y: r.depthY - 50 };
    const fx = clamp(p.x, 40, WORLD.W - 40);
    const fy = clamp(p.y - 44, 110, r.depthY - 24);
    this.addFloater(fx, fy, 'R.I.P.', '#c9bda6', 19);
    this.spawnDust(clamp(p.x, 40, WORLD.W - 40), r.depthY, 5);
    if (this.sfx && typeof this.sfx.death === 'function') this.sfx.death();
    if (r === this.doctor) {
      this.doctorRespawnTimer = this.doctorRespawnDelay || 5;
      this.showToast('Dr. Wren died in the line of duty! A replacement is on the way...', 'danger', 'DOCTOR DOWN');
    } else {
      this.showToast(`${r.name} died from their injuries.`, 'danger', 'LOST');
    }
    this.updateHud(true);
  }

  cancelClaimFor(target) {
    if (!target) return;
    const h1 = target.claimedBy;
    const h2 = target.beingTreatedBy;
    if (h1) this.cancelHealerAction(h1);
    if (h2 && h2 !== h1) this.cancelHealerAction(h2);
    target.claimedBy = null;
    target.beingTreatedBy = null;
    target.holdStill = false;
  }

  cancelHealerAction(h) {
    if (!h) return;
    const t = h.treating || h.claimedTarget;
    if (t) {
      if (t.claimedBy === h) t.claimedBy = null;
      if (t.beingTreatedBy === h) t.beingTreatedBy = null;
      if (!t.grabbed) t.holdStill = false;
    }
    h.treating = null;
    h.claimedTarget = null;
    h.treatProgress = 0;
    if (h.state === 'treat') {
      h.state = 'idle';
      h.pts = h.computePose('idle');
    }
  }

  tryAmbulanceDrop(r) {
    const amb = this.amb;
    if (amb.state !== 'parked' || !r || r.removed || r.dead || r.isResponder || r.bandaged || r.cuffed || r.arrested) return;
    if (!(r.critical || r.needsHelp)) return;
    const rearX = amb.x - amb.dir * 116;
    const bc = r.bodyCenter();
    if (Math.abs(bc.x - rearX) > 120 || r.depthY < 700) return;
    const wasCritical = true;
    r.critical = false;
    r.needsHelp = false;
    r.bandaged = true;
    r.bandagePart = pick(['head', 'arm', 'leg']);
    r.bandageTimer = 48;
    this.cancelClaimFor(r);
    this.spawnConfetti(bc.x, 805, 18);
    this.onRescue(r, null, wasCritical, true);
    this.removeRagdoll(r);
  }

  // -------------------------------------------------------------------------
  // HEALERS: DOCTOR + PARAMEDICS
  // -------------------------------------------------------------------------
  validTargetFor(h, t, allowAssist) {
    if (!t || t.removed || t.dead || t.isResponder || t.grabbed) return false;
    if (t.cuffed || t.arrested || t.bandaged) return false;
    if (t.claimedBy && t.claimedBy !== h) return false;
    if (this.time < t.rescueGrace) return false;
    if (t.state === 'gettingUp') return false;
    const critical = (t.critical || t.needsHelp) && t.state !== 'treat';
    if (critical) return 'critical';
    const limping = t.state === 'limp' || (t.state === 'idle' && t.injury > 0.15);
    if (allowAssist && limping && t.injury > 0.15 && t.hitCooldown <= 0) return 'assist';
    return false;
  }

  findTarget(healer, radius, allowAssist) {
    if (healer.role === 'doctor' && healer.forcedTarget) {
      const ft = healer.forcedTarget;
      if (this.validTargetFor(healer, ft, false) === 'critical') return ft;
      healer.forcedTarget = null;
      if (healer.dispatched) {
        // fall through to search the whole street
      }
    }
    let best = null;
    let bestScore = Infinity;
    for (const t of this.ragdolls) {
      if (t === healer || t.removed || t.dead || t.isResponder || t.grabbed || t.bandaged || t.cuffed || t.arrested) continue;
      if (t.claimedBy && t.claimedBy !== healer) continue;
      if (this.time < t.rescueGrace) continue;
      if (t.state === 'gettingUp' || t.state === 'treat') continue;
      const critical = (t.critical || t.needsHelp) && t.state !== 'treat';
      const limping = t.state === 'limp' || (t.state === 'idle' && t.injury > 0.15);
      let kind = null;
      if (critical) kind = 'critical';
      else if (allowAssist && limping && t.injury > 0.15 && t.hitCooldown <= 0) kind = 'assist';
      if (!kind) continue;
      const tx = t.isDynamic() ? t.bodyCenter().x : t.x;
      const d = Math.hypot(tx - healer.x, (t.depthY - healer.depthY) * 1.25);
      if (d > radius) continue;
      const score = d + (kind === 'assist' ? 260 : 0);
      if (score < bestScore) {
        bestScore = score;
        best = t;
      }
    }
    return best;
  }

  updateHealers(dt) {
    const doc = this.doctor;
    if (doc && !doc.removed && !doc.dead) {
      const dispatched = !!doc.dispatched;
      this.updateSingleHealer(doc, dt, {
        // Dr. Wren potters around the clinic; serious casualties need the player to call her (Q).
        radius: dispatched ? 6000 : 175,
        allowAssist: !dispatched,
        runSpeed: 222,
        treatDur: 2.15,
        allowNew: true,
      });
    }

    const amb = this.amb;
    if (amb && amb.state === 'parked') {
      const parkedFor = this.time - amb.parkedAt;
      const allowNew = parkedFor < 15;
      const medics = amb.medics.slice();
      for (const m of medics) {
        if (m.removed) continue;
        this.updateSingleHealer(m, dt, {
          radius: 1350,
          allowAssist: false,
          runSpeed: 188,
          treatDur: 2.5,
          allowNew,
          medic: true,
        });
      }
    }
  }

  updateSingleHealer(h, dt, cfg) {
    if (h.dead) return;
    // A knocked-down responder drops whatever they were doing.
    if (h.isDynamic() || h.state === 'gettingUp') {
      if (h.treating || h.claimedTarget) this.cancelHealerAction(h);
      return;
    }

    let target = h.treating || h.claimedTarget || null;
    if (target) {
      const kind = this.validTargetFor(h, target, cfg.allowAssist);
      if (!kind) {
        this.cancelHealerAction(h);
        target = null;
      } else {
        target.claimedBy = h;
        h.treating = target;
        h.claimedTarget = target;
      }
    }

    if (!target && cfg.allowNew) {
      const t = this.findTarget(h, cfg.radius, cfg.allowAssist);
      if (t) {
        target = t;
        h.treating = t;
        h.claimedTarget = t;
        t.claimedBy = h;
        h.treatProgress = 0;
        h.treatDur = cfg.treatDur;
        h.runSpeed = cfg.runSpeed;
        if (h.role === 'doctor') {
          if (h.dispatched) h.forcedTarget = null;
        }
      }
    }

    if (!target) {
      if (h.role === 'doctor') {
        if (h.dispatched) h.dispatched = false;
        this.updateDoctorPatrol(h, dt);
      } else if (cfg.medic && cfg.allowNew) {
        // Both paramedics stay on scene and handle new casualties until the ambulance packs up.
        this.updateMedicStandby(h, dt);
      } else {
        h.aiState = 'return';
        if (h.pendingAmbush) h.pendingAmbush = null;
        this.updateMedicReturn(h, dt);
      }
      return;
    }

    const t = target;
    const tx = t.isDynamic() ? t.bodyCenter().x : t.x;
    const side = tx >= h.x ? 1 : -1;
    const reachX = clamp(tx - side * 34, 30, WORLD.W - 30);
    const reachY = t.depthY;
    const dx = reachX - h.x;
    const dy = reachY - h.depthY;
    const near = Math.abs(dx) < 7 && Math.abs(dy) < 7;

    if (!near) {
      h.treatProgress = 0;
      h.aiState = 'chase';
      h.state = 'run';
      h.moveToward(reachX, reachY, h.runSpeed || cfg.runSpeed, dt);
      // Face direction of movement already handled by moveToward.
      return;
    }

    // At the patient's side: snap neatly and wait until they are on the ground.
    h.x = reachX;
    h.depthY = reachY;
    h.dir = tx >= h.x ? 1 : -1;
    const movingTarget = t.state === 'ragdoll' || t.state === 'gettingUp';
    if (movingTarget) {
      h.aiState = 'wait';
      h.state = 'idle';
      h.pts = h.computePose('idle');
      if (!h.waitLineAt || this.time - h.waitLineAt > 2.3) {
        h.waitLineAt = this.time;
        const lines = h.role === 'doctor'
          ? ['Hold on, I have you!', 'Stay with me!', 'Help is right here.']
          : ['Hang in there!', 'We got you!', 'Easy now, easy.'];
        h.say(pick(lines), { priority: 3, ttl: 2.1 });
      }
      return;
    }

    if (h.state !== 'treat') {
      h.state = 'treat';
      h.treatProgress = 0;
      const line = h.role === 'doctor' ? pick(DOCTOR_LINES) : pick(MEDIC_LINES);
      h.say(line, { priority: 4, ttl: 2.4 });
      this.sfx.pop();
    }
    h.aiState = 'treat';
    h.state = 'treat';
    h.pts = h.computePose('treat');
    h.treating = t;
    t.claimedBy = h;
    t.beingTreatedBy = h;
    t.holdStill = true;
    h.treatProgress = (h.treatProgress || 0) + dt / (h.treatDur || cfg.treatDur || 2.2);

    if (h.treatProgress >= 1) {
      const wasCritical = !!(t.critical || t.needsHelp);
      h.treating = null;
      h.claimedTarget = null;
      h.treatProgress = 0;
      h.state = 'idle';
      h.aiState = 'idle';
      h.pts = h.computePose('idle');
      if (t.claimedBy === h) t.claimedBy = null;
      if (t.beingTreatedBy === h) t.beingTreatedBy = null;
      t.receiveTreatment(h);
      if (h.role === 'doctor' && h.forcedTarget === t) h.forcedTarget = null;
      this.onRescue(t, h, wasCritical);
      if (cfg.medic) h.aiWait = 0;
    }
  }

  updateDoctorPatrol(d, dt) {
    // Return to the clinic if wandered far, otherwise potter about outside it.
    const homeX = DOCTOR_HOME.x + 55;
    const homeY = 648;
    const farFromHome = Math.abs(d.x - homeX) > 150 || Math.abs(d.depthY - homeY) > 14;
    if (farFromHome) {
      if (d.depthY < 700 && d.depthY > 620) {
        // Run along the sidewalk back toward the clinic.
        d.dir = homeX >= d.x ? 1 : -1;
        d.x += d.dir * Math.min(Math.abs(homeX - d.x), 150 * dt);
        d.y = undefined;
        d.depthY += clamp(homeY - d.depthY, -70 * dt, 70 * dt);
        d.state = 'run';
        d.phase += dt * 11;
        d.pts = d.computePose('run');
      } else {
        d.moveToward(homeX, homeY, 170, dt);
      }
      return;
    }
    if (d.depthY > 654) {
      d.depthY = Math.max(homeY, d.depthY - 80 * dt);
    }
    d.wanderTimer = (d.wanderTimer ?? 3) - dt;
    if (d.wanderTimer <= 0) {
      d.wanderTimer = rand(5.5, 2.4);
      d.wanderX = clamp(DOCTOR_HOME.x + rand(105, -105), DOCTOR_HOME.min, DOCTOR_HOME.max);
      if (!d.bubble && chance(0.5)) d.say(pick(DOCTOR_IDLE_LINES), { priority: 1, ttl: 2.4 });
    }
    const dx = (d.wanderX ?? homeX) - d.x;
    if (Math.abs(dx) > 8) {
      d.dir = dx > 0 ? 1 : -1;
      d.x += d.dir * Math.min(Math.abs(dx), 44 * dt);
      d.state = 'walk';
      d.phase += dt * 4.8;
      d.pts = d.computePose('walk');
    } else {
      d.state = 'idle';
      d.pts = d.computePose('idle');
      if (!d.bubble && (!d.nextChat || this.time > d.nextChat)) {
        d.nextChat = this.time + rand(13, 7);
        if (chance(0.5)) d.say(pick(DOCTOR_IDLE_LINES), { priority: 1, ttl: 2.4 });
      }
    }
  }

  updateMedicStandby(h, dt) {
    const amb = this.amb;
    if (!amb || amb.state !== 'parked') {
      h.state = 'idle';
      h.pts = h.computePose('idle');
      return;
    }
    const sx = clamp(amb.x - amb.dir * (150 + (h.id % 2 ? 26 : 0)), 40, WORLD.W - 40);
    const sy = 652;
    h.aiState = 'standby';
    const dx = sx - h.x;
    const dy = sy - h.depthY;
    if (Math.abs(dx) > 12 || Math.abs(dy) > 8) {
      h.state = 'run';
      h.moveToward(sx, sy, 150, dt);
      return;
    }
    h.x = sx;
    h.depthY = sy;
    h.dir = amb.dir;
    h.state = 'idle';
    h.pts = h.computePose('idle');
    if (!h.bubble && this.time > (h.nextChat || 0)) {
      h.nextChat = this.time + rand(9, 5);
      if (chance(0.55)) {
        h.say(pick(['Standing by!', 'All patched up here.', 'Who needs a hand?', 'Easy does it, Maple Street.']), { priority: 1, ttl: 2.1 });
      }
    }
  }

  updateMedicReturn(h, dt) {
    const amb = this.amb;
    if (!amb || amb.state !== 'parked') {
      h.state = 'idle';
      h.pts = h.computePose('idle');
      return;
    }
    const rearX = clamp(amb.x - amb.dir * 118, 36, WORLD.W - 36);
    const dx = rearX - h.x;
    const dy = 652 - h.depthY;
    if (Math.abs(dx) > 12 || Math.abs(dy) > 8) {
      h.state = 'run';
      h.moveToward(rearX, 652, 170, dt);
      h.aiWait = 0;
      return;
    }
    h.x = rearX;
    h.depthY = 652;
    h.dir = amb.dir;
    h.state = 'idle';
    h.pts = h.computePose('idle');
    h.aiWait = (h.aiWait || 0) + dt;
    if (h.aiWait > 0.55) {
      this.removeRagdoll(h);
      h.boarded = true;
      amb.boardedCount = (amb.boardedCount || 0) + 1;
      this.sfx.pop();
    }
  }

  onRescue(target, healer, wasCritical, transported = false) {
    const tx = clamp(target.x, 30, WORLD.W - 30);
    const ty = clamp(target.depthY - 95, 80, 760);
    target.activeRescue = true;
    if (wasCritical) {
      this.rescues++;
      this.combo = this.comboTimer > 0 ? this.combo + 1 : 0;
      this.comboTimer = 11;
      const bonus = Math.min(this.combo, 4) * 25;
      const pts = 100 + bonus + (transported ? 50 : 0);
      this.score += pts;
      this.spawnConfetti(tx, target.depthY - 40, 22);
      this.addFloater(tx, ty, `+${pts}${transported ? ' RIDE!' : ' RESCUED!'}`, '#1a9e98', 24);
      this.sfx.heal();
      const who = healer ? (healer.role === 'doctor' ? 'Dr. Wren' : healer.name) : 'Ambulance';
      this.showToast(`${target.name} patched up by ${who}!`, 'rescue', 'RESCUED');
      if (bonus > 0) {
        this.addFloater(tx, ty - 30, `COMBO x${this.combo + 1}`, '#f05b45', 15);
      }
      if (this.rescues === TARGET_RESCUES) {
        this.sfx.fanfare();
        this.showToast('Goal met! Keep going for a higher score!', 'rescue', 'SHIFT GOAL');
      }
    } else {
      this.assists++;
      this.score += 35;
      this.addFloater(tx, ty, '+35 PATCHED UP', '#b3711f', 17);
      this.sfx.pop();
    }
    target.say(pick(['Good as new! Mostly.', 'Back on my feet!', 'Ten out of ten, would not recommend.', 'I feel fantastic! Relatively.']), { priority: 4, ttl: 2.4 });
    this.updateHud(true);
  }

  // -------------------------------------------------------------------------
  // AMBULANCE
  // -------------------------------------------------------------------------
  pickAmbulancePatient() {
    const center = this.visibleCenter();
    const cands = this.ragdolls.filter((r) =>
      !r.removed && !r.dead && !r.isResponder && !r.grabbed && !r.bandaged && !r.cuffed && !r.arrested &&
      (r.critical || r.needsHelp) && r.state !== 'gettingUp' &&
      (!r.claimedBy || r.claimedBy === null));
    if (!cands.length) return null;
    cands.sort((a, b) => {
      const ax = a.isDynamic() ? a.bodyCenter().x : a.x;
      const bx = b.isDynamic() ? b.bodyCenter().x : b.x;
      return Math.abs(ax - center) - Math.abs(bx - center);
    });
    return cands[0];
  }

  callAmbulance() {
    if (this.state !== 'playing') return;
    this.sfx.unlock();
    const amb = this.amb;
    if (!amb.available) {
      this.sfx.click();
      if (amb.state === 'off') {
        this.showToast(`Ambulance back in ${Math.ceil(amb.cooldown)}s.`, 'warn', 'STAND BY');
      } else if (amb.state === 'enroute') {
        this.showToast('Ambulance is already on the way!', 'info', 'EN ROUTE');
      } else if (amb.state === 'parked') {
        this.showToast('Ambulance is parked on scene.', 'info', 'ON SCENE');
      } else {
        this.showToast('Ambulance is heading back to the station.', 'info', 'DEPARTING');
      }
      return;
    }
    const target = this.pickAmbulancePatient();
    if (!target) {
      this.sfx.click();
      const anyInjured = this.ragdolls.some((r) => !r.isResponder && !r.removed && !r.dead && !r.bandaged && !r.cuffed && !r.arrested && (r.critical || r.needsHelp || r.state === 'limp'));
      this.showToast(anyInjured ? 'Dr. Wren already has this one covered!' : 'All quiet on Maple Street — nobody needs a ride yet!', 'info', 'ALL QUIET');
      return;
    }
    const cx = target.isDynamic() ? target.bodyCenter().x : target.x;
    let parkX = cx + 175;
    if (parkX > WORLD.W - 235) parkX = cx - 175;
    parkX = clamp(parkX, 235, WORLD.W - 235);
    const distL = parkX + 360;
    const distR = WORLD.W + 360 - parkX;
    const fromLeft = distL <= distR;
    amb.state = 'enroute';
    amb.focusX = cx;
    amb.focusTarget = target;
    amb.focusName = target.name;
    amb.dir = fromLeft ? 1 : -1;
    amb.x = fromLeft ? -360 : WORLD.W + 360;
    amb.targetX = parkX;
    amb.speed = 200;
    amb.cooldown = 0;
    amb.parkedAt = 0;
    amb.medics = [];
    amb.boardedCount = 0;
    this.sirenTimer = 0.12;
    this.sfx.dispatch();
    this.sfx.whoosh();
    this.showToast(`Ambulance dispatched for ${target.name}!`, 'info', '911 CALL');
  }

  parkAmbulance() {
    const amb = this.amb;
    amb.state = 'parked';
    amb.speed = 0;
    amb.parkedAt = this.time;
    amb.medics = [];
    amb.boardedCount = 0;
    const rearX = clamp(amb.x - amb.dir * 118, 40, WORLD.W - 40);
    for (let i = 0; i < 2; i++) {
      const m = new Ragdoll(this, {
        role: 'paramedic', variant: i === 0 ? 'A' : 'B',
        x: rearX + (i === 0 ? -12 : 18) * amb.dir, depthY: 652,
        dir: amb.dir, special: true, speed: 30,
      });
      m.ambRef = amb;
      m.treating = null;
      m.claimedTarget = null;
      m.treatProgress = 0;
      m.treatDur = 2.5;
      m.aiState = 'respond';
      m.aiWait = 0;
      m.nextChat = this.time + rand(7, 3);
      m.say(pick(MEDIC_ARRIVE_LINES), { priority: 4, ttl: 2.3 });
      amb.medics.push(m);
      this.ragdolls.push(m);
    }
    this.sfx.pop();
    this.showToast('Paramedics on scene!', 'info', 'AMBULANCE');
  }

  updateAmbulance(dt) {
    const amb = this.amb;
    if (!amb) return;
    if (amb.cooldown > 0) amb.cooldown = Math.max(0, amb.cooldown - dt);
    if (amb.state === 'off') return;

    if (amb.state === 'enroute' || amb.state === 'departing') {
      this.sirenTimer -= dt;
      if (this.sirenTimer <= 0) {
        this.sirenTimer = 0.34;
        this.sirenHigh = !this.sirenHigh;
        if (this.sfx.ctx && !this.sfx.muted) this.sfx.sirenBlip(this.sirenHigh);
      }
    }

    if (amb.state === 'enroute') {
      const dx = amb.targetX - amb.x;
      const dirSign = dx >= 0 ? 1 : -1;
      if (Math.abs(dx) < 5) {
        amb.x = amb.targetX;
        this.parkAmbulance();
        return;
      }
      const brake = 760;
      const stopDist = Math.max(0, Math.abs(dx) - 3);
      const tgt = clamp(Math.sqrt(2 * brake * stopDist) + 24, 45, 560);
      if (amb.speed < tgt) amb.speed = Math.min(tgt, amb.speed + 560 * dt);
      else amb.speed = Math.max(tgt, amb.speed - brake * dt);
      amb.x += dirSign * amb.speed * dt;
      amb.dir = dirSign;
      amb.wheelAngle += (amb.speed * dt) / 19.5;
      return;
    }

    if (amb.state === 'parked') {
      amb.speed = 0;
      const parkedFor = this.time - amb.parkedAt;
      let active = amb.medics.filter((m) => !m.removed);
      if (parkedFor > 23 && active.length) {
        for (const m of active) {
          this.cancelHealerAction(m);
          this.removeRagdoll(m);
        }
        active = [];
      }
      if (active.length === 0 && parkedFor > 1.15) {
        amb.state = 'departing';
        amb.dir = amb.x > WORLD.W / 2 ? 1 : -1;
        amb.targetX = amb.dir === 1 ? WORLD.W + 430 : -430;
        amb.speed = 0;
        this.sirenTimer = 0;
        this.showToast('Ambulance heading back to the station.', 'info', 'DEPARTING');
      } else if (amb.focusTarget && !amb.focusTarget.removed && amb.focusTarget.bandaged && parkedFor > 2) {
        // focus handled
      }
      return;
    }

    if (amb.state === 'departing') {
      const dx = amb.targetX - amb.x;
      if (Math.abs(dx) < 18) {
        amb.state = 'off';
        amb.speed = 0;
        amb.cooldown = 6;
        amb.medics = [];
        amb.targetX = 0;
        amb.focusTarget = null;
        return;
      }
      if (Math.abs(dx) > 210) amb.speed = Math.min(340, amb.speed + 520 * dt);
      const dirSign = dx >= 0 ? 1 : -1;
      amb.dir = dirSign;
      amb.x += dirSign * amb.speed * dt;
      amb.wheelAngle += (amb.speed * dt) / 19.5;
    }
  }

  dispatchDoctor() {
    if (this.state !== 'playing') return;
    this.sfx.unlock();
    const d = this.doctor;
    if (!d || d.dead || d.removed) {
      this.sfx.click();
      const wait = Math.max(1, Math.ceil(this.doctorRespawnTimer || this.doctorRespawnDelay || 5));
      this.showToast(`Dr. Wren is down! A replacement arrives in ${wait}s.`, 'warn', 'DOCTOR DOWN');
      return;
    }
    if (d.isDynamic() || d.state === 'gettingUp') {
      this.sfx.click();
      this.showToast('Dr. Wren is down! Give her a moment to dust off.', 'warn', 'DOCTOR DOWN');
      return;
    }
    if (d.treating || d.state === 'treat') {
      this.sfx.click();
      const name = d.treating ? d.treating.name : 'a patient';
      this.showToast(`Dr. Wren is already treating ${name}.`, 'info', 'DOCTOR BUSY');
      return;
    }
    if (d.dispatched) {
      this.sfx.click();
      this.showToast('Dr. Wren is already sprinting there!', 'info', 'ON THE WAY');
      return;
    }
    if (d.cd > 0) {
      this.sfx.click();
      return;
    }
    const target = this.findTarget(d, 6000, false);
    if (!target) {
      this.sfx.click();
      const handled = this.ragdolls.some((r) => !r.isResponder && !r.removed && !r.dead && !r.bandaged && !r.cuffed && !r.arrested && (r.critical || r.needsHelp) && r.claimedBy);
      this.showToast(
        handled ? 'The paramedics already have this one covered!' : 'Dr. Wren: Everyone looks fine for now!',
        'info', handled ? 'COVERED' : 'ALL CLEAR',
      );
      return;
    }
    d.dispatched = true;
    d.forcedTarget = target;
    d.cd = 4;
    d.treating = target;
    d.claimedTarget = target;
    d.treatProgress = 0;
    d.treatDur = 2.15;
    d.runSpeed = 225;
    target.claimedBy = d;
    d.say(pick(['On my way!', 'Doctor coming through!', "I'm on it!"]), { priority: 4, ttl: 1.9 });
    this.sfx.dispatch();
    this.sfx.whoosh();
    this.showToast(`Dr. Wren is running to ${target.name}!`, 'info', 'DOCTOR');
    this.updateHud(true);
  }

  // -------------------------------------------------------------------------
  // POLICE & CRIMINALS
  // -------------------------------------------------------------------------
  pickRoleVariant(role) {
    const list = ROLE_LOOKS[role];
    if (!list) return undefined;
    const uses = this.variantUses && this.variantUses[role] ? this.variantUses[role] : {};
    const active = new Set(this.ragdolls
      .filter((r) => !r.removed && r.role === role && r.look)
      .map((r) => r.look.name));
    let best = 0;
    let bestScore = Infinity;
    for (let i = 0; i < list.length; i++) {
      const name = list[i].name;
      const score = (uses[name] || 0) * 10 + (active.has(name) ? 4 : 0);
      if (score < bestScore) { bestScore = score; best = i; }
    }
    const chosen = list[best].name;
    uses[chosen] = (uses[chosen] || 0) + 1;
    if (this.variantUses) this.variantUses[role] = uses;
    return best;
  }

  spawnOfficer(opts = {}) {
    const variant = opts.variant ?? this.pickRoleVariant('police');
    const x = clamp(opts.x ?? rand(WORLD.W - 320, 320), 64, WORLD.W - 64);
    const depthY = opts.depthY ?? rand(654, 642);
    const cop = new Ragdoll(this, {
      role: 'police', x, depthY, dir: opts.dir ?? (x < WORLD.W / 2 ? 1 : -1),
      special: true, speed: 44, variant, state: 'idle',
    });
    cop.aiState = 'patrol';
    cop.targetCriminal = null;
    cop.escortDir = 0;
    cop.waitTime = 0;
    cop.patrolMin = clamp(opts.patrolMin ?? (x - 240), 70, WORLD.W - 70);
    cop.patrolMax = clamp(opts.patrolMax ?? (x + 240), 70, WORLD.W - 70);
    if (cop.patrolMin > cop.patrolMax) [cop.patrolMin, cop.patrolMax] = [cop.patrolMax, cop.patrolMin];
    cop.patrolTarget = rand(cop.patrolMax, cop.patrolMin);
    cop.wanderTimer = rand(4.5, 1.8);
    cop.chaseTalkCd = rand(1.5, 0.4);
    cop.nextChat = this.time + rand(11, 4);
    this.ragdolls.push(cop);
    return cop;
  }

  spawnCriminal(opts = {}) {
    const variant = opts.variant ?? this.pickRoleVariant('criminal');
    const x = clamp(opts.x ?? rand(WORLD.W - 160, 160), 46, WORLD.W - 46);
    const depthY = opts.depthY ?? rand(653, 640);
    const crook = new Ragdoll(this, {
      role: 'criminal', x, depthY, dir: opts.dir ?? (chance(0.5) ? 1 : -1),
      special: true, speed: 40, variant, state: 'idle',
    });
    crook.aiState = 'search';
    crook.crimeType = opts.crimeType || pick(['snatch', 'shakedown', 'spook', 'snatch', 'shakedown']);
    crook.victim = null;
    crook.claimedByCop = null;
    crook.actionTimer = 0;
    crook.strutTimer = 0;
    crook.searchDelay = opts.searchDelay ?? 0;
    crook.spookCd = rand(1.5, 0.7);
    crook.fleeTalkCd = 0;
    crook.bragged = false;
    crook.crimeCount = 0;
    crook.wanted = false;
    this.crimeCount++;
    this.ragdolls.push(crook);
    return crook;
  }

  spawnInitialLawAndOrder() {
    // Three officers on the beat, spaced across Maple Street.
    this.spawnOfficer({ x: 500, depthY: 647, patrolMin: 280, patrolMax: 820, dir: 1 });
    this.spawnOfficer({ x: 1600, depthY: 650, patrolMin: 1380, patrolMax: 1880, dir: -1 });
    this.spawnOfficer({ x: 2600, depthY: 646, patrolMin: 2300, patrolMax: 2860, dir: -1 });

    // Two crooks already casing the sidewalks when the shift begins.
    const c1 = this.spawnCriminal({ x: 1070, depthY: 648, dir: 1, crimeType: 'snatch', searchDelay: 1.2 });
    const c2 = this.spawnCriminal({ x: 2100, depthY: 647, dir: -1, crimeType: 'shakedown', searchDelay: 1.8 });
    c1.say(pick(CRIMINAL_LINES), { priority: 1, ttl: 2.0 });
    c2.say(pick(CRIMINAL_LINES), { priority: 1, ttl: 2.0 });
  }

  spawnCrimeWave() {
    const center = this.visibleCenter();
    const cops = this.ragdolls.filter((r) => !r.removed && r.role === 'police');
    let x = clamp(center + rand(560, -560), 100, WORLD.W - 100);
    for (let i = 0; i < 8; i++) {
      if (!cops.some((p) => Math.abs(p.x - x) < 230)) break;
      x = clamp(center + rand(820, -820), 100, WORLD.W - 100);
    }
    const crook = this.spawnCriminal({ x, depthY: rand(654, 640), dir: chance(0.5) ? 1 : -1 });
    crook.say(pick(['Heh heh heh...', 'Maple Street, here I come!', 'Time to cause some trouble.']), { priority: 2, ttl: 2.3 });
    this.spawnDust(x, crook.depthY, 6);
    this.crimeToast(`${crook.name} just showed up to cause trouble!`, 'warn', 'SUSPECT');
    return crook;
  }

  crimeToast(text, kind = 'warn', badge = 'MAPLE ST PD') {
    if (this.time - this.toastAt < 1.8) return;
    this.showToast(text, kind, badge);
  }

  updateLawAndOrder(dt) {
    if (this.state !== 'playing') return;
    const cops = [];
    const crooks = [];
    for (const r of this.ragdolls) {
      if (r.removed || r.dead) continue;
      if (r.role === 'police') cops.push(r);
      else if (r.role === 'criminal') crooks.push(r);
    }

    this.assignPoliceTargets(cops, crooks);
    for (const cop of cops) this.updateOfficer(cop, dt);
    for (const crook of crooks) this.updateCriminal(crook, dt, cops);

    // Dispatch a backup officer if crooks are still unclaimed.
    this.backupCd = Math.max(0, this.backupCd - dt);
    const borrowed = this.ragdolls.filter((r) =>
      !r.removed && !r.dead && r.role === 'criminal' && !r.arrested && !r.claimedByCop &&
      (r.wanted || r.aiState === 'menace'));
    const liveCops = this.ragdolls.filter((r) => !r.removed && !r.dead && r.role === 'police');
    if (borrowed.length > 0 && liveCops.length < 5 && this.backupCd <= 0) {
      const leftSide = borrowed[0].x < WORLD.W / 2;
      const bx = leftSide ? 66 : WORLD.W - 66;
      const cop = this.spawnOfficer({
        x: bx, dir: leftSide ? 1 : -1,
        patrolMin: leftSide ? 70 : WORLD.W - 560,
        patrolMax: leftSide ? 560 : WORLD.W - 70,
      });
      cop.say('Backup! On my way!', { priority: 3, ttl: 2.2 });
      this.crimeToast('Officer backup responding on Maple Street!', 'info', 'BACKUP');
      this.sfx.sirenBlip(true);
      this.backupCd = 4.5;
    }

    // New troublemakers keep trickling onto the street.
    this.crimeTimer -= dt;
    if (this.crimeTimer <= 0) {
      const active = this.ragdolls.filter((r) => !r.removed && !r.dead && r.role === 'criminal' && !r.arrested).length;
      const maxActive = this.time > 55 ? 5 : 4;
      if (active < maxActive) {
        this.spawnCrimeWave();
        this.crimeTimer = this.time > 55 ? rand(11.5, 8.0) : rand(13.5, 9.5);
      } else {
        this.crimeTimer = rand(3.5, 2.2);
      }
    }

    // Siren chirps while a chase is visible.
    this.chaseBlipCd = Math.max(0, this.chaseBlipCd - dt);
    if (this.chaseBlipCd <= 0) {
      const chaseOn = cops.some((c) => !c.removed && !c.isDynamic() && c.targetCriminal &&
        !c.targetCriminal.arrested && Math.abs(c.x - (this.camX + this.viewW / 2)) < this.viewW * 0.6);
      if (chaseOn) {
        this.chaseBlipCd = rand(1.6, 0.8);
        this.sfx.sirenBlip(chance(0.5));
      } else {
        this.chaseBlipCd = 0.4;
      }
    }
  }

  assignPoliceTargets(cops, crooks) {
    for (const r of crooks) r.claimedByCop = null;
    for (const cop of cops) {
      if (cop.removed || cop.dead) continue;
      const t = cop.targetCriminal;
      if (!t || t.removed || t.dead) { cop.targetCriminal = null; continue; }
      const downCop = cop.isDynamic() || cop.grabbed;
      // A knocked-down or grabbed officer drops the pursuit so a colleague can step in.
      if (downCop) { cop.targetCriminal = null; continue; }
      if (!t.cuffed && (t.grabbed || t.critical || t.needsHelp)) {
        cop.targetCriminal = null;
        continue;
      }
      if (t.arrested && !t.cuffed) { cop.targetCriminal = null; continue; }
      if (t.claimedByCop && t.claimedByCop !== cop) { cop.targetCriminal = null; continue; }
      t.claimedByCop = cop;
    }

    for (const cop of cops) {
      if (cop.removed || cop.dead || cop.targetCriminal || cop.isDynamic() || cop.state === 'gettingUp') continue;
      let best = null;
      let bestScore = Infinity;
      for (const r of crooks) {
        if (r.removed || r.dead || r.claimedByCop) continue;
        if (r.arrested && !r.cuffed) continue;
        if (!r.cuffed) {
          // Only pursue suspects who have actually committed a crime.
          if (!r.wanted && !r.loot && !(r.crimeCount > 0)) continue;
          if (r.grabbed || r.critical || r.needsHelp) continue;
        }
        const d = Math.abs(r.x - cop.x) + Math.abs(r.depthY - cop.depthY) * 0.4;
        const emergency = r.wanted || r.loot;
        const notice = r.cuffed ? 3200 : emergency ? 2200 : 300;
        if (!r.cuffed && d > notice) continue;
        const score = d - (r.cuffed ? 1400 : 0) - (r.wanted ? 260 : 0) - (r.loot ? 90 : 0);
        if (score < bestScore) { bestScore = score; best = r; }
      }
      if (best) {
        cop.targetCriminal = best;
        best.claimedByCop = cop;
        cop.waitTime = 0;
        cop.aiState = best.cuffed ? 'escort' : 'chase';
      }
    }
  }

  updateOfficer(cop, dt) {
    if (cop.removed || cop.dead || cop.isDynamic() || cop.state === 'gettingUp') return;
    cop.chaseTalkCd = Math.max(0, (cop.chaseTalkCd || 0) - dt);
    const target = cop.targetCriminal;
    if (target && (target.removed || target.dead)) {
      cop.targetCriminal = null;
      return;
    }

    if (target && target.cuffed) {
      this.escortSuspect(cop, target, dt);
      return;
    }

    if (target) {
      cop.waitTime = (cop.waitTime || 0) + dt;
      const tx = target.isDynamic() ? target.bodyCenter().x : target.x;
      const ty = target.depthY;
      const dx = tx - cop.x;
      const dy = ty - cop.depthY;

      // Close enough to slap the cuffs on.
      if (!target.isDynamic()) {
        if (Math.abs(dx) <= 36 && Math.abs(dy) <= 26) {
          this.arrestCriminal(cop, target, false);
          return;
        }
      } else if (target.state === 'down' && !target.critical && !target.needsHelp && !target.grabbed) {
        if (Math.abs(dx) <= 38 && Math.abs(dy) <= 26) {
          this.arrestCriminal(cop, target, true);
          return;
        }
      } else if (target.state === 'down' && Math.abs(dx) <= 38 && Math.abs(dy) <= 26) {
        // Wait beside a badly hurt suspect until medics patch them up.
        cop.dir = dx >= 0 ? 1 : -1;
        cop.state = 'idle';
        cop.pts = cop.computePose('idle');
        return;
      }

      // Sprint after the suspect, stopping at arm's reach.
      const reachX = clamp(tx - sign(tx - cop.x) * 16, 35, WORLD.W - 35);
      const dloc = Math.hypot(reachX - cop.x, ty - cop.depthY);
      if (dloc > 3) {
        cop.aiState = 'chase';
        cop.moveToward(reachX, ty, 244, dt);
        cop.state = 'run';
        cop.pts = cop.computePose('run');
      } else {
        cop.dir = dx >= 0 ? 1 : -1;
        cop.depthY = ty;
        cop.state = 'idle';
        cop.pts = cop.computePose('idle');
      }
      if (Math.abs(dx) < 430 && cop.chaseTalkCd <= 0 && !cop.bubble) {
        cop.chaseTalkCd = rand(2.8, 1.8);
        cop.say(pick(POLICE_CHASE_LINES), { priority: 3, ttl: 2.0 });
      }
      // Re-check after moving this frame.
      if (!target.isDynamic()) {
        if (Math.abs(target.x - cop.x) <= 36 && Math.abs(target.depthY - cop.depthY) <= 26) {
          this.arrestCriminal(cop, target, false);
        }
      } else if (target.state === 'down' && !target.critical && !target.needsHelp && !target.grabbed &&
                 Math.abs(target.x - cop.x) <= 40 && Math.abs(target.depthY - cop.depthY) <= 26) {
        this.arrestCriminal(cop, target, true);
      }
      return;
    }

    this.patrolOfficer(cop, dt);
  }

  patrolOfficer(cop, dt) {
    cop.aiState = 'patrol';
    const tx = cop.patrolTarget ?? clamp(cop.x + 120, cop.patrolMin, cop.patrolMax);
    const dx = tx - cop.x;
    if (Math.abs(dx) < 8) {
      cop.wanderTimer = (cop.wanderTimer ?? 2) - dt;
      cop.dir = dx >= 0 ? 1 : -1;
      cop.state = 'idle';
      cop.pts = cop.computePose('idle');
      if (cop.wanderTimer <= 0) {
        cop.wanderTimer = rand(5.5, 2.4);
        cop.patrolTarget = rand(cop.patrolMax, cop.patrolMin);
      }
    } else {
      cop.dir = dx > 0 ? 1 : -1;
      cop.x += cop.dir * Math.min(Math.abs(dx), 44 * dt);
      const ty = 647 + (cop.id % 5) - 2;
      cop.depthY += clamp(ty - cop.depthY, -60 * dt, 60 * dt);
      cop.state = 'walk';
      cop.phase += dt * 4.6;
      cop.pts = cop.computePose('walk');
    }
    if (!cop.bubble && this.time > (cop.nextChat || 0)) {
      cop.nextChat = this.time + rand(16, 8);
      if (chance(0.55)) {
        let line = pick(POLICE_PATROL_LINES);
        const nearCrook = this.ragdolls.find((r) => !r.removed && !r.dead && r.role === 'criminal' && !r.arrested && !r.cuffed && Math.abs(r.x - cop.x) < 280);
        if (nearCrook) line = pick([`I've got my eye on you, ${nearCrook.name}.`, 'Keep it moving, pal.', 'No funny business on my beat.']);
        cop.say(line, { priority: 1, ttl: 2.2 });
      }
    }
  }

  escortSuspect(cop, crook, dt) {
    if (crook.removed || crook.dead) {
      cop.targetCriminal = null;
      return;
    }
    if (!cop.escortDir) {
      cop.escortDir = crook.x < WORLD.W / 2 ? -1 : 1;
      if (Math.abs(crook.x - WORLD.W / 2) < 180) cop.escortDir = cop.x <= crook.x ? -1 : 1;
    }
    const dir = cop.escortDir;

    // Pause the perp-walk if the suspect is grabbed or knocked into ragdoll physics,
    // but hurry over to where they landed so the escort can pick back up.
    const gap = 48;
    if (crook.grabbed || crook.isDynamic()) {
      const waitX = clamp(crook.x - dir * gap, 46, WORLD.W - 46);
      const dx = waitX - cop.x;
      cop.dir = crook.x >= cop.x ? 1 : -1;
      cop.depthY += clamp(crook.depthY - cop.depthY, -110 * dt, 110 * dt);
      if (Math.abs(dx) > 8) {
        cop.x += Math.sign(dx) * Math.min(Math.abs(dx), 176 * dt);
        cop.state = 'run';
        cop.phase += dt * 9.4;
        cop.pts = cop.computePose('run');
      } else {
        cop.state = 'idle';
        cop.pts = cop.computePose('idle');
      }
      return;
    }

    // If an interruption separated them, hustle back alongside the suspect first.
    const besideX = clamp(crook.x - dir * gap, 46, WORLD.W - 46);
    const rejoinDx = besideX - cop.x;
    if (Math.abs(rejoinDx) > 18) {
      cop.x += Math.sign(rejoinDx) * Math.min(Math.abs(rejoinDx), 188 * dt);
      cop.depthY += clamp(crook.depthY - cop.depthY, -110 * dt, 110 * dt);
      cop.dir = rejoinDx > 0 ? 1 : -1;
      cop.state = 'run';
      cop.phase += dt * 9.4;
      cop.pts = cop.computePose('run');
      crook.depthY = cop.depthY + 0.6;
      crook.dir = dir;
      crook.state = 'cuffed';
      crook.pts = crook.computePose('cuffed');
      return;
    }

    const speed = 142;
    if ((dir < 0 && cop.x <= 59) || (dir > 0 && cop.x >= WORLD.W - 59)) {
      // Booked at the edge of the beat.
      this.removeRagdoll(crook);
      crook.cuffed = true;
      cop.loot = false;
      this.addFloater(clamp(cop.x + dir * 24, 56, WORLD.W - 56), 792, 'BOOKED!', '#3f71b5', 20);
      this.crimeToast(`${crook.name} was hauled off to the station!`, 'info', 'BOOKED');
      this.sfx.pop();
      cop.targetCriminal = null;
      cop.escortDir = 0;
      cop.aiState = 'patrol';
      cop.dir = -dir;
      cop.patrolMin = dir < 0 ? 70 : WORLD.W - 420;
      cop.patrolMax = dir < 0 ? 420 : WORLD.W - 70;
      cop.patrolTarget = clamp(cop.x - dir * 240, cop.patrolMin, cop.patrolMax);
      cop.wanderTimer = rand(4, 2);
      return;
    }
    cop.x = clamp(cop.x + dir * speed * dt, 58, WORLD.W - 58);
    cop.depthY += clamp(648 - cop.depthY, -70 * dt, 70 * dt);
    cop.dir = dir;
    cop.state = 'walk';
    cop.phase += dt * 6.2;
    cop.pts = cop.computePose('walk');

    crook.x = clamp(cop.x + dir * gap, 26, WORLD.W - 26);
    crook.depthY = cop.depthY + 0.6;
    crook.dir = dir;
    crook.state = 'cuffed';
    crook.phase += dt * 6.2;
    crook.pts = crook.computePose('cuffed');
  }

  arrestCriminal(cop, crook, grounded = false) {
    if (!crook || crook.removed || crook.dead || crook.arrested) return;
    // Never cuff an innocent suspect who hasn't committed a crime.
    if (!crook.wanted && !crook.loot && !(crook.crimeCount > 0)) {
      cop.targetCriminal = null;
      return;
    }
    crook.arrested = true;
    crook.cuffed = true;
    crook.wanted = false;
    crook.critical = false;
    crook.needsHelp = false;
    crook.panicked = false;
    crook.panicTimer = 0;
    crook.cross = null;
    crook.aiState = 'cuffed';
    crook.escort = cop;
    crook.dir = cop.dir;
    crook.beingRobbedBy = null;
    this.cancelClaimFor(crook);
    if (crook.victim) {
      if (crook.victim.beingRobbedBy === crook) crook.victim.beingRobbedBy = null;
      crook.victim = null;
    }
    const hadLoot = !!crook.loot;
    if (hadLoot) {
      crook.loot = false;
      cop.loot = true;
    }
    cop.targetCriminal = crook;
    cop.aiState = 'escort';
    cop.escortDir = 0;
    cop.state = 'idle';
    cop.waitTime = 0;

    this.arrests++;
    this.sfx.cuff();
    this.addShake(3);
    this.addFloater(crook.x, Math.max(280, crook.depthY - 128), pick(['BUSTED!', 'CUFFED!', 'GOTCHA!']), '#3f71b5', 24);
    if (hadLoot) this.addFloater(crook.x + rand(22, -22), Math.max(260, crook.depthY - 152), 'LOOT RECOVERED!', '#b3711f', 15);
    crook.say(pick(CRIMINAL_CAUGHT_LINES), { priority: 5, ttl: 2.8 });
    cop.say(pick(POLICE_ARREST_LINES), { priority: 4, ttl: 2.6 });

    const cheer = this.ragdolls.filter((r) => r !== crook && r !== cop && !r.removed && !r.isResponder && !r.isSuspect &&
      !r.cuffed && r.state !== 'ragdoll' && r.state !== 'down' && !r.grabbed && Math.abs(r.x - crook.x) < 300);
    if (cheer.length) pick(cheer).say(pick(CITIZEN_BUSTED_LINES), { priority: 2, ttl: 2.2 });

    if (grounded && (crook.state === 'down' || crook.state === 'ragdoll')) {
      // Cuffed on the pavement; they'll wobble back up and be marched off.
      crook.state = 'down';
      crook.getupDelay = 0.45;
      crook.downTimer = 0.3;
    } else {
      crook.state = 'cuffed';
      crook.phase = 0;
      crook.pts = crook.computePose('cuffed');
    }
    this.crimeToast(`${cop.name} busted ${crook.name}!`, 'info', 'ARREST');
  }

  pickCriminalVictim(c) {
    let best = null;
    let bestScore = Infinity;
    const cops = this.ragdolls.filter((r) => r.role === 'police' && !r.removed && !r.isDynamic() && r.state !== 'gettingUp');
    for (const r of this.ragdolls) {
      if (r === c || r.removed || r.dead) continue;
      if (r.isResponder || r.isSuspect) continue;
      if (r.cuffed || r.arrested || r.grabbed) continue;
      if (r.isDynamic() || r.state === 'gettingUp' || r.holdStill) continue;
      if (r.depthY > WORLD.CURB_Y + 8) continue;
      if (r.panicTimer > 1.2) continue;
      if (r.robCooldown > 0 || r.eventWalker) continue;
      if (r.cross && (r.cross.phase === 'down' || r.cross.phase === 'linger')) continue;
      if (!['walk', 'idle', 'limp', 'run'].includes(r.state)) continue;
      // Pick marks who aren't standing right next to a patrolling officer.
      if (cops.some((cop) => Math.abs(cop.x - r.x) < 230)) continue;
      const dx = Math.abs(r.x - c.x);
      if (dx > 520) continue;
      const score = dx + (r.state === 'limp' ? -30 : 0);
      if (score < bestScore) { bestScore = score; best = r; }
    }
    return best;
  }

  spookNearbyCitizens(c, dt, radius = 120, chanceRate = 0.5) {
    c.spookCd = (c.spookCd ?? 0) - dt;
    if (c.spookCd > 0) return;
    const cands = this.ragdolls.filter((r) =>
      !r.removed && !r.dead && r !== c && !r.isResponder && !r.isSuspect && !r.cuffed && !r.grabbed &&
      r.panicTimer <= 0 && r.robCooldown <= 0 && !r.holdStill &&
      r !== c.victim && !r.beingRobbedBy &&
      ['walk', 'idle', 'limp'].includes(r.state) &&
      r.depthY <= WORLD.CURB_Y + 8 &&
      Math.abs(r.x - c.x) < radius);
    if (!cands.length) { c.spookCd = 0.35; return; }
    if (!chance(chanceRate)) { c.spookCd = 0.35; return; }
    c.spookCd = rand(1.5, 0.85);
    const v = pick(cands);
    v.panicTimer = rand(4.2, 2.8);
    v.panicFromX = c.x;
    v.panicked = true;
    if (!v.bubble) v.say(pick(CITIZEN_PANIC_LINES), { priority: 3, ttl: 2.2 });
  }

  resolveCrime(c, v) {
    c.actionTimer = 0;
    c.bragged = false;
    const type = c.crimeType;
    if (v) {
      if (v.beingRobbedBy === c) v.beingRobbedBy = null;
      v.robCooldown = 10;
      v.panicTimer = rand(4.8, 3.6);
      v.panicFromX = c.x;
      v.panicked = true;
      v.cross = null;
    }
    c.victim = null;
    c.crimeCount = (c.crimeCount || 0) + 1;
    c.wanted = true;
    const tx = v ? v.x : c.x;
    const ty = v ? v.depthY : c.depthY;
    if (type === 'snatch' || type === 'shakedown') {
      c.loot = true;
      c.aiState = 'strut';
      c.strutTimer = rand(4.2, 2.4);
      c.dir = chance(0.5) ? 1 : -1;
      c.say(pick(['Heh heh heh...', 'Easy money!', 'What a haul!']), { priority: 3, ttl: 2.0 });
      this.spawnDust(tx, ty, 5);
      this.addFloater(tx, ty - 104, type === 'snatch' ? 'SNATCHED!' : 'SHAKEDOWN!', '#c23b6b', 20);
      this.crimeToast(type === 'snatch'
        ? `${c.name} snatched a bag on Maple Street!`
        : `${c.name} is shaking down folks on Maple Street!`, 'danger', 'CROOK');
      this.sfx.pop();
    } else {
      c.aiState = 'search';
      c.searchDelay = rand(0.8, 0.3);
      this.addFloater(tx, ty - 104, pick(['EEK!', 'YIKES!', 'RUN!']), '#c23b6b', 19);
      this.crimeToast(`${c.name} is terrorising Maple Street!`, 'danger', 'CROOK');
      this.sfx.whoosh();
    }
    c.crimeType = pick(['snatch', 'shakedown', 'spook', 'snatch', 'shakedown']);
    if (v) this.reactBystanders(v, 1, CITIZEN_PANIC_LINES);
  }

  updateCriminal(c, dt, cops) {
    if (c.removed || c.arrested || c.dead) return;
    if (c.isDynamic() || c.state === 'gettingUp') {
      if (c.victim) {
        if (c.victim.beingRobbedBy === c) c.victim.beingRobbedBy = null;
        c.victim = null;
      }
      return;
    }
    let v = c.victim;
    if (v && (v.removed || v.isDynamic() || v.grabbed || v.robCooldown > 0 || v.cuffed || v.isResponder || v.isSuspect || v.depthY > WORLD.CURB_Y + 10)) {
      if (v.beingRobbedBy === c) v.beingRobbedBy = null;
      c.victim = null;
      v = null;
      c.actionTimer = 0;
    }

    // Bolting from the law takes priority over any caper.
    let chaser = null;
    let nearCop = null;
    let nearCopD = Infinity;
    for (const cop of cops) {
      if (cop.removed || cop.isDynamic() || cop.state === 'gettingUp') continue;
      if (cop.targetCriminal === c) { chaser = cop; break; }
      const d = Math.abs(cop.x - c.x);
      if (d < nearCopD) { nearCopD = d; nearCop = cop; }
    }
    const fleeRange = c.wanted ? 430 : 140;
    const threat = chaser || (nearCop && nearCopD < fleeRange ? nearCop : null);
    if (threat) {
      if (v) {
        if (v.beingRobbedBy === c) v.beingRobbedBy = null;
        c.victim = null;
        v = null;
        c.actionTimer = 0;
      }
      c.aiState = 'flee';
      const away = c.x >= threat.x ? 1 : -1;
      if (c.x < 62) c.dir = 1;
      else if (c.x > WORLD.W - 62) c.dir = -1;
      else c.dir = away;
      c.x = clamp(c.x + c.dir * 160 * dt, 36, WORLD.W - 36);
      c.depthY += clamp(648 - c.depthY, -80 * dt, 80 * dt);
      c.state = 'run';
      c.phase += dt * 12.5;
      c.pts = c.computePose('run');
      c.spookCd = Math.max(c.spookCd ?? 0, 0.4);
      c.fleeTalkCd = Math.max(0, (c.fleeTalkCd || 0) - dt);
      if (c.fleeTalkCd <= 0 && !c.bubble) {
        c.fleeTalkCd = rand(3.8, 2.2);
        c.say(chaser ? pick(['Run! It\'s the fuzz!', 'Cheese it!', 'You\'ll never catch me!']) : pick(CRIMINAL_LINES), { priority: 3, ttl: 2.0 });
      }
      this.spookNearbyCitizens(c, dt, 105, 0.45);
      return;
    }
    c.fleeTalkCd = Math.max(0, (c.fleeTalkCd || 0) - dt);
    c.searchDelay = Math.max(0, (c.searchDelay || 0) - dt);
    if (c.searchDelay > 0) {
      c.state = 'idle';
      c.pts = c.computePose('idle');
      return;
    }

    // Sauntering off with the loot.
    if (c.aiState === 'strut') {
      c.strutTimer -= dt;
      c.x += c.dir * 46 * dt;
      if (c.x > WORLD.W - 70) { c.x = WORLD.W - 70; c.dir = -1; }
      else if (c.x < 70) { c.x = 70; c.dir = 1; }
      c.depthY += clamp(648 - c.depthY, -70 * dt, 70 * dt);
      c.state = 'walk';
      c.phase += dt * 4.8;
      c.pts = c.computePose('walk');
      this.spookNearbyCitizens(c, dt, 140, 0.55);
      if (c.strutTimer <= 0) c.aiState = 'search';
      if (!c.bubble && chance(dt * 0.35)) {
        c.say(pick(['Heh heh heh...', 'Easy money!', 'What a haul!', 'Maple Street\'s my piggy bank!']), { priority: 1, ttl: 2.2 });
      }
      return;
    }

    // Mid-crime: lean in and grab the goods.
    if (c.aiState === 'menace' && v) {
      c.actionTimer += dt;
      const dx = v.x - c.x;
      c.dir = dx >= 0 ? 1 : -1;
      c.x += clamp(v.x - c.x - c.dir * 34, -24 * dt, 24 * dt);
      c.depthY += clamp(v.depthY - c.depthY, -50 * dt, 50 * dt);
      c.state = 'menace';
      c.pts = c.computePose('menace');
      if (!c.bragged) {
        c.bragged = true;
        c.say(pick(CRIMINAL_CRIME_LINES[c.crimeType] || CRIMINAL_LINES), { priority: 4, ttl: 2.2 });
        v.say(pick(CITIZEN_ROBBED_LINES), { priority: 4, ttl: 2.2 });
        v.dir = c.dir;
      }
      if (c.actionTimer >= 0.62) this.resolveCrime(c, v);
      return;
    }

    // Pick a mark, then move in.
    if (!v) {
      v = this.pickCriminalVictim(c);
      if (v) {
        c.victim = v;
        v.beingRobbedBy = c;
        c.actionTimer = 0;
        c.bragged = false;
        c.aiState = 'search';
      }
    }
    if (!v) {
      c.aiState = 'search';
      c.x += c.dir * 34 * dt;
      if (c.x > WORLD.W - 80) { c.x = WORLD.W - 80; c.dir = -1; }
      else if (c.x < 80) { c.x = 80; c.dir = 1; }
      c.depthY += clamp(648 - c.depthY, -50 * dt, 50 * dt);
      c.state = 'walk';
      c.phase += dt * 4.2;
      c.pts = c.computePose('walk');
      this.spookNearbyCitizens(c, dt, 130, 0.5);
      if (!c.bubble && chance(dt * 0.25)) {
        c.say(pick(['Heh heh heh...', 'Who\'s got loose pockets?', 'Trouble, anyone?']), { priority: 1, ttl: 2.0 });
      }
      return;
    }

    const dx = v.x - c.x;
    const dir = dx >= 0 ? 1 : -1;
    const wantX = v.x - dir * 36;
    const sp = c.crimeType === 'snatch' ? 118 : 86;
    const ddx = wantX - c.x;
    const ddy = v.depthY - c.depthY;
    const closeX = Math.abs(ddx) <= 4;
    const closeY = Math.abs(ddy) <= 5;
    if (!closeX) {
      c.dir = ddx > 0 ? 1 : -1;
      c.x += c.dir * Math.min(Math.abs(ddx), sp * dt);
    }
    if (!closeY) c.depthY += clamp(ddy, -sp * dt, sp * dt);
    c.phase += dt * (sp > 100 ? 9.6 : 7.2);
    c.state = sp > 100 ? 'run' : 'walk';
    c.pts = c.computePose(c.state);
    this.spookNearbyCitizens(c, dt, c.state === 'run' ? 120 : 95, 0.55);
    if (closeX && closeY) {
      c.aiState = 'menace';
      c.actionTimer = 0;
      c.bragged = false;
      c.dir = dx >= 0 ? 1 : -1;
    }
  }

  // -------------------------------------------------------------------------
  // HUD / TOASTS / MINIMAP
  // -------------------------------------------------------------------------
  showToast(text, kind = 'info', badge = 'NEWS') {
    const el = this.ui.ticker;
    if (!el) return;
    this.toastAt = this.time;
    el.className = `ticker show kind-${kind}`;
    el.replaceChildren();
    const b = document.createElement('span');
    b.className = 'toast-badge';
    b.textContent = badge;
    const t = document.createElement('span');
    t.className = 'toast-text';
    t.textContent = text;
    el.append(b, t);
    if (this.tickerTimeout) clearTimeout(this.tickerTimeout);
    this.tickerTimeout = setTimeout(() => {
      el.classList.remove('show');
    }, 3300);
  }

  updateHud(force = false) {
    const ui = this.ui;
    if (!ui || !ui.timer) return;
    const prev = this.prevUi;

    const left = Math.max(0, SHIFT_LENGTH - this.time);
    const timerText = formatTime(left);
    if (force || prev.timer !== timerText) {
      prev.timer = timerText;
      ui.timer.textContent = timerText;
      const frac = left / SHIFT_LENGTH;
      ui.timerFill.style.transform = `scaleY(${clamp(frac, 0, 1)})`;
      ui.timerFill.parentElement.parentElement.classList.toggle('low', left <= 15);
    }

    if (force || prev.rescues !== this.rescues) {
      const old = prev.rescues ?? 0;
      prev.rescues = this.rescues;
      ui.rescueCount.textContent = `${this.rescues}/${TARGET_RESCUES}`;
      if (ui.rescuePips.children.length !== TARGET_RESCUES) {
        ui.rescuePips.replaceChildren();
        for (let i = 0; i < TARGET_RESCUES; i++) ui.rescuePips.append(document.createElement('i'));
      }
      [...ui.rescuePips.children].forEach((el, i) => {
        const on = i < this.rescues;
        el.classList.toggle('on', on);
        if (on && i >= old && i === this.rescues - 1 && !force) {
          el.classList.remove('pop');
          void el.offsetWidth;
          el.classList.add('pop');
        } else if (!on) {
          el.classList.remove('pop');
        }
      });
      ui.timer.closest('.hud').classList.toggle('goal-met', this.rescues >= TARGET_RESCUES);
    }

    if (force || prev.arrests !== this.arrests) {
      prev.arrests = this.arrests;
      if (ui.arrestCount) ui.arrestCount.textContent = String(this.arrests);
    }

    if (force || prev.score !== this.score) {
      prev.score = this.score;
      ui.score.textContent = String(this.score);
    }

    // Doctor button.
    const d = this.doctor;
    if (d) {
      let dSub = 'Dr. Wren · ready';
      let dDisabled = false;
      let dBusy = false;
      if (d.isDynamic() || d.state === 'gettingUp') {
        dSub = 'Dr. Wren is down!';
        dDisabled = true;
      } else if (d.treating) {
        dBusy = true;
        dSub = d.state === 'treat'
          ? `Treating ${d.treating.name}…`
          : `Running to ${d.treating.name}…`;
        dDisabled = true;
      } else if (d.dispatched) {
        dBusy = true;
        dSub = 'Sprinting across Maple St…';
        dDisabled = true;
      } else if (d.cd > 0) {
        dSub = `Back in ${d.cd.toFixed(1)}s`;
        dDisabled = true;
      }
      if (this.state !== 'playing') dDisabled = true;
      if (force || prev.dSub !== dSub) {
        prev.dSub = dSub;
        ui.doctorSub.textContent = dSub;
      }
      if (force || prev.dDis !== dDisabled) {
        prev.dDis = dDisabled;
        ui.doctorBtn.disabled = dDisabled;
      }
      const dPct = d.cd > 0 ? clamp(d.cd / (d.cdMax || 4), 0, 1) * 100 : (dBusy ? 100 : 0);
      if (force || prev.dPct !== Math.round(dPct)) {
        prev.dPct = Math.round(dPct);
        ui.doctorCd.style.width = `${dPct}%`;
      }
      if (force || prev.dBusy !== dBusy) {
        prev.dBusy = dBusy;
        ui.doctorBtn.classList.toggle('busy', dBusy);
      }
    }

    // Ambulance button.
    const amb = this.amb;
    if (amb) {
      let aSub = 'Ready to roll';
      let aDisabled = false;
      let aBusy = false;
      let aPct = 0;
      if (amb.state === 'enroute') {
        aSub = amb.focusName ? `On the way to ${amb.focusName}` : 'On the way!';
        aDisabled = true;
        aBusy = true;
        aPct = 100;
      } else if (amb.state === 'parked') {
        aSub = 'Paramedics on scene!';
        aDisabled = true;
        aBusy = true;
        aPct = 100;
      } else if (amb.state === 'departing') {
        aSub = 'Back to the station…';
        aDisabled = true;
        aBusy = true;
        aPct = 100;
      } else if (amb.cooldown > 0) {
        aSub = `Back in ${Math.ceil(amb.cooldown)}s`;
        aDisabled = true;
        aPct = clamp(amb.cooldown / 6, 0, 1) * 100;
      }
      if (this.state !== 'playing') aDisabled = true;
      if (force || prev.aSub !== aSub) {
        prev.aSub = aSub;
        ui.ambulanceSub.textContent = aSub;
      }
      if (force || prev.aDis !== aDisabled) {
        prev.aDis = aDisabled;
        ui.ambulanceBtn.disabled = aDisabled;
      }
      if (force || prev.aPct !== Math.round(aPct)) {
        prev.aPct = Math.round(aPct);
        ui.ambulanceCd.style.width = `${aPct}%`;
      }
      if (force || prev.aBusy !== aBusy) {
        prev.aBusy = aBusy;
        ui.ambulanceBtn.classList.toggle('busy', aBusy);
      }
    }
  }

  buildMinimapBase() {
    const c = document.createElement('canvas');
    c.width = 440;
    c.height = 100;
    const g = c.getContext('2d');
    const sky = g.createLinearGradient(0, 0, 0, 64);
    sky.addColorStop(0, '#ffd69f');
    sky.addColorStop(0.65, '#f5ad7f');
    sky.addColorStop(1, '#e9957a');
    g.fillStyle = sky;
    g.fillRect(0, 0, 440, 100);

    // Stylised skyline blocks.
    let seed = 1337;
    const rnd = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let x = -6; x < 446;) {
      const w = 12 + rnd() * 22;
      const h = 14 + rnd() * 28;
      g.fillStyle = rnd() > 0.45 ? '#54425f' : '#6a5572';
      g.fillRect(x, 56 - h, w, h + 2);
      g.fillStyle = 'rgba(255,235,173,0.85)';
      for (let wy = 56 - h + 5; wy < 52; wy += 7) {
        for (let wx = x + 3; wx < x + w - 3; wx += 6) {
          if (rnd() > 0.45) g.fillRect(wx, wy, 2.2, 3);
        }
      }
      x += w + 1;
    }
    // Sidewalk.
    g.fillStyle = '#ecd6af';
    g.fillRect(0, 56, 440, 9);
    g.strokeStyle = 'rgba(33,29,46,0.55)';
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(0, 56.5);
    g.lineTo(440, 56.5);
    g.moveTo(0, 65);
    g.lineTo(440, 65);
    g.stroke();
    // Road.
    g.fillStyle = '#3d3f58';
    g.fillRect(0, 65, 440, 35);
    g.fillStyle = 'rgba(248,233,202,0.55)';
    for (let x = 4; x < 440; x += 16) g.fillRect(x, 82, 9, 1.6);
    // Crosswalks.
    g.fillStyle = 'rgba(250,236,211,0.78)';
    for (const cw of CROSSWALKS) {
      const mx = (cw / WORLD.W) * 440;
      for (let i = 0; i < 5; i++) g.fillRect(mx - 5, 68 + i * 6, 10, 3);
    }
    // Buildings outlines.
    g.fillStyle = 'rgba(33,29,46,0.22)';
    g.fillRect(0, 92, 440, 8);
    this.miniBase = c;
  }

  drawMinimap() {
    const cv = this.ui.minimapCanvas;
    if (!cv || !this.miniBase) return;
    const g = cv.getContext('2d');
    const mw = cv.width;
    const mh = cv.height;
    g.clearRect(0, 0, mw, mh);
    g.drawImage(this.miniBase, 0, 0, mw, mh);
    const mapX = (x) => clamp((x / WORLD.W) * mw, 0, mw);
    const mapY = (depthY) => clamp(62 + ((depthY - 610) / 260) * 28, 58, 96);

    // Camera viewport.
    const vx = mapX(this.camX);
    const vw = Math.max(8, (this.viewW / WORLD.W) * mw);
    g.fillStyle = 'rgba(255,248,233,0.16)';
    g.fillRect(vx, 0, vw, mh);
    g.strokeStyle = '#211d2e';
    g.lineWidth = 4;
    g.strokeRect(vx, 1.5, Math.min(vw, mw - vx - 1.5), mh - 3);
    g.strokeStyle = '#fff8e9';
    g.lineWidth = 2;
    g.strokeRect(vx, 1.5, Math.min(vw, mw - vx - 1.5), mh - 3);

    // Vehicles.
    for (const car of this.cars) {
      const cx = mapX(car.x);
      const cy = mapY(car.groundY);
      g.fillStyle = car.wrecked ? '#e4483b' : car.role === 'driveby' ? '#a56bff' : car.role === 'speeder' || car.eventName === 'hitrun' ? '#f05b45' : 'rgba(255,248,233,0.85)';
      g.fillRect(cx - 3, cy - 1.6, 6, 3.2);
    }

    // Ambulance.
    const amb = this.amb;
    if (amb && amb.state !== 'off') {
      const ax = mapX(amb.x);
      g.fillStyle = '#fff8e9';
      g.strokeStyle = '#211d2e';
      g.lineWidth = 1.4;
      g.beginPath();
      g.roundRect(ax - 6, 86, 12, 6, 2);
      g.fill();
      g.stroke();
      g.fillStyle = '#e4483b';
      g.fillRect(ax - 1, 87.5, 2, 3);
    }

    // People.
    for (const r of this.ragdolls) {
      if (r.removed) continue;
      const x = mapX(r.x);
      const y = mapY(r.depthY);
      if (r.critical && !r.isResponder) {
        const pulse = 2.4 + Math.sin(this.realTime * 7 + r.id) * 0.9;
        g.fillStyle = 'rgba(228,72,59,0.34)';
        g.beginPath();
        g.arc(x, y, 5.5 + pulse, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = '#e4483b';
        g.strokeStyle = '#211d2e';
        g.lineWidth = 1.2;
        g.beginPath();
        g.arc(x, y, 3.4, 0, Math.PI * 2);
        g.fill();
        g.stroke();
      } else if (r.isSuspect) {
        if (!r.cuffed && r.wanted && Math.floor((this.realTime || 0) * 3 + r.id) % 2 === 0) {
          g.strokeStyle = '#d23c82';
          g.lineWidth = 1.6;
          g.beginPath();
          g.arc(x, y, 5.4, 0, Math.PI * 2);
          g.stroke();
        }
        g.fillStyle = r.cuffed ? '#c98aa9' : '#c72e78';
        g.strokeStyle = '#fff8e9';
        g.lineWidth = 1.4;
        g.beginPath();
        g.arc(x, y, 3.2, 0, Math.PI * 2);
        g.fill();
        g.stroke();
      } else if (r.role === 'police') {
        g.fillStyle = '#1f4f8f';
        g.strokeStyle = '#fff8e9';
        g.lineWidth = 1.5;
        g.beginPath();
        g.arc(x, y, 3.6, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        g.fillStyle = '#f3c43f';
        g.beginPath();
        g.arc(x, y, 1.3, 0, Math.PI * 2);
        g.fill();
      } else if (r.isResponder) {
        g.fillStyle = r.role === 'doctor' ? '#1a9e98' : '#3f71b5';
        g.strokeStyle = '#fff8e9';
        g.lineWidth = 1.4;
        g.beginPath();
        g.arc(x, y, 3.4, 0, Math.PI * 2);
        g.fill();
        g.stroke();
      } else if (r.bandaged) {
        g.fillStyle = '#83d6b4';
        g.beginPath();
        g.arc(x, y, 2.4, 0, Math.PI * 2);
        g.fill();
      } else if (r.state === 'limp' || r.injury > 0.15) {
        g.fillStyle = '#f3b53f';
        g.beginPath();
        g.arc(x, y, 2.4, 0, Math.PI * 2);
        g.fill();
      } else {
        g.fillStyle = 'rgba(255,248,233,0.92)';
        g.strokeStyle = 'rgba(33,29,46,0.65)';
        g.lineWidth = 1;
        g.beginPath();
        g.arc(x, y, 2.1, 0, Math.PI * 2);
        g.fill();
        g.stroke();
      }
    }
  }

  // -------------------------------------------------------------------------
  // RENDER
  // -------------------------------------------------------------------------
  render() {
    const ctx = this.ctx;
    const dpr = this.dpr;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#2a2438';
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

    const scale = this.viewScale * dpr;
    let sx = 0;
    let sy = 0;
    if (this.shake > 0 && this.state === 'playing') {
      const s = this.shake;
      sx = rand(s, -s);
      sy = rand(s * 0.65, -s * 0.65);
    }
    ctx.setTransform(scale, 0, 0, scale, (-this.camX + sx) * scale, (-this.camY + sy) * scale);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    if (this.bg) {
      ctx.drawImage(this.bg.canvas, 0, 0, this.bg.canvas.width, this.bg.canvas.height, 0, 0, WORLD.W, WORLD.H);
      // The camera lifts the world above the control bar; carry the asphalt
      // gradient down behind the bar so there is never a blank band.
      const viewBottom = this.camY + this.viewH;
      if (viewBottom > WORLD.H) {
        const g = ctx.createLinearGradient(0, WORLD.H, 0, viewBottom);
        g.addColorStop(0, '#33344b');
        g.addColorStop(1, '#2c2d43');
        ctx.fillStyle = g;
        ctx.fillRect(0, WORLD.H, WORLD.W, viewBottom - WORLD.H);
      }
    }

    const left = this.camX - 160;
    const right = this.camX + this.viewW + 160;
    const list = [];

    for (const r of this.ragdolls) {
      if (r.removed) continue;
      let minX;
      let maxX;
      if (r.isDynamic() && r.pts) {
        minX = Infinity;
        maxX = -Infinity;
        for (const p of r.pts) {
          if (p.x < minX) minX = p.x;
          if (p.x > maxX) maxX = p.x;
        }
      } else {
        minX = r.x - 80;
        maxX = r.x + 80;
      }
      if (maxX < left || minX > right) continue;
      list.push({ type: 'ragdoll', y: r.depthY + (r.isDynamic() ? 0.9 : 0.4), ref: r });
    }
    for (const car of this.cars) {
      if (car.x + 190 < left || car.x - 190 > right) continue;
      list.push({ type: 'car', y: car.groundY + 0.25, ref: car });
    }
    const amb = this.amb;
    if (amb && amb.state !== 'off' && amb.x + 180 > left && amb.x - 180 < right) {
      list.push({ type: 'amb', y: amb.groundY + 0.34, ref: amb });
    }
    list.sort((a, b) => a.y - b.y);

    for (const item of list) {
      if (item.type === 'ragdoll') {
        drawRagdollWorld(ctx, item.ref, this.time);
      } else if (item.type === 'car') {
        ctx.save();
        ctx.globalAlpha = item.ref.fade ?? 1;
        drawCar(ctx, item.ref, this.time);
        ctx.restore();
      } else {
        drawAmbulance(ctx, item.ref, this.time);
      }
    }

    this.drawParticles(ctx);
    this.drawFloaters(ctx);
    this.drawDragIndicator(ctx);

    // Speech bubbles on top of the world.
    for (const r of this.ragdolls) {
      if (r.removed || !r.bubble) continue;
      const bx = r.pts && r.pts[0] ? r.pts[0].x : r.x;
      if (bx < left - 40 || bx > right + 40) continue;
      drawBubbleWorld(ctx, r, this.camX, this.viewW, this.camY);
    }
  }

  drawParticles(ctx) {
    for (const p of this.particles) {
      const a = clamp((p.life / p.maxLife) * 1.8, 0, 1);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot || 0);
      if (p.type === 'smoke' || p.type === 'dust') {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(0, 0, p.size, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.type === 'spark') {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 3.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(-(p.vx || 0) * 0.035, -(p.vy || 0) * 0.035);
        ctx.stroke();
      } else if (p.type === 'star') {
        ctx.fillStyle = p.color;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
          const ang = (i * Math.PI) / 4;
          const rr = i % 2 === 0 ? p.size : p.size * 0.42;
          const px = Math.cos(ang) * rr;
          const py = Math.sin(ang) * rr;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (p.type === 'paint') {
        ctx.fillStyle = p.color;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(0, 0, p.size * 0.65, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (p.type === 'confetti' || p.type === 'debris') {
        ctx.fillStyle = p.color;
        ctx.strokeStyle = INK;
        ctx.lineWidth = p.type === 'confetti' ? 1.2 : 1.6;
        const w = p.size * (p.type === 'confetti' ? 1.25 : 0.8);
        const h = p.size * (p.type === 'confetti' ? 0.55 : 0.72);
        ctx.beginPath();
        ctx.roundRect(-w / 2, -h / 2, w, h, 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  drawFloaters(ctx) {
    for (const f of this.floaters) {
      const age = f.maxLife - f.life;
      const pop = age < 0.16 ? lerp(0.55, 1.12, age / 0.16) : 1;
      const alpha = clamp(f.life / 0.32, 0, 1);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(f.x + Math.sin((f.wobble + age) * 6) * 4, f.y);
      ctx.rotate(Math.sin((f.wobble + age) * 5) * 0.05 - 0.03);
      ctx.scale(pop, pop);
      ctx.font = `800 ${f.size}px ${FONT.display}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 6;
      ctx.strokeText(f.text, 0, 0);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, 0, 0);
      ctx.restore();
    }
  }

  drawDragIndicator(ctx) {
    const d = this.drag;
    if (!d || !d.r.pts) return;
    const p = d.r.pts[d.idx];
    if (!p) return;
    const pulse = 1 + Math.sin(this.realTime * 10) * 0.12;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.globalAlpha = 0.92;
    // Dashed tether from pointer to grab point.
    ctx.strokeStyle = 'rgba(255,248,233,0.85)';
    ctx.lineWidth = 3;
    ctx.setLineDash([4, 6]);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(this.pointer.wx - p.x, this.pointer.wy - p.y);
    ctx.stroke();
    ctx.setLineDash([]);
    // Grab ring.
    ctx.strokeStyle = INK;
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.arc(0, 0, 15 * pulse, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#f3b53f';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(0, 0, 15 * pulse, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

// Thin wrappers keep draw imports local and bubbling consistent.
import { drawRagdoll, drawRagdollBubble } from './ragdoll-draw.js';

function drawRagdollWorld(ctx, r, now) {
  drawRagdoll(ctx, r, now);
}

function drawBubbleWorld(ctx, r, camX, viewW, camY) {
  drawRagdollBubble(ctx, r, camX, viewW, camY);
}

