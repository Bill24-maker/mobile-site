export type GameAudioKind =
  | 'attack'
  | 'hit'
  | 'fire'
  | 'ice'
  | 'electric'
  | 'dash'
  | 'ultimate'
  | 'hurt'
  | 'victory'
  | 'defeat';

export class GameAudio {
  muted = false;
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;

  constructor() {
    if (typeof window === 'undefined') {
      return;
    }
    const AudioContextCtor =
      window.AudioContext ??
      (window as typeof window & { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioContextCtor) {
      return;
    }
    this.ctx = new AudioContextCtor();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.18;
    this.master.connect(this.ctx.destination);
  }

  unlock(): void {
    if (!this.ctx) {
      return;
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  toggleMute(): boolean {
    this.muted = !this.muted;
    if (this.master && this.ctx) {
      this.master.gain.setValueAtTime(
        this.muted ? 0 : 0.18,
        this.ctx.currentTime,
      );
    }
    return this.muted;
  }

  play(kind: GameAudioKind): void {
    if (this.muted || !this.ctx || !this.master) {
      return;
    }

    const ctx = this.ctx;
    const now = ctx.currentTime;

    const envelope = (
      start: number,
      peak: number,
      duration: number,
    ): GainNode => {
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(Math.max(peak, 0.0001), start + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      gain.connect(this.master as GainNode);
      return gain;
    };

    const tone = (
      type: OscillatorType,
      frequency: number,
      endFrequency: number,
      duration: number,
      peak = 0.25,
    ): void => {
      const osc = ctx.createOscillator();
      osc.type = type;
      osc.frequency.setValueAtTime(frequency, now);
      osc.frequency.exponentialRampToValueAtTime(
        Math.max(endFrequency, 1),
        now + duration,
      );
      const gain = envelope(now, peak, duration);
      osc.connect(gain);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    };

    const noise = (duration: number, peak = 0.18, filterFreq = 1000): void => {
      const bufferSize = Math.ceil(ctx.sampleRate * duration);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i += 1) {
        data[i] = Math.random() * 2 - 1;
      }
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = filterFreq;
      const gain = envelope(now, peak, duration);
      source.connect(filter);
      filter.connect(gain);
      source.start(now);
      source.stop(now + duration + 0.02);
    };

    switch (kind) {
      case 'attack':
        tone('square', 220, 110, 0.08, 0.18);
        noise(0.06, 0.08, 1500);
        break;
      case 'hit':
        tone('square', 180, 90, 0.07, 0.16);
        noise(0.05, 0.07, 2000);
        break;
      case 'fire':
        tone('sawtooth', 320, 100, 0.32, 0.22);
        noise(0.25, 0.1, 800);
        break;
      case 'ice':
        tone('sine', 880, 220, 0.36, 0.2);
        noise(0.28, 0.08, 2400);
        break;
      case 'electric':
        tone('square', 1300, 200, 0.14, 0.18);
        noise(0.12, 0.09, 3000);
        break;
      case 'dash':
        noise(0.22, 0.14, 1800);
        break;
      case 'ultimate':
        tone('sawtooth', 80, 40, 0.9, 0.32);
        noise(0.8, 0.18, 600);
        break;
      case 'hurt':
        tone('triangle', 160, 70, 0.25, 0.22);
        noise(0.18, 0.1, 500);
        break;
      case 'victory':
        tone('triangle', 523, 523, 0.18, 0.22);
        tone('triangle', 659, 659, 0.18, 0.22);
        tone('triangle', 784, 784, 0.28, 0.24);
        break;
      case 'defeat':
        tone('sawtooth', 220, 65, 0.55, 0.26);
        noise(0.5, 0.12, 450);
        break;
      default:
        break;
    }
  }
}
