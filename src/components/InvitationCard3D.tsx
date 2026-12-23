import { useEffect, useRef, useState } from 'react';
import { WEDDING_DETAILS } from '../data/weddingDetails';
import { computePaperFoldState } from '../utils/scrollMath';
import { GoldOrnamentDivider } from './WeddingDecorations';

/**
 * Simple, calm, white/ivory folded paper wedding invitation.
 * Automatically unfolds as you scroll to it — no sticky scroll traps,
 * no busy extra animations, and zero overlapping decorations on mobile.
 */
export function InvitationCard3D() {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [foldProgress, setFoldProgress] = useState(0);

  useEffect(() => {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion) {
      setFoldProgress(1);
      return;
    }

    let rafId = 0;

    const update = () => {
      const el = cardRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const state = computePaperFoldState(rect.top, rect.height, window.innerHeight);
      setFoldProgress((prev) => (Math.abs(prev - state.progress) > 0.004 ? state.progress : prev));
    };

    const schedule = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        update();
      });
    };

    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });

    return () => {
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  const topFlapDeg = -165 * (1 - foldProgress);
  const bottomFlapDeg = 150 * (1 - foldProgress);
  const creaseOpacity = 0.2 * (1 - foldProgress);
  const textOpacity = Math.max(0, Math.min(1, (foldProgress - 0.18) / 0.62));
  const liftPx = 16 * (1 - foldProgress);

  return (
    <section
      id="invitation"
      aria-label="Wedding invitation card"
      className="bg-ivory-canvas relative w-full px-4 py-16 sm:px-6 sm:py-24"
    >
      {/* Subtle smooth top edge transition from opening WebP into clean white theme */}
      <div
        aria-hidden="true"
        className="pointer-events-none mx-auto mb-10 flex max-w-xs items-center justify-center sm:mb-14"
      >
        <div className="h-px w-full bg-gradient-to-r from-transparent via-[#c9a356]/55 to-transparent" />
      </div>

      <div className="paper-fold-perspective relative z-20 mx-auto w-full max-w-[560px]">
        <div
          ref={cardRef}
          data-testid="invitation-card-3d"
          data-progress={foldProgress.toFixed(3)}
          className="relative z-30 w-full"
          style={{
            transform: `translate3d(0, ${liftPx.toFixed(1)}px, 0)`,
          }}
        >
          {/* Main flat white cotton paper invitation sheet */}
          <article className="cotton-paper-sheet relative z-30 w-full rounded-[4px] border border-[#d8bd86]/75 p-3 sm:p-5">
            {/* Inner delicate gold double hairline border */}
            <div className="relative flex w-full flex-col items-center rounded-[2px] border border-[#c9a356]/55 px-5 py-10 text-center sm:px-10 sm:py-14">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-[6px] rounded-[1px] border border-[#c9a356]/25"
              />

              {/* Subtle fold crease shadows (visible while folded, fade clean when open) */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-1/3 h-8 -translate-y-1/2"
                style={{
                  background: `linear-gradient(180deg, rgba(112, 78, 32, ${creaseOpacity}), transparent)`,
                }}
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-2/3 h-8 -translate-y-1/2"
                style={{
                  background: `linear-gradient(0deg, rgba(112, 78, 32, ${creaseOpacity}), transparent)`,
                }}
              />

              {/* Crisp HTML Invitation Typography */}
              <div
                className="relative z-10 flex w-full flex-col items-center text-[#3a0a14]"
                style={{
                  opacity: textOpacity,
                }}
              >
                {/* Opening Bismillah inside the invitation card */}
                <div className="mb-3 flex flex-col items-center">
                  <p
                    dir="rtl"
                    lang="ar"
                    className="pb-1 text-[clamp(1.55rem,5.4vw,2.15rem)] font-bold leading-[1.78] text-[#4c0b19]"
                    style={{ fontFamily: 'var(--font-arabic)' }}
                  >
                    {WEDDING_DETAILS.bismillahArabic}
                  </p>
                  <p
                    className="mt-1.5 text-[10px] font-medium tracking-[0.2em] text-[#8a6128] sm:text-[11px]"
                    style={{ fontFamily: 'var(--font-engraved)' }}
                  >
                    {WEDDING_DETAILS.bismillahTransliteration}
                  </p>
                </div>

                <GoldOrnamentDivider dark className="my-3.5 sm:my-4" />

                <p
                  className="text-[11px] font-medium tracking-[0.2em] uppercase text-[#8a6128] sm:text-xs"
                  style={{ fontFamily: 'var(--font-engraved)' }}
                >
                  {WEDDING_DETAILS.eyebrow}
                </p>

                {/* Bride */}
                <div className="mt-4 space-y-1.5 sm:mt-5">
                  <h2
                    className="text-[clamp(1.75rem,6vw,2.5rem)] font-semibold leading-[1.15] text-[#4c0b19]"
                    style={{
                      fontFamily: 'var(--font-display)',
                      textWrap: 'balance',
                    }}
                  >
                    {WEDDING_DETAILS.bride.name}
                  </h2>
                  <p
                    className="text-[15px] italic leading-relaxed text-[#6b4232] sm:text-[17px]"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    {WEDDING_DETAILS.bride.parentsLine}
                  </p>
                </div>

                {/* Ampersand divider */}
                <div className="my-3 flex items-center gap-3 sm:my-4" aria-hidden="true">
                  <span className="h-px w-8 bg-[#c9a356]/60" />
                  <span
                    className="text-2xl italic text-[#9f7531] sm:text-3xl"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    &amp;
                  </span>
                  <span className="h-px w-8 bg-[#c9a356]/60" />
                </div>

                {/* Groom */}
                <div className="space-y-1.5">
                  <h2
                    className="text-[clamp(1.75rem,6vw,2.5rem)] font-semibold leading-[1.15] text-[#4c0b19]"
                    style={{
                      fontFamily: 'var(--font-display)',
                      textWrap: 'balance',
                    }}
                  >
                    {WEDDING_DETAILS.groom.name}
                  </h2>
                  <p
                    className="text-[15px] italic leading-relaxed text-[#6b4232] sm:text-[17px]"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    {WEDDING_DETAILS.groom.parentsLine}
                  </p>
                </div>

                <p
                  className="mt-5 max-w-[290px] text-[16px] italic leading-relaxed text-[#542921] sm:mt-6 sm:max-w-[360px] sm:text-[18px]"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  {WEDDING_DETAILS.inviteLine}
                </p>

                <GoldOrnamentDivider dark className="my-4 sm:my-5" />

                {/* Date & Time */}
                <div className="space-y-1 tabular-nums">
                  <p
                    className="text-[clamp(1.1rem,3.8vw,1.35rem)] font-semibold tracking-[0.14em] text-[#4c0b19]"
                    style={{ fontFamily: 'var(--font-engraved)' }}
                  >
                    {WEDDING_DETAILS.date}
                  </p>
                  <p
                    className="text-sm font-medium tracking-[0.2em] text-[#8a6128]"
                    style={{ fontFamily: 'var(--font-engraved)' }}
                  >
                    {WEDDING_DETAILS.time}
                  </p>
                </div>

                {/* Venue */}
                <div className="mt-4 space-y-1 sm:mt-5">
                  <p
                    className="text-[10px] font-semibold tracking-[0.24em] uppercase text-[#9a7235] sm:text-[11px]"
                    style={{ fontFamily: 'var(--font-engraved)' }}
                  >
                    {WEDDING_DETAILS.venueLabel}
                  </p>
                  <p
                    className="max-w-[290px] text-[17px] font-semibold leading-snug text-[#420915] sm:max-w-[360px] sm:text-[20px]"
                    style={{
                      fontFamily: 'var(--font-display)',
                      textWrap: 'balance',
                    }}
                  >
                    {WEDDING_DETAILS.venueName}
                  </p>
                </div>

                {/* Closing Insha Allah inside the invitation card */}
                <GoldOrnamentDivider dark className="mt-5 mb-3 sm:mt-6" />
                <div className="flex flex-col items-center">
                  <p
                    dir="rtl"
                    lang="ar"
                    className="pb-1 text-[clamp(1.5rem,5vw,2rem)] font-bold leading-[1.58] text-[#4c0b19]"
                    style={{ fontFamily: 'var(--font-arabic)' }}
                  >
                    {WEDDING_DETAILS.inshaAllahArabic}
                  </p>
                  <p
                    className="mt-1.5 text-[10px] font-medium tracking-[0.24em] text-[#8a6128] sm:text-[11px]"
                    style={{ fontFamily: 'var(--font-engraved)' }}
                  >
                    {WEDDING_DETAILS.inshaAllahTransliteration}
                  </p>
                </div>
              </div>
            </div>

            {/* TOP PAPER FOLD FLAP (solid cotton paper, lifts cleanly outward without ghosting) */}
            {foldProgress < 0.99 && (
              <div
                aria-hidden="true"
                className="paper-flap cotton-flap-surface pointer-events-none absolute inset-x-0 top-0 z-40 flex h-1/2 origin-bottom flex-col items-center justify-end rounded-t-[4px] border border-[#d8bd86]/75 pb-5"
                style={{
                  transform: `rotateX(${topFlapDeg}deg)`,
                  visibility: topFlapDeg <= -88 ? 'hidden' : 'visible',
                  boxShadow:
                    'inset 0 -10px 24px rgba(138, 97, 40, 0.08), 0 8px 20px rgba(74, 15, 28, 0.08)',
                }}
              >
                <span
                  className="text-[10px] tracking-[0.28em] uppercase text-[#9a7235]/85 sm:text-xs"
                  style={{ fontFamily: 'var(--font-engraved)' }}
                >
                  {WEDDING_DETAILS.coupleShort}
                </span>
              </div>
            )}

            {/* BOTTOM PAPER FOLD FLAP (solid cotton paper, opens cleanly downward without ghosting) */}
            {foldProgress < 0.99 && (
              <div
                aria-hidden="true"
                className="paper-flap cotton-flap-surface pointer-events-none absolute inset-x-0 bottom-0 z-40 flex h-1/2 origin-top items-start justify-center rounded-b-[4px] border border-[#d8bd86]/75 pt-4"
                style={{
                  transform: `rotateX(${bottomFlapDeg}deg)`,
                  visibility: bottomFlapDeg >= 88 ? 'hidden' : 'visible',
                  boxShadow:
                    'inset 0 10px 24px rgba(138, 97, 40, 0.08), 0 -6px 16px rgba(74, 15, 28, 0.06)',
                }}
              >
                <div className="flex h-8 w-8 items-center justify-center rounded-full border border-[#c9a356]/75 bg-[#faf4e8] shadow-sm">
                  <div className="h-2.5 w-2.5 rotate-45 border border-[#b6893b]/80" />
                </div>
              </div>
            )}
          </article>
        </div>
      </div>
    </section>
  );
}
