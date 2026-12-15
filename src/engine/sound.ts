// Procedural Web Audio API sound effects (zero external audio dependencies)

class SoundEngine {
  private ctx: AudioContext | null = null;
  public enabled = true;

  private ensureContext(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    gainPeak = 0.08,
    endFreq?: number,
    delay = 0,
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playMove() {
    this.playTone(190, 0.09, 'triangle', 0.05, 250);
  }

  playTurn() {
    this.playTone(310, 0.07, 'sine', 0.04, 240);
  }

  playCollect() {
    this.playTone(587.33, 0.12, 'sine', 0.08, 880, 0);
    this.playTone(880, 0.16, 'triangle', 0.07, 1174.66, 0.06);
  }

  playPrint() {
    this.playTone(660, 0.07, 'sine', 0.05, 780);
  }

  playGateOpen() {
    this.playTone(260, 0.14, 'sawtooth', 0.045, 520, 0);
    this.playTone(520, 0.18, 'sine', 0.06, 780, 0.1);
  }

  playBump() {
    this.playTone(130, 0.18, 'sawtooth', 0.07, 75);
  }

  playSuccess() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.22, 'triangle', 0.08, undefined, idx * 0.09);
    });
  }
}

export const soundEngine = new SoundEngine();
