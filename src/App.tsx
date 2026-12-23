import { useCallback, useEffect, useRef } from 'react';
import { InvitationCard3D } from './components/InvitationCard3D';
import { OpeningWebpSequence } from './components/OpeningWebpSequence';
import { RosePetalsCanvas } from './components/RosePetalsCanvas';
import { VenueAndFooter } from './components/VenueAndFooter';
import { computePetalIntensity } from './utils/scrollMath';

/**
 * Complete continuous luxury 3D Muslim wedding invitation experience:
 *   1. Full-screen scroll-controlled uploaded WebP opening animation
 *   2. Elegant falling rose-petal transition
 *   3. 3D descending and unfolding gatefold wedding invitation card
 *   4. Sharp HTML wedding details revealed inside the card
 *   5. Minimal Google Maps directions section
 *   6. Minimal footer
 */
export default function App() {
  const petalIntensityRef = useRef(0.12);
  const openingProgressRef = useRef(0);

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
      {/* Subtle falling rose petals framing the experience without obscuring invitation text */}
      <RosePetalsCanvas intensityRef={petalIntensityRef} />

      {/* 1. Scroll-controlled uploaded WebP opening animation */}
      <OpeningWebpSequence onProgressChange={handleOpeningProgress} />

      {/* 2–4. Simple folded ivory paper invitation that unfolds on scroll */}
      <InvitationCard3D />

      {/* 5–6. Google Maps venue directions & minimal footer */}
      <VenueAndFooter />
    </main>
  );
}
