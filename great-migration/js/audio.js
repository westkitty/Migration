// THE GREAT MIGRATION — procedural audio: wind, calls, thunder, and the night choir
export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.ready = false;
    this.muted = false;
    this.master = null;
  }

  init() {
    if (this.ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    const ctx = this.ctx;

    this.master = ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.85;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -18;
    comp.ratio.value = 6;
    this.master.connect(comp);
    comp.connect(ctx.destination);

    // ---- wind: filtered noise ----
    const noiseBuf = this._noiseBuffer(4);
    this.windGain = ctx.createGain();
    this.windGain.gain.value = 0.05;
    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 420;
    windFilter.Q.value = 0.65;
    const windSrc = ctx.createBufferSource();
    windSrc.buffer = noiseBuf;
    windSrc.loop = true;
    windSrc.connect(windFilter);
    windFilter.connect(this.windGain);
    this.windGain.connect(this.master);
    windSrc.start();
    this.windFilter = windFilter;

    // ---- rain: high noise ----
    this.rainGain = ctx.createGain();
    this.rainGain.gain.value = 0;
    const rainFilter = ctx.createBiquadFilter();
    rainFilter.type = 'highpass';
    rainFilter.frequency.value = 1800;
    const rainSrc = ctx.createBufferSource();
    rainSrc.buffer = noiseBuf;
    rainSrc.loop = true;
    rainSrc.connect(rainFilter);
    rainFilter.connect(this.rainGain);
    this.rainGain.connect(this.master);
    rainSrc.start();

    // ---- choir pads: four detuned voices through a lowpass ----
    this.padFilter = ctx.createBiquadFilter();
    this.padFilter.type = 'lowpass';
    this.padFilter.frequency.value = 420;
    this.padGain = ctx.createGain();
    this.padGain.gain.value = 0.06;
    this.padFilter.connect(this.padGain);
    this.padGain.connect(this.master);
    this.padVoices = [];
    const padNotes = [73.42, 110.0, 146.83, 220.0]; // D2 A2 D3 A3
    for (let i = 0; i < padNotes.length; i++) {
      const o = ctx.createOscillator();
      o.type = i % 2 ? 'sawtooth' : 'triangle';
      o.frequency.value = padNotes[i];
      o.detune.value = (i - 1.5) * 7;
      const g = ctx.createGain();
      g.gain.value = 0.22;
      o.connect(g);
      g.connect(this.padFilter);
      o.start();
      this.padVoices.push({ osc: o, gain: g, base: padNotes[i] });
    }
    // slow LFO breathing on pad filter
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.07;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 160;
    lfo.connect(lfoGain);
    lfoGain.connect(this.padFilter.frequency);
    lfo.start();

    // shimmer for the night river
    this.shimmerGain = ctx.createGain();
    this.shimmerGain.gain.value = 0;
    const shFilter = ctx.createBiquadFilter();
    shFilter.type = 'bandpass';
    shFilter.frequency.value = 1400;
    shFilter.Q.value = 1.2;
    const shSrc = ctx.createBufferSource();
    shSrc.buffer = noiseBuf;
    shSrc.loop = true;
    shSrc.connect(shFilter);
    shFilter.connect(this.shimmerGain);
    this.shimmerGain.connect(this.master);
    shSrc.start();

    // simple feedback delay for calls
    this.delay = ctx.createDelay(1.2);
    this.delay.delayTime.value = 0.34;
    const fb = ctx.createGain();
    fb.gain.value = 0.34;
    this.delay.connect(fb);
    fb.connect(this.delay);
    const delayOut = ctx.createGain();
    delayOut.gain.value = 0.5;
    this.delay.connect(delayOut);
    delayOut.connect(this.master);

    this.ready = true;
    this._chordIndex = -1;
  }

  _noiseBuffer(seconds) {
    const ctx = this.ctx;
    const buf = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  }

  resume() {
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }

  setMuted(m) {
    this.muted = m;
    if (this.master) this.master.gain.value = m ? 0 : 0.85;
  }

  update(dt, env) {
    if (!this.ready) return;
    const t = this.ctx.currentTime;
    // wind follows speed + weather
    const windAmt = 0.035 + (env.playerSpeed / 135) * 0.12 + env.weather * 0.3;
    this.windGain.gain.setTargetAtTime(windAmt, t, 0.35);
    this.windFilter.frequency.setTargetAtTime(320 + env.weather * 480 + (env.playerSpeed / 135) * 420, t, 0.4);
    this.rainGain.gain.setTargetAtTime(env.rainIntensity * 0.13, t, 0.5);
    this.shimmerGain.gain.setTargetAtTime(env.riverGlow * 0.05, t, 1.2);

    // pad brightness by chapter / night
    this.padFilter.frequency.setTargetAtTime(320 + env.night * 260 + (1 - env.weather) * 180, t, 1.5);
    this.padGain.gain.setTargetAtTime(0.045 + env.night * 0.075 - env.weather * 0.02, t, 1.5);

    // chord changes across the journey
    const chord = env.progress < 0.33 ? 0 : env.progress < 0.66 ? 1 : 2;
    if (chord !== this._chordIndex) {
      this._chordIndex = chord;
      const chords = [
        [73.42, 110.0, 146.83, 220.0],   // D A D A — dawn, open
        [73.42, 87.31, 130.81, 174.61],  // D F C F — storm tension
        [73.42, 110.0, 164.81, 246.94],  // D A E B — night, luminous
      ][chord];
      this.padVoices.forEach((v, i) => {
        v.osc.frequency.setTargetAtTime(chords[i], t, 3.5);
      });
    }
  }

  // warm, deep migration call
  call(pan = 0, variant = 0) {
    if (!this.ready) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;
    const base = [196, 174, 220, 147][variant % 4];

    const o = ctx.createOscillator();
    o.type = 'sine';
    const o2 = ctx.createOscillator();
    o2.type = 'triangle';
    const g = ctx.createGain();
    const g2 = ctx.createGain();
    const p = ctx.createStereoPanner ? ctx.createStereoPanner() : null;

    o.frequency.setValueAtTime(base * 0.82, t);
    o.frequency.exponentialRampToValueAtTime(base, t + 0.28);
    o.frequency.exponentialRampToValueAtTime(base * 0.72, t + 1.7);
    o2.frequency.setValueAtTime(base * 2.02, t);
    o2.frequency.exponentialRampToValueAtTime(base * 1.98, t + 1.6);

    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.34, t + 0.14);
    g.gain.setTargetAtTime(0.0001, t + 0.85, 0.42);
    g2.gain.setValueAtTime(0, t);
    g2.gain.linearRampToValueAtTime(0.075, t + 0.2);
    g2.gain.setTargetAtTime(0.0001, t + 0.9, 0.4);

    o.connect(g);
    o2.connect(g2);
    if (p) {
      p.pan.value = pan;
      g.connect(p); g2.connect(p);
      p.connect(this.master);
      p.connect(this.delay);
    } else {
      g.connect(this.master); g2.connect(this.master);
      g.connect(this.delay);
    }
    o.start(t); o2.start(t);
    o.stop(t + 3); o2.stop(t + 3);
  }

  // soft shimmering answer
  answer(pan = 0) {
    if (!this.ready) return;
    const ctx = this.ctx;
    const t = ctx.currentTime + 0.35 + Math.random() * 0.8;
    const base = [293.66, 329.63, 246.94, 369.99][Math.floor(Math.random() * 4)];
    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(base * 1.02, t);
    o.frequency.exponentialRampToValueAtTime(base, t + 0.6);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.09, t + 0.18);
    g.gain.setTargetAtTime(0.0001, t + 0.5, 0.3);
    const p = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    if (p) {
      p.pan.value = pan;
      o.connect(g); g.connect(p); p.connect(this.master); p.connect(this.delay);
    } else {
      o.connect(g); g.connect(this.master);
    }
    o.start(t); o.stop(t + 2.5);
  }

  // soothing chord — used to calm and protect
  soothe() {
    if (!this.ready) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;
    const notes = [293.66, 369.99, 440.0, 587.33];
    notes.forEach((f, i) => {
      const o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.value = f;
      const g = ctx.createGain();
      const st = t + i * 0.12;
      g.gain.setValueAtTime(0, st);
      g.gain.linearRampToValueAtTime(0.11, st + 0.22);
      g.gain.setTargetAtTime(0.0001, st + 0.75, 0.55);
      o.connect(g);
      g.connect(this.master);
      g.connect(this.delay);
      o.start(st); o.stop(st + 3.2);
    });
  }

  thunder(intensity = 1) {
    if (!this.ready) return;
    const ctx = this.ctx;
    const t = ctx.currentTime + 0.15 + Math.random() * 1.8;
    const src = ctx.createBufferSource();
    src.buffer = this._noiseBuffer(3);
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.setValueAtTime(220 * intensity, t);
    f.frequency.exponentialRampToValueAtTime(60, t + 2.2);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.5 * intensity, t + 0.06);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 2.8);
    src.connect(f); f.connect(g); g.connect(this.master);
    src.start(t); src.stop(t + 3);
  }

  // signature moment swell
  nightRise() {
    if (!this.ready) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;
    const notes = [146.83, 220.0, 293.66, 440.0, 587.33, 880.0];
    notes.forEach((f, i) => {
      const o = ctx.createOscillator();
      o.type = 'triangle';
      o.frequency.value = f;
      const g = ctx.createGain();
      const st = t + i * 0.55;
      g.gain.setValueAtTime(0, st);
      g.gain.linearRampToValueAtTime(0.085, st + 1.1);
      g.gain.setTargetAtTime(0.0001, st + 3.6, 1.6);
      o.connect(g); g.connect(this.master); g.connect(this.delay);
      o.start(st); o.stop(st + 12);
    });
  }

  joyChime() {
    if (!this.ready) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;
    [523.25, 659.25, 783.99].forEach((f, i) => {
      const o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.value = f;
      const g = ctx.createGain();
      const st = t + i * 0.1;
      g.gain.setValueAtTime(0, st);
      g.gain.linearRampToValueAtTime(0.12, st + 0.04);
      g.gain.setTargetAtTime(0.0001, st + 0.32, 0.3);
      o.connect(g); g.connect(this.master);
      o.start(st); o.stop(st + 2);
    });
  }
}
