interface ToneSpec {
  type: OscillatorType;
  startFreq: number;
  endFreq?: number;
  freqRampSec?: number;
  gainPeak: number;
  durationSec: number;
  delaySec?: number;
  filter?: { type: BiquadFilterType; frequency: number };
}

export class ArcadeAudio {
  private ctx: AudioContext | null = null;
  private muted: boolean;
  private lastTurnSoundAt = 0;
  private lastVictorySoundAt = 0;
  private lastBlankSoundAt = 0;
  private tensionOsc: OscillatorNode | null = null;
  private tensionGain: GainNode | null = null;

  constructor(muted = false) {
    this.muted = muted;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (muted) this.stopTensionBed();
  }

  private activeContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(ctx: AudioContext, spec: ToneSpec): void {
    const start = ctx.currentTime + (spec.delaySec ?? 0);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = spec.type;
    osc.frequency.setValueAtTime(spec.startFreq, start);
    if (spec.endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(
        spec.endFreq,
        start + (spec.freqRampSec ?? spec.durationSec),
      );
    }

    gain.gain.setValueAtTime(spec.gainPeak, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + spec.durationSec);

    if (spec.filter) {
      const filter = ctx.createBiquadFilter();
      filter.type = spec.filter.type;
      filter.frequency.setValueAtTime(spec.filter.frequency, start);
      osc.connect(filter).connect(gain).connect(ctx.destination);
    } else {
      osc.connect(gain).connect(ctx.destination);
    }

    osc.start(start);
    osc.stop(start + spec.durationSec + 0.02);
  }

  public playUiClick(): void {
    const ctx = this.activeContext();
    if (!ctx) return;
    this.playTone(ctx, {
      type: 'triangle',
      startFreq: 660,
      endFreq: 980,
      freqRampSec: 0.045,
      gainPeak: 0.06,
      durationSec: 0.055,
    });
  }

  public playShuffle(): void {
    const ctx = this.activeContext();
    if (!ctx) return;
    [330, 440, 554, 659, 880].forEach((freq, i) => {
      this.playTone(ctx, {
        type: 'sine',
        startFreq: freq,
        gainPeak: 0.055,
        durationSec: 0.09,
        delaySec: i * 0.032,
      });
    });
  }

  public playLaunch(): void {
    const ctx = this.activeContext();
    if (!ctx) return;
    this.playTone(ctx, {
      type: 'sawtooth',
      startFreq: 160,
      endFreq: 760,
      freqRampSec: 0.22,
      gainPeak: 0.11,
      durationSec: 0.28,
      filter: { type: 'lowpass', frequency: 1800 },
    });
  }

  public playRungTurn(pitchFactor = 0.5): void {
    const ctx = this.activeContext();
    if (!ctx) return;
    // Throttle rapid collisions so 20+ simultaneous runners don't clip the Web Audio mixer.
    const nowMs = performance.now();
    if (nowMs - this.lastTurnSoundAt < 45) return;
    this.lastTurnSoundAt = nowMs;

    const baseFreq = 420 + pitchFactor * 440;
    this.playTone(ctx, {
      type: 'triangle',
      startFreq: baseFreq,
      endFreq: baseFreq * 1.42,
      freqRampSec: 0.065,
      gainPeak: 0.065,
      durationSec: 0.085,
    });
  }

  public playBoost(): void {
    const ctx = this.activeContext();
    if (!ctx) return;
    this.playTone(ctx, {
      type: 'sawtooth',
      startFreq: 280,
      endFreq: 1320,
      freqRampSec: 0.24,
      gainPeak: 0.1,
      durationSec: 0.28,
      filter: { type: 'bandpass', frequency: 1200 },
    });
  }

  public playSlowTrap(): void {
    const ctx = this.activeContext();
    if (!ctx) return;
    this.playTone(ctx, {
      type: 'sine',
      startFreq: 520,
      endFreq: 140,
      freqRampSec: 0.26,
      gainPeak: 0.1,
      durationSec: 0.28,
    });
  }

  public playTwistReveal(): void {
    const ctx = this.activeContext();
    if (!ctx) return;
    [220, 622, 311, 880].forEach((freq, idx) => {
      this.playTone(ctx, {
        type: idx % 2 === 0 ? 'square' : 'sawtooth',
        startFreq: freq,
        gainPeak: 0.08,
        durationSec: 0.14,
        delaySec: idx * 0.045,
      });
    });
  }

  public startTensionBed(): void {
    if (this.tensionOsc) return;
    const ctx = this.activeContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(85, now);
    osc.frequency.exponentialRampToValueAtTime(210, now + 1.4);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(340, now);
    filter.frequency.exponentialRampToValueAtTime(1100, now + 1.4);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.065, now + 0.25);

    osc.connect(filter).connect(gain).connect(ctx.destination);
    osc.start(now);

    this.tensionOsc = osc;
    this.tensionGain = gain;
  }

  public stopTensionBed(): void {
    if (!this.tensionOsc || !this.tensionGain || !this.ctx) return;
    const now = this.ctx.currentTime;
    const safeCurrent = Math.max(0.0008, this.tensionGain.gain.value);
    this.tensionGain.gain.cancelScheduledValues(now);
    this.tensionGain.gain.setValueAtTime(safeCurrent, now);
    this.tensionGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.12);
    try {
      this.tensionOsc.stop(now + 0.15);
    } catch {
      // Oscillator may already have been stopped if context was closed.
    }
    this.tensionOsc = null;
    this.tensionGain = null;
  }

  public playVictoryFanfare(): void {
    this.stopTensionBed();
    const ctx = this.activeContext();
    if (!ctx) return;
    // Throttle clustered mass-race finishes so stacked 5-note chords don't clip the mixer.
    const nowMs = performance.now();
    if (nowMs - this.lastVictorySoundAt < 220) return;
    this.lastVictorySoundAt = nowMs;

    const chord = [523.25, 659.25, 783.99, 1046.5, 1174.66];
    chord.forEach((freq, i) => {
      this.playTone(ctx, {
        type: i === chord.length - 1 ? 'sawtooth' : 'triangle',
        startFreq: freq,
        gainPeak: 0.09,
        durationSec: 0.55,
        delaySec: i * 0.065,
        filter: { type: 'lowpass', frequency: 2800 },
      });
    });
  }

  public playBlankDrop(): void {
    const ctx = this.activeContext();
    if (!ctx) return;
    const nowMs = performance.now();
    if (nowMs - this.lastBlankSoundAt < 140) return;
    this.lastBlankSoundAt = nowMs;

    this.playTone(ctx, {
      type: 'triangle',
      startFreq: 340,
      endFreq: 165,
      freqRampSec: 0.24,
      gainPeak: 0.07,
      durationSec: 0.26,
    });
  }
}
