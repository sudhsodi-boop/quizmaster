// Web Audio API Synthesizer for lag-free, dependency-free audio cues

class SoundEffectsEngine {
  private ctx: AudioContext | null = null;
  private isMuted: boolean = false;
  private musicTimer: ReturnType<typeof setInterval> | null = null;
  private activeMusicMode: 'lobby' | 'question' | null = null;
  private musicStep: number = 0;
  private musicGain: number = 1;
  private duckTimer: ReturnType<typeof setTimeout> | null = null;

  /** Temporarily lower the music bed so a sound effect cuts through. */
  public duckMusic(durationMs = 320) {
    this.musicGain = 0.3;
    if (this.duckTimer) clearTimeout(this.duckTimer);
    this.duckTimer = setTimeout(() => {
      this.musicGain = 1;
      this.duckTimer = null;
    }, durationMs);
  }

  private getContext(): AudioContext | null {
    if (this.isMuted) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    return this.ctx;
  }

  public setMuted(muted: boolean) {
    this.isMuted = muted;
    if (muted) {
      this.stopMusicLoopOnly();
    } else if (this.activeMusicMode) {
      const mode = this.activeMusicMode;
      this.activeMusicMode = null;
      if (mode === 'lobby') this.startLobbyMusic();
      else this.startQuestionMusic();
    }
  }

  private stopMusicLoopOnly() {
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  public stopMusic() {
    this.activeMusicMode = null;
    this.stopMusicLoopOnly();
  }

  private playSynthNote(freq: number, duration: number, type: OscillatorType, volume: number, isMusic = false) {
    const ctx = this.getContext();
    if (!ctx) return;
    try {
      if (!isMusic) this.duckMusic();
      const effectiveVolume = isMusic ? volume * this.musicGain : volume;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      gain.gain.setValueAtTime(effectiveVolume, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + duration + 0.02);
    } catch {
      // Ignored before first user gesture
    }
  }

  // Upbeat, bouncy Kahoot-style lobby groove
  public startLobbyMusic() {
    this.activeMusicMode = 'lobby';
    this.stopMusicLoopOnly();
    if (this.isMuted) return;

    const bassPattern = [130.81, 130.81, 164.81, 196.0, 146.83, 146.83, 174.61, 196.0];
    const leadPattern = [523.25, 0, 659.25, 587.33, 523.25, 0, 783.99, 659.25];
    this.musicStep = 0;

    this.musicTimer = setInterval(() => {
      if (this.isMuted) return;
      const idx = this.musicStep % bassPattern.length;
      this.playSynthNote(bassPattern[idx], 0.22, 'triangle', 0.05, true);
      if (leadPattern[idx] > 0) {
        this.playSynthNote(leadPattern[idx], 0.14, 'sine', 0.035, true);
      }
      this.musicStep++;
    }, 320);
  }

  // Energetic, rhythmic question countdown tension loop
  public startQuestionMusic() {
    this.activeMusicMode = 'question';
    this.stopMusicLoopOnly();
    if (this.isMuted) return;

    const pulseNotes = [196.0, 246.94, 293.66, 246.94, 220.0, 261.63, 329.63, 261.63];
    this.musicStep = 0;

    this.musicTimer = setInterval(() => {
      if (this.isMuted) return;
      const idx = this.musicStep % pulseNotes.length;
      this.playSynthNote(pulseNotes[idx], 0.16, 'triangle', 0.045, true);
      if (idx % 2 === 0) {
        this.playSynthNote(98.0, 0.18, 'sine', 0.04, true);
      }
      this.musicStep++;
    }, 240);
  }

  public getMuted(): boolean {
    return this.isMuted;
  }

  // Crisp game-show buzzer ding when a player buzzes in first
  public playBuzz() {
    const ctx = this.getContext();
    if (!ctx) return;

    try {
      const notes = [880, 1174.66]; // A5 -> D6 crisp chime
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, ctx.currentTime + idx * 0.055);
        gain.gain.setValueAtTime(0.28, ctx.currentTime + idx * 0.055);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.055 + 0.25);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ctx.currentTime + idx * 0.055);
        osc.stop(ctx.currentTime + idx * 0.055 + 0.28);
      });
    } catch {
      // Ignored
    }
  }

  // Soft rhythmic tick for timer countdown
  public playTick(pitchMultiplier: number = 1.0) {
    const ctx = this.getContext();
    if (!ctx) return;

    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(600 * pitchMultiplier, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(300, ctx.currentTime + 0.05);

      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.05);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start();
      osc.stop(ctx.currentTime + 0.06);
    } catch {
      // AudioContext might be blocked before first user gesture
    }
  }

  // Celebratory major chord chime for correct answers
  public playCorrect() {
    const ctx = this.getContext();
    if (!ctx) return;

    try {
      const notes = [523.25, 659.25, 783.99, 1046.5]; // C5, E5, G5, C6 (Major triad)
      notes.forEach((freq, index) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, ctx.currentTime + index * 0.08);

        gain.gain.setValueAtTime(0.2, ctx.currentTime + index * 0.08);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + index * 0.08 + 0.4);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(ctx.currentTime + index * 0.08);
        osc.stop(ctx.currentTime + index * 0.08 + 0.45);
      });
    } catch {
      // Ignored if audio context not permitted yet
    }
  }

  // Low buzz for incorrect answers
  public playIncorrect() {
    const ctx = this.getContext();
    if (!ctx) return;

    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(180, ctx.currentTime);
      osc.frequency.linearRampToValueAtTime(130, ctx.currentTime + 0.35);

      gain.gain.setValueAtTime(0.18, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start();
      osc.stop(ctx.currentTime + 0.38);
    } catch {
      // Ignored
    }
  }

  // Tense dramatic sting when question time expires
  public playTimeUp() {
    const ctx = this.getContext();
    if (!ctx) return;

    try {
      const freqs = [330, 311.13]; // Tritone dissonance
      freqs.forEach((freq) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, ctx.currentTime);

        gain.gain.setValueAtTime(0.22, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start();
        osc.stop(ctx.currentTime + 0.52);
      });
    } catch {
      // Ignored
    }
  }

  // Grand fanfare for the winner podium
  public playFanfare() {
    const ctx = this.getContext();
    if (!ctx) return;

    try {
      // Fanfare sequence: C4, G4, C5, E5, G5
      const notes = [
        { f: 261.63, d: 0.15 },
        { f: 392.0, d: 0.15 },
        { f: 523.25, d: 0.18 },
        { f: 659.25, d: 0.2 },
        { f: 783.99, d: 0.6 },
      ];

      let startTime = ctx.currentTime;
      notes.forEach((note) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(note.f, startTime);

        gain.gain.setValueAtTime(0.25, startTime);
        gain.gain.exponentialRampToValueAtTime(0.001, startTime + note.d);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(startTime);
        osc.stop(startTime + note.d + 0.05);

        startTime += note.d * 0.8;
      });
    } catch {
      // Ignored
    }
  }
}

export const sfx = new SoundEffectsEngine();
