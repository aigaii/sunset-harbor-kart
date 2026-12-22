// Sunset Harbor Kart — every sound is synthesized with WebAudio, no files.

export class KartAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.engineOsc = null;
    this.engineGain = null;
    this.engineFilter = null;
  }

  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return true;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.5;
    this.master.connect(this.ctx.destination);
    return true;
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }

  tone(freq, dur, type = 'sine', vol = 0.2, slideTo = null, delay = 0) {
    if (!this.ensure()) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain).connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  noise(dur, vol = 0.15, filterFreq = 1200, delay = 0) {
    if (!this.ensure()) return;
    const t0 = this.ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    const gain = this.ctx.createGain();
    gain.gain.value = vol;
    src.connect(filter).connect(gain).connect(this.master);
    src.start(t0);
  }

  click() { this.tone(660, 0.07, 'triangle', 0.15, 880); }
  countBeep(final) {
    if (final) { this.tone(880, 0.45, 'square', 0.16); this.tone(1320, 0.45, 'triangle', 0.12); }
    else this.tone(440, 0.18, 'square', 0.14);
  }
  pickup() { this.tone(784, 0.09, 'triangle', 0.18); this.tone(1175, 0.14, 'triangle', 0.18, null, 0.07); }
  coin() { this.tone(1568, 0.08, 'square', 0.07); this.tone(2093, 0.16, 'square', 0.07, null, 0.06); }
  boost() { this.noise(0.5, 0.22, 900); this.tone(220, 0.5, 'sawtooth', 0.1, 880); }
  rocket() { this.noise(0.7, 0.2, 1800); this.tone(300, 0.6, 'sawtooth', 0.08, 1400); }
  hit() { this.noise(0.3, 0.3, 400); this.tone(160, 0.3, 'square', 0.18, 60); }
  slip() { this.tone(900, 0.4, 'sine', 0.18, 200); }
  shieldUp() { this.tone(523, 0.2, 'sine', 0.16, 1046); }
  lap() { this.tone(659, 0.12, 'triangle', 0.18); this.tone(988, 0.22, 'triangle', 0.18, null, 0.1); }
  fanfare() {
    [523, 659, 784, 1047, 784, 1047].forEach((f, i) =>
      this.tone(f, 0.28, 'triangle', 0.2, null, i * 0.16));
  }

  startEngine() {
    if (!this.ensure() || this.engineOsc) return;
    this.engineOsc = this.ctx.createOscillator();
    this.engineOsc.type = 'sawtooth';
    this.engineFilter = this.ctx.createBiquadFilter();
    this.engineFilter.type = 'lowpass';
    this.engineFilter.frequency.value = 500;
    this.engineGain = this.ctx.createGain();
    this.engineGain.gain.value = 0.0;
    this.engineOsc.connect(this.engineFilter).connect(this.engineGain).connect(this.master);
    this.engineOsc.start();
  }

  setEngine(speedPercent, boosting) {
    if (!this.engineOsc) return;
    const t = this.ctx.currentTime;
    this.engineOsc.frequency.setTargetAtTime(55 + speedPercent * 165 + (boosting ? 40 : 0), t, 0.08);
    this.engineFilter.frequency.setTargetAtTime(350 + speedPercent * 1400, t, 0.1);
    this.engineGain.gain.setTargetAtTime(0.028 + speedPercent * 0.035, t, 0.1);
  }

  stopEngine() {
    if (!this.engineOsc) return;
    try { this.engineOsc.stop(); } catch { /* already stopped */ }
    this.engineOsc = null;
    this.engineGain = null;
  }
}
