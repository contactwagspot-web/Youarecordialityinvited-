import { useEffect, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { OPENING_SEQUENCE } from '../data/weddingDetails';
import {
  buildLoadPriorityOrder,
  computeFrameIndex,
  computeStickyProgress,
  findNearestLoadedFrame,
} from '../utils/scrollMath';

interface OpeningWebpSequenceProps {
  onProgressChange?: (progress: number) => void;
}

/**
 * Full-screen scroll-controlled scrubber playing the exact frames extracted from
 * the user's uploaded WebP (`First_client_2275d4c9.webp`).
 *
 * Uses progressive keyframe loading so frame 0 renders instantaneously and
 * scrolling forward or backward scrubs smoothly on desktop and iPhone Safari
 * without codec seek stutter or blank flashes.
 */
export function OpeningWebpSequence({ onProgressChange }: OpeningWebpSequenceProps) {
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

        {/* Quiet bottom scrim for scroll cue */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[#160206]/75 via-[#160206]/30 to-transparent"
        />

        {/* Delicate scroll cue — fades out immediately as user scrolls */}
        <div
          aria-hidden={scrollStarted}
          className={`pointer-events-none absolute inset-x-0 bottom-6 flex flex-col items-center gap-1.5 transition-opacity duration-500 ${
            scrollStarted ? 'opacity-0' : 'opacity-100'
          }`}
        >
          <span
            className="text-[11px] font-medium tracking-[0.28em] uppercase text-[#f8e7bc]"
            style={{
              fontFamily: 'var(--font-engraved)',
              textShadow: '0 2px 12px rgba(10, 0, 3, 0.96), 0 0 22px rgba(10, 0, 3, 0.85)',
            }}
          >
            Scroll to open
          </span>
          <ChevronDown
            className="h-4 w-4 animate-scroll-cue text-[#f0d38c] drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)]"
            aria-hidden="true"
          />
        </div>
      </div>
    </section>
  );
}
