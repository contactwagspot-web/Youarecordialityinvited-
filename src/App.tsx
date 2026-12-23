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
  const audioEngineRef = useRef<NasheedAudioEngine | null>(null);
  const [isAudioPlaying, setIsAudioPlaying] = useState(false);
  const [activeTrackLabel, setActiveTrackLabel] = useState<string | null>(
    QURAN_SURAH_TRACKS[0]?.label ?? null
  );

  useEffect(() => {
    const engine = new NasheedAudioEngine(QURAN_SURAH_TRACKS, (track) => {
      setActiveTrackLabel(track?.label ?? null);
    });
    audioEngineRef.current = engine;
    return () => {
      engine.dispose();
      audioEngineRef.current = null;
    };
  }, []);

  const startAudioIfAllowed = useCallback(async () => {
    const engine = audioEngineRef.current;
    if (!engine || engine.isPlaying()) return;
    const started = await engine.start();
    if (started) {
      setIsAudioPlaying(true);
      setActiveTrackLabel(engine.getCurrentTrack()?.label ?? null);
    }
  }, []);

  const handleToggleAudio = useCallback(async () => {
    const engine = audioEngineRef.current;
    if (!engine) return;
    if (engine.isPlaying()) {
      engine.pause();
      setIsAudioPlaying(false);
    } else {
      const started = await engine.start();
      setIsAudioPlaying(started);
      if (started) {
        setActiveTrackLabel(engine.getCurrentTrack()?.label ?? null);
      }
    }
  }, []);

  const handleNextTrack = useCallback(async () => {
    const engine = audioEngineRef.current;
    if (!engine) return;
    const started = await engine.nextTrack();
    setIsAudioPlaying(started);
    if (started) {
      setActiveTrackLabel(engine.getCurrentTrack()?.label ?? null);
    }
  }, []);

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
      {/* Subtle floating Quran Surah audio toggle (never autoplays before interaction) */}
      <NasheedToggle
        isPlaying={isAudioPlaying}
        trackLabel={activeTrackLabel}
        onToggle={handleToggleAudio}
      />

      {/* Subtle falling rose petals framing the experience without obscuring text */}
      <RosePetalsCanvas intensityRef={petalIntensityRef} />

      {/* 1. Scroll-controlled uploaded WebP opening animation with Bismillah & Insha Allah */}
      <OpeningWebpSequence
        onProgressChange={handleOpeningProgress}
        onFirstInteract={startAudioIfAllowed}
      />

      {/* 2–3. Simple folded ivory paper invitation unfolding on scroll */}
      <InvitationCard3D />

      {/* 4. Serene animated Holy Quran centerpiece & Surah recitation controls */}
      <QuranBlessingSection
        isPlaying={isAudioPlaying}
        activeTrackLabel={activeTrackLabel}
        onToggleAudio={handleToggleAudio}
        onNextTrack={handleNextTrack}
      />

      {/* 5–6. Google Maps venue directions, closing Insha Allah & minimal footer */}
      <VenueAndFooter />
    </main>
  );
}
