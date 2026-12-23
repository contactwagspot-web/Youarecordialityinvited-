import { useCallback, useEffect, useRef, useState } from 'react';
import { InvitationCard3D } from './components/InvitationCard3D';
import { NasheedToggle } from './components/NasheedToggle';
import { OpeningWebpSequence } from './components/OpeningWebpSequence';
import { QuranBlessingSection } from './components/QuranBlessingSection';
import { RosePetalsCanvas } from './components/RosePetalsCanvas';
import { VenueAndFooter } from './components/VenueAndFooter';
import { QURAN_SURAH_TRACKS } from './data/weddingDetails';
import { NasheedAudioEngine } from './utils/nasheedSynth';
import { computePetalIntensity } from './utils/scrollMath';

/**
 * Whisper-soft ambient background level (~-22 dB). Applied through Web Audio
 * GainNode so volume stays genuinely gentle even on iPhone Safari (where
 * HTMLMediaElement.volume is read-only and stuck at 100%).
 */
const BACKGROUND_GAIN = 0.08;

/**
 * Complete continuous luxury Muslim wedding invitation experience:
 *   1. Full-screen scroll-controlled WebP opening animation framed permanently
 *      with champagne-gold Bismillah at the top and Insha Allah as it finishes
 *   2. Elegant falling rose-petal transition
 *   3. Simple folded ivory paper invitation unfolding on scroll (opening with
 *      Bismillah and closing with Insha Allah inside the card)
 *   4. Serene animated Holy Quran centerpiece with Surah Ar-Rum 30:21 blessing
 *      and continuous Quran Surah recitation controls
 *   5. Google Maps venue directions section
 *   6. Closing Insha Allah Arabic calligraphy blessing & minimal footer
 */
export default function App() {
  const petalIntensityRef = useRef(0.12);
  const openingProgressRef = useRef(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const mediaSourceRef = useRef<MediaElementAudioSourceNode | null>(null);
  const gainNodeRef = useRef<GainNode | null>(null);
  const softFilterRef = useRef<BiquadFilterNode | null>(null);
  const fallbackEngineRef = useRef<NasheedAudioEngine | null>(null);
  const trackIndexRef = useRef(0);
  const triedFallbackUrlRef = useRef(false);
  const wantsPlayRef = useRef(false);
  const userPausedRef = useRef(false);
  const usingSynthFallbackRef = useRef(false);

  const [isAudioPlaying, setIsAudioPlaying] = useState(false);
  const [activeTrackIndex, setActiveTrackIndex] = useState(0);

  const activeTrack = usingSynthFallbackRef.current
    ? null
    : (QURAN_SURAH_TRACKS[activeTrackIndex] ?? QURAN_SURAH_TRACKS[0]);

  /**
   * Routes the CORS-enabled <audio> element through a gentle Web Audio GainNode
   * + warm low-pass softener so audio is genuinely whisper-quiet on iOS Safari,
   * Android Chrome, and desktop without double-attenuating.
   */
  const ensureSoftAudioGraph = useCallback((): boolean => {
    const audio = audioRef.current;
    if (!audio || typeof window === 'undefined') return false;

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return false;

    try {
      // Allow media playback gently on iOS 17+ audio session API
      const navWithSession = navigator as Navigator & { audioSession?: { type: string } };
      if (navWithSession.audioSession) {
        navWithSession.audioSession.type = 'playback';
      }
    } catch {
      // Optional API
    }

    try {
      if (!audioCtxRef.current) {
        const ctx = new AudioCtx();
        const source = ctx.createMediaElementSource(audio);
        const softFilter = ctx.createBiquadFilter();
        softFilter.type = 'lowpass';
        softFilter.frequency.setValueAtTime(2800, ctx.currentTime);
        softFilter.Q.setValueAtTime(0.6, ctx.currentTime);

        const gainNode = ctx.createGain();
        gainNode.gain.setValueAtTime(BACKGROUND_GAIN, ctx.currentTime);

        source.connect(softFilter);
        softFilter.connect(gainNode);
        gainNode.connect(ctx.destination);

        audioCtxRef.current = ctx;
        mediaSourceRef.current = source;
        softFilterRef.current = softFilter;
        gainNodeRef.current = gainNode;
      }

      if (audioCtxRef.current.state === 'suspended') {
        void audioCtxRef.current.resume().catch(() => undefined);
      }
      if (gainNodeRef.current && audioCtxRef.current) {
        gainNodeRef.current.gain.setValueAtTime(
          BACKGROUND_GAIN,
          audioCtxRef.current.currentTime
        );
      }
      return true;
    } catch {
      return false;
    }
  }, []);

  const stopSynthFallback = useCallback(() => {
    fallbackEngineRef.current?.pause();
    usingSynthFallbackRef.current = false;
  }, []);

  const startSynthFallback = useCallback(() => {
    usingSynthFallbackRef.current = true;
    if (!fallbackEngineRef.current) {
      fallbackEngineRef.current = new NasheedAudioEngine([]);
    }
    void fallbackEngineRef.current.start().then((ok) => {
      if (ok && wantsPlayRef.current) {
        setIsAudioPlaying(true);
      } else if (!ok) {
        wantsPlayRef.current = false;
        setIsAudioPlaying(false);
      }
    });
  }, []);

  const playTrackIndexSync = useCallback(
    (index: number, useBackupUrl = false) => {
      const normalized =
        ((index % QURAN_SURAH_TRACKS.length) + QURAN_SURAH_TRACKS.length) %
        QURAN_SURAH_TRACKS.length;
      const track = QURAN_SURAH_TRACKS[normalized];
      const audio = audioRef.current;

      stopSynthFallback();
      trackIndexRef.current = normalized;
      setActiveTrackIndex(normalized);
      triedFallbackUrlRef.current = useBackupUrl;
      wantsPlayRef.current = true;
      userPausedRef.current = false;

      if (!audio) {
        startSynthFallback();
        return;
      }

      // Connect Web Audio GainNode synchronously inside the user tap so iOS Safari
      // softens volume cleanly instead of ignoring audio.volume.
      const usingGainNode = ensureSoftAudioGraph();

      const targetSrc = useBackupUrl ? track.fallbackUrl : track.url;
      if (audio.getAttribute('src') !== targetSrc) {
        audio.setAttribute('src', targetSrc);
        audio.load();
      }

      try {
        // Avoid double-attenuation: when GainNode controls level, keep element at 1.0.
        audio.volume = usingGainNode ? 1.0 : BACKGROUND_GAIN;
      } catch {
        // Ignore on devices with hardware-only volume
      }

      const playPromise = audio.play();
      if (playPromise && typeof playPromise.then === 'function') {
        playPromise
          .then(() => {
            if (wantsPlayRef.current) {
              setIsAudioPlaying(true);
            }
          })
          .catch((err: unknown) => {
            if (!wantsPlayRef.current) return;
            const errName =
              typeof err === 'object' && err !== null && 'name' in err
                ? String((err as { name?: string }).name)
                : '';
            if (errName === 'NotAllowedError') {
              wantsPlayRef.current = false;
              setIsAudioPlaying(false);
              return;
            }
            if (!triedFallbackUrlRef.current) {
              playTrackIndexSync(normalized, true);
            } else {
              startSynthFallback();
            }
          });
      } else {
        setIsAudioPlaying(true);
      }
    },
    [ensureSoftAudioGraph, startSynthFallback, stopSynthFallback]
  );

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const handlePlaying = () => {
      wantsPlayRef.current = true;
      setIsAudioPlaying(true);
    };

    const handlePause = () => {
      if (!usingSynthFallbackRef.current) {
        setIsAudioPlaying(false);
      }
    };

    const handleEnded = () => {
      if (!wantsPlayRef.current) return;
      const nextIdx = (trackIndexRef.current + 1) % QURAN_SURAH_TRACKS.length;
      playTrackIndexSync(nextIdx, false);
    };

    const handleError = () => {
      if (!wantsPlayRef.current) return;
      if (!triedFallbackUrlRef.current) {
        playTrackIndexSync(trackIndexRef.current, true);
      } else {
        startSynthFallback();
      }
    };

    audio.addEventListener('playing', handlePlaying);
    audio.addEventListener('pause', handlePause);
    audio.addEventListener('ended', handleEnded);
    audio.addEventListener('error', handleError);

    return () => {
      audio.removeEventListener('playing', handlePlaying);
      audio.removeEventListener('pause', handlePause);
      audio.removeEventListener('ended', handleEnded);
      audio.removeEventListener('error', handleError);
    };
  }, [playTrackIndexSync, startSynthFallback]);

  useEffect(() => {
    return () => {
      fallbackEngineRef.current?.dispose();
      fallbackEngineRef.current = null;
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => undefined);
        audioCtxRef.current = null;
        mediaSourceRef.current = null;
        softFilterRef.current = null;
        gainNodeRef.current = null;
      }
    };
  }, []);

  const startAudioOnOpeningTap = useCallback(() => {
    if (wantsPlayRef.current || userPausedRef.current) return;
    playTrackIndexSync(trackIndexRef.current, false);
  }, [playTrackIndexSync]);

  const handleToggleAudio = useCallback(() => {
    if (wantsPlayRef.current || isAudioPlaying) {
      wantsPlayRef.current = false;
      userPausedRef.current = true;
      audioRef.current?.pause();
      stopSynthFallback();
      setIsAudioPlaying(false);
    } else {
      playTrackIndexSync(trackIndexRef.current, false);
    }
  }, [isAudioPlaying, playTrackIndexSync, stopSynthFallback]);

  const handleNextTrack = useCallback(() => {
    const nextIdx = (trackIndexRef.current + 1) % QURAN_SURAH_TRACKS.length;
    playTrackIndexSync(nextIdx, false);
  }, [playTrackIndexSync]);

  const handleOpeningProgress = useCallback((progress: number) => {
    openingProgressRef.current = progress;
    const maxScroll = Math.max(
      1,
      document.documentElement.scrollHeight - window.innerHeight
    );
    const globalProgress = window.scrollY / maxScroll;
    petalIntensityRef.current = computePetalIntensity(globalProgress, progress);
  }, []);

  useEffect(() => {
    const onScroll = () => {
      const maxScroll = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight
      );
      const globalProgress = window.scrollY / maxScroll;
      petalIntensityRef.current = computePetalIntensity(
        globalProgress,
        openingProgressRef.current
      );
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <main className="relative min-h-[100svh] w-full bg-[#fcf9f3] text-[#3d0914]">
      {/* CORS-enabled MP3 audio element routed through Web Audio GainNode for true whisper-quiet volume on iOS Safari & desktop */}
      <audio
        ref={audioRef}
        src={QURAN_SURAH_TRACKS[0].url}
        crossOrigin="anonymous"
        preload="metadata"
        playsInline
        data-testid="quran-audio-element"
        data-bg-gain={String(BACKGROUND_GAIN)}
        className="sr-only"
      />

      {/* Persistent floating sound switch */}
      <NasheedToggle
        isPlaying={isAudioPlaying}
        trackLabel={activeTrack?.label ?? null}
        onToggle={handleToggleAudio}
      />

      {/* Subtle falling rose petals framing the experience without obscuring text */}
      <RosePetalsCanvas intensityRef={petalIntensityRef} />

      {/* 1. Scroll-controlled uploaded WebP opening animation with Bismillah & Insha Allah */}
      <OpeningWebpSequence
        onProgressChange={handleOpeningProgress}
        onFirstInteract={startAudioOnOpeningTap}
      />

      {/* 2–3. Simple folded ivory paper invitation unfolding on scroll */}
      <InvitationCard3D />

      {/* 4. Serene animated Holy Quran centerpiece & Surah recitation controls */}
      <QuranBlessingSection
        isPlaying={isAudioPlaying}
        activeTrackLabel={activeTrack?.label ?? null}
        onToggleAudio={handleToggleAudio}
        onNextTrack={handleNextTrack}
      />

      {/* 5–6. Google Maps venue directions, closing Insha Allah & minimal footer */}
      <VenueAndFooter />
    </main>
  );
}
