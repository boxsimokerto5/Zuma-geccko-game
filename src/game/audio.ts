import { MusicTrack } from './types';

// Procedural Web Audio API synthesizer for authentic Aztec Zuma audio feedback & background music

const PENTATONIC = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99, 880.0];

// Musical pitch helper (MIDI note number -> Hz)
function m2f(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

// Track 1: "Santai" — 96 BPM warm sunlit tropical marimba + kalimba + soft pad in F Major
const CHILL_CHORDS: number[][] = [
  [53, 57, 60, 64], // Fmaj7
  [50, 53, 57, 60], // Dm7
  [46, 50, 53, 57], // Bbmaj7
  [48, 52, 55, 57], // C6
];
const CHILL_BASS: number[] = [41, 38, 34, 36]; // F2, D2, Bb1, C2
// 32 eighth-note melody steps (null = rest)
const CHILL_MELODY: (number | null)[] = [
  72, null, 76, null, 74, null, 72, 69,
  null, 65, 69, null, 72, null, null, null,
  74, null, 77, null, 76, null, 74, 72,
  69, null, 72, 67, null, 65, null, null,
];
const CHILL_COUNTER: (number | null)[] = [
  null, 64, null, 69, null, 65, null, null,
  null, 60, null, 65, null, 69, null, 67,
  null, 62, null, 65, null, 69, null, null,
  null, 64, null, 60, null, 62, null, null,
];

// Track 2: "Enerjik" — 132 BPM punchy tribal-adventure groove in G Minor
const INTENSE_CHORDS: number[][] = [
  [55, 58, 62, 67], // Gm
  [51, 55, 58, 62], // EbMaj7
  [53, 57, 60, 65], // F
  [50, 54, 57, 60], // D7
];
const INTENSE_BASS: (number | null)[] = [
  43, null, 43, 50, 43, null, 46, 48,
  39, null, 39, 46, 39, null, 43, 45,
  41, null, 41, 48, 41, null, 45, 46,
  38, null, 38, 45, 38, 42, 45, null,
];
// 32 eighth-note catchy adventure marimba lead
const INTENSE_LEAD: (number | null)[] = [
  79, 79, null, 77, 74, null, 70, 74,
  75, null, 74, 70, 75, 77, 79, null,
  77, 77, null, 74, 72, null, 69, 72,
  74, 78, 81, null, 78, 74, 70, null,
];

export class TempleAudio {
  private ctx: AudioContext | null = null;
  private muted = false;
  private lastRattle = 0;
  private lastDangerBeat = 0;

  // Background music engine state
  private musicTrack: MusicTrack = 'chill';
  private musicGain: GainNode | null = null;
  private musicFilter: BiquadFilterNode | null = null;
  private noiseShortBuf: AudioBuffer | null = null;
  private musicTimer: number | null = null;
  private musicPlaying = false;
  private nextNoteTime = 0;
  private stepIndex = 0;

  public unlock(): void {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        this.setupMusicBus(this.ctx);
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().then(() => {
        if (this.musicTrack !== 'off' && !this.muted && this.musicPlaying) {
          this.ensureScheduler();
        }
      }).catch(() => {});
    } else if (this.ctx && this.musicTrack !== 'off' && !this.muted && this.musicPlaying) {
      this.ensureScheduler();
    }
  }

  private setupMusicBus(ctx: AudioContext): void {
    this.musicFilter = ctx.createBiquadFilter();
    this.musicFilter.type = 'lowpass';
    this.musicFilter.frequency.value = this.musicTrack === 'intense' ? 6800 : 4800;

    this.musicGain = ctx.createGain();
    this.musicGain.gain.value = this.getTargetMusicVolume();

    this.musicFilter.connect(this.musicGain);
    this.musicGain.connect(ctx.destination);
    this.noiseShortBuf = this.createNoiseBuffer(ctx, 0.14);
  }

  private getTargetMusicVolume(): number {
    if (this.muted || this.musicTrack === 'off' || !this.musicPlaying) return 0;
    return this.musicTrack === 'intense' ? 0.56 : 0.48;
  }

  private syncMusicGain(): void {
    if (!this.ctx || !this.musicGain) return;
    const now = this.ctx.currentTime;
    const target = this.getTargetMusicVolume();
    this.musicGain.gain.cancelScheduledValues(now);
    this.musicGain.gain.setTargetAtTime(target, now, 0.08);
    if (this.musicFilter) {
      this.musicFilter.frequency.setTargetAtTime(
        this.musicTrack === 'intense' ? 6800 : 4800,
        now,
        0.12,
      );
    }
  }

  public setMusicTrack(track: MusicTrack): void {
    this.musicTrack = track;
    this.stepIndex = 0;
    if (this.ctx) {
      this.nextNoteTime = this.ctx.currentTime + 0.06;
    }
    this.syncMusicGain();
    if (track === 'off') {
      this.stopScheduler();
    } else if (this.musicPlaying && !this.muted && this.ctx?.state === 'running') {
      this.ensureScheduler();
    }
  }

  public getMusicTrack(): MusicTrack {
    return this.musicTrack;
  }

  public setMusicPlaying(playing: boolean): void {
    this.musicPlaying = playing;
    this.syncMusicGain();
    if (playing && this.musicTrack !== 'off' && !this.muted && this.ctx?.state === 'running') {
      this.ensureScheduler();
    } else if (!playing) {
      this.stopScheduler();
    }
  }

  private ensureScheduler(): void {
    if (this.musicTimer !== null || !this.ctx || this.musicTrack === 'off' || this.muted) return;
    this.nextNoteTime = Math.max(this.nextNoteTime, this.ctx.currentTime + 0.05);
    this.musicTimer = window.setInterval(() => this.schedulerTick(), 65);
  }

  private stopScheduler(): void {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  private schedulerTick(): void {
    if (!this.ctx || !this.musicFilter || this.muted || this.musicTrack === 'off' || !this.musicPlaying) {
      return;
    }
    if (this.ctx.state !== 'running') return;

    const scheduleAhead = 0.2;
    const isIntense = this.musicTrack === 'intense';
    const stepDur = isIntense ? 60 / 132 / 2 : 60 / 96 / 2; // eighth-note duration

    // Catch up cleanly if tab was backgrounded
    if (this.nextNoteTime < this.ctx.currentTime - 0.1) {
      this.nextNoteTime = this.ctx.currentTime + 0.04;
    }

    while (this.nextNoteTime < this.ctx.currentTime + scheduleAhead) {
      if (isIntense) {
        this.scheduleIntenseStep(this.stepIndex, this.nextNoteTime, stepDur);
      } else {
        this.scheduleChillStep(this.stepIndex, this.nextNoteTime, stepDur);
      }
      this.nextNoteTime += stepDur;
      this.stepIndex = (this.stepIndex + 1) % 32;
    }
  }

  private scheduleChillStep(step: number, time: number, stepDur: number): void {
    const ctx = this.ctx!;
    const out = this.musicFilter!;
    const bar = Math.floor(step / 8);
    const beatInBar = step % 8;

    // Warm soft tropical pad on beat 1 of each bar
    if (beatInBar === 0) {
      const chord = CHILL_CHORDS[bar];
      chord.forEach((midi) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(m2f(midi), time);
        g.gain.setValueAtTime(0.0008, time);
        g.gain.linearRampToValueAtTime(0.028, time + 0.28);
        g.gain.exponentialRampToValueAtTime(0.0008, time + stepDur * 8.2);
        osc.connect(g);
        g.connect(out);
        osc.start(time);
        osc.stop(time + stepDur * 8.3);
      });
    }

    // Gentle warm plucked bass on beats 1 and 5
    if (beatInBar === 0 || beatInBar === 4) {
      const bassMidi = CHILL_BASS[bar] + (beatInBar === 4 ? 7 : 0);
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(m2f(bassMidi), time);
      g.gain.setValueAtTime(0.001, time);
      g.gain.linearRampToValueAtTime(beatInBar === 0 ? 0.12 : 0.08, time + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, time + stepDur * 3.1);
      osc.connect(g);
      g.connect(out);
      osc.start(time);
      osc.stop(time + stepDur * 3.2);
    }

    // Sunny wooden marimba main melody
    const note = CHILL_MELODY[step];
    if (note !== null) {
      this.playMarimbaNote(ctx, out, m2f(note), time, 0.11, 0.58);
    }

    // Gentle kalimba counter-pluck
    const counter = CHILL_COUNTER[step];
    if (counter !== null) {
      this.playMarimbaNote(ctx, out, m2f(counter), time, 0.055, 0.42);
    }

    // Soft brushed jungle shaker on off-beats
    if (beatInBar % 2 === 1 && this.noiseShortBuf) {
      this.playNoiseTick(ctx, out, time, 4200, 0.022, 0.045);
    }
  }

  private scheduleIntenseStep(step: number, time: number, stepDur: number): void {
    const ctx = this.ctx!;
    const out = this.musicFilter!;
    const bar = Math.floor(step / 8);
    const beatInBar = step % 8;

    // Punchy tribal kick drum on 0, 2, 4, 6 + energetic syncopation on 7 every 2nd bar
    if (beatInBar % 2 === 0 || (bar % 2 === 1 && beatInBar === 7)) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(142, time);
      osc.frequency.exponentialRampToValueAtTime(42, time + 0.11);
      const amp = beatInBar === 0 ? 0.28 : beatInBar % 2 === 0 ? 0.2 : 0.14;
      g.gain.setValueAtTime(amp, time);
      g.gain.exponentialRampToValueAtTime(0.001, time + 0.14);
      osc.connect(g);
      g.connect(out);
      osc.start(time);
      osc.stop(time + 0.15);
    }

    // Crisp tribal rimshot / woodblock backbeat on 2 and 6
    if (beatInBar === 2 || beatInBar === 6) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(840, time);
      osc.frequency.exponentialRampToValueAtTime(420, time + 0.035);
      g.gain.setValueAtTime(0.09, time);
      g.gain.exponentialRampToValueAtTime(0.001, time + 0.055);
      osc.connect(g);
      g.connect(out);
      osc.start(time);
      osc.stop(time + 0.06);
    }

    // Driving crisp hi-hat/shaker on every eighth note
    if (this.noiseShortBuf) {
      const isAccent = beatInBar % 2 === 1;
      this.playNoiseTick(ctx, out, time, isAccent ? 6400 : 5000, isAccent ? 0.048 : 0.028, 0.045);
    }

    // Bouncy syncopated adventure bassline
    const bassMidi = INTENSE_BASS[step];
    if (bassMidi !== null) {
      const osc = ctx.createOscillator();
      const lpf = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(m2f(bassMidi), time);
      lpf.type = 'lowpass';
      lpf.frequency.setValueAtTime(520, time);
      lpf.frequency.exponentialRampToValueAtTime(180, time + stepDur * 0.85);
      g.gain.setValueAtTime(0.001, time);
      g.gain.linearRampToValueAtTime(0.11, time + 0.012);
      g.gain.exponentialRampToValueAtTime(0.001, time + stepDur * 0.92);
      osc.connect(lpf);
      lpf.connect(g);
      g.connect(out);
      osc.start(time);
      osc.stop(time + stepDur * 0.95);
    }

    // Subtle energetic off-beat chord stabs
    if (beatInBar === 1 || beatInBar === 5) {
      INTENSE_CHORDS[bar].forEach((midi) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(m2f(midi), time);
        g.gain.setValueAtTime(0.001, time);
        g.gain.linearRampToValueAtTime(0.024, time + 0.008);
        g.gain.exponentialRampToValueAtTime(0.001, time + 0.14);
        osc.connect(g);
        g.connect(out);
        osc.start(time);
        osc.stop(time + 0.15);
      });
    }

    // Catchy bright marimba / xylophone lead melody
    const lead = INTENSE_LEAD[step];
    if (lead !== null) {
      this.playMarimbaNote(ctx, out, m2f(lead), time, 0.1, 0.28);
    }
  }

  private playMarimbaNote(
    ctx: AudioContext,
    dest: AudioNode,
    freq: number,
    time: number,
    amp: number,
    dur: number,
  ): void {
    const osc = ctx.createOscillator();
    const overtone = ctx.createOscillator();
    const oGain = ctx.createGain();
    const g = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, time);
    overtone.type = 'triangle';
    overtone.frequency.setValueAtTime(freq * 4, time);
    oGain.gain.setValueAtTime(0.16, time);
    oGain.gain.exponentialRampToValueAtTime(0.001, time + Math.min(0.09, dur * 0.3));

    g.gain.setValueAtTime(0.001, time);
    g.gain.linearRampToValueAtTime(amp, time + 0.008);
    g.gain.exponentialRampToValueAtTime(0.001, time + dur);

    osc.connect(g);
    overtone.connect(oGain);
    oGain.connect(g);
    g.connect(dest);

    osc.start(time);
    overtone.start(time);
    osc.stop(time + dur + 0.03);
    overtone.stop(time + Math.min(0.12, dur + 0.02));
  }

  private playNoiseTick(
    ctx: AudioContext,
    dest: AudioNode,
    time: number,
    freq: number,
    amp: number,
    dur: number,
  ): void {
    if (!this.noiseShortBuf) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseShortBuf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(freq, time);
    bp.Q.value = 1.4;
    const g = ctx.createGain();
    g.gain.setValueAtTime(amp, time);
    g.gain.exponentialRampToValueAtTime(0.001, time + dur);
    src.connect(bp);
    bp.connect(g);
    g.connect(dest);
    src.start(time);
    src.stop(time + dur + 0.01);
  }

  public dispose(): void {
    this.stopScheduler();
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    this.syncMusicGain();
    if (muted) {
      this.stopScheduler();
    } else if (this.musicTrack !== 'off' && this.musicPlaying && this.ctx?.state === 'running') {
      this.ensureScheduler();
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private getCtx(): AudioContext | null {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return null;
    return this.ctx;
  }

  private createNoiseBuffer(ctx: AudioContext, duration: number): AudioBuffer {
    const length = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  public playShoot(): void {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Hollow stone blow / pop
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(640, now + 0.045);
    osc.frequency.exponentialRampToValueAtTime(140, now + 0.13);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.24, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.15);

    // Subtle puff of air
    const noise = ctx.createBufferSource();
    noise.buffer = this.createNoiseBuffer(ctx, 0.09);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(900, now);
    filter.Q.value = 1.6;
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.09, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(ctx.destination);
    noise.start(now);
  }

  public playSwap(): void {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(380, now);
    osc.frequency.exponentialRampToValueAtTime(560, now + 0.06);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  public playInsert(): void {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Crisp stone marble clack
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(720 + Math.random() * 110, now);
    osc.frequency.exponentialRampToValueAtTime(310, now + 0.065);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.16, now + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.075);
  }

  public playRollRattle(): void {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (now - this.lastRattle < 0.065) return;
    this.lastRattle = now;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520 + Math.random() * 240, now);
    osc.frequency.exponentialRampToValueAtTime(240, now + 0.04);
    gain.gain.setValueAtTime(0.055, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.042);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.045);
  }

  public playMatch(combo: number, count: number): void {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Rising Aztec marimba + crystalline chime scaled by combo
    const baseIdx = Math.min(PENTATONIC.length - 3, Math.max(0, combo - 1));
    const notes = combo >= 2 ? [0, 2, 3] : [0, 2];
    notes.forEach((offset, i) => {
      const freq = PENTATONIC[Math.min(PENTATONIC.length - 1, baseIdx + offset)];
      const t = now + i * 0.045;
      const osc = ctx.createOscillator();
      const overtone = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      overtone.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      overtone.frequency.setValueAtTime(freq * 2, t);
      const amp = Math.min(0.22, 0.13 + count * 0.012);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(amp, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.34 + combo * 0.04);
      const oGain = ctx.createGain();
      oGain.gain.value = 0.25;
      osc.connect(gain);
      overtone.connect(oGain);
      oGain.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      overtone.start(t);
      osc.stop(t + 0.55);
      overtone.stop(t + 0.55);
    });

    // Marble shatter pop
    const noise = ctx.createBufferSource();
    noise.buffer = this.createNoiseBuffer(ctx, 0.12);
    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 1400;
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.08, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(ctx.destination);
    noise.start(now);
  }

  public playMagnetSnap(): void {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(290, now);
    osc.frequency.exponentialRampToValueAtTime(620, now + 0.06);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  public playBomb(): void {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    const sub = ctx.createOscillator();
    const sGain = ctx.createGain();
    sub.type = 'sawtooth';
    sub.frequency.setValueAtTime(140, now);
    sub.frequency.exponentialRampToValueAtTime(34, now + 0.42);
    const lpf = ctx.createBiquadFilter();
    lpf.type = 'lowpass';
    lpf.frequency.setValueAtTime(420, now);
    lpf.frequency.exponentialRampToValueAtTime(90, now + 0.42);
    sGain.gain.setValueAtTime(0.32, now);
    sGain.gain.exponentialRampToValueAtTime(0.001, now + 0.46);
    sub.connect(lpf);
    lpf.connect(sGain);
    sGain.connect(ctx.destination);
    sub.start(now);
    sub.stop(now + 0.48);

    const noise = ctx.createBufferSource();
    noise.buffer = this.createNoiseBuffer(ctx, 0.36);
    const nf = ctx.createBiquadFilter();
    nf.type = 'bandpass';
    nf.frequency.setValueAtTime(620, now);
    nf.frequency.exponentialRampToValueAtTime(160, now + 0.34);
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.24, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
    noise.connect(nf);
    nf.connect(ng);
    ng.connect(ctx.destination);
    noise.start(now);
  }

  public playPowerUp(kind: 'reverse' | 'slow' | 'accuracy'): void {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const freqs =
      kind === 'reverse'
        ? [580, 440, 320, 480]
        : kind === 'slow'
          ? [780, 620, 520]
          : [520, 780, 1040];

    freqs.forEach((f, idx) => {
      const t = now + idx * 0.055;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = kind === 'slow' ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.14, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.3);
    });
  }

  public playCoin(): void {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    [987.77, 1318.51, 1760].forEach((freq, i) => {
      const t = now + i * 0.055;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.16, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.45);
    });
  }

  public playZumaGong(): void {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Deep temple bronze gong + golden triad shimmer
    [110, 165, 220, 329.63].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = i === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.985, now + 1.4);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(i === 0 ? 0.24 : 0.09, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 1.55);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 1.6);
    });
  }

  public playDangerBeat(intensity: number): void {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const minInterval = Math.max(0.28, 0.72 - intensity * 0.42);
    if (now - this.lastDangerBeat < minInterval) return;
    this.lastDangerBeat = now;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(92, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.14);
    gain.gain.setValueAtTime(0.09 + intensity * 0.1, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  public playLevelWin(): void {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const melody = [392.0, 523.25, 659.25, 783.99, 1046.5];
    melody.forEach((freq, i) => {
      const t = now + i * 0.09;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.18, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.6);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.62);
    });
  }

  public playLoseLife(): void {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [261.63, 220.0, 174.61, 130.81];
    notes.forEach((freq, i) => {
      const t = now + i * 0.13;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      const lpf = ctx.createBiquadFilter();
      lpf.type = 'lowpass';
      lpf.frequency.value = 540;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.15, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
      osc.connect(lpf);
      lpf.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.36);
    });
  }

  public playRopeSnap(): void {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(980, now);
    osc.frequency.exponentialRampToValueAtTime(160, now + 0.16);
    g.gain.setValueAtTime(0.24, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.19);
  }

  public playBoulderCrash(): void {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const sub = ctx.createOscillator();
    const sg = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(125, now);
    sub.frequency.exponentialRampToValueAtTime(28, now + 0.55);
    sg.gain.setValueAtTime(0.42, now);
    sg.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
    sub.connect(sg);
    sg.connect(ctx.destination);
    sub.start(now);
    sub.stop(now + 0.62);

    const noise = ctx.createBufferSource();
    noise.buffer = this.createNoiseBuffer(ctx, 0.42);
    const lpf = ctx.createBiquadFilter();
    lpf.type = 'lowpass';
    lpf.frequency.setValueAtTime(520, now);
    lpf.frequency.exponentialRampToValueAtTime(90, now + 0.4);
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.28, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
    noise.connect(lpf);
    lpf.connect(ng);
    ng.connect(ctx.destination);
    noise.start(now);
  }

  public playChargeBlast(): void {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      const t = now + i * 0.05;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.18, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.4);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.42);
    });
  }
}
