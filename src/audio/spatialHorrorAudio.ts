/**
 * Dedicated procedural spatial survival-horror Web Audio engine.
 * Synthesizes room-tailored ambient drones, 60Hz electrical hum, flickering ballast,
 * player/distant/overhead footsteps, creaking & slamming doors, metallic bangs,
 * vintage rotary telephone ringing/dialing, distorted whispers, rare distant screams,
 * deliberate tension silence, and warm safe rescue chime for the CALL 100 escape.
 * Never autoplays before explicit user interaction.
 */
class SpatialHorrorAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private humGain: GainNode | null = null;
  private humOscA: OscillatorNode | null = null;
  private humOscB: OscillatorNode | null = null;
  private airSource: AudioBufferSourceNode | null = null;
  private airFilter: BiquadFilterNode | null = null;
  private roomDroneOsc: OscillatorNode | null = null;
  private roomDroneGain: GainNode | null = null;
  private muted = false;
  private volume = 0.72; // 0..1 user-controllable volume
  private paused = false;
  private started = false;
  private escapeSilenced = false;

  public isMuted(): boolean {
    return this.muted;
  }

  public getVolume(): number {
    return this.volume;
  }

  private effectiveMasterGain(): number {
    if (this.muted || this.paused) return 0.0001;
    return Math.max(0.0001, this.volume * 0.45);
  }

  public initAndStart(): void {
    if (this.started) {
      if (this.ctx?.state === 'suspended') {
        void this.ctx.resume();
      }
      return;
    }

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    try {
      this.ctx = new AudioCtx();
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }

      const now = this.ctx.currentTime;
      const master = this.ctx.createGain();
      master.gain.setValueAtTime(this.effectiveMasterGain(), now);
      master.connect(this.ctx.destination);
      this.masterGain = master;

      // Institutional mains hum (58Hz + 116Hz ballast harmonic + dark air duct bed)
      const humGain = this.ctx.createGain();
      humGain.gain.setValueAtTime(0.0001, now);
      humGain.gain.exponentialRampToValueAtTime(0.24, now + 1.4);
      humGain.connect(master);
      this.humGain = humGain;

      const lowpass = this.ctx.createBiquadFilter();
      lowpass.type = 'lowpass';
      lowpass.frequency.setValueAtTime(175, now);
      lowpass.connect(humGain);

      const oscA = this.ctx.createOscillator();
      oscA.type = 'sine';
      oscA.frequency.setValueAtTime(56, now);
      const gainA = this.ctx.createGain();
      gainA.gain.setValueAtTime(0.32, now);
      oscA.connect(gainA).connect(lowpass);
      oscA.start(now);
      this.humOscA = oscA;

      const oscB = this.ctx.createOscillator();
      oscB.type = 'sawtooth';
      oscB.frequency.setValueAtTime(112.5, now);
      const gainB = this.ctx.createGain();
      gainB.gain.setValueAtTime(0.032, now);
      oscB.connect(gainB).connect(lowpass);
      oscB.start(now);
      this.humOscB = oscB;

      // Cold institutional air-duct noise bed
      const sr = this.ctx.sampleRate;
      const airBuf = this.ctx.createBuffer(1, sr * 2, sr);
      const data = airBuf.getChannelData(0);
      let b0 = 0;
      for (let i = 0; i < data.length; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.985 * b0 + white * 0.015;
        data[i] = b0 * 2.1;
      }
      const air = this.ctx.createBufferSource();
      air.buffer = airBuf;
      air.loop = true;
      const airFilter = this.ctx.createBiquadFilter();
      airFilter.type = 'bandpass';
      airFilter.frequency.setValueAtTime(320, now);
      airFilter.Q.setValueAtTime(0.65, now);
      const airGain = this.ctx.createGain();
      airGain.gain.setValueAtTime(0.12, now);
      air.connect(airFilter).connect(airGain).connect(humGain);
      air.start(now);
      this.airSource = air;
      this.airFilter = airFilter;

      // Room-adaptive sub-drone layer
      const roomDroneGain = this.ctx.createGain();
      roomDroneGain.gain.setValueAtTime(0.0001, now);
      roomDroneGain.connect(master);
      this.roomDroneGain = roomDroneGain;

      const roomDroneOsc = this.ctx.createOscillator();
      roomDroneOsc.type = 'triangle';
      roomDroneOsc.frequency.setValueAtTime(42, now);
      const roomFilter = this.ctx.createBiquadFilter();
      roomFilter.type = 'lowpass';
      roomFilter.frequency.setValueAtTime(110, now);
      roomDroneOsc.connect(roomFilter).connect(roomDroneGain);
      roomDroneOsc.start(now);
      this.roomDroneOsc = roomDroneOsc;

      this.started = true;
      this.escapeSilenced = false;
    } catch {
      this.started = false;
    }
  }

  public setVolume(nextVol: number): number {
    this.volume = Math.max(0, Math.min(1, nextVol));
    if (this.volume > 0 && this.muted) {
      this.muted = false;
    }
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(this.effectiveMasterGain(), now, 0.05);
    }
    return this.volume;
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(this.effectiveMasterGain(), now, 0.05);
    }
    return this.muted;
  }

  public setPaused(paused: boolean): void {
    this.paused = paused;
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(this.effectiveMasterGain(), now, 0.08);
  }

  public resetHorrorAmbience(): void {
    this.escapeSilenced = false;
    if (!this.ctx || !this.humGain) return;
    const now = this.ctx.currentTime;
    this.humGain.gain.cancelScheduledValues(now);
    this.humGain.gain.setTargetAtTime(0.24, now, 0.4);
  }

  /** Shifts ambient soundscape subtly depending on which room the player enters */
  public setRoomAmbience(
    theme: 'corridor' | 'cold' | 'clinical' | 'domestic' | 'crimson' | 'void' | 'static'
  ): void {
    if (!this.ctx || !this.roomDroneOsc || !this.roomDroneGain || !this.airFilter) return;
    if (this.escapeSilenced) return;
    const now = this.ctx.currentTime;

    const presets: Record<typeof theme, { freq: number; gain: number; airFreq: number }> = {
      corridor: { freq: 44, gain: 0.04, airFreq: 320 },
      cold: { freq: 48, gain: 0.09, airFreq: 420 },
      clinical: { freq: 62, gain: 0.08, airFreq: 540 },
      domestic: { freq: 39, gain: 0.06, airFreq: 240 },
      crimson: { freq: 34, gain: 0.16, airFreq: 210 },
      void: { freq: 30, gain: 0.24, airFreq: 160 },
      static: { freq: 52, gain: 0.11, airFreq: 780 },
    };

    const p = presets[theme];
    this.roomDroneOsc.frequency.setTargetAtTime(p.freq, now, 0.45);
    this.roomDroneGain.gain.setTargetAtTime(p.gain, now, 0.45);
    this.airFilter.frequency.setTargetAtTime(p.airFreq, now, 0.45);
  }

  public updateListener(
    pos: { x: number; y: number; z: number },
    forward: { x: number; y: number; z: number }
  ): void {
    if (!this.ctx || !this.started) return;
    const listener = this.ctx.listener;
    try {
      if (listener.positionX) {
        listener.positionX.value = pos.x;
        listener.positionY.value = pos.y;
        listener.positionZ.value = pos.z;
        listener.forwardX.value = forward.x;
        listener.forwardY.value = forward.y;
        listener.forwardZ.value = forward.z;
        listener.upX.value = 0;
        listener.upY.value = 1;
        listener.upZ.value = 0;
      }
    } catch {
      // Ignore browser listener variations
    }
  }

  private createSpatialOut(pos?: { x: number; y: number; z: number }): AudioNode | null {
    if (!this.ctx || !this.masterGain) return null;
    if (!pos) return this.masterGain;

    const panner = this.ctx.createPanner();
    panner.panningModel = 'HRTF';
    panner.distanceModel = 'inverse';
    panner.refDistance = 1.8;
    panner.maxDistance = 36;
    panner.rolloffFactor = 1.15;
    panner.positionX.value = pos.x;
    panner.positionY.value = pos.y;
    panner.positionZ.value = pos.z;
    panner.connect(this.masterGain);
    return panner;
  }

  public playFootstep(sprinting = false): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    try {
      const now = this.ctx.currentTime;
      const len = Math.floor(this.ctx.sampleRate * 0.085);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const ch = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        const env = Math.pow(1 - i / len, 2.6);
        ch[i] = (Math.random() * 2 - 1) * env;
      }
      const src = this.ctx.createBufferSource();
      src.buffer = buf;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime((sprinting ? 340 : 265) + (Math.random() * 80 - 40), now);
      filter.Q.setValueAtTime(1.1, now);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(sprinting ? 0.28 : 0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);

      src.connect(filter).connect(gain).connect(this.masterGain);
      src.start(now);
    } catch {
      // Ignore
    }
  }

  public playDistantFootsteps(pos: { x: number; y: number; z: number }, overhead = false): void {
    if (!this.ctx || this.muted) return;
    const out = this.createSpatialOut(pos);
    if (!out) return;

    try {
      const now = this.ctx.currentTime;
      const steps = overhead ? [0, 0.62, 1.28, 1.96] : [0, 0.72, 1.48];
      steps.forEach((delay, idx) => {
        if (!this.ctx) return;
        const osc = this.ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(overhead ? 98 : 82, now + delay);
        osc.frequency.exponentialRampToValueAtTime(32, now + delay + 0.16);
        const gain = this.ctx.createGain();
        const peak = (overhead ? 0.38 : 0.32) * (1 - idx * 0.12);
        gain.gain.setValueAtTime(peak, now + delay);
        gain.gain.exponentialRampToValueAtTime(0.001, now + delay + 0.2);
        osc.connect(gain).connect(out);
        osc.start(now + delay);
        osc.stop(now + delay + 0.22);
      });
    } catch {
      // Ignore
    }
  }

  public playLightFlicker(pos: { x: number; y: number; z: number }): void {
    if (!this.ctx || this.muted) return;
    const out = this.createSpatialOut(pos);
    if (!out) return;
    try {
      const now = this.ctx.currentTime;
      [0, 0.14, 0.26].forEach((offset, idx) => {
        if (!this.ctx) return;
        const osc = this.ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(118 + idx * 8, now + offset);
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(1150, now + offset);
        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.14, now + offset);
        gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.09);
        osc.connect(filter).connect(gain).connect(out);
        osc.start(now + offset);
        osc.stop(now + offset + 0.1);
      });
    } catch {
      // Ignore
    }
  }

  public playDoorCreak(pos: { x: number; y: number; z: number }): void {
    if (!this.ctx || this.muted) return;
    const out = this.createSpatialOut(pos);
    if (!out) return;
    try {
      const now = this.ctx.currentTime;
      const dur = 0.78;
      const osc = this.ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(240, now);
      osc.frequency.linearRampToValueAtTime(155, now + dur * 0.55);
      osc.frequency.linearRampToValueAtTime(188, now + dur);

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(610, now);
      filter.Q.setValueAtTime(5.2, now);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.2, now + 0.1);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

      osc.connect(filter).connect(gain).connect(out);
      osc.start(now);
      osc.stop(now + dur + 0.05);
    } catch {
      // Ignore
    }
  }

  public playDoorSlam(pos: { x: number; y: number; z: number }): void {
    if (!this.ctx || this.muted) return;
    const out = this.createSpatialOut(pos);
    if (!out) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(115, now);
      osc.frequency.exponentialRampToValueAtTime(28, now + 0.24);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.48, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      osc.connect(gain).connect(out);
      osc.start(now);
      osc.stop(now + 0.3);
    } catch {
      // Ignore
    }
  }

  public playDoorLocked(pos: { x: number; y: number; z: number }): void {
    if (!this.ctx || this.muted) return;
    const out = this.createSpatialOut(pos);
    if (!out) return;
    try {
      const now = this.ctx.currentTime;
      [0, 0.11].forEach((offset) => {
        if (!this.ctx) return;
        const osc = this.ctx.createOscillator();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(155, now + offset);
        osc.frequency.exponentialRampToValueAtTime(60, now + offset + 0.07);
        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.25, now + offset);
        gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.08);
        osc.connect(gain).connect(out);
        osc.start(now + offset);
        osc.stop(now + offset + 0.09);
      });
    } catch {
      // Ignore
    }
  }

  public playMetalBang(pos: { x: number; y: number; z: number }): void {
    if (!this.ctx || this.muted) return;
    const out = this.createSpatialOut(pos);
    if (!out) return;
    try {
      const now = this.ctx.currentTime;
      [210, 347, 512].forEach((freq, i) => {
        if (!this.ctx) return;
        const osc = this.ctx.createOscillator();
        osc.type = 'square';
        osc.frequency.setValueAtTime(freq, now);
        osc.frequency.exponentialRampToValueAtTime(freq * 0.72, now + 0.45);
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(640, now);
        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.15 / (i + 1), now);
        gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.52);
        osc.connect(filter).connect(gain).connect(out);
        osc.start(now);
        osc.stop(now + 0.55);
      });
    } catch {
      // Ignore
    }
  }

  /** Vintage mechanical bell telephone ring */
  public playPhoneRing(pos?: { x: number; y: number; z: number }): void {
    if (!this.ctx || this.muted) return;
    const out = this.createSpatialOut(pos);
    if (!out) return;
    try {
      const now = this.ctx.currentTime;
      // Two realistic British/institutional double-bell bursts
      [0, 0.52].forEach((burst) => {
        if (!this.ctx) return;
        const carrier = this.ctx.createOscillator();
        carrier.type = 'sine';
        carrier.frequency.setValueAtTime(1480, now + burst);
        const mod = this.ctx.createOscillator();
        mod.type = 'sine';
        mod.frequency.setValueAtTime(22, now + burst);
        const modGain = this.ctx.createGain();
        modGain.gain.setValueAtTime(160, now + burst);
        mod.connect(modGain).connect(carrier.frequency);

        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.001, now + burst);
        gain.gain.linearRampToValueAtTime(0.18, now + burst + 0.03);
        gain.gain.setValueAtTime(0.16, now + burst + 0.32);
        gain.gain.exponentialRampToValueAtTime(0.001, now + burst + 0.4);

        carrier.connect(gain).connect(out);
        carrier.start(now + burst);
        mod.start(now + burst);
        carrier.stop(now + burst + 0.42);
        mod.stop(now + burst + 0.42);
      });
    } catch {
      // Ignore
    }
  }

  /** Distorted breathy whisper burst ("STOP OPENING THE DOORS.") */
  public playDistortedWhisper(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    try {
      const now = this.ctx.currentTime;
      const sr = this.ctx.sampleRate;
      const dur = 1.65;
      const buf = this.ctx.createBuffer(1, Math.floor(sr * dur), sr);
      const ch = buf.getChannelData(0);
      for (let i = 0; i < ch.length; i++) {
        const t = i / sr;
        const syllableEnv = Math.pow(Math.abs(Math.sin(t * 7.4)), 1.6) * Math.sin((t / dur) * Math.PI);
        ch[i] = (Math.random() * 2 - 1) * syllableEnv;
      }
      const src = this.ctx.createBufferSource();
      src.buffer = buf;

      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1350, now);
      bp.frequency.linearRampToValueAtTime(840, now + dur);
      bp.Q.setValueAtTime(3.2, now);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.32, now);
      src.connect(bp).connect(gain).connect(this.masterGain);
      src.start(now);
    } catch {
      // Ignore
    }
  }

  /** Vintage CRT television snap-on static hum */
  public playTvSnapOn(pos: { x: number; y: number; z: number }): void {
    if (!this.ctx || this.muted) return;
    const out = this.createSpatialOut(pos);
    if (!out) return;
    try {
      const now = this.ctx.currentTime;
      const len = Math.floor(this.ctx.sampleRate * 0.85);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const ch = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        ch[i] = (Math.random() * 2 - 1) * (1 - i / len);
      }
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const hp = this.ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(1600, now);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.24, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.85);
      src.connect(hp).connect(gain).connect(out);
      src.start(now);
    } catch {
      // Ignore
    }
  }

  public playElevatorChime(pos: { x: number; y: number; z: number }): void {
    if (!this.ctx || this.muted) return;
    const out = this.createSpatialOut(pos);
    if (!out) return;
    try {
      const now = this.ctx.currentTime;
      [698.5, 1392].forEach((freq, idx) => {
        if (!this.ctx) return;
        const osc = this.ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now);
        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(idx === 0 ? 0.24 : 0.08, now);
        gain.gain.exponentialRampToValueAtTime(0.0005, now + 1.8);
        osc.connect(gain).connect(out);
        osc.start(now);
        osc.stop(now + 1.9);
      });
    } catch {
      // Ignore
    }
  }

  public playEntityPresence(pos: { x: number; y: number; z: number }, vanish = false): void {
    if (!this.ctx || this.muted) return;
    const out = this.createSpatialOut(pos);
    if (!out) return;
    try {
      const now = this.ctx.currentTime;
      if (!vanish) {
        const osc = this.ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(46, now);
        osc.frequency.exponentialRampToValueAtTime(31, now + 1.4);
        const lp = this.ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(135, now);
        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.32, now + 0.25);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 1.5);
        osc.connect(lp).connect(gain).connect(out);
        osc.start(now);
        osc.stop(now + 1.55);
      } else {
        this.triggerTensionSilence(2.2);
      }
    } catch {
      // Ignore
    }
  }

  /** Rare distant echoing scream (restrained, atmospheric — never harsh jumpscare) */
  public playDistantScream(pos: { x: number; y: number; z: number }): void {
    if (!this.ctx || this.muted) return;
    const out = this.createSpatialOut(pos);
    if (!out) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(610, now);
      osc.frequency.exponentialRampToValueAtTime(340, now + 1.6);
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(880, now);
      bp.Q.setValueAtTime(4.5, now);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.11, now + 0.18);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 1.65);
      osc.connect(bp).connect(gain).connect(out);
      osc.start(now);
      osc.stop(now + 1.7);
      this.triggerTensionSilence(2.6);
    } catch {
      // Ignore
    }
  }

  public playDiscovery404(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    try {
      const now = this.ctx.currentTime;
      [196, 185].forEach((freq, idx) => {
        if (!this.ctx || !this.masterGain) return;
        const osc = this.ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.08);
        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.13, now + idx * 0.08);
        gain.gain.exponentialRampToValueAtTime(0.0008, now + 1.25);
        osc.connect(gain).connect(this.masterGain);
        osc.start(now + idx * 0.08);
        osc.stop(now + 1.3);
      });
    } catch {
      // Ignore
    }
  }

  /** Carefully timed sudden silence dip to build unbearable tension */
  public triggerTensionSilence(durationSec = 2.2): void {
    if (!this.ctx || !this.humGain || this.escapeSilenced) return;
    const now = this.ctx.currentTime;
    this.humGain.gain.cancelScheduledValues(now);
    this.humGain.gain.setTargetAtTime(0.008, now, 0.06);
    this.humGain.gain.setTargetAtTime(0.24, now + durationSec, 0.6);
  }

  public playFlashlightClick(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      osc.type = 'square';
      osc.frequency.setValueAtTime(1100, now);
      osc.frequency.exponentialRampToValueAtTime(220, now + 0.025);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.03);
      osc.connect(gain).connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.035);
    } catch {
      // Ignore
    }
  }

  // === CALL 100 — POLICE CINEMATIC ESCAPE AUDIO ===

  public playEscapeDial(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    try {
      const now = this.ctx.currentTime;
      // 3 crisp DTMF/pulse tones for '1 - 0 - 0' followed by calm ringback tone
      [0, 0.22, 0.44].forEach((offset, i) => {
        if (!this.ctx || !this.masterGain) return;
        const osc = this.ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(i === 0 ? 697 : 941, now + offset);
        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.16, now + offset);
        gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.14);
        osc.connect(gain).connect(this.masterGain);
        osc.start(now + offset);
        osc.stop(now + offset + 0.16);
      });
      // Ringback tone at 1.0s
      const ringOsc = this.ctx.createOscillator();
      ringOsc.type = 'sine';
      ringOsc.frequency.setValueAtTime(440, now + 0.9);
      const ringGain = this.ctx.createGain();
      ringGain.gain.setValueAtTime(0.001, now + 0.9);
      ringGain.gain.linearRampToValueAtTime(0.12, now + 0.96);
      ringGain.gain.setValueAtTime(0.12, now + 2.1);
      ringGain.gain.exponentialRampToValueAtTime(0.001, now + 2.3);
      ringOsc.connect(ringGain).connect(this.masterGain);
      ringOsc.start(now + 0.9);
      ringOsc.stop(now + 2.35);
    } catch {
      // Ignore
    }
  }

  public fadeOutHorrorForEscape(): void {
    this.escapeSilenced = true;
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    if (this.humGain) {
      this.humGain.gain.cancelScheduledValues(now);
      this.humGain.gain.setTargetAtTime(0.0001, now, 0.55);
    }
    if (this.roomDroneGain) {
      this.roomDroneGain.gain.cancelScheduledValues(now);
      this.roomDroneGain.gain.setTargetAtTime(0.0001, now, 0.45);
    }
  }

  public playEscapeConnectedChord(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    try {
      const now = this.ctx.currentTime;
      // Warm hopeful major ninth chime pad signaling safety
      [261.63, 329.63, 392.0, 493.88].forEach((freq, idx) => {
        if (!this.ctx || !this.masterGain) return;
        const osc = this.ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.08);
        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.001, now + idx * 0.08);
        gain.gain.linearRampToValueAtTime(0.09, now + idx * 0.08 + 0.35);
        gain.gain.exponentialRampToValueAtTime(0.0008, now + 4.4);
        osc.connect(gain).connect(this.masterGain);
        osc.start(now + idx * 0.08);
        osc.stop(now + 4.5);
      });
    } catch {
      // Ignore
    }
  }

  public playCorridorLightSwitchOn(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(140, now + 0.045);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
      osc.connect(gain).connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.07);
    } catch {
      // Ignore
    }
  }

  public dispose(): void {
    try {
      this.humOscA?.stop();
      this.humOscB?.stop();
      this.airSource?.stop();
      this.roomDroneOsc?.stop();
      void this.ctx?.close();
    } catch {
      // Ignore
    }
    this.started = false;
    this.ctx = null;
  }
}

export const spatialHorrorAudio = new SpatialHorrorAudio();
