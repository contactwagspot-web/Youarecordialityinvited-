export function clamp(value: number, min = 0, max = 1): number {
  if (Number.isNaN(value)) return min;
  return Math.min(max, Math.max(min, value));
}

export function lerp(start: number, end: number, t: number): number {
  return start + (end - start) * t;
}

export function normalizeRange(value: number, start: number, end: number): number {
  if (end <= start) return value >= end ? 1 : 0;
  return clamp((value - start) / (end - start), 0, 1);
}

export function easeOutCubic(t: number): number {
  const c = clamp(t);
  return 1 - Math.pow(1 - c, 3);
}

export function easeInOutCubic(t: number): number {
  const c = clamp(t);
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
}

export function easeOutQuart(t: number): number {
  const c = clamp(t);
  return 1 - Math.pow(1 - c, 4);
}

/**
 * Computes scroll progress [0..1] for a sticky container relative to viewport height.
 * Progress is 0 when the container top hits the viewport top,
 * and 1 when the container bottom hits the viewport bottom.
 */
export function computeStickyProgress(
  rectTop: number,
  rectHeight: number,
  viewportHeight: number
): number {
  const scrollableDistance = rectHeight - viewportHeight;
  if (scrollableDistance <= 0) return 0;
  return clamp(-rectTop / scrollableDistance, 0, 1);
}

/**
 * Maps normalized progress [0..1] to an integer frame index [0..totalFrames-1].
 */
export function computeFrameIndex(progress: number, totalFrames: number): number {
  if (totalFrames <= 1) return 0;
  const clamped = clamp(progress, 0, 1);
  return Math.round(clamped * (totalFrames - 1));
}

/**
 * Generates a progressive loading order so frame 0, last frame, and evenly spaced
 * keyframes load first, enabling immediate smooth scrubbing before all frames finish.
 */
export function buildLoadPriorityOrder(totalFrames: number): number[] {
  if (totalFrames <= 0) return [];
  const added = new Set<number>();
  const order: number[] = [];

  const push = (idx: number) => {
    if (idx >= 0 && idx < totalFrames && !added.has(idx)) {
      added.add(idx);
      order.push(idx);
    }
  };

  push(0);
  push(totalFrames - 1);

  for (const step of [16, 8, 4, 2, 1]) {
    for (let i = 0; i < totalFrames; i += step) {
      push(i);
    }
  }

  return order;
}

/**
 * Finds the nearest loaded frame index to avoid blank flashes while frames stream in.
 */
export function findNearestLoadedFrame(
  targetIndex: number,
  loadedFlags: readonly boolean[]
): number {
  if (loadedFlags.length === 0) return -1;
  const clampedTarget = Math.min(
    loadedFlags.length - 1,
    Math.max(0, Math.round(targetIndex))
  );
  if (loadedFlags[clampedTarget]) return clampedTarget;

  for (let offset = 1; offset < loadedFlags.length; offset++) {
    const prev = clampedTarget - offset;
    const next = clampedTarget + offset;
    if (prev >= 0 && loadedFlags[prev]) return prev;
    if (next < loadedFlags.length && loadedFlags[next]) return next;
  }

  return -1;
}

export interface CardChoreography {
  /** Vertical offset in vh units (-62vh above screen -> 0vh centered) */
  descentVh: number;
  /** Subtle perspective scale during entrance and unfold */
  cardScale: number;
  /** Subtle X tilt in degrees so the card catches warm golden light */
  tiltXDeg: number;
  /** Left gatefold door Y rotation (0deg closed -> -162deg open) */
  leftDoorDeg: number;
  /** Right gatefold door Y rotation (0deg closed -> +162deg open) */
  rightDoorDeg: number;
  /** Ribbon and jeweled clasp visibility (1 closed -> 0 released) */
  ribbonOpacity: number;
  /** Horizontal separation of ribbon ends in percent */
  ribbonPartPct: number;
  /** Interior HTML invitation text reveal opacity */
  contentOpacity: number;
  /** Interior text vertical settle in pixels */
  contentOffsetPx: number;
  /** Warm golden glow intensity behind the opened invitation */
  innerGlow: number;
  /** Dynamic shadow opacity underneath the floating 3D card */
  shadowOpacity: number;
  /** Overall card opacity as it descends from above */
  cardOpacity: number;
}

/**
 * Maps scroll progress [0..1] inside the 3D invitation card stage into smooth,
 * fully reversible 3D physical choreography:
 *   0.00 - 0.28 : Card descends smoothly from above into the center with gentle 3D tilt
 *   0.22 - 0.42 : Champagne ribbon bow softly releases and parts open
 *   0.34 - 0.78 : Velvet gatefold doors physically unfold outward in 3D
 *   0.52 - 0.84 : Crisp ivory interior invitation text settles into full clarity
 *   0.84 - 1.00 : Card rests serenely open for comfortable reading
 */
export function computeCardChoreography(progress: number): CardChoreography {
  const p = clamp(progress, 0, 1);

  const descentT = easeOutCubic(normalizeRange(p, 0, 0.30));
  const settleT = easeInOutCubic(normalizeRange(p, 0.30, 0.78));
  const ribbonT = easeInOutCubic(normalizeRange(p, 0.22, 0.42));
  const unfoldT = easeInOutCubic(normalizeRange(p, 0.34, 0.76));
  const contentT = easeOutQuart(normalizeRange(p, 0.48, 0.80));
  const cardFadeT = easeOutCubic(normalizeRange(p, 0, 0.14));

  return {
    descentVh: lerp(-60, 0, descentT),
    cardScale: lerp(0.84, 0.96, descentT) + lerp(0, 0.04, settleT),
    tiltXDeg: lerp(22, 7, descentT) - lerp(0, 7, unfoldT),
    leftDoorDeg: lerp(0, -162, unfoldT),
    rightDoorDeg: lerp(0, 162, unfoldT),
    ribbonOpacity: 1 - ribbonT,
    ribbonPartPct: lerp(0, 48, ribbonT),
    contentOpacity: contentT,
    contentOffsetPx: lerp(18, 0, contentT),
    innerGlow: lerp(0.18, 0.88, unfoldT),
    shadowOpacity: lerp(0.28, 0.78, descentT),
    cardOpacity: lerp(0.35, 1, cardFadeT),
  };
}

/**
 * Computes rose petal density multiplier [0..1] across the page's normalized scroll depth.
 * Subtle during the opening, blooming gracefully through the transition into the 3D card,
 * and remaining delicate and uncrowded through the venue section.
 */
export function computePetalIntensity(globalProgress: number, openingProgress: number): number {
  const g = clamp(globalProgress, 0, 1);
  const o = clamp(openingProgress, 0, 1);
  // Barely hinted while closed, swells smoothly as opening completes
  const openingRamp = easeInOutCubic(normalizeRange(o, 0.65, 1.0));
  const tailFade = 1 - 0.32 * normalizeRange(g, 0.78, 1.0);
  return clamp((0.12 + 0.88 * openingRamp) * tailFade, 0.12, 1);
}

export interface PaperFoldState {
  /** Normalized unfold progress from 0 (folded) to 1 (flat open) */
  progress: number;
  /** Upper flap X rotation in degrees (-172 folded -> 0 flat open) */
  topFlapDeg: number;
  /** Lower flap X rotation in degrees (162 folded -> 0 flat open) */
  bottomFlapDeg: number;
  /** Subtle crease shadow opacity that fades away when flat open */
  creaseShadow: number;
  /** Inner typography reveal opacity */
  textOpacity: number;
  /** Whole card subtle lift settle in pixels */
  liftPx: number;
}

/**
 * Computes the automatic unfold state of a simple tri-fold paper invitation
 * based on its viewport position. Starts folded when approaching the lower edge
 * and flattens completely open well before leaving center view — never stuck
 * half-closed on short mobile screens.
 */
export function computePaperFoldState(
  rectTop: number,
  rectHeight: number,
  viewportHeight: number
): PaperFoldState {
  const safeVH = Math.max(1, viewportHeight);
  const centerY = rectTop + Math.min(rectHeight, safeVH) * 0.45;
  // Unfold starts when card enters bottom 92% of screen, finishes flat at 46%
  const raw = normalizeRange(safeVH * 0.96 - centerY, 0, safeVH * 0.5);
  const eased = easeInOutCubic(raw);

  return {
    progress: eased,
    topFlapDeg: lerp(-165, 0, eased),
    bottomFlapDeg: lerp(150, 0, eased),
    creaseShadow: lerp(0.22, 0.03, eased),
    textOpacity: easeOutCubic(normalizeRange(eased, 0.32, 0.88)),
    liftPx: lerp(18, 0, eased),
  };
}

export interface ScrollChoreography {
  /** Normalized raw progress [0..1] */
  progress: number;
  /** Vertical entrance offset in vh units (14vh -> 0vh centered) */
  settleVh: number;
  /** Subtle dimensional scale during entrance */
  scrollScale: number;
  /** Center bow untie factor [0 = tied tight, 1 = loops relaxed/untied] */
  bowUntie: number;
  /** Ribbon horizontal slide-away offset in percent [0 -> 128] */
  ribbonSlidePct: number;
  /** Ribbon opacity [1 = wrapped, 0 = slid off] */
  ribbonOpacity: number;
  /** Ribbon subtle scale lift while loosening [1.0 -> 1.08] */
  ribbonLiftScale: number;
  /** Unroll factor [0 = tightly rolled at center, 1 = fully unrolled open] */
  unroll: number;
  /** Top & bottom parchment clip inset percentage [48.5 = closed -> 0 = fully open] */
  clipInsetPct: number;
  /** Continuous roller revolution angle in degrees (top spins backward, bottom forward) */
  rollDeg: number;
  /** Seam stripe translation offset in px simulating physical cylinder rolling */
  rollTextureShiftPx: number;
  /** Contact shadow darkness underneath rollers [0.38 tight -> 0.13 flat open] */
  lipShadowOpacity: number;
  /** Dynamic scroll elevation drop shadow */
  scrollShadowOpacity: number;
  /** Inner parchment reveal opacity so clip-path physically unveils text */
  innerSurfaceOpacity: number;
}

/**
 * Physically grounded scroll-controlled choreography for a dual-roller rolled
 * wedding invitation scroll:
 *   0.00 - 0.16 : Rolled parchment scroll glides into center presentation position
 *   0.14 - 0.30 : Satin ribbon bow loosens and unties
 *   0.22 - 0.42 : Wrapped ribbon band slides gracefully away off the scroll
 *   0.38 - 0.88 : Both cylindrical rollers spin & travel apart symmetrically,
 *                 physically unrolling the ivory parchment to reveal real HTML text
 *   0.88 - 1.00 : Scroll rests serenely open with turned gold finials top & bottom
 */
export function computeScrollChoreography(progress: number): ScrollChoreography {
  const p = clamp(progress, 0, 1);

  const settleT = easeOutCubic(normalizeRange(p, 0, 0.16));
  const bowUntieT = easeInOutCubic(normalizeRange(p, 0.14, 0.30));
  const ribbonSlideT = easeInOutCubic(normalizeRange(p, 0.22, 0.42));
  const ribbonFadeT = easeOutCubic(normalizeRange(p, 0.30, 0.43));
  const unrollT = easeInOutCubic(normalizeRange(p, 0.38, 0.88));
  const innerSurfaceT = easeOutCubic(normalizeRange(p, 0.36, 0.48));

  return {
    progress: p,
    settleVh: lerp(14, 0, settleT),
    scrollScale: lerp(0.9, 1.0, settleT),
    bowUntie: bowUntieT,
    ribbonSlidePct: lerp(0, 128, ribbonSlideT),
    ribbonOpacity: 1 - ribbonFadeT,
    ribbonLiftScale: lerp(1.0, 1.08, bowUntieT),
    unroll: unrollT,
    clipInsetPct: lerp(46.8, 0, unrollT),
    rollDeg: lerp(0, 720, unrollT),
    rollTextureShiftPx: lerp(0, 180, unrollT),
    lipShadowOpacity: lerp(0.38, 0.13, unrollT),
    scrollShadowOpacity: lerp(0.16, 0.26, settleT) - lerp(0, 0.08, unrollT),
    innerSurfaceOpacity: innerSurfaceT,
  };
}

