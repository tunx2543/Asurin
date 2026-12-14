class SoundEngine {
  private ctx: AudioContext | null = null;
  public muted = false;

  private ensureCtx(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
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
    endFreq: number,
    duration: number,
    type: OscillatorType = 'triangle',
    gainVal = 0.08,
  ) {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const jitter = 0.94 + Math.random() * 0.12;
    osc.type = type;
    osc.frequency.setValueAtTime(freq * jitter, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq * jitter), now + duration);

    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  public playSwing(isMagic: boolean) {
    if (isMagic) {
      this.playTone(540, 260, 0.14, 'sine', 0.06);
    } else {
      this.playTone(260, 95, 0.1, 'sawtooth', 0.05);
    }
  }

  public playHit(isCrit: boolean) {
    if (isCrit) {
      this.playTone(420, 110, 0.18, 'square', 0.09);
      this.playTone(760, 320, 0.14, 'triangle', 0.06);
    } else {
      this.playTone(210, 75, 0.11, 'triangle', 0.07);
    }
  }

  public playSkill() {
    this.playTone(440, 880, 0.22, 'sine', 0.07);
  }

  public playHeal() {
    this.playTone(523, 784, 0.25, 'sine', 0.06);
  }

  public playPickup() {
    this.playTone(660, 990, 0.12, 'sine', 0.05);
  }

  public playHurt() {
    this.playTone(150, 65, 0.16, 'sawtooth', 0.07);
  }

  public playLevelUp() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      setTimeout(() => {
        this.playTone(n, n * 1.02, 0.24, 'triangle', 0.08);
      }, idx * 90);
    });
  }

  public playPortal() {
    this.playTone(320, 720, 0.28, 'sine', 0.06);
  }
}

export const soundEngine = new SoundEngine();
