/**
 * 100% procedural Web Audio API soundscape & tactile UI chimes for Nochebuena.
 * Zero external audio files, zero 404s.
 */

class HolidaySoundEngine {
  private ctx: AudioContext | null = null;
  private enabled = false;
  private loopTimer: number | null = null;
  private noteIndex = 0;

  // Gentle music-box Christmas chord progression (C major / A minor / F major / G7)
  private readonly melodyNotes = [
    523.25, 659.25, 783.99, 659.25,
    587.33, 698.46, 880.0, 698.46,
    523.25, 659.25, 880.0, 783.99,
    493.88, 587.33, 783.99, 659.25,
  ];

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public toggle(): boolean {
    this.enabled = !this.enabled;
    if (this.enabled) {
      this.ensureContext();
      this.playChime(659.25, 0.25, 0.08);
      this.startAmbientLoop();
    } else {
      this.stopAmbientLoop();
    }
    return this.enabled;
  }

  private startAmbientLoop() {
    this.stopAmbientLoop();
    this.loopTimer = window.setInterval(() => {
      if (!this.enabled) return;
      const freq = this.melodyNotes[this.noteIndex % this.melodyNotes.length];
      this.noteIndex += 1;
      this.playBellNote(freq, 0.9, 0.032);
    }, 950);
  }

  private stopAmbientLoop() {
    if (this.loopTimer !== null) {
      window.clearInterval(this.loopTimer);
      this.loopTimer = null;
    }
  }

  private playBellNote(freq: number, duration: number, gainPeak: number) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const harmonic = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    harmonic.type = 'triangle';
    harmonic.frequency.setValueAtTime(freq * 2, now);

    const hGain = ctx.createGain();
    hGain.gain.setValueAtTime(0.18, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    harmonic.connect(hGain);
    hGain.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    harmonic.start(now);
    osc.stop(now + duration + 0.05);
    harmonic.stop(now + duration + 0.05);
  }

  public playChime(freq = 587.33, duration = 0.28, volume = 0.06) {
    if (!this.enabled) return;
    this.playBellNote(freq, duration, volume);
  }

  public playSoftClick() {
    if (!this.enabled) return;
    this.playBellNote(880, 0.12, 0.028);
  }

  public playGiftPlaced() {
    if (!this.enabled) return;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      window.setTimeout(() => this.playBellNote(n, 0.55, 0.055), idx * 95);
    });
  }

  public playGiftUnwrap() {
    if (!this.enabled) return;
    const notes = [587.33, 739.99, 880, 1174.66, 1479.98];
    notes.forEach((n, idx) => {
      window.setTimeout(() => this.playBellNote(n, 0.65, 0.055), idx * 75);
    });
  }

  public dispose() {
    this.stopAmbientLoop();
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}

export const soundEngine = new HolidaySoundEngine();
