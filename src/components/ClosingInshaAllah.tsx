import { useEffect, useRef, useState } from 'react';
import { WEDDING_DETAILS } from '../data/weddingDetails';
import { GoldOrnamentDivider } from './WeddingDecorations';

/**
 * Peaceful closing Islamic blessing ("Insha Allah") placed after the venue
 * directions section and before the minimal footer.
 */
export function ClosingInshaAllah() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion) {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.25 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <section
      ref={sectionRef}
      aria-label="Closing blessing"
      data-testid="closing-insha-allah"
      className="relative bg-[#fbf7f0] px-6 pt-4 pb-16 text-center sm:pb-20"
    >
      <div
        className={`relative z-30 mx-auto flex max-w-md flex-col items-center transition-all duration-[900ms] ease-out ${
          visible ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'
        }`}
      >
        <GoldOrnamentDivider dark className="mb-6" />

        <p
          dir="rtl"
          lang="ar"
          className="pb-1 text-[clamp(2.2rem,7vw,3.1rem)] font-bold leading-[1.58] text-[#4c0b19]"
          style={{
            fontFamily: 'var(--font-arabic)',
          }}
        >
          {WEDDING_DETAILS.inshaAllahArabic}
        </p>

        <p
          className="mt-2.5 text-xs font-medium tracking-[0.28em] text-[#9f7531] sm:text-sm"
          style={{ fontFamily: 'var(--font-engraved)' }}
        >
          {WEDDING_DETAILS.inshaAllahTransliteration}
        </p>
      </div>
    </section>
  );
}
