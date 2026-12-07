(function (global) {
  'use strict';

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.master = null;
      this.ambientGain = null;
      this.ambientStarted = false;
      this.muted = false;
    }

    init() {
      if (this.ctx) {
        if (this.ctx.state === 'suspended') {
          this.ctx.resume().catch(() => {});
        }
        return;
      }
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;

      this.ctx = new AudioCtx();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.65;
      this.master.connect(this.ctx.destination);
    }

    startAmbient() {
      this.init();
      if (!this.ctx || this.ambientStarted) return;
      this.ambientStarted = true;

      this.ambientGain = this.ctx.createGain();
      this.ambientGain.gain.value = 0.08;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 260;

      // Deep subterranean cavern harmonic drone
      const freqs = [55, 82.41, 110, 146.83];
      freqs.forEach((f, idx) => {
        const osc = this.ctx.createOscillator();
        const oscGain = this.ctx.createGain();
        osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
        osc.frequency.value = f;
        oscGain.gain.value = idx === 0 ? 0.45 : 0.16;

        // Subtle LFO modulation for breathing cavern resonance
        const lfo = this.ctx.createOscillator();
        const lfoGain = this.ctx.createGain();
        lfo.frequency.value = 0.09 + idx * 0.04;
        lfoGain.gain.value = 0.06;
        lfo.connect(lfoGain);
        lfoGain.connect(oscGain.gain);
        lfo.start();

        osc.connect(oscGain);
        oscGain.connect(filter);
        osc.start();
      });

      filter.connect(this.ambientGain);
      this.ambientGain.connect(this.master);
    }

    toggleMute() {
      this.muted = !this.muted;
      if (this.master && this.ctx) {
        this.master.gain.setTargetAtTime(this.muted ? 0 : 0.65, this.ctx.currentTime, 0.04);
      }
      return this.muted;
    }

    playFlash() {
      this.init();
      if (!this.ctx || this.muted) return;
      const t = this.ctx.currentTime;

      // Mechanical shutter click + high crystalline strobe pulse
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(1180, t);
      osc.frequency.exponentialRampToValueAtTime(340, t + 0.14);

      gain.gain.setValueAtTime(0.24, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);

      osc.connect(gain);
      gain.connect(this.master);
      osc.start(t);
      osc.stop(t + 0.17);
    }

    playGearFreeze(aligned, perfect) {
      this.init();
      if (!this.ctx || this.muted) return;
      const t = this.ctx.currentTime;

      const notes = perfect
        ? [523.25, 659.25, 783.99, 1046.5]
        : aligned
          ? [440, 554.37, 659.25]
          : [220, 185];

      notes.forEach((freq, i) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = aligned ? 'sine' : 'sawtooth';
        const start = t + i * 0.045;
        osc.frequency.setValueAtTime(freq, start);
        gain.gain.setValueAtTime(aligned ? 0.18 : 0.11, start);
        gain.gain.exponentialRampToValueAtTime(0.001, start + (perfect ? 0.42 : 0.25));
        osc.connect(gain);
        gain.connect(this.master);
        osc.start(start);
        osc.stop(start + 0.45);
      });
    }

    playCrossGap() {
      this.init();
      if (!this.ctx || this.muted) return;
      const t = this.ctx.currentTime;

      [587.33, 880].forEach((freq, i) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        const start = t + i * 0.07;
        osc.frequency.setValueAtTime(freq, start);
        gain.gain.setValueAtTime(0.18, start);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.28);
        osc.connect(gain);
        gain.connect(this.master);
        osc.start(start);
        osc.stop(start + 0.3);
      });
    }

    playGravityShift() {
      this.init();
      if (!this.ctx || this.muted) return;
      const t = this.ctx.currentTime;

      // Deep rotating sub sweep + resonant chime
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(160, t);
      osc.frequency.exponentialRampToValueAtTime(68, t + 0.35);

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(900, t);
      filter.frequency.exponentialRampToValueAtTime(180, t + 0.38);

      gain.gain.setValueAtTime(0.28, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.4);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.master);
      osc.start(t);
      osc.stop(t + 0.42);
    }

    playDamage() {
      this.init();
      if (!this.ctx || this.muted) return;
      const t = this.ctx.currentTime;

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(190, t);
      osc.frequency.exponentialRampToValueAtTime(52, t + 0.24);
      gain.gain.setValueAtTime(0.22, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.26);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(t);
      osc.stop(t + 0.27);
    }

    playJump() {
      this.init();
      if (!this.ctx || this.muted) return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(220, t);
      osc.frequency.exponentialRampToValueAtTime(420, t + 0.11);
      gain.gain.setValueAtTime(0.09, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(t);
      osc.stop(t + 0.13);
    }

    playCoreActivate() {
      this.init();
      if (!this.ctx || this.muted) return;
      const t = this.ctx.currentTime;
      [293.66, 440, 587.33, 880, 1174.66].forEach((freq, i) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        const s = t + i * 0.08;
        osc.frequency.setValueAtTime(freq, s);
        gain.gain.setValueAtTime(0.22, s);
        gain.gain.exponentialRampToValueAtTime(0.001, s + 0.65);
        osc.connect(gain);
        gain.connect(this.master);
        osc.start(s);
        osc.stop(s + 0.68);
      });
    }

    playLevelComplete() {
      this.init();
      if (!this.ctx || this.muted) return;
      const t = this.ctx.currentTime;
      [392.0, 493.88, 587.33, 783.99].forEach((freq, i) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        const s = t + i * 0.09;
        osc.frequency.setValueAtTime(freq, s);
        gain.gain.setValueAtTime(0.2, s);
        gain.gain.exponentialRampToValueAtTime(0.001, s + 0.45);
        osc.connect(gain);
        gain.connect(this.master);
        osc.start(s);
        osc.stop(s + 0.47);
      });
    }

    playGameOver() {
      this.init();
      if (!this.ctx || this.muted) return;
      const t = this.ctx.currentTime;
      [293.66, 246.94, 196.0, 146.83].forEach((freq, i) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        const s = t + i * 0.13;
        osc.frequency.setValueAtTime(freq, s);
        gain.gain.setValueAtTime(0.14, s);
        gain.gain.exponentialRampToValueAtTime(0.001, s + 0.35);
        osc.connect(gain);
        gain.connect(this.master);
        osc.start(s);
        osc.stop(s + 0.37);
      });
    }
  }

  global.AmberAudio = new SoundEngine();
})(window);
