import { useCallback, useEffect, useRef, useState } from 'react';
import { InvitationCard3D } from './components/InvitationCard3D';
import { NasheedToggle } from './components/NasheedToggle';
import { OpeningWebpSequence } from './components/OpeningWebpSequence';
import { QuranBlessingSection } from './components/QuranBlessingSection';
import { RosePetalsCanvas } from './components/RosePetalsCanvas';
import { VenueAndFooter } from './components/VenueAndFooter';
import { NASHEED_AUDIO } from './data/weddingDetails';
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
 *   3. Simple rolled ivory paper invitation unrolling on scroll (opening with
 *      Bismillah and closing with Insha Allah inside the card)
 *   4. Serene animated Holy Quran centerpiece with Surah Ar-Rum 30:21 blessing
 *   5. Google Maps venue directions section
 *   6. Closing Insha Allah Arabic calligraphy blessing & minimal footer
 *
 * Audio: plays the exact uploaded nasheed continuously in the background from
 * the visitor's first tap on the opening invitation or floating music toggle.
 */
export default function App() {
  const petalIntensityRef = useRef(0.12);
  const openingProgressRef = useRef(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const mediaSourceRef = useRef<MediaElementAudioSourceNode | null>(null);
  const gainNodeRef = useRef<GainNode | null>(null);
  const wantsPlayRef = useRef(false);
  const userPausedRef = useRef(false);

  const [isAudioPlaying, setIsAudioPlaying] = useState(false);

  /**
   * Connects the local same-origin <audio> element through a clean Web Audio
   * GainNode so volume stays genuinely soft on iPhone Safari, Android Chrome,
   * and desktop browsers without altering the nasheed's natural tone/reverb.
   */
  const ensureSoftAudioGraph = useCallback((): boolean => {
    const audio = audioRef.current;
    if (!audio || typeof window === 'undefined') return false;

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return false;

    try {
      // Hint iOS 17+ Safari to treat this as normal media playback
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
        const gainNode = ctx.createGain();
        gainNode.gain.setValueAtTime(BACKGROUND_GAIN, ctx.currentTime);

        source.connect(gainNode);
        gainNode.connect(ctx.destination);

        audioCtxRef.current = ctx;
        mediaSourceRef.current = source;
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

  const playNasheedSync = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;

    wantsPlayRef.current = true;
    userPausedRef.current = false;

    // Connect Web Audio GainNode synchronously inside the user tap so iOS Safari
    // applies soft ambient volume cleanly instead of playing at full loudness.
    const usingGainNode = ensureSoftAudioGraph();

    try {
      // Avoid double-attenuation when GainNode controls output level.
      audio.volume = usingGainNode ? 1.0 : BACKGROUND_GAIN;
    } catch {
      // Ignore on devices with hardware-only volume
    }

    // Never reset currentTime so resuming or interacting continues seamlessly.
    const playPromise = audio.play();
    if (playPromise && typeof playPromise.then === 'function') {
      playPromise
        .then(() => {
          if (wantsPlayRef.current) {
            setIsAudioPlaying(true);
          }
        })
        .catch((err: unknown) => {
          const errName =
            typeof err === 'object' && err !== null && 'name' in err
              ? String((err as { name?: string }).name)
              : '';
          if (errName === 'NotAllowedError') {
            wantsPlayRef.current = false;
            setIsAudioPlaying(false);
          }
        });
    } else {
      setIsAudioPlaying(true);
    }
  }, [ensureSoftAudioGraph]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const handlePlaying = () => {
      wantsPlayRef.current = true;
      setIsAudioPlaying(true);
    };

    const handlePause = () => {
      setIsAudioPlaying(false);
    };

    const handleError = () => {
      wantsPlayRef.current = false;
      setIsAudioPlaying(false);
    };

    audio.addEventListener('playing', handlePlaying);
    audio.addEventListener('pause', handlePause);
    audio.addEventListener('error', handleError);

    return () => {
      audio.removeEventListener('playing', handlePlaying);
      audio.removeEventListener('pause', handlePause);
      audio.removeEventListener('error', handleError);
    };
  }, []);

  useEffect(() => {
    return () => {
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => undefined);
        audioCtxRef.current = null;
        mediaSourceRef.current = null;
        gainNodeRef.current = null;
      }
    };
  }, []);

  const startAudioOnOpeningTap = useCallback(() => {
    if (wantsPlayRef.current || userPausedRef.current) return;
    playNasheedSync();
  }, [playNasheedSync]);

  const handleToggleAudio = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;

    if (wantsPlayRef.current || !audio.paused) {
      wantsPlayRef.current = false;
      userPausedRef.current = true;
      audio.pause();
      setIsAudioPlaying(false);
    } else {
      playNasheedSync();
    }
  }, [playNasheedSync]);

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
      {/* Persistent local uploaded nasheed MP3 — loops continuously without restarting on scroll */}
      <audio
        ref={audioRef}
        src={NASHEED_AUDIO.url}
        loop
        preload="metadata"
        playsInline
        data-testid="nasheed-audio-element"
        data-bg-gain={String(BACKGROUND_GAIN)}
        className="sr-only"
      >
        <source src={NASHEED_AUDIO.url} type={NASHEED_AUDIO.type} />
      </audio>

      {/* Persistent floating nasheed music toggle */}
      <NasheedToggle
        isPlaying={isAudioPlaying}
        onToggle={handleToggleAudio}
      />

      {/* Subtle falling rose petals framing the experience without obscuring text */}
      <RosePetalsCanvas intensityRef={petalIntensityRef} />

      {/* 1. Scroll-controlled uploaded WebP opening animation with Bismillah & Insha Allah */}
      <OpeningWebpSequence
        onProgressChange={handleOpeningProgress}
        onFirstInteract={startAudioOnOpeningTap}
      />

      {/* 2–3. Simple rolled ivory paper invitation unrolling on scroll */}
      <InvitationCard3D />

      {/* 4. Serene animated Holy Quran centerpiece & Surah Ar-Rum 30:21 verse */}
      <QuranBlessingSection />

      {/* 5–6. Google Maps venue directions, closing Insha Allah & minimal footer */}
      <VenueAndFooter />
    </main>
  );
}
