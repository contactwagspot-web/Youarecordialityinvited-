import { useEffect, useRef, useState } from 'react';
import { BookOpen, Pause, Play, SkipForward } from 'lucide-react';
import { QURAN_BLESSING } from '../data/weddingDetails';
import { GoldOrnamentDivider } from './WeddingDecorations';

interface QuranBlessingSectionProps {
  isPlaying: boolean;
  activeTrackLabel: string | null;
  onToggleAudio: () => void;
  onNextTrack: () => void;
}

/**
 * Serene animated Holy Quran centerpiece placed gracefully between the folded
 * paper invitation card and the Venue directions section.
 *
 * Uses strictly GPU-composited animations (gentle slow Ken Burns breathing zoom,
 * soft flickering brass lantern candlelight glow, and a subtle diagonal golden
 * shimmer across the open gilded pages) that honor `prefers-reduced-motion`.
 */
export function QuranBlessingSection({
  isPlaying,
  activeTrackLabel,
  onToggleAudio,
  onNextTrack,
}: QuranBlessingSectionProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const [visible, setVisible] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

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
      { threshold: 0.18 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <section
      ref={sectionRef}
      id="quran-blessing"
      aria-label="Quran blessing"
      className="relative z-30 bg-[#fbf7f0] px-5 pt-10 pb-14 sm:px-6 sm:pt-14 sm:pb-20"
    >
      <div
        className={`relative z-30 mx-auto flex max-w-[560px] flex-col items-center text-center transition-all duration-[850ms] ease-out ${
          visible ? 'translate-y-0 opacity-100' : 'translate-y-5 opacity-0'
        }`}
      >
        {/* Framed animated Holy Quran photograph (sits cleanly above drifting petals) */}
        <figure className="w-full">
          <div className="w-full rounded-[4px] border border-[#d8bd86]/70 bg-white p-2 shadow-[0_18px_46px_rgba(74,15,28,0.09)] sm:p-2.5">
            <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[2px] bg-[#2a0710]">
              {!imgFailed ? (
                <>
                  <img
                    src={QURAN_BLESSING.photoUrl}
                    alt={QURAN_BLESSING.photoAlt}
                    referrerPolicy="no-referrer"
                    onError={() => setImgFailed(true)}
                    className="animate-quran-breath h-full w-full object-cover object-center"
                  />

                  {/* Soft warm candlelight glow aligned to the brass lantern in upper right */}
                  <div
                    aria-hidden="true"
                    className="animate-quran-lantern pointer-events-none absolute -top-6 -right-6 h-56 w-56 rounded-full"
                    style={{
                      background:
                        'radial-gradient(circle, rgba(255, 224, 150, 0.55) 0%, rgba(216, 165, 76, 0.18) 42%, transparent 72%)',
                    }}
                  />

                  {/* Gentle diagonal champagne-gold light sheen drifting over the open pages */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 overflow-hidden"
                  >
                    <div
                      className="animate-quran-sheen h-full w-[42%]"
                      style={{
                        background:
                          'linear-gradient(90deg, transparent 0%, rgba(255, 244, 210, 0.24) 50%, transparent 100%)',
                      }}
                    />
                  </div>
                </>
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-gradient-to-br from-[#350813] via-[#24040c] to-[#160206] p-8 text-[#f7e6b8]">
                  <BookOpen className="h-9 w-9 text-[#d8b36b]" strokeWidth={1.3} aria-hidden="true" />
                  <p
                    className="text-xs tracking-[0.22em] uppercase text-[#ecd18e]"
                    style={{ fontFamily: 'var(--font-engraved)' }}
                  >
                    {QURAN_BLESSING.reference}
                  </p>
                </div>
              )}
            </div>
          </div>

          <figcaption className="mt-7 flex flex-col items-center px-2 sm:mt-8">
            <p
              dir="rtl"
              lang="ar"
              className="max-w-[520px] pb-1 text-[clamp(1.22rem,4.4vw,1.62rem)] font-bold leading-[1.95] text-[#4c0b19]"
              style={{ fontFamily: 'var(--font-arabic)' }}
            >
              {QURAN_BLESSING.arabicVerse}
            </p>

            <GoldOrnamentDivider dark className="my-3.5" />

            <p
              className="max-w-[460px] text-[15px] italic leading-relaxed text-[#6b4232] sm:text-[17px]"
              style={{
                fontFamily: 'var(--font-display)',
                textWrap: 'balance',
              }}
            >
              &ldquo;{QURAN_BLESSING.translation}&rdquo;
            </p>

            <p
              className="mt-2.5 text-[11px] font-medium tracking-[0.22em] uppercase text-[#8a6128]"
              style={{ fontFamily: 'var(--font-engraved)' }}
            >
              {QURAN_BLESSING.reference}
            </p>
          </figcaption>
        </figure>

        {/* Subtle interactive Surah recitation controls */}
        <div className="mt-6 flex items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={onToggleAudio}
            data-testid="quran-audio-toggle"
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[2px] border border-[#c9a356]/75 bg-white px-5 py-2.5 text-[11px] font-semibold tracking-[0.18em] uppercase text-[#4c0b19] shadow-[0_6px_18px_rgba(74,15,28,0.06)] transition-colors duration-200 hover:border-[#9f7531] hover:bg-[#faf3e6] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9f7531] whitespace-nowrap"
            style={{ fontFamily: 'var(--font-engraved)' }}
          >
            {isPlaying ? (
              <Pause className="h-3.5 w-3.5 shrink-0 text-[#8a6128]" aria-hidden="true" />
            ) : (
              <Play className="h-3.5 w-3.5 shrink-0 text-[#8a6128]" aria-hidden="true" />
            )}
            <span>
              {isPlaying
                ? `Pause ${activeTrackLabel ?? 'Recitation'}`
                : `Listen · ${activeTrackLabel ?? 'Surah Al-Fatihah'}`}
            </span>
          </button>

          <button
            type="button"
            onClick={onNextTrack}
            aria-label="Play next Quran Surah"
            title="Next Surah"
            data-testid="quran-audio-next"
            className="inline-flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-[2px] border border-[#c9a356]/65 bg-white text-[#6b4232] shadow-[0_6px_18px_rgba(74,15,28,0.06)] transition-colors duration-200 hover:border-[#9f7531] hover:bg-[#faf3e6] hover:text-[#4c0b19] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9f7531]"
          >
            <SkipForward className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>
  );
}
