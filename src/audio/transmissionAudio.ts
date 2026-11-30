/**
 * Procedural Web Audio atmospheric soundscape for THE LAST TRANSMISSION — HAUNTED.
 *
 * Strictly silent until explicitly started by a user gesture ("TUNE INTO THE SIGNAL").
 * Synthesizes:
 * - Deep abandoned broadcast room electrical hum (55Hz / 110Hz)
 * - Shortwave radio static with slow atmospheric fading
 * - Faint heterodyne carrier drift
 * - Subtle EVP whisper bursts & distant metallic station creaks
 * - Signal trace triangulation ping & glass-knock reveal cue
 */

class TransmissionAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private staticGain: GainNode | null = null;
  private staticFilter: BiquadFilterNode | null = null;
  private humGain: GainNode | null = null;
  private carrierOsc: OscillatorNode | null = null;
  private carrierGain: GainNode | null = null;
  private driftTimer: number | null = null;

  private active = false;
  private muted = false;
  private disposed = false;

  public isActive(): boolean {
    return this.active;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public start(): boolean {
    if (typeof window === 'undefined' || this.disposed) return false;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return false;

    if (!this.ctx) {
      const ctx = new AudioCtx();
      this.ctx = ctx;

      const master = ctx.createGain();
      master.gain.setValueAtTime(0.0001, ctx.currentTime);
      master.connect(ctx.destination);
      this.masterGain = master;

      // 1. Deep abandoned radio room transformer hum
      const humGain = ctx.createGain();
      humGain.gain.setValueAtTime(0.065, ctx.currentTime);
      const humFilter = ctx.createBiquadFilter();
      humFilter.type = 'lowpass';
      humFilter.frequency.setValueAtTime(165, ctx.currentTime);
      humGain.connect(humFilter);
      humFilter.connect(master);

      const hum55 = ctx.createOscillator();
      hum55.type = 'sine';
      hum55.frequency.setValueAtTime(55, ctx.currentTime);
      hum55.connect(humGain);
      hum55.start();

      const hum110 = ctx.createOscillator();
      hum110.type = 'triangle';
      hum110.frequency.setValueAtTime(110.4, ctx.currentTime);
      const hum110Gain = ctx.createGain();
      hum110Gain.gain.setValueAtTime(0.28, ctx.currentTime);
      hum110.connect(hum110Gain);
      hum110Gain.connect(humGain);
      hum110.start();
      this.humGain = humGain;

      // 2. Looping pink-ish shortwave static noise buffer
      const bufferLen = ctx.sampleRate * 4;
      const noiseBuffer = ctx.createBuffer(1, bufferLen, ctx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      for (let i = 0; i < bufferLen; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.95 * b2 + white * 0.048;
        data[i] = (b0 + b1 + b2 + white * 0.14) * 0.45;
      }

      const noiseSrc = ctx.createBufferSource();
      noiseSrc.buffer = noiseBuffer;
      noiseSrc.loop = true;

      const staticFilter = ctx.createBiquadFilter();
      staticFilter.type = 'bandpass';
      staticFilter.frequency.setValueAtTime(1250, ctx.currentTime);
      staticFilter.Q.setValueAtTime(1.1, ctx.currentTime);

      const staticGain = ctx.createGain();
      staticGain.gain.setValueAtTime(0.085, ctx.currentTime);

      noiseSrc.connect(staticFilter);
      staticFilter.connect(staticGain);
      staticGain.connect(master);
      noiseSrc.start();
      this.staticFilter = staticFilter;
      this.staticGain = staticGain;

      // 3. Faint shortwave carrier tone that drifts slightly
      const carrierOsc = ctx.createOscillator();
      carrierOsc.type = 'sine';
      carrierOsc.frequency.setValueAtTime(1044, ctx.currentTime);
      const carrierGain = ctx.createGain();
      carrierGain.gain.setValueAtTime(0.008, ctx.currentTime);
      carrierOsc.connect(carrierGain);
      carrierGain.connect(master);
      carrierOsc.start();
      this.carrierOsc = carrierOsc;
      this.carrierGain = carrierGain;

      this.startDriftLoop();
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }

    this.active = true;
    this.muted = false;
    const now = this.ctx.currentTime;
    this.masterGain?.gain.cancelScheduledValues(now);
    this.masterGain?.gain.setTargetAtTime(0.55, now, 0.35);

    // Subtle analog receiver power-on click & tuning sweep
    this.playReceiverClick();
    return true;
  }

  public setMuted(mute: boolean): void {
    this.muted = mute;
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(mute ? 0.0001 : 0.55, now, 0.12);
  }

  public toggleMute(): boolean {
    if (!this.active) {
      this.start();
      return false;
    }
    this.setMuted(!this.muted);
    return this.muted;
  }

  public playGlitchBurst(intensity = 0.65): void {
    if (!this.ctx || !this.masterGain || !this.active || this.muted) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    // Brief bandpass static surge
    if (this.staticGain && this.staticFilter) {
      this.staticFilter.frequency.setTargetAtTime(1950 + Math.random() * 900, now, 0.03);
      this.staticGain.gain.setTargetAtTime(0.16 * intensity + 0.08, now, 0.02);
      this.staticFilter.frequency.setTargetAtTime(1250, now + 0.18, 0.25);
      this.staticGain.gain.setTargetAtTime(0.085, now + 0.22, 0.25);
    }

    // Subtle dark low thump
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(72, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.35);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.11 * intensity, now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.45);
  }

  public playMessagePulse(): void {
    if (!this.ctx || !this.masterGain || !this.active || this.muted) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    // Eerie whispered radio formant swell (synthetic breathy bandpass burst)
    const len = Math.floor(ctx.sampleRate * 0.65);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const env = Math.sin((i / len) * Math.PI);
      ch[i] = (Math.random() * 2 - 1) * env * 0.32;
    }

    const src = ctx.createBufferSource();
    src.buffer = buf;

    const f1 = ctx.createBiquadFilter();
    f1.type = 'bandpass';
    f1.frequency.setValueAtTime(620, now);
    f1.frequency.exponentialRampToValueAtTime(380, now + 0.62);
    f1.Q.setValueAtTime(6.5, now);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.14, now + 0.18);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.64);

    src.connect(f1);
    f1.connect(g);
    g.connect(this.masterGain);
    src.start(now);
  }

  public playTraceSequence(): void {
    if (!this.ctx || !this.masterGain || !this.active || this.muted) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    // 3 shortwave triangulation pips
    [0, 0.48, 0.96].forEach((offset, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(840 + i * 115, now + offset);
      g.gain.setValueAtTime(0.0001, now + offset);
      g.gain.linearRampToValueAtTime(0.065, now + offset + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.16);
      osc.connect(g);
      g.connect(this.masterGain!);
      osc.start(now + offset);
      osc.stop(now + offset + 0.18);
    });

    // Deep ominous lock-on sub-bass + two muffled knocks on observation glass
    const lockAt = now + 1.55;
    const sub = ctx.createOscillator();
    const subG = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(58, lockAt);
    sub.frequency.exponentialRampToValueAtTime(30, lockAt + 1.1);
    subG.gain.setValueAtTime(0.0001, lockAt);
    subG.gain.linearRampToValueAtTime(0.18, lockAt + 0.08);
    subG.gain.exponentialRampToValueAtTime(0.0001, lockAt + 1.2);
    sub.connect(subG);
    subG.connect(this.masterGain);
    sub.start(lockAt);
    sub.stop(lockAt + 1.25);

    [1.72, 2.04].forEach((offset) => {
      const knock = ctx.createOscillator();
      const kg = ctx.createGain();
      knock.type = 'triangle';
      knock.frequency.setValueAtTime(140, now + offset);
      knock.frequency.exponentialRampToValueAtTime(48, now + offset + 0.09);
      kg.gain.setValueAtTime(0.0001, now + offset);
      kg.gain.linearRampToValueAtTime(0.15, now + offset + 0.006);
      kg.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.11);
      knock.connect(kg);
      kg.connect(this.masterGain!);
      knock.start(now + offset);
      knock.stop(now + offset + 0.12);
    });
  }

  private playReceiverClick(): void {
    if (!this.ctx || !this.masterGain) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(80, now + 0.04);
    g.gain.setValueAtTime(0.07, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.05);
  }

  private startDriftLoop(): void {
    if (this.driftTimer !== null) return;
    this.driftTimer = window.setInterval(() => {
      if (!this.ctx || !this.active || this.muted) return;
      const now = this.ctx.currentTime;
      if (this.staticFilter && this.staticGain) {
        const nextFreq = 950 + Math.random() * 820;
        const nextGain = 0.068 + Math.random() * 0.036;
        this.staticFilter.frequency.setTargetAtTime(nextFreq, now, 1.4);
        this.staticGain.gain.setTargetAtTime(nextGain, now, 1.2);
      }
      if (this.carrierOsc && this.carrierGain) {
        const drift = 1042 + (Math.random() - 0.5) * 18;
        this.carrierOsc.frequency.setTargetAtTime(drift, now, 1.8);
        this.carrierGain.gain.setTargetAtTime(0.004 + Math.random() * 0.008, now, 1.4);
      }
      if (this.humGain) {
        this.humGain.gain.setTargetAtTime(0.058 + Math.random() * 0.018, now, 1.2);
      }
    }, 2800);
  }

  public dispose(): void {
    this.disposed = true;
    this.active = false;
    if (this.driftTimer !== null) {
      window.clearInterval(this.driftTimer);
      this.driftTimer = null;
    }
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}

export const transmissionAudio = new TransmissionAudioEngine();
