// Tiny WebAudio synth: every sound is made on the spot, no audio files, no
// network. Silent until the first gesture, and never throws in a headless
// browser.
export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return;
    }
    try {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return;
      this.ctx = new Ctor();
    } catch {
      this.ctx = null;
    }
  }

  tone(freq, dur, type, vol, slideTo) {
    if (this.muted || !this.ctx) return;
    try {
      const t0 = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
      gain.gain.setValueAtTime(vol, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    } catch {
      // A sound that cannot play is never a reason to break the game.
    }
  }

  catch() { this.tone(660, 0.09, 'sine', 0.12, 990); }
  gold() { this.tone(880, 0.12, 'triangle', 0.14, 1320); this.tone(1320, 0.16, 'sine', 0.08, 1760); }
  ash() { this.tone(140, 0.25, 'sawtooth', 0.16, 60); }
  stoke() { this.tone(220, 0.3, 'sawtooth', 0.14, 880); }
  wave() { this.tone(523, 0.1, 'triangle', 0.12); setTimeout(() => this.tone(784, 0.14, 'triangle', 0.12), 90); }
  boss() { this.tone(98, 0.4, 'sawtooth', 0.16, 65); }
  over() { this.tone(392, 0.22, 'triangle', 0.14, 196); setTimeout(() => this.tone(196, 0.4, 'triangle', 0.14, 98), 200); }
  win() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => this.tone(f, 0.18, 'triangle', 0.13), i * 110)); }
}
