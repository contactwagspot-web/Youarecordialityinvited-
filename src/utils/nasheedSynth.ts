import { QURAN_SURAH_TRACKS, type QuranAudioTrack } from '../data/weddingDetails';

/**
 * Peaceful Islamic audio engine that streams authentic, publicly hosted
 * Quran Surah recitations (Mishary Rashid Alafasy via cdn.islamic.network):
 *   1. Surah Al-Fatihah
 *   2. Surah Ar-Rum 30:21 (the wedding verse of affection and mercy)
 *   3. Surah Ar-Rahman
 *
 * Designed to:
 * - Never autoplay before explicit user interaction (iPhone Safari compliant).
 * - Loop smoothly across the playlist without restarting between page sections.
 * - Gracefully fall back to a gentle built-in vocals-only D-Nahawand hummed
 *   choir (zero musical instruments) if the remote audio stream is unreachable.
 */

interface VocalVoice {
  oscs: OscillatorNode[];
  gains: GainNode[];
}

const VOCAL_PHRASES: readonly { freqs: readonly number[]; vowels: readonly [number, number] }[] = [
  { freqs: [146.83, 220.0, 293.66, 349.23], vowels: [320, 760] },
  { freqs: [116.54, 174.61, 220.0, 293.66], vowels: [460, 1020] },
  { freqs: [196.0, 233.08, 293.66, 392.0], vowels: [340, 820] },
  { freqs: [164.81, 220.0, 261.63, 329.63], vowels: [410, 940] },
];

export class NasheedAudioEngine {
  private readonly tracks: readonly QuranAudioTrack[];
  private readonly onTrackChange?: (track: QuranAudioTrack | null) => void;
  private audioEl: HTMLAudioElement | null = null;
  private trackIndex = 0;
  private usingFallback = false;
  private playing = false;

  // Offline / fallback vocals-only Web Audio API state
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private phraseTimer: number | null = null;
  private phraseIndex = 0;
  private activeVoices: VocalVoice[] = [];

  constructor(
    tracks: readonly QuranAudioTrack[] = QURAN_SURAH_TRACKS,
    onTrackChange?: (track: QuranAudioTrack | null) => void
  ) {
    this.tracks = tracks;
    this.onTrackChange = onTrackChange;
  }

  public isPlaying(): boolean {
    return this.playing;
  }

  public getCurrentTrack(): QuranAudioTrack | null {
    if (this.usingFallback || this.tracks.length === 0) return null;
    return this.tracks[this.trackIndex % this.tracks.length];
  }

  public async start(): Promise<boolean> {
    if (this.playing) return true;

    if (!this.usingFallback && this.tracks.length > 0 && typeof Audio !== 'undefined') {
      const startedStream = await this.startStreamTrack(this.trackIndex);
      if (startedStream) return true;
    }

    // Graceful offline fallback if network/CDN audio is blocked
    this.usingFallback = true;
    this.onTrackChange?.(null);
    return this.startFallbackVocal();
  }

  public async nextTrack(): Promise<boolean> {
    if (this.tracks.length <= 1 || this.usingFallback) return this.start();
    this.trackIndex = (this.trackIndex + 1) % this.tracks.length;
    this.playing = false;
    return this.startStreamTrack(this.trackIndex);
  }

  public pause(): void {
    if (!this.playing) return;
    this.playing = false;

    if (this.audioEl) {
      this.audioEl.pause();
    }

    this.stopFallbackTimerAndFade();
  }

  public dispose(): void {
    this.playing = false;
    if (this.audioEl) {
      this.audioEl.pause();
      this.audioEl.onended = null;
      this.audioEl.onerror = null;
      this.audioEl.src = '';
      this.audioEl = null;
    }
    if (this.phraseTimer !== null) {
      window.clearTimeout(this.phraseTimer);
      this.phraseTimer = null;
    }
    this.stopAllVoices();
    if (this.ctx) {
      this.ctx.close().catch(() => undefined);
      this.ctx = null;
      this.masterGain = null;
    }
  }

  private async startStreamTrack(index: number): Promise<boolean> {
    const track = this.tracks[index % this.tracks.length];
    if (!track) return false;

    try {
      if (!this.audioEl) {
        const el = new Audio();
        el.preload = 'none';
        el.crossOrigin = 'anonymous';
        el.volume = 0.42;
        el.onended = () => {
          if (!this.playing) return;
          this.trackIndex = (this.trackIndex + 1) % this.tracks.length;
          void this.startStreamTrack(this.trackIndex);
        };
        el.onerror = () => {
          if (!this.playing) return;
          // Try next track once, otherwise fall back smoothly to vocal synthesis
          if (this.trackIndex < this.tracks.length - 1) {
            this.trackIndex += 1;
            void this.startStreamTrack(this.trackIndex);
          } else {
            this.usingFallback = true;
            this.onTrackChange?.(null);
            void this.startFallbackVocal();
          }
        };
        this.audioEl = el;
      }

      if (this.audioEl.src !== track.url) {
        this.audioEl.src = track.url;
      }
      this.audioEl.volume = 0.42;
      await this.audioEl.play();
      this.playing = true;
      this.onTrackChange?.(track);
      return true;
    } catch {
      return false;
    }
  }

  private async startFallbackVocal(): Promise<boolean> {
    if (typeof window === 'undefined') return false;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return false;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(0.0001, this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);
    }

    if (this.ctx.state === 'suspended') {
      try {
        await this.ctx.resume();
      } catch {
        return false;
      }
    }

    this.playing = true;
    const now = this.ctx.currentTime;
    this.masterGain?.gain.cancelScheduledValues(now);
    this.masterGain?.gain.setValueAtTime(
      Math.max(0.0001, this.masterGain.gain.value),
      now
    );
    this.masterGain?.gain.linearRampToValueAtTime(0.22, now + 1.8);

    this.scheduleNextPhrase();
    return true;
  }

  private stopFallbackTimerAndFade(): void {
    if (this.phraseTimer !== null) {
      window.clearTimeout(this.phraseTimer);
      this.phraseTimer = null;
    }

    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(
        Math.max(0.0001, this.masterGain.gain.value),
        now
      );
      this.masterGain.gain.linearRampToValueAtTime(0.0001, now + 0.9);
      window.setTimeout(() => {
        if (!this.playing) {
          this.stopAllVoices();
        }
      }, 1000);
    }
  }

  private scheduleNextPhrase(): void {
    if (!this.playing || !this.ctx || !this.masterGain) return;

    const phrase = VOCAL_PHRASES[this.phraseIndex % VOCAL_PHRASES.length];
    this.phraseIndex += 1;

    this.playVocalChord(phrase.freqs, phrase.vowels, 6.2);

    this.phraseTimer = window.setTimeout(() => {
      if (this.playing) this.scheduleNextPhrase();
    }, 4800);
  }

  private playVocalChord(
    freqs: readonly number[],
    vowels: readonly [number, number],
    durationSec: number
  ): void {
    if (!this.ctx || !this.masterGain) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    const formant1 = ctx.createBiquadFilter();
    formant1.type = 'bandpass';
    formant1.frequency.setValueAtTime(vowels[0], now);
    formant1.Q.setValueAtTime(2.6, now);

    const formant2 = ctx.createBiquadFilter();
    formant2.type = 'bandpass';
    formant2.frequency.setValueAtTime(vowels[1], now);
    formant2.Q.setValueAtTime(3.2, now);

    const lowWarmth = ctx.createBiquadFilter();
    lowWarmth.type = 'lowpass';
    lowWarmth.frequency.setValueAtTime(1150, now);

    const chordGain = ctx.createGain();
    chordGain.gain.setValueAtTime(0.0001, now);
    chordGain.gain.linearRampToValueAtTime(0.32, now + 1.9);
    chordGain.gain.setValueAtTime(0.3, now + durationSec - 2.2);
    chordGain.gain.linearRampToValueAtTime(0.0001, now + durationSec);

    formant1.connect(chordGain);
    formant2.connect(chordGain);
    lowWarmth.connect(chordGain);
    chordGain.connect(this.masterGain);

    const oscs: OscillatorNode[] = [];
    const gains: GainNode[] = [];

    const vibrato = ctx.createOscillator();
    const vibratoDepth = ctx.createGain();
    vibrato.type = 'sine';
    vibrato.frequency.setValueAtTime(4.2, now);
    vibratoDepth.gain.setValueAtTime(1.15, now);
    vibrato.connect(vibratoDepth);
    vibrato.start(now);
    vibrato.stop(now + durationSec + 0.2);
    oscs.push(vibrato);
    gains.push(vibratoDepth);

    freqs.forEach((freq, idx) => {
      [-0.85, 0.85].forEach((detuneHz) => {
        const osc = ctx.createOscillator();
        const vGain = ctx.createGain();
        osc.type = detuneHz < 0 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(freq + detuneHz, now);
        vibratoDepth.connect(osc.frequency);

        const voiceAmp = idx === 0 ? 0.22 : 0.14;
        vGain.gain.setValueAtTime(voiceAmp, now);
        osc.connect(vGain);
        vGain.connect(formant1);
        vGain.connect(formant2);
        vGain.connect(lowWarmth);

        osc.start(now);
        osc.stop(now + durationSec + 0.2);
        oscs.push(osc);
        gains.push(vGain);
      });
    });

    const voiceRecord: VocalVoice = { oscs, gains: [chordGain, ...gains] };
    this.activeVoices.push(voiceRecord);

    window.setTimeout(() => {
      this.activeVoices = this.activeVoices.filter((v) => v !== voiceRecord);
      chordGain.disconnect();
    }, (durationSec + 0.4) * 1000);
  }

  private stopAllVoices(): void {
    for (const v of this.activeVoices) {
      for (const osc of v.oscs) {
        try {
          osc.stop();
          osc.disconnect();
        } catch {
          // Already stopped
        }
      }
      for (const g of v.gains) {
        try {
          g.disconnect();
        } catch {
          // Already disconnected
        }
      }
    }
    this.activeVoices = [];
  }
}
