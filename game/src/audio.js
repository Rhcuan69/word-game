// Tiny WebAudio bleeps — no sound files, so the game stays self-contained.
// Everything is an oscillator through a gain envelope; the context is
// created on the first user gesture, so browsers never block it.

export class Sfx {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensure() {
    if (this.ctx === null) {
      try {
        const Ctor = window.AudioContext ?? window.webkitAudioContext;
        this.ctx = new Ctor();
      } catch {
        this.ctx = null;
      }
    }
    if (this.ctx !== null && this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  }

  tone(freq, seconds, type = 'sine', volume = 0.12, when = 0) {
    if (this.muted) return;
    const ctx = this.ensure();
    if (ctx === null) return;
    const t0 = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(volume, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + seconds + 0.02);
  }

  pick() {
    this.tone(660, 0.08, 'triangle', 0.1);
  }

  word() {
    this.tone(523, 0.1, 'triangle', 0.12);
    this.tone(659, 0.1, 'triangle', 0.12, 0.07);
    this.tone(784, 0.16, 'triangle', 0.12, 0.14);
  }

  bad() {
    this.tone(160, 0.18, 'sawtooth', 0.07);
  }

  life() {
    this.tone(392, 0.15, 'square', 0.08);
    this.tone(262, 0.3, 'square', 0.08, 0.12);
  }

  level() {
    this.tone(523, 0.09, 'triangle', 0.11);
    this.tone(659, 0.09, 'triangle', 0.11, 0.08);
    this.tone(784, 0.09, 'triangle', 0.11, 0.16);
    this.tone(1047, 0.2, 'triangle', 0.11, 0.24);
  }

  rush() {
    this.tone(880, 0.1, 'triangle', 0.12);
    this.tone(1175, 0.18, 'triangle', 0.12, 0.09);
  }

  over() {
    this.tone(392, 0.2, 'triangle', 0.11);
    this.tone(330, 0.2, 'triangle', 0.11, 0.18);
    this.tone(262, 0.4, 'triangle', 0.11, 0.36);
  }
}
