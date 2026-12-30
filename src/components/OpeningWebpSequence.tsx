import { useEffect, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { WEDDING_DETAILS, OPENING_SEQUENCE } from '../data/weddingDetails';
import {
  buildLoadPriorityOrder,
  computeFrameIndex,
  computeStickyProgress,
  findNearestLoadedFrame,
} from '../utils/scrollMath';

interface OpeningWebpSequenceProps {
  onProgressChange?: (progress: number) => void;
  onFirstInteract?: () => void;
}

/**
 * Full-screen scroll-controlled scrubber playing the exact frames extracted from
 * the user's uploaded WebP (`First_client_2275d4c9.webp`).
 *
 * Uses progressive keyframe loading so frame 0 renders instantaneously and
 * scrolling forward or backward scrubs smoothly on desktop and iPhone Safari
 * without codec seek stutter or blank flashes.
 */
export function OpeningWebpSequence({
  onProgressChange,
  onFirstInteract,
}: OpeningWebpSequenceProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const onProgressRef = useRef(onProgressChange);
  onProgressRef.current = onProgressChange;

  const imagesRef = useRef<(HTMLImageElement | null)[]>(
    Array(OPENING_SEQUENCE.totalFrames).fill(null)
  );
  const loadedFlagsRef = useRef<boolean[]>(
    Array(OPENING_SEQUENCE.totalFrames).fill(false)
  );
  const targetProgressRef = useRef(0);
  const currentProgressRef = useRef(0);
  const lastDrawnFrameRef = useRef(-1);

  const [firstFrameReady, setFirstFrameReady] = useState(false);
  const [loadedCount, setLoadedCount] = useState(0);
  const [currentFrame, setCurrentFrame] = useState(0);
  const [scrollStarted, setScrollStarted] = useState(false);
  const [cardOpening, setCardOpening] = useState(false);
  const [nearEnd, setNearEnd] = useState(false);
  const [hasError, setHasError] = useState(false);

  // Progressive frame preloader (frame 0 & last frame first, then evenly spaced keyframes)
  useEffect(() => {
    let cancelled = false;
    const priorityOrder = buildLoadPriorityOrder(OPENING_SEQUENCE.totalFrames);
    let cursor = 0;
    let active = 0;
    const concurrency = 6;
    let loadedTotal = 0;

    const drawIfNeeded = () => {
      const targetIdx = computeFrameIndex(
        currentProgressRef.current,
        OPENING_SEQUENCE.totalFrames
      );
      const bestIdx = findNearestLoadedFrame(targetIdx, loadedFlagsRef.current);
      if (bestIdx >= 0 && bestIdx !== lastDrawnFrameRef.current) {
        drawFrameToCanvases(bestIdx);
      }
    };

    const drawFrameToCanvases = (idx: number) => {
      const img = imagesRef.current[idx];
      const canvas = canvasRef.current;
      if (!img || !canvas) return;

      const ctx = canvas.getContext('2d');
      if (ctx) {
        if (
          canvas.width !== OPENING_SEQUENCE.frameWidth ||
          canvas.height !== OPENING_SEQUENCE.frameHeight
        ) {
          canvas.width = OPENING_SEQUENCE.frameWidth;
          canvas.height = OPENING_SEQUENCE.frameHeight;
        }
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        lastDrawnFrameRef.current = idx;
      }
    };

    const pumpQueue = () => {
      while (!cancelled && active < concurrency && cursor < priorityOrder.length) {
        const frameIdx = priorityOrder[cursor++];
        active++;
        const img = new Image();
        img.decoding = 'async';
        img.src = OPENING_SEQUENCE.getFrameUrl(frameIdx);

        img.onload = () => {
          if (cancelled) return;
          active--;
          imagesRef.current[frameIdx] = img;
          loadedFlagsRef.current[frameIdx] = true;
          loadedTotal++;
          if (frameIdx === 0) {
            setFirstFrameReady(true);
            drawFrameToCanvases(0);
          } else {
            drawIfNeeded();
          }
          if (loadedTotal === 1 || loadedTotal % 8 === 0 || loadedTotal === OPENING_SEQUENCE.totalFrames) {
            setLoadedCount(loadedTotal);
          }
          pumpQueue();
        };

        img.onerror = () => {
          if (cancelled) return;
          active--;
          if (frameIdx === 0) {
            setHasError(true);
          }
          pumpQueue();
        };
      }
    };

    pumpQueue();

    // Smooth scroll-linked playback loop (supports forward & reverse scrubbing)
    let rafId = 0;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let lastReportedFrame = -1;
    let lastReportedStarted = false;
    let lastReportedOpening = false;
    let lastReportedNearEnd = false;

    const updateTargetFromScroll = () => {
      const section = sectionRef.current;
      if (!section) return;
      const rect = section.getBoundingClientRect();
      const progress = computeStickyProgress(rect.top, rect.height, window.innerHeight);
      targetProgressRef.current = progress;
      onProgressRef.current?.(progress);

      const started = progress > 0.025;
      if (started !== lastReportedStarted) {
        lastReportedStarted = started;
        setScrollStarted(started);
      }

      const opening = progress >= 0.28;
      if (opening !== lastReportedOpening) {
        lastReportedOpening = opening;
        setCardOpening(opening);
      }

      const ending = progress >= 0.72;
      if (ending !== lastReportedNearEnd) {
        lastReportedNearEnd = ending;
        setNearEnd(ending);
      }
    };

    const tick = () => {
      if (cancelled) return;
      const target = targetProgressRef.current;
      const current = currentProgressRef.current;
      const diff = target - current;

      if (Math.abs(diff) > 0.0005) {
        const next = reduceMotion ? target : current + diff * 0.24;
        currentProgressRef.current = Math.abs(target - next) < 0.0005 ? target : next;

        const targetFrameIdx = computeFrameIndex(
          currentProgressRef.current,
          OPENING_SEQUENCE.totalFrames
        );
        const nearestLoaded = findNearestLoadedFrame(targetFrameIdx, loadedFlagsRef.current);

        if (nearestLoaded >= 0 && nearestLoaded !== lastDrawnFrameRef.current) {
          drawFrameToCanvases(nearestLoaded);
        }

        if (targetFrameIdx !== lastReportedFrame) {
          lastReportedFrame = targetFrameIdx;
          setCurrentFrame(targetFrameIdx);
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    updateTargetFromScroll();
    window.addEventListener('scroll', updateTargetFromScroll, { passive: true });
    window.addEventListener('resize', updateTargetFromScroll, { passive: true });
    rafId = window.requestAnimationFrame(tick);

    return () => {
      cancelled = true;
      window.removeEventListener('scroll', updateTargetFromScroll);
      window.removeEventListener('resize', updateTargetFromScroll);
      window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <section
      ref={sectionRef}
      aria-label="Wedding invitation opening animation"
      onClick={onFirstInteract}
      className="relative h-[270vh] w-full bg-[#160206]"
    >
      <div className="sticky top-0 h-[100svh] w-full overflow-hidden bg-[#160206]">
        {/* True edge-to-edge full-screen opening animation (no black/dark sidebars) */}
        {!firstFrameReady && !hasError && (
          <img
            src={OPENING_SEQUENCE.getFrameUrl(0)}
            alt="Burgundy velvet wedding invitation wrapped in a golden satin ribbon bow"
            className="absolute inset-0 h-full w-full object-cover object-center sm:object-[50%_60%]"
          />
        )}

        <canvas
          ref={canvasRef}
          data-testid="opening-canvas"
          data-frame={currentFrame}
          data-loaded={loadedCount}
          data-total={OPENING_SEQUENCE.totalFrames}
          role="img"
          aria-label="Scroll-controlled luxury burgundy velvet wedding invitation opening animation revealing gold roses, brass oud incense burner, bowl of dates, and candlelight"
          className={`absolute inset-0 h-full w-full object-cover object-center sm:object-[50%_60%] transition-opacity duration-300 ${
            firstFrameReady ? 'opacity-100' : 'opacity-0'
          }`}
        />

        {hasError && (
          <div className="absolute inset-0 flex h-full w-full items-center justify-center bg-[#23040a] p-8 text-center text-[#f7ecd8]">
            <p className="font-display text-lg">
              Opening animation could not be loaded. Please scroll down to view the invitation.
            </p>
          </div>
        )}

        {/* Top soft burgundy gradient scrim + permanent visible Bismillah calligraphy */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-x-0 top-0 h-36 bg-gradient-to-b from-[#160206]/86 via-[#160206]/48 to-transparent transition-opacity duration-500 sm:h-40 ${
            cardOpening ? 'lg:opacity-30' : 'opacity-100'
          }`}
        />
        <div
          data-testid="opening-bismillah"
          className={`pointer-events-none absolute z-10 flex flex-col items-center px-4 text-center transition-all duration-700 ${
            cardOpening
              ? 'inset-x-0 top-4 lg:inset-x-auto lg:left-2 lg:top-1/2 lg:w-[136px] lg:-translate-y-1/2 lg:px-1 xl:left-3 xl:w-[168px]'
              : 'inset-x-0 top-4 sm:top-6'
          }`}
        >
          <p
            dir="rtl"
            lang="ar"
            className={`pb-1 font-bold text-[#f7e2a8] transition-all duration-700 ${
              cardOpening
                ? 'text-[clamp(1.45rem,5.4vw,2.25rem)] leading-[1.78] lg:text-[1.18rem] lg:leading-[1.85] xl:text-[1.32rem]'
                : 'text-[clamp(1.45rem,5.4vw,2.25rem)] leading-[1.78]'
            }`}
            style={{
              fontFamily: 'var(--font-arabic)',
              textShadow: '0 2px 14px rgba(14, 1, 4, 0.95), 0 0 24px rgba(216, 179, 107, 0.25)',
            }}
          >
            {WEDDING_DETAILS.bismillahArabic}
          </p>
          <p
            className={`mt-1.5 font-medium text-[#f2dba2]/92 transition-all duration-700 ${
              cardOpening
                ? 'text-[10px] tracking-[0.22em] sm:text-[11px] lg:max-w-[126px] lg:text-[8.5px] lg:leading-relaxed lg:tracking-[0.18em] xl:max-w-[158px] xl:text-[9px]'
                : 'text-[10px] tracking-[0.22em] sm:text-[11px]'
            }`}
            style={{
              fontFamily: 'var(--font-engraved)',
              textShadow: '0 2px 10px rgba(14, 1, 4, 0.95)',
            }}
          >
            {WEDDING_DETAILS.bismillahTransliteration}
          </p>
        </div>

        {/* Quiet bottom scrim */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#160206]/88 via-[#160206]/38 to-transparent transition-all duration-500 ${
            nearEnd ? 'h-24 lg:h-36 lg:opacity-30' : cardOpening ? 'h-32 lg:h-36 lg:opacity-30' : 'h-36 opacity-100'
          }`}
        />

        {/* Insha Allah gracefully revealed near the end of the opening animation — tucked low below the card venue */}
        <div
          data-testid="opening-insha-allah"
          aria-hidden={!nearEnd}
          className={`pointer-events-none absolute z-10 flex flex-col items-center px-4 text-center transition-all duration-700 inset-x-0 bottom-[max(0.5rem,env(safe-area-inset-bottom))] lg:inset-x-auto lg:right-2 lg:bottom-auto lg:top-1/2 lg:w-[136px] lg:-translate-y-1/2 lg:px-1 xl:right-3 xl:w-[168px] ${
            nearEnd ? 'translate-y-0 opacity-100 lg:-translate-y-1/2' : 'translate-y-3 opacity-0 lg:-translate-y-[42%]'
          }`}
        >
          <p
            dir="rtl"
            lang="ar"
            className="text-[clamp(1.3rem,4.4vw,1.9rem)] font-bold leading-[1.32] text-[#f7e2a8] lg:text-[1.45rem] lg:leading-[1.58] xl:text-[1.68rem]"
            style={{
              fontFamily: 'var(--font-arabic)',
              textShadow: '0 2px 14px rgba(14, 1, 4, 0.95)',
            }}
          >
            {WEDDING_DETAILS.inshaAllahArabic}
          </p>
          <p
            className="mt-0.5 text-[9.5px] font-medium tracking-[0.22em] text-[#f2dba2]/92 sm:text-[10.5px] lg:mt-1.5 lg:text-[9px] lg:tracking-[0.2em] xl:text-[10px]"
            style={{
              fontFamily: 'var(--font-engraved)',
              textShadow: '0 2px 10px rgba(14, 1, 4, 0.95)',
            }}
          >
            {WEDDING_DETAILS.inshaAllahTransliteration}
          </p>
        </div>

        {/* Delicate opening cue — tapping starts the nasheed (iOS Safari safe) & fades out on scroll */}
        <div
          aria-hidden={scrollStarted}
          className={`absolute inset-x-0 bottom-6 z-20 flex flex-col items-center transition-opacity duration-500 ${
            scrollStarted ? 'pointer-events-none opacity-0' : 'opacity-100'
          }`}
        >
          <button
            type="button"
            data-testid="opening-open-button"
            onClick={(e) => {
              e.stopPropagation();
              onFirstInteract?.();
              window.scrollBy({ top: Math.round(window.innerHeight * 0.42), behavior: 'smooth' });
            }}
            aria-label="Tap to open wedding invitation and play nasheed"
            className="flex min-h-[44px] touch-manipulation flex-col items-center justify-center gap-1.5 px-4 py-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f0d38c]"
          >
            <span
              className="text-[11px] font-medium tracking-[0.24em] uppercase text-[#f8e7bc] sm:tracking-[0.28em]"
              style={{
                fontFamily: 'var(--font-engraved)',
                textShadow: '0 2px 12px rgba(10, 0, 3, 0.96), 0 0 22px rgba(10, 0, 3, 0.85)',
              }}
            >
              Tap to open
            </span>
            <ChevronDown
              className="h-4 w-4 animate-scroll-cue text-[#f0d38c] drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)]"
              aria-hidden="true"
            />
          </button>
        </div>
      </div>
    </section>
  );
}
