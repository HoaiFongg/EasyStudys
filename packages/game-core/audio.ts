import { PreferencesManager } from '../domain/preferences';

class ChiptuneAudioEngine {
  private ctx: AudioContext | null = null;
  private isMuted: boolean = PreferencesManager.getPreferences().soundMuted;

  private initCtx(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public setMuted(muted: boolean): void {
    this.isMuted = muted;
    PreferencesManager.setSoundMuted(muted);
  }

  public getMuted(): boolean {
    return this.isMuted;
  }

  private tone(type: OscillatorType, freqStart: number, freqEnd: number, duration: number, gainPeak = 0.08, delay = 0): void {
    if (this.isMuted) return;
    const ctx = this.initCtx();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
    }
    gain.gain.setValueAtTime(gainPeak, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  public playClick(): void {
    this.tone('sine', 520, 780, 0.035, 0.05);
  }

  public playJump(): void {
    this.tone('triangle', 260, 560, 0.09, 0.07);
  }

  public playMistake(): void {
    this.tone('triangle', 240, 165, 0.16, 0.07);
  }

  public playCorrect(): void {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => this.tone('triangle', f, f, 0.1, 0.09, i * 0.065));
  }

  public playVictory(): void {
    const notes = [
      { f: 523.25, d: 0.09, t: 0 },
      { f: 659.25, d: 0.11, t: 0.1 },
      { f: 783.99, d: 0.11, t: 0.22 },
      { f: 1046.5, d: 0.3, t: 0.34 },
    ];
    notes.forEach((n) => this.tone('triangle', n.f, n.f, n.d, 0.1, n.t));
  }
}

export const sound = new ChiptuneAudioEngine();
