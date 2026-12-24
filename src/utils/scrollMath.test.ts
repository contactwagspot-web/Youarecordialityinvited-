import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildLoadPriorityOrder,
  clamp,
  computeCardChoreography,
  computeFrameIndex,
  computePaperFoldState,
  computePetalIntensity,
  computeScrollChoreography,
  computeStickyProgress,
  findNearestLoadedFrame,
} from './scrollMath';

test('clamp handles bounds and NaN safely', () => {
  assert.equal(clamp(-0.5), 0);
  assert.equal(clamp(0.42), 0.42);
  assert.equal(clamp(1.8), 1);
  assert.equal(clamp(Number.NaN), 0);
});

test('computeStickyProgress maps container position accurately', () => {
  assert.equal(computeStickyProgress(100, 3000, 1000), 0);
  assert.equal(computeStickyProgress(0, 3000, 1000), 0);
  assert.equal(computeStickyProgress(-1000, 3000, 1000), 0.5);
  assert.equal(computeStickyProgress(-2000, 3000, 1000), 1);
  assert.equal(computeStickyProgress(-2500, 3000, 1000), 1);
  assert.equal(computeStickyProgress(0, 800, 1000), 0);
});

test('computeFrameIndex maps forward and reverse scroll cleanly', () => {
  assert.equal(computeFrameIndex(0, 96), 0);
  assert.equal(computeFrameIndex(1, 96), 95);
  assert.equal(computeFrameIndex(0.5, 96), 48);
  assert.equal(computeFrameIndex(-0.2, 96), 0);
  assert.equal(computeFrameIndex(1.5, 96), 95);
});

test('buildLoadPriorityOrder puts first, last, and keyframes before fill frames', () => {
  const order = buildLoadPriorityOrder(96);
  assert.equal(order.length, 96);
  assert.equal(order[0], 0);
  assert.equal(order[1], 95);
  assert.equal(new Set(order).size, 96);
  assert.equal(order.slice(0, 8).includes(16), true);
  assert.equal(order.slice(0, 8).includes(48), true);
});

test('findNearestLoadedFrame returns closest available frame without blanking', () => {
  const flags = [true, false, false, false, true, false, false, false, true];
  assert.equal(findNearestLoadedFrame(0, flags), 0);
  assert.equal(findNearestLoadedFrame(1, flags), 0);
  assert.equal(findNearestLoadedFrame(3, flags), 4);
  assert.equal(findNearestLoadedFrame(6, flags), 4);
  assert.equal(findNearestLoadedFrame(7, flags), 8);
  assert.equal(findNearestLoadedFrame(3, [false, false]), -1);
});

test('computeCardChoreography descends, releases ribbon, unfolds 3D doors, and reverses cleanly', () => {
  const start = computeCardChoreography(0);
  const midClosed = computeCardChoreography(0.22);
  const unfolding = computeCardChoreography(0.55);
  const open = computeCardChoreography(0.95);

  // Start state: card high above screen, doors shut, ribbon visible, inner text hidden
  assert.equal(start.descentVh, -60);
  assert.equal(start.leftDoorDeg, 0);
  assert.equal(start.rightDoorDeg, 0);
  assert.equal(start.ribbonOpacity, 1);
  assert.equal(start.contentOpacity, 0);

  // Settled before unfold: close to center
  assert.ok(midClosed.descentVh > start.descentVh);
  assert.equal(midClosed.leftDoorDeg, 0);

  // Mid unfold: doors visibly parting symmetrically, ribbon fading
  assert.ok(unfolding.leftDoorDeg < -40);
  assert.ok(unfolding.rightDoorDeg > 40);
  assert.equal(Math.abs(unfolding.leftDoorDeg), Math.abs(unfolding.rightDoorDeg));
  assert.equal(unfolding.ribbonOpacity, 0);

  // Open state: centered, wide open doors, readable text at full opacity
  assert.equal(open.descentVh, 0);
  assert.equal(open.leftDoorDeg, -162);
  assert.equal(open.rightDoorDeg, 162);
  assert.equal(open.contentOpacity, 1);
  assert.equal(open.contentOffsetPx, 0);

  // Determinism check for reverse scroll
  assert.deepEqual(computeCardChoreography(0.55), unfolding);
});

test('computePetalIntensity stays subtle at start and blooms after opening animation', () => {
  const closed = computePetalIntensity(0.05, 0.2);
  const transition = computePetalIntensity(0.4, 0.98);
  const venue = computePetalIntensity(0.95, 1.0);
  assert.ok(closed < 0.2);
  assert.ok(transition > 0.9);
  assert.ok(venue > 0.6 && venue < transition);
});

test('computePaperFoldState starts folded below view and unfolds flat by center screen', () => {
  const folded = computePaperFoldState(900, 500, 844);
  const mid = computePaperFoldState(420, 500, 844);
  const flat = computePaperFoldState(120, 500, 844);

  assert.equal(folded.progress, 0);
  assert.equal(folded.topFlapDeg, -165);
  assert.equal(folded.bottomFlapDeg, 150);
  assert.equal(folded.textOpacity, 0);

  assert.ok(mid.progress > 0.2 && mid.progress < 0.9);
  assert.ok(mid.topFlapDeg > -165 && mid.topFlapDeg < 0);

  assert.equal(flat.progress, 1);
  assert.equal(flat.topFlapDeg, 0);
  assert.equal(flat.bottomFlapDeg, 0);
  assert.equal(flat.textOpacity, 1);
  assert.equal(flat.liftPx, 0);
});

test('computeScrollChoreography settles, unties ribbon, slides ribbon away, rotates rollers, and unrolls symmetrically', () => {
  const initial = computeScrollChoreography(0);
  const settled = computeScrollChoreography(0.16);
  const untying = computeScrollChoreography(0.26);
  const ribbonGone = computeScrollChoreography(0.44);
  const midUnroll = computeScrollChoreography(0.63);
  const open = computeScrollChoreography(0.95);

  // Starts rolled and tied with ribbon centered
  assert.equal(initial.settleVh, 14);
  assert.equal(initial.bowUntie, 0);
  assert.equal(initial.ribbonSlidePct, 0);
  assert.equal(initial.ribbonOpacity, 1);
  assert.equal(initial.unroll, 0);
  assert.equal(initial.rollDeg, 0);
  assert.equal(initial.clipInsetPct, 46.8);

  // Settled in center before ribbon releases
  assert.equal(settled.settleVh, 0);
  assert.equal(settled.scrollScale, 1);
  assert.equal(settled.unroll, 0);

  // Ribbon untying and starting to slide off while scroll stays closed
  assert.ok(untying.bowUntie > 0.5);
  assert.ok(untying.ribbonSlidePct > 0);
  assert.equal(untying.unroll, 0);

  // Ribbon completely cleared before major unrolling
  assert.equal(ribbonGone.ribbonOpacity, 0);
  assert.ok(ribbonGone.unroll > 0);

  // Mid-unroll: rollers spinning and expanding parchment smoothly
  assert.ok(midUnroll.unroll > 0.35 && midUnroll.unroll < 0.7);
  assert.ok(midUnroll.rollDeg > 200 && midUnroll.rollDeg < 520);
  assert.ok(midUnroll.clipInsetPct > 10 && midUnroll.clipInsetPct < 35);
  assert.equal(midUnroll.innerSurfaceOpacity, 1);

  // Fully open: zero clip inset, 2 full rotations, ribbon gone
  assert.equal(open.unroll, 1);
  assert.equal(open.clipInsetPct, 0);
  assert.equal(open.rollDeg, 720);
  assert.equal(open.ribbonOpacity, 0);

  // Reverse determinism
  assert.deepEqual(computeScrollChoreography(0.63), midUnroll);
});
