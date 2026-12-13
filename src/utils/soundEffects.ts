// Web Audio API synthesizer for optional festive chimes (off by default)

class WorkshopSoundEngine {
  private ctx: AudioContext | null = null;
  private enabled = false;

  setEnabled(value: boolean) {
    this.enabled = value;
    if (value && typeof window !== 'undefined') {
      this.ensureContext();
    }
  }

  isEnabled(): boolean {
    return this.enabled;
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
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
    gainLevel = 0.06,
    delay = 0
  ) {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const startTime = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.exponentialRampToValueAtTime(gainLevel, startTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }

  playJingleClick() {
    this.playTone(1318.5, 0.14, 'triangle', 0.04, 0);
    this.playTone(1760, 0.18, 'sine', 0.035, 0.045);
  }

  playElfChime(elfIndex = 0) {
    const baseNotes = [587.33, 659.25, 783.99];
    const freq = baseNotes[elfIndex % baseNotes.length];
    this.playTone(freq, 0.22, 'triangle', 0.05, 0);
    this.playTone(freq * 1.25, 0.24, 'sine', 0.04, 0.07);
  }

  playGiftReveal() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.3, 'triangle', 0.045, idx * 0.07);
    });
  }

  playSantaFanfare() {
    // Warm celebratory Christmas bell progression
    const notes = [
      { freq: 523.25, delay: 0, dur: 0.25 },
      { freq: 659.25, delay: 0.1, dur: 0.25 },
      { freq: 783.99, delay: 0.2, dur: 0.28 },
      { freq: 1046.5, delay: 0.32, dur: 0.65 },
      { freq: 1318.5, delay: 0.42, dur: 0.65 },
    ];
    notes.forEach((n) => {
      this.playTone(n.freq, n.dur, 'triangle', 0.06, n.delay);
      this.playTone(n.freq * 2, n.dur * 0.7, 'sine', 0.02, n.delay + 0.02);
    });
  }
}

export const soundEngine = new WorkshopSoundEngine();
