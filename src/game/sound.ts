/**
 * Lightweight 16-bit Web Audio API sound effects synthesizer.
 * Zero external audio files required; instant zero-latency playback.
 */

class SoundEngine {
  private ctx: AudioContext | null = null;
  enabled = true;

  private getCtx(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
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

  private tone(
    freq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType,
    volume = 0.14,
    delay = 0
  ): void {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);

    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  playSwing(tool: 'knife' | 'axe' | 'pickaxe'): void {
    if (tool === 'knife') {
      this.tone(520, 220, 0.08, 'triangle', 0.1);
    } else if (tool === 'axe') {
      this.tone(300, 110, 0.11, 'sawtooth', 0.09);
    } else {
      this.tone(420, 180, 0.1, 'square', 0.07);
    }
  }

  playChop(): void {
    this.tone(170, 65, 0.1, 'triangle', 0.18);
    this.tone(110, 50, 0.08, 'square', 0.08, 0.02);
  }

  playMine(): void {
    this.tone(920, 540, 0.09, 'square', 0.11);
    this.tone(1320, 880, 0.07, 'triangle', 0.09, 0.03);
  }

  playHit(): void {
    this.tone(240, 75, 0.11, 'sawtooth', 0.15);
  }

  playHurt(): void {
    this.tone(160, 70, 0.16, 'sawtooth', 0.18);
    this.tone(120, 55, 0.16, 'square', 0.1, 0.04);
  }

  playFeed(): void {
    this.tone(440, 620, 0.1, 'sine', 0.12);
    this.tone(620, 780, 0.1, 'sine', 0.1, 0.07);
  }

  playTame(): void {
    const notes = [523, 659, 784, 1046];
    notes.forEach((n, i) => this.tone(n, n, 0.12, 'triangle', 0.13, i * 0.08));
  }

  playAchievement(): void {
    const notes = [587, 740, 880, 1175];
    notes.forEach((n, i) => this.tone(n, n, 0.15, 'square', 0.09, i * 0.09));
  }

  playSplash(): void {
    this.tone(260, 140, 0.11, 'sine', 0.08);
  }

  playDash(): void {
    this.tone(320, 640, 0.1, 'sine', 0.11);
  }
}

export const sfx = new SoundEngine();
