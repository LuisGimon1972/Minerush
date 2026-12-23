import type { GamePhase } from './mineRushTypes';

export type MineRushSfx =
  'jump' | 'coin' | 'block' | 'break' | 'stomp' | 'hurt' | 'powerup' | 'goal' | 'victory';

interface MusicNote {
  freq: number; // 0 = rest
  beats: number;
}

interface ChimeStep {
  type?: OscillatorType;
  freq: number;
  time: number;
  dur: number;
  gain: number;
}

const DEFAULT_TEMPO_BPM = 122;
const SCHEDULER_INTERVAL_MS = 80;
const LOOK_AHEAD_SECONDS = 0.18;

const MINE_MELODY: readonly MusicNote[] = [
  { freq: 220.0, beats: 1 }, // A3
  { freq: 0, beats: 0.5 },
  { freq: 261.63, beats: 0.5 }, // C4
  { freq: 329.63, beats: 1 }, // E4
  { freq: 293.66, beats: 1 }, // D4
  { freq: 261.63, beats: 0.5 }, // C4
  { freq: 246.94, beats: 0.5 }, // B3
  { freq: 220.0, beats: 1.5 }, // A3
  { freq: 0, beats: 0.5 },

  { freq: 196.0, beats: 1 }, // G3
  { freq: 0, beats: 0.5 },
  { freq: 246.94, beats: 0.5 }, // B3
  { freq: 293.66, beats: 1 }, // D4
  { freq: 261.63, beats: 1 }, // C4
  { freq: 220.0, beats: 0.5 }, // A3
  { freq: 196.0, beats: 0.5 }, // G3
  { freq: 164.81, beats: 2 }, // E3
];

const MINE_BASS: readonly MusicNote[] = [
  { freq: 110.0, beats: 2 }, // A2
  { freq: 110.0, beats: 2 },
  { freq: 130.81, beats: 2 }, // C3
  { freq: 146.83, beats: 2 }, // D3
  { freq: 98.0, beats: 2 }, // G2
  { freq: 98.0, beats: 2 },
  { freq: 82.41, beats: 2 }, // E2
  { freq: 82.41, beats: 2 },
];

const LEVEL_COMPLETE_CHIME: readonly ChimeStep[] = [
  { freq: 523.25, time: 0.0, dur: 0.14, gain: 0.13 }, // C5
  { freq: 659.25, time: 0.11, dur: 0.14, gain: 0.13 }, // E5
  { freq: 783.99, time: 0.22, dur: 0.16, gain: 0.14 }, // G5
  { freq: 1046.5, time: 0.34, dur: 0.34, gain: 0.16 }, // C6
];

const VICTORY_FANFARE: readonly ChimeStep[] = [
  { type: 'triangle', freq: 523.25, time: 0.0, dur: 0.14, gain: 0.16 },
  { type: 'triangle', freq: 659.25, time: 0.12, dur: 0.14, gain: 0.16 },
  { type: 'triangle', freq: 783.99, time: 0.24, dur: 0.14, gain: 0.17 },
  { type: 'triangle', freq: 1046.5, time: 0.36, dur: 0.22, gain: 0.2 },
  { type: 'triangle', freq: 987.77, time: 0.56, dur: 0.14, gain: 0.16 },
  { type: 'triangle', freq: 1046.5, time: 0.68, dur: 0.16, gain: 0.18 },
  { type: 'triangle', freq: 1318.51, time: 0.84, dur: 0.22, gain: 0.2 },
  { type: 'triangle', freq: 1567.98, time: 1.06, dur: 0.68, gain: 0.22 },
  { type: 'triangle', freq: 1046.5, time: 1.06, dur: 0.68, gain: 0.15 },
  { type: 'sine', freq: 523.25, time: 1.06, dur: 0.68, gain: 0.14 },
  { type: 'sine', freq: 2093.0, time: 1.28, dur: 0.48, gain: 0.09 },
];

export class MineRushAudio {
  private ctx: AudioContext | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;

  private muted = false;
  private phase: GamePhase = 'menu';

  private schedulerTimer: number | null = null;
  private melodyIndex = 0;
  private bassIndex = 0;
  private nextMelodyTime = 0;
  private nextBassTime = 0;

  private readonly tempoBpm = DEFAULT_TEMPO_BPM;

  public setMuted(muted: boolean): void {
    this.muted = muted;
    this.applyMasterVolumes();

    if (this.muted) {
      if (this.ctx && this.ctx.state === 'running') {
        void this.ctx.suspend();
      }
      return;
    }

    if (this.ctx) {
      const now = this.ctx.currentTime;
      this.nextMelodyTime = Math.max(this.nextMelodyTime, now + 0.05);
      this.nextBassTime = Math.max(this.nextBassTime, now + 0.05);
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
    }
    this.startMusic();
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setPhase(phase: GamePhase): void {
    const previousPhase = this.phase;
    this.phase = phase;
    this.applyMasterVolumes();

    if (
      this.ctx &&
      phase === 'playing' &&
      (previousPhase === 'paused' || previousPhase === 'game_over')
    ) {
      const now = this.ctx.currentTime;
      this.nextMelodyTime = Math.max(this.nextMelodyTime, now + 0.05);
      this.nextBassTime = Math.max(this.nextBassTime, now + 0.05);
    }

    if (!this.muted && previousPhase !== phase) {
      if (phase === 'victory') {
        this.playVictoryFanfare();
      } else if (phase === 'level_complete') {
        this.playLevelCompleteChime();
      }
    }
  }

  public startMusic(): void {
    if (this.muted) return;
    const audioCtx = this.ensureContext();
    if (!audioCtx) return;
    if (audioCtx.state === 'suspended') {
      void audioCtx.resume();
    }
    this.startMusicLoop();
  }

  public dispose(): void {
    if (this.schedulerTimer !== null) {
      window.clearInterval(this.schedulerTimer);
      this.schedulerTimer = null;
    }
    this.melodyIndex = 0;
    this.bassIndex = 0;
    this.nextMelodyTime = 0;
    this.nextBassTime = 0;

    if (this.ctx) {
      const activeCtx = this.ctx;
      this.ctx = null;
      this.musicGain = null;
      this.sfxGain = null;
      void activeCtx.close();
    }
  }

  public play(sfx: MineRushSfx): void {
    if (this.muted) return;

    const audioCtx = this.ensureContext();
    if (!audioCtx || !this.sfxGain) return;

    const now = audioCtx.currentTime;

    switch (sfx) {
      case 'jump':
        this.tone(audioCtx, 'square', 240, 520, 0.11, 0.08, now, this.sfxGain);
        break;
      case 'coin':
        this.tone(audioCtx, 'triangle', 987.77, 1318.51, 0.09, 0.09, now, this.sfxGain);
        break;
      case 'block':
        this.tone(audioCtx, 'square', 190, 290, 0.08, 0.07, now, this.sfxGain);
        break;
      case 'break':
        this.tone(audioCtx, 'sawtooth', 160, 75, 0.14, 0.09, now, this.sfxGain);
        break;
      case 'stomp':
        this.tone(audioCtx, 'square', 360, 140, 0.1, 0.09, now, this.sfxGain);
        break;
      case 'hurt':
        this.tone(audioCtx, 'sawtooth', 260, 95, 0.22, 0.11, now, this.sfxGain);
        break;
      case 'powerup':
        this.tone(audioCtx, 'triangle', 440, 880, 0.18, 0.1, now, this.sfxGain);
        break;
      case 'goal':
        this.tone(audioCtx, 'triangle', 523.25, 783.99, 0.16, 0.1, now, this.sfxGain);
        this.tone(audioCtx, 'triangle', 783.99, 1046.5, 0.22, 0.1, now + 0.14, this.sfxGain);
        break;
      case 'victory':
        this.playVictoryFanfare();
        break;
    }
  }

  public playLevelCompleteChime(): void {
    if (this.muted) return;
    const audioCtx = this.ensureContext();
    if (!audioCtx || !this.sfxGain) return;

    const now = audioCtx.currentTime;
    for (const step of LEVEL_COMPLETE_CHIME) {
      this.tone(
        audioCtx,
        step.type ?? 'triangle',
        step.freq,
        step.freq * 1.01,
        step.dur,
        step.gain,
        now + step.time,
        this.sfxGain,
      );
    }
  }

  public playVictoryFanfare(): void {
    if (this.muted) return;
    const audioCtx = this.ensureContext();
    if (!audioCtx || !this.sfxGain) return;

    const now = audioCtx.currentTime;
    for (const step of VICTORY_FANFARE) {
      this.tone(
        audioCtx,
        step.type ?? 'triangle',
        step.freq,
        step.freq * 1.005,
        step.dur,
        step.gain,
        now + step.time,
        this.sfxGain,
      );
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined' || this.muted) return null;

    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        this.musicGain = this.ctx.createGain();
        this.sfxGain = this.ctx.createGain();

        this.musicGain.connect(this.ctx.destination);
        this.sfxGain.connect(this.ctx.destination);
        this.applyMasterVolumes();
      }
    }

    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }

    return this.ctx;
  }

  private getTargetMusicLevel(): number {
    if (this.phase === 'playing') return 0.13;
    if (this.phase === 'paused') return 0.025;
    if (this.phase === 'game_over') return 0.015;
    if (this.phase === 'victory') return 0.04;
    return 0.07;
  }

  private applyMasterVolumes(): void {
    if (!this.ctx || !this.musicGain || !this.sfxGain) return;

    const now = this.ctx.currentTime;
    if (this.muted) {
      this.musicGain.gain.cancelScheduledValues(now);
      this.sfxGain.gain.cancelScheduledValues(now);
      this.musicGain.gain.setTargetAtTime(0, now, 0.015);
      this.sfxGain.gain.setTargetAtTime(0, now, 0.015);
      return;
    }

    this.sfxGain.gain.cancelScheduledValues(now);
    this.sfxGain.gain.setTargetAtTime(1, now, 0.03);

    this.musicGain.gain.cancelScheduledValues(now);
    this.musicGain.gain.setTargetAtTime(this.getTargetMusicLevel(), now, 0.08);
  }

  private startMusicLoop(): void {
    if (typeof window === 'undefined' || !this.ctx || this.schedulerTimer !== null) return;

    const now = this.ctx.currentTime;
    this.nextMelodyTime = Math.max(this.nextMelodyTime, now + 0.05);
    this.nextBassTime = Math.max(this.nextBassTime, now + 0.05);

    this.schedulerTimer = window.setInterval(() => {
      this.scheduleMusicSteps();
    }, SCHEDULER_INTERVAL_MS);
  }

  private scheduleMusicSteps(): void {
    if (!this.ctx || !this.musicGain || this.muted) return;
    if (this.ctx.state !== 'running') return;
    if (this.phase === 'paused' || this.phase === 'game_over') return;

    const secondsPerBeat = 60 / this.tempoBpm;
    const horizon = this.ctx.currentTime + LOOK_AHEAD_SECONDS;

    if (this.nextMelodyTime < this.ctx.currentTime - 0.25) {
      this.nextMelodyTime = this.ctx.currentTime + 0.05;
    }
    if (this.nextBassTime < this.ctx.currentTime - 0.25) {
      this.nextBassTime = this.ctx.currentTime + 0.05;
    }

    while (this.nextMelodyTime < horizon) {
      const note = MINE_MELODY[this.melodyIndex % MINE_MELODY.length]!;
      const stepDuration = note.beats * secondsPerBeat;

      if (note.freq > 0) {
        this.tone(
          this.ctx,
          'triangle',
          note.freq,
          note.freq,
          stepDuration * 0.85,
          0.16,
          this.nextMelodyTime,
          this.musicGain,
        );
      }

      this.nextMelodyTime += stepDuration;
      this.melodyIndex += 1;
    }

    while (this.nextBassTime < horizon) {
      const note = MINE_BASS[this.bassIndex % MINE_BASS.length]!;
      const stepDuration = note.beats * secondsPerBeat;

      if (note.freq > 0) {
        this.tone(
          this.ctx,
          'sine',
          note.freq,
          note.freq,
          stepDuration * 0.9,
          0.22,
          this.nextBassTime,
          this.musicGain,
        );
      }

      this.nextBassTime += stepDuration;
      this.bassIndex += 1;
    }
  }

  private tone(
    ctx: AudioContext,
    type: OscillatorType,
    startFreq: number,
    endFreq: number,
    duration: number,
    gainPeak: number,
    startTime: number,
    destination: AudioNode = ctx.destination,
  ): void {
    if (this.muted) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    const safeStart = Math.max(20, startFreq);
    const safeEnd = Math.max(20, endFreq);

    osc.type = type;
    osc.frequency.setValueAtTime(safeStart, startTime);
    osc.frequency.exponentialRampToValueAtTime(safeEnd, startTime + duration);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(gainPeak, startTime + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(gain);
    gain.connect(destination);

    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }
}
