import { useEffect, useRef, useState } from 'react';
import { WEDDING_DETAILS } from '../data/weddingDetails';
import { computeScrollChoreography, computeStickyProgress } from '../utils/scrollMath';
import { GoldOrnamentDivider } from './WeddingDecorations';

/**
 * Shared exact styling applied identically to BOTH the bride's name and the
 * groom's name so they have mathematically equal font family, size, weight,
 * color, height, and prominence.
 */
const EQUAL_COUPLE_NAME_CLASS =
  'text-[clamp(1.26rem,4vw,1.58rem)] font-semibold leading-[1.2] tracking-[0.02em] text-[#36060f] opacity-100';
const EQUAL_COUPLE_NAME_STYLE = {
  fontFamily: 'var(--font-display)',
  textWrap: 'balance' as const,
};

interface ScrollRollerProps {
  position: 'top' | 'bottom';
  topPx: number;
  textureShiftPx: number;
  lipShadowOpacity: number;
  rollDeg: number;
}

/**
 * Physically shaded cylindrical parchment roller with rotating wrapped seam
 * lines and turned champagne-gold & burgundy enamel finials at each end.
 */
function ScrollRoller({
  position,
  topPx,
  textureShiftPx,
  lipShadowOpacity,
  rollDeg,
}: ScrollRollerProps) {
  const isTop = position === 'top';
  const shiftY = isTop ? -textureShiftPx : textureShiftPx;
  const finialHighlightRotation = isTop ? -rollDeg : rollDeg;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute -inset-x-3 z-30 flex items-center sm:-inset-x-4"
      style={{
        top: `${topPx.toFixed(1)}px`,
        transform: 'translate3d(0, -50%, 0)',
      }}
    >
      {/* Left turned champagne-gold finial */}
      <div className="relative flex h-[26px] w-[24px] shrink-0 items-center justify-end sm:h-[30px] sm:w-[28px]">
        <div
          className="scroll-finial-gold h-[14px] w-[13px] rounded-l-full shadow-[0_3px_8px_rgba(32,12,6,0.34)] sm:h-[16px] sm:w-[15px]"
        />
        <div className="h-[30px] w-[6px] rounded-l-[3px] border-y border-l border-[#f4dc9e]/70 bg-gradient-to-b from-[#3d0611] via-[#7c152b] to-[#2e040c] shadow-[0_4px_10px_rgba(24,4,8,0.42)] sm:h-[35px] sm:w-[7px]" />
        <div className="scroll-finial-gold h-[34px] w-[6px] rounded-l-[2px] border-l border-[#fff0c4]/80 sm:h-[38px] sm:w-[6px]" />
      </div>

      {/* Main cylindrical rolled parchment shaft */}
      <div className="scroll-cylinder-body relative h-[32px] flex-1 overflow-hidden rounded-[2px] shadow-[0_8px_20px_rgba(52,18,12,0.28)] sm:h-[36px]">
        {/* Animated seam lines shifting smoothly as the cylinder rotates */}
        <div
          className="scroll-cylinder-seam absolute inset-0 opacity-75"
          style={{
            backgroundPositionY: `${shiftY.toFixed(1)}px`,
          }}
        />
        {/* Crisp top specular ivory highlight ridge */}
        <div
          className="absolute inset-x-0 top-[20%] h-[5px] opacity-65 sm:h-[6px]"
          style={{
            background:
              'linear-gradient(180deg, rgba(255,255,255,0) 0%, rgba(255,253,246,0.92) 50%, rgba(255,255,255,0) 100%)',
          }}
        />
        {/* Subtle gold hairline decorative end-bands near edges */}
        <div className="absolute inset-y-0 left-3 w-[3px] bg-gradient-to-b from-[#8f6722] via-[#fae8ad] to-[#704e18] opacity-90 sm:left-4 sm:w-[4px]" />
        <div className="absolute inset-y-0 right-3 w-[3px] bg-gradient-to-b from-[#8f6722] via-[#fae8ad] to-[#704e18] opacity-90 sm:right-4 sm:w-[4px]" />
        {/* Tiny rotating light tick on shaft reinforcing continuous spin */}
        <div
          className="absolute inset-x-0 h-[2px] bg-[#fffaf0]/40"
          style={{
            top: `${(18 + ((Math.abs(finialHighlightRotation) % 180) / 180) * 62).toFixed(1)}%`,
          }}
        />
      </div>

      {/* Right turned champagne-gold finial */}
      <div className="relative flex h-[26px] w-[24px] shrink-0 items-center justify-start sm:h-[30px] sm:w-[28px]">
        <div className="scroll-finial-gold h-[34px] w-[6px] rounded-r-[2px] border-r border-[#fff0c4]/80 sm:h-[38px] sm:w-[6px]" />
        <div className="h-[30px] w-[6px] rounded-r-[3px] border-y border-r border-[#f4dc9e]/70 bg-gradient-to-b from-[#3d0611] via-[#7c152b] to-[#2e040c] shadow-[0_4px_10px_rgba(24,4,8,0.42)] sm:h-[35px] sm:w-[7px]" />
        <div
          className="scroll-finial-gold h-[14px] w-[13px] rounded-r-full shadow-[0_3px_8px_rgba(32,12,6,0.34)] sm:h-[16px] sm:w-[15px]"
        />
      </div>

      {/* Natural soft cylindrical contact shadow cast onto the inner unrolled parchment */}
      <div
        className={`pointer-events-none absolute inset-x-[26px] h-5 sm:inset-x-[32px] sm:h-6 ${
          isTop ? 'top-full -mt-1' : 'bottom-full -mb-1'
        }`}
        style={{
          background: isTop
            ? `linear-gradient(180deg, rgba(64, 24, 16, ${lipShadowOpacity.toFixed(3)}) 0%, transparent 100%)`
            : `linear-gradient(0deg, rgba(64, 24, 16, ${lipShadowOpacity.toFixed(3)}) 0%, transparent 100%)`,
        }}
      />
    </div>
  );
}

/**
 * Corner gold filigree accent rendered with clean crisp vector geometry.
 */
function ScrollCornerOrnament({ className }: { className: string }) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      aria-hidden="true"
      className={`pointer-events-none absolute h-7 w-7 text-[#c9a356]/75 sm:h-8 sm:w-8 ${className}`}
    >
      <path d="M2 34V10C2 5.58 5.58 2 10 2H34" stroke="currentColor" strokeWidth="1.15" />
      <path d="M6 26V13C6 9.13 9.13 6 13 6H26" stroke="currentColor" strokeWidth="0.7" opacity="0.7" />
      <circle cx="10" cy="10" r="2" fill="currentColor" opacity="0.85" />
    </svg>
  );
}

/**
 * Physically realistic, scroll-controlled rolled wedding invitation scroll.
 *
 * Choreography (reversible on upward scroll):
 *   1. Rolled parchment scroll enters & settles smoothly in the viewport center
 *   2. Burgundy & champagne-gold satin ribbon bow loosens and unties
 *   3. Wrapped ribbon band lifts & slides gracefully away off the right side
 *   4. Dual cylindrical rollers visibly spin & part symmetrically, unrolling
 *      the ivory parchment sheet to reveal real HTML typography progressively
 */
export function InvitationCard3D() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const sheetRef = useRef<HTMLElement | null>(null);
  const [rawProgress, setRawProgress] = useState(0);
  const [sheetHeight, setSheetHeight] = useState(520);
  const [viewportHeight, setViewportHeight] = useState(() =>
    typeof window !== 'undefined' ? window.innerHeight : 844
  );

  useEffect(() => {
    const sheetEl = sheetRef.current;
    if (!sheetEl) return;

    const measure = () => {
      const h = sheetEl.offsetHeight;
      if (h > 100) setSheetHeight(h);
      setViewportHeight(window.innerHeight);
    };

    measure();
    window.addEventListener('resize', measure, { passive: true });
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(measure);
      ro.observe(sheetEl);
      return () => {
        ro.disconnect();
        window.removeEventListener('resize', measure);
      };
    }
    return () => window.removeEventListener('resize', measure);
  }, []);

  useEffect(() => {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion) {
      setRawProgress(1);
      return;
    }

    let rafId = 0;

    const update = () => {
      const section = sectionRef.current;
      if (!section) return;
      const rect = section.getBoundingClientRect();
      const next = computeStickyProgress(rect.top, rect.height, window.innerHeight);
      setRawProgress((prev) => (Math.abs(prev - next) > 0.002 ? next : prev));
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

  const state = computeScrollChoreography(rawProgress);
  const topEdgePx = (state.clipInsetPct / 100) * sheetHeight;
  const bottomEdgePx = ((100 - state.clipInsetPct) / 100) * sheetHeight;
  const clipValue = `inset(${state.clipInsetPct.toFixed(2)}% 0% ${state.clipInsetPct.toFixed(2)}% 0%)`;
  // Guarantee the fully unrolled scroll + both rollers fit comfortably inside any viewport
  // height so the lower roller never extends past its section into the Quran blessing below.
  const fitScale = Math.min(1, Math.max(300, viewportHeight - 64) / (sheetHeight + 48));
  const combinedScale = state.scrollScale * fitScale;
  const bowLoopSpread = state.bowUntie * 14;
  const bowLoopRotate = state.bowUntie * 24;
  const bowLoopScaleX = 1 - state.bowUntie * 0.24;
  const tailDropY = state.bowUntie * 14;
  const tailSpreadX = state.bowUntie * 10;

  return (
    <section
      ref={sectionRef}
      id="invitation"
      aria-label="Wedding invitation scroll"
      className="bg-ivory-canvas relative z-20 h-[215vh] w-full"
    >
      <div className="sticky top-0 z-20 flex h-[100svh] w-full flex-col items-center justify-center overflow-x-clip px-6 py-4 sm:px-8">
        {/* Scroll stage wrapper — sits cleanly above drifting rose petals (z-[15]) and below Quran section (z-30) */}
        <div
          data-testid="invitation-card-3d"
          data-progress={state.progress.toFixed(3)}
          data-unroll={state.unroll.toFixed(3)}
          data-ribbon={state.ribbonOpacity.toFixed(3)}
          className="relative z-20 mx-auto w-full max-w-[520px]"
          style={{
            transform: `translate3d(0, ${state.settleVh.toFixed(2)}vh, 0) scale(${combinedScale.toFixed(3)})`,
            willChange: 'transform',
          }}
        >
          {/* Ambient soft ground shadow tracking beneath the moving lower roller */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -inset-x-2 h-7 rounded-full"
            style={{
              top: `${(bottomEdgePx + 10).toFixed(1)}px`,
              background: `radial-gradient(ellipse at center, rgba(64, 18, 22, ${state.scrollShadowOpacity.toFixed(3)}) 0%, transparent 72%)`,
            }}
          />

          {/* Parchment sheet physically revealed between the parting cylindrical rollers */}
          <article
            ref={sheetRef}
            className="scroll-parchment-sheet relative z-10 w-full border-x-[2px] border-[#5a0e1f]/75 px-3 py-5 shadow-[0_20px_50px_rgba(74,15,28,0.12)] sm:px-5 sm:py-6"
            style={{
              clipPath: clipValue,
              WebkitClipPath: clipValue,
              opacity: Math.max(0.95, state.innerSurfaceOpacity),
            }}
          >
            {/* Inner ornamental burgundy & champagne-gold double border */}
            <div className="relative flex w-full flex-col items-center rounded-[2px] border border-[#c9a356]/70 px-4 py-4 text-center sm:px-8 sm:py-5">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-[5px] rounded-[1px] border border-[#6e1227]/30"
              />

              <ScrollCornerOrnament className="top-1.5 left-1.5" />
              <ScrollCornerOrnament className="top-1.5 right-1.5 -scale-x-100" />
              <ScrollCornerOrnament className="bottom-1.5 left-1.5 -scale-y-100" />
              <ScrollCornerOrnament className="right-1.5 bottom-1.5 -scale-x-100 -scale-y-100" />

              {/* Crisp Real HTML Invitation Typography (hidden when tightly shut so zero text peeks through the closed seam) */}
              <div
                className="relative z-10 flex w-full flex-col items-center text-[#3a0a14]"
                style={{
                  opacity: state.unroll <= 0.03 ? 0 : Math.min(1, (state.unroll - 0.03) / 0.12),
                }}
              >
                {/* Opening Bismillah */}
                <div className="mb-1 flex flex-col items-center">
                  <p
                    dir="rtl"
                    lang="ar"
                    className="pb-0.5 text-[clamp(1.28rem,4.5vw,1.72rem)] font-bold leading-[1.58] text-[#4c0b19]"
                    style={{ fontFamily: 'var(--font-arabic)' }}
                  >
                    {WEDDING_DETAILS.bismillahArabic}
                  </p>
                  <p
                    className="mt-0.5 text-[9px] font-medium tracking-[0.2em] text-[#8a6128] sm:text-[10px]"
                    style={{ fontFamily: 'var(--font-engraved)' }}
                  >
                    {WEDDING_DETAILS.bismillahTransliteration}
                  </p>
                </div>

                <GoldOrnamentDivider dark className="my-1.5 sm:my-2" />

                <p
                  className="text-[9.5px] font-medium tracking-[0.2em] uppercase text-[#8a6128] sm:text-[10.5px]"
                  style={{ fontFamily: 'var(--font-engraved)' }}
                >
                  {WEDDING_DETAILS.eyebrow}
                </p>

                {/* Groom — FIRST, STRICTLY EQUAL typography to Bride */}
                <div className="mt-2 space-y-0.5 sm:mt-2.5">
                  <h2
                    data-testid="groom-name"
                    className={EQUAL_COUPLE_NAME_CLASS}
                    style={EQUAL_COUPLE_NAME_STYLE}
                  >
                    {WEDDING_DETAILS.groom.name}
                  </h2>
                  <p
                    className="text-[12px] italic leading-snug text-[#5b3527] sm:text-[13.5px]"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    {WEDDING_DETAILS.groom.parentsLine}
                  </p>
                </div>

                {/* Balanced symmetric ampersand divider */}
                <div className="my-1 flex items-center gap-3 sm:my-1.5" aria-hidden="true">
                  <span className="h-px w-8 bg-[#c9a356]/65" />
                  <span
                    className="text-base italic text-[#9f7531] sm:text-lg"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    &amp;
                  </span>
                  <span className="h-px w-8 bg-[#c9a356]/65" />
                </div>

                {/* Bride — SECOND, STRICTLY EQUAL typography to Groom (petite Dr. keeps visual length balanced) */}
                <div className="space-y-0.5">
                  <h2
                    data-testid="bride-name"
                    className={EQUAL_COUPLE_NAME_CLASS}
                    style={EQUAL_COUPLE_NAME_STYLE}
                  >
                    <span className="text-[0.8em] font-semibold">Dr.</span> Minha Subair
                  </h2>
                  <p
                    className="text-[12px] italic leading-snug text-[#5b3527] sm:text-[13.5px]"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    {WEDDING_DETAILS.bride.parentsLine}
                  </p>
                </div>

                <p
                  className="mt-2 max-w-[290px] text-[14px] italic leading-snug text-[#542921] sm:mt-2.5 sm:max-w-[360px] sm:text-[16px]"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  {WEDDING_DETAILS.inviteLine}
                </p>

                <GoldOrnamentDivider dark className="my-2 sm:my-2.5" />

                {/* Date & Time */}
                <div className="space-y-0.5 tabular-nums">
                  <p
                    className="text-[clamp(1rem,3.4vw,1.22rem)] font-semibold tracking-[0.14em] text-[#4c0b19]"
                    style={{ fontFamily: 'var(--font-engraved)' }}
                  >
                    {WEDDING_DETAILS.date}
                  </p>
                  <p
                    className="text-[12.5px] font-medium tracking-[0.2em] text-[#8a6128]"
                    style={{ fontFamily: 'var(--font-engraved)' }}
                  >
                    {WEDDING_DETAILS.time}
                  </p>
                </div>

                {/* Venue */}
                <div className="mt-2 space-y-0.5 sm:mt-2.5">
                  <p
                    className="text-[9px] font-semibold tracking-[0.24em] uppercase text-[#9a7235] sm:text-[10px]"
                    style={{ fontFamily: 'var(--font-engraved)' }}
                  >
                    {WEDDING_DETAILS.venueLabel}
                  </p>
                  <p
                    className="max-w-[290px] text-[15.5px] font-semibold leading-snug text-[#420915] sm:max-w-[360px] sm:text-[18px]"
                    style={{
                      fontFamily: 'var(--font-display)',
                      textWrap: 'balance',
                    }}
                  >
                    {WEDDING_DETAILS.venueName}
                  </p>
                </div>

                {/* Closing Insha Allah */}
                <GoldOrnamentDivider dark className="mt-2 mb-1.5 sm:mt-2.5" />
                <div className="flex flex-col items-center">
                  <p
                    dir="rtl"
                    lang="ar"
                    className="pb-0.5 text-[clamp(1.28rem,4.3vw,1.65rem)] font-bold leading-[1.45] text-[#4c0b19]"
                    style={{ fontFamily: 'var(--font-arabic)' }}
                  >
                    {WEDDING_DETAILS.inshaAllahArabic}
                  </p>
                  <p
                    className="mt-0.5 text-[9px] font-medium tracking-[0.24em] text-[#8a6128] sm:text-[10px]"
                    style={{ fontFamily: 'var(--font-engraved)' }}
                  >
                    {WEDDING_DETAILS.inshaAllahTransliteration}
                  </p>
                </div>
              </div>
            </div>
          </article>

          {/* Upper cylindrical parchment roller */}
          <ScrollRoller
            position="top"
            topPx={topEdgePx}
            textureShiftPx={state.rollTextureShiftPx}
            lipShadowOpacity={state.lipShadowOpacity}
            rollDeg={state.rollDeg}
          />

          {/* Lower cylindrical parchment roller */}
          <ScrollRoller
            position="bottom"
            topPx={bottomEdgePx}
            textureShiftPx={state.rollTextureShiftPx}
            lipShadowOpacity={state.lipShadowOpacity}
            rollDeg={state.rollDeg}
          />

          {/* Wrapped burgundy & champagne-gold satin ribbon band + sculpted bow */}
          {state.ribbonOpacity > 0.01 && (
            <div
              aria-hidden="true"
              data-testid="scroll-ribbon"
              className="pointer-events-none absolute top-1/2 left-1/2 z-40 flex h-[96px] w-[150px] items-center justify-center sm:h-[112px] sm:w-[176px]"
              style={{
                opacity: state.ribbonOpacity,
                transform: `translate3d(calc(-50% + ${state.ribbonSlidePct.toFixed(1)}%), -50%, 0) scale(${state.ribbonLiftScale.toFixed(3)})`,
                willChange: 'transform, opacity',
              }}
            >
              {/* Vertical burgundy velvet wrapped strap with gold stitched edges */}
              <div className="scroll-ribbon-burgundy relative h-[84px] w-[44px] rounded-[5px] border-x-[2px] border-[#efd38b]/90 shadow-[0_12px_28px_rgba(32,4,10,0.42)] sm:h-[100px] sm:w-[52px]">
                <div
                  className="absolute inset-x-0 top-[30%] h-[8px] opacity-40"
                  style={{
                    background:
                      'linear-gradient(180deg, transparent 0%, rgba(255,232,188,0.65) 50%, transparent 100%)',
                  }}
                />
              </div>

              {/* Left satin bow tail */}
              <div
                className="scroll-bow-loop absolute top-[54%] left-[44%] h-[42px] w-[14px] origin-top rounded-b-[2px] shadow-[0_6px_14px_rgba(38,14,6,0.34)] sm:h-[50px] sm:w-[16px]"
                style={{
                  transform: `translate3d(-${(22 + tailSpreadX).toFixed(1)}px, ${tailDropY.toFixed(1)}px, 0) rotate(${(24 + bowLoopRotate * 0.45).toFixed(1)}deg)`,
                  clipPath: 'polygon(0 0, 100% 0, 100% 100%, 50% 82%, 0 100%)',
                }}
              />

              {/* Right satin bow tail */}
              <div
                className="scroll-bow-loop absolute top-[54%] right-[44%] h-[42px] w-[14px] origin-top rounded-b-[2px] shadow-[0_6px_14px_rgba(38,14,6,0.34)] sm:h-[50px] sm:w-[16px]"
                style={{
                  transform: `translate3d(${(22 + tailSpreadX).toFixed(1)}px, ${tailDropY.toFixed(1)}px, 0) rotate(-${(24 + bowLoopRotate * 0.45).toFixed(1)}deg)`,
                  clipPath: 'polygon(0 0, 100% 0, 100% 100%, 50% 82%, 0 100%)',
                }}
              />

              {/* Left sculpted champagne-gold satin bow loop */}
              <div
                className="scroll-bow-loop absolute top-1/2 left-1/2 h-[30px] w-[46px] origin-right rounded-[100%_28%_28%_100%/58%_35%_35%_58%] border border-[#fff2cb]/65 shadow-[0_6px_14px_rgba(40,16,6,0.36),inset_0_2px_6px_rgba(255,250,230,0.45)] sm:h-[36px] sm:w-[54px]"
                style={{
                  transform: `translate3d(calc(-100% - ${(4 + bowLoopSpread).toFixed(1)}px), -50%, 0) rotate(-${(6 + bowLoopRotate).toFixed(1)}deg) scaleX(${bowLoopScaleX.toFixed(3)})`,
                }}
              />

              {/* Right sculpted champagne-gold satin bow loop */}
              <div
                className="scroll-bow-loop absolute top-1/2 left-1/2 h-[30px] w-[46px] origin-left rounded-[28%_100%_100%_28%/35%_58%_58%_35%] border border-[#fff2cb]/65 shadow-[0_6px_14px_rgba(40,16,6,0.36),inset_0_2px_6px_rgba(255,250,230,0.45)] sm:h-[36px] sm:w-[54px]"
                style={{
                  transform: `translate3d(${(4 + bowLoopSpread).toFixed(1)}px, -50%, 0) rotate(${(6 + bowLoopRotate).toFixed(1)}deg) scaleX(${bowLoopScaleX.toFixed(3)})`,
                }}
              />

              {/* Sculpted center satin knot & antique brass brooch accent */}
              <div className="scroll-finial-gold absolute top-1/2 left-1/2 flex h-[28px] w-[28px] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-[#fff4cf]/85 shadow-[0_6px_14px_rgba(32,8,10,0.45)] sm:h-[32px] sm:w-[32px]">
                <div className="h-[14px] w-[14px] rounded-full border border-[#f5dfa3]/90 bg-gradient-to-br from-[#8c1830] via-[#5a0d1d] to-[#2e040c] sm:h-[16px] sm:w-[16px]" />
              </div>
            </div>
          )}

          {/* Subtle unboxed cue underneath the tied scroll */}
          <p
            aria-hidden={state.unroll > 0.08}
            className={`pointer-events-none absolute top-[50%] left-1/2 mt-[68px] -translate-x-1/2 whitespace-nowrap text-[10px] font-medium tracking-[0.26em] uppercase text-[#8a6128] transition-opacity duration-300 sm:mt-[82px] sm:text-[11px] ${
              state.unroll > 0.08 ? 'opacity-0' : 'opacity-90'
            }`}
            style={{ fontFamily: 'var(--font-engraved)' }}
          >
            Scroll to untie &amp; unroll
          </p>
        </div>
      </div>
    </section>
  );
}
