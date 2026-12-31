/* ==========================================================================
   EndgameAudio — Zero-dependency Web Audio API synthesizer
   ========================================================================== */

class EndgameAudio {
  constructor() {
    this.ctx = null;
    this.enabled = false;
    this.master = null;
  }

  _ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return false;
      this.ctx = new AudioCtx();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.65;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return true;
  }

  setEnabled(on) {
    this.enabled = Boolean(on);
    if (this.enabled) {
      this._ensureContext();
      this.playBeep(740, 0.08, 0.14);
    }
    return this.enabled;
  }

  toggle() {
    return this.setEnabled(!this.enabled);
  }

  playBeep(freq = 880, duration = 0.1, volume = 0.18) {
    if (!this.enabled || !this._ensureContext()) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(this.master);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playLaunchGo() {
    if (!this.enabled || !this._ensureContext()) return;
    const now = this.ctx.currentTime;
    const freqs = [523.25, 659.25, 783.99, 1046.5];
    freqs.forEach((f, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = idx % 2 === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(f, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.14, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.7);

      osc.connect(gain);
      gain.connect(this.master);
      osc.start(now);
      osc.stop(now + 0.75);
    });
  }

  playSurgeTick(secondsLeft) {
    if (!this.enabled || !this._ensureContext()) return;
    const now = this.ctx.currentTime;
    const urgency = Math.max(0, Math.min(1, (11 - secondsLeft) / 10));

    // Sub-bass heartbeat thump
    const sub = this.ctx.createOscillator();
    const subGain = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(85 + urgency * 35, now);
    sub.frequency.exponentialRampToValueAtTime(38, now + 0.28);

    subGain.gain.setValueAtTime(0.0001, now);
    subGain.gain.exponentialRampToValueAtTime(0.22 + urgency * 0.16, now + 0.015);
    subGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.32);

    sub.connect(subGain);
    subGain.connect(this.master);
    sub.start(now);
    sub.stop(now + 0.35);

    // Metallic high ping
    const ping = this.ctx.createOscillator();
    const pingGain = this.ctx.createGain();
    ping.type = 'triangle';
    ping.frequency.setValueAtTime(440 + urgency * 440, now);

    pingGain.gain.setValueAtTime(0.0001, now);
    pingGain.gain.exponentialRampToValueAtTime(0.11 + urgency * 0.08, now + 0.008);
    pingGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);

    ping.connect(pingGain);
    pingGain.connect(this.master);
    ping.start(now);
    ping.stop(now + 0.25);
  }

  playMidnightSnap() {
    if (!this.enabled || !this._ensureContext()) return;
    const now = this.ctx.currentTime;

    // 1. Crisp Finger Snap Transient (high-passed short noise burst + metallic click)
    const snapLen = Math.floor(this.ctx.sampleRate * 0.09);
    const snapBuf = this.ctx.createBuffer(1, snapLen, this.ctx.sampleRate);
    const snapData = snapBuf.getChannelData(0);
    for (let i = 0; i < snapLen; i++) {
      const env = Math.exp(-i / (this.ctx.sampleRate * 0.012));
      snapData[i] = (Math.random() * 2 - 1) * env;
    }
    const snapSrc = this.ctx.createBufferSource();
    snapSrc.buffer = snapBuf;

    const snapFilter = this.ctx.createBiquadFilter();
    snapFilter.type = 'bandpass';
    snapFilter.frequency.setValueAtTime(2400, now);
    snapFilter.Q.setValueAtTime(2.2, now);

    const snapGain = this.ctx.createGain();
    snapGain.gain.setValueAtTime(0.95, now);

    snapSrc.connect(snapFilter);
    snapFilter.connect(snapGain);
    snapGain.connect(this.master);
    snapSrc.start(now);

    // 2. Massive Quantum Shockwave Sub Drop
    const drop = this.ctx.createOscillator();
    const dropGain = this.ctx.createGain();
    drop.type = 'sine';
    drop.frequency.setValueAtTime(140, now + 0.04);
    drop.frequency.exponentialRampToValueAtTime(28, now + 1.8);

    dropGain.gain.setValueAtTime(0.0001, now + 0.03);
    dropGain.gain.exponentialRampToValueAtTime(0.65, now + 0.08);
    dropGain.gain.exponentialRampToValueAtTime(0.0001, now + 2.2);

    drop.connect(dropGain);
    dropGain.connect(this.master);
    drop.start(now + 0.03);
    drop.stop(now + 2.3);

    // 3. Ethereal Blip Dust Shimmer (filtered pink-ish noise sweep)
    const shimmerLen = Math.floor(this.ctx.sampleRate * 2.8);
    const shimmerBuf = this.ctx.createBuffer(1, shimmerLen, this.ctx.sampleRate);
    const shimmerData = shimmerBuf.getChannelData(0);
    for (let i = 0; i < shimmerLen; i++) {
      shimmerData[i] = (Math.random() * 2 - 1) * 0.35;
    }
    const shimmerSrc = this.ctx.createBufferSource();
    shimmerSrc.buffer = shimmerBuf;

    const shimmerFilter = this.ctx.createBiquadFilter();
    shimmerFilter.type = 'bandpass';
    shimmerFilter.frequency.setValueAtTime(900, now + 0.15);
    shimmerFilter.frequency.exponentialRampToValueAtTime(3800, now + 2.6);
    shimmerFilter.Q.setValueAtTime(1.5, now);

    const shimmerGain = this.ctx.createGain();
    shimmerGain.gain.setValueAtTime(0.0001, now + 0.15);
    shimmerGain.gain.linearRampToValueAtTime(0.18, now + 0.8);
    shimmerGain.gain.exponentialRampToValueAtTime(0.0001, now + 2.9);

    shimmerSrc.connect(shimmerFilter);
    shimmerFilter.connect(shimmerGain);
    shimmerGain.connect(this.master);
    shimmerSrc.start(now + 0.15);

    // 4. Heroic Brass-Synth Fanfare Swell (original cinematic progression in D major / A)
    const chords = [
      { time: 1.05, dur: 1.8, notes: [146.83, 220.0, 293.66, 369.99, 440.0] }, // D major
      { time: 2.75, dur: 2.6, notes: [110.0, 220.0, 277.18, 329.63, 440.0, 587.33] } // Aadd11 -> heroic resolve
    ];

    chords.forEach((chord) => {
      const start = now + chord.time;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(350, start);
      filter.frequency.exponentialRampToValueAtTime(2400, start + chord.dur * 0.45);
      filter.frequency.exponentialRampToValueAtTime(900, start + chord.dur);

      const chordGain = this.ctx.createGain();
      chordGain.gain.setValueAtTime(0.0001, start);
      chordGain.gain.linearRampToValueAtTime(0.2, start + 0.35);
      chordGain.gain.exponentialRampToValueAtTime(0.0001, start + chord.dur);

      filter.connect(chordGain);
      chordGain.connect(this.master);

      chord.notes.forEach((freq) => {
        const osc = this.ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, start);
        osc.detune.setValueAtTime((Math.random() - 0.5) * 8, start);
        osc.connect(filter);
        osc.start(start);
        osc.stop(start + chord.dur + 0.05);
      });
    });
  }

  playFireworkPop() {
    if (!this.enabled || !this._ensureContext()) return;
    const now = this.ctx.currentTime;
    const len = Math.floor(this.ctx.sampleRate * 0.16);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (this.ctx.sampleRate * 0.035));
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(900 + Math.random() * 900, now);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.11, now);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start(now);
  }
}

window.EndgameAudio = EndgameAudio;
