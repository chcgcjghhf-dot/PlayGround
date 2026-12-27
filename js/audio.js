// Tiny WebAudio synth. No assets, no autoplay: everything starts after a gesture.
export class Sfx {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.unlocked = false;
    this.noiseBuffer = null;
  }

  unlock() {
    if (this.unlocked) {
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.55;
      this.master.connect(this.ctx.destination);
      const len = this.ctx.sampleRate * 1.2;
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      this.noiseBuffer = buf;
      this.unlocked = true;
    } catch {
      this.ctx = null;
    }
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(muted ? 0 : 0.55, this.ctx.currentTime, 0.02);
    }
  }

  tone({ freq = 440, to = freq, dur = 0.15, type = 'sine', vol = 0.15, delay = 0, curve = 'exp' }) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (curve === 'exp') osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), t0 + dur);
    else osc.frequency.linearRampToValueAtTime(Math.max(20, to), t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.03);
  }

  noise({ dur = 0.2, vol = 0.2, delay = 0, freq = 900, q = 0.8, type = 'lowpass' }) {
    if (!this.ctx || this.muted || !this.noiseBuffer) return;
    const t0 = this.ctx.currentTime + delay;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.setValueAtTime(freq, t0);
    filter.frequency.exponentialRampToValueAtTime(Math.max(60, freq * 0.25), t0 + dur);
    filter.Q.value = q;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter).connect(gain).connect(this.master);
    src.start(t0);
    src.stop(t0 + dur + 0.02);
  }

  click() {
    this.tone({ freq: 640, to: 420, dur: 0.07, type: 'triangle', vol: 0.12 });
  }

  grab() {
    this.tone({ freq: 240, to: 420, dur: 0.1, type: 'sine', vol: 0.12 });
  }

  whoosh() {
    this.noise({ dur: 0.18, vol: 0.1, freq: 1500, type: 'bandpass', q: 0.6 });
  }

  horn() {
    this.tone({ freq: 392, to: 370, dur: 0.32, type: 'square', vol: 0.055 });
    this.tone({ freq: 494, to: 466, dur: 0.32, type: 'square', vol: 0.045, delay: 0.01 });
  }

  bump() {
    this.tone({ freq: 150, to: 70, dur: 0.16, type: 'sine', vol: 0.22 });
    this.noise({ dur: 0.12, vol: 0.15, freq: 700 });
  }

  crash() {
    this.noise({ dur: 0.55, vol: 0.42, freq: 1800, q: 0.5 });
    this.noise({ dur: 0.28, vol: 0.28, freq: 500, delay: 0.01 });
    this.tone({ freq: 160, to: 42, dur: 0.45, type: 'sawtooth', vol: 0.26 });
    this.tone({ freq: 900, to: 240, dur: 0.2, type: 'square', vol: 0.06, delay: 0.03 });
    this.tone({ freq: 660, to: 920, dur: 0.12, type: 'triangle', vol: 0.08, delay: 0.28 });
  }

  thud() {
    this.tone({ freq: 120, to: 55, dur: 0.14, type: 'sine', vol: 0.2 });
    this.noise({ dur: 0.08, vol: 0.1, freq: 420 });
  }

  splat() {
    this.noise({ dur: 0.14, vol: 0.25, freq: 1200, q: 1.2, type: 'bandpass' });
    this.tone({ freq: 220, to: 90, dur: 0.12, type: 'triangle', vol: 0.16 });
  }

  pop() {
    this.tone({ freq: 420, to: 880, dur: 0.1, type: 'sine', vol: 0.12 });
  }

  cuff() {
    // Two quick metallic clicks as the cuffs snap shut.
    this.noise({ dur: 0.05, vol: 0.16, freq: 3200, q: 2.4, type: 'bandpass' });
    this.tone({ freq: 1500, to: 1180, dur: 0.07, type: 'triangle', vol: 0.075 });
    this.noise({ dur: 0.05, vol: 0.14, freq: 2700, q: 2.2, type: 'bandpass', delay: 0.09 });
    this.tone({ freq: 1240, to: 900, dur: 0.1, type: 'triangle', vol: 0.075, delay: 0.09 });
  }

  heal() {
    this.tone({ freq: 523, to: 523, dur: 0.16, type: 'sine', vol: 0.11 });
    this.tone({ freq: 659, to: 659, dur: 0.16, type: 'sine', vol: 0.1, delay: 0.09 });
    this.tone({ freq: 784, to: 1046, dur: 0.24, type: 'sine', vol: 0.11, delay: 0.18 });
  }

  dispatch() {
    this.tone({ freq: 440, to: 660, dur: 0.16, type: 'sawtooth', vol: 0.08 });
    this.tone({ freq: 660, to: 880, dur: 0.2, type: 'sawtooth', vol: 0.08, delay: 0.16 });
  }

  sirenBlip(high = true) {
    this.tone({ freq: high ? 760 : 610, to: high ? 780 : 620, dur: 0.34, type: 'triangle', vol: 0.055 });
  }

  score() {
    this.tone({ freq: 660, to: 660, dur: 0.1, type: 'triangle', vol: 0.1 });
    this.tone({ freq: 990, to: 1320, dur: 0.22, type: 'sine', vol: 0.11, delay: 0.08 });
  }

  fanfare() {
    const notes = [523, 659, 784, 1046, 1318];
    notes.forEach((f, i) => this.tone({ freq: f, to: f, dur: 0.24, type: 'triangle', vol: 0.12, delay: i * 0.11 }));
  }

  sadTrombone() {
    this.tone({ freq: 330, to: 280, dur: 0.22, type: 'sawtooth', vol: 0.07 });
    this.tone({ freq: 280, to: 200, dur: 0.3, type: 'sawtooth', vol: 0.07, delay: 0.22 });
    this.tone({ freq: 200, to: 110, dur: 0.42, type: 'sawtooth', vol: 0.07, delay: 0.52 });
  }
}
