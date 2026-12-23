import { useEffect, useRef } from 'react';

interface RosePetalsCanvasProps {
  /** Intensity multiplier from 0.12 (subtle hint) to 1.0 (graceful bloom) */
  intensityRef: { current: number };
}

interface Petal {
  x: number;
  y: number;
  size: number;
  speedY: number;
  speedX: number;
  swayAmp: number;
  swayFreq: number;
  swayPhase: number;
  rotation: number;
  rotSpeed: number;
  tilt: number;
  tiltSpeed: number;
  hueType: 0 | 1 | 2; // 0 deep crimson, 1 wine rose, 2 muted blush
  opacity: number;
}

const PETAL_PALETTES = [
  { fill: '#8e1326', edge: '#4a0611', highlight: '#b8243c' },
  { fill: '#a91e34', edge: '#5d0917', highlight: '#d3465d' },
  { fill: '#d99a9e', edge: '#96565c', highlight: '#f2c8ca' },
] as const;

function createPetal(width: number, height: number, startAnywhere = false): Petal {
  const depth = Math.random(); // 0 far/small -> 1 near/larger
  const roll = Math.random();
  const hueType: 0 | 1 | 2 = roll < 0.45 ? 0 : roll < 0.8 ? 1 : 2;
  return {
    x: Math.random() * width,
    y: startAnywhere ? Math.random() * height : -30 - Math.random() * 140,
    size: 7 + depth * 11,
    speedY: 0.45 + depth * 0.72,
    speedX: (Math.random() - 0.5) * 0.28,
    swayAmp: 18 + Math.random() * 34,
    swayFreq: 0.008 + Math.random() * 0.011,
    swayPhase: Math.random() * Math.PI * 2,
    rotation: Math.random() * Math.PI * 2,
    rotSpeed: (Math.random() - 0.5) * 0.018,
    tilt: Math.random() * Math.PI * 2,
    tiltSpeed: 0.014 + Math.random() * 0.02,
    hueType,
    opacity: 0.36 + depth * 0.46,
  };
}

/**
 * Subtle, romantic velvet rose petals drifting gracefully across the viewport.
 * Intentionally restrained count so the invitation card always remains clear and regal.
 */
export function RosePetalsCanvas({ intensityRef }: RosePetalsCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = 1;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize, { passive: true });

    const maxPetals = width < 640 ? 10 : 16;
    const petals: Petal[] = Array.from({ length: maxPetals }, () =>
      createPetal(width, height, true)
    );

    let rafId = 0;
    let tickCount = 0;

    const drawPetal = (p: Petal, globalAlpha: number) => {
      const palette = PETAL_PALETTES[p.hueType];
      const swayX = Math.sin(tickCount * p.swayFreq + p.swayPhase) * p.swayAmp;
      const scaleY = 0.38 + Math.abs(Math.cos(p.tilt)) * 0.62;

      ctx.save();
      ctx.translate(p.x + swayX, p.y);
      ctx.rotate(p.rotation);
      ctx.scale(1, scaleY);
      ctx.globalAlpha = p.opacity * globalAlpha;

      // Realistic curved rose petal silhouette
      const s = p.size;
      const grad = ctx.createRadialGradient(-s * 0.18, -s * 0.22, s * 0.08, 0, 0, s * 1.15);
      grad.addColorStop(0, palette.highlight);
      grad.addColorStop(0.55, palette.fill);
      grad.addColorStop(1, palette.edge);

      ctx.beginPath();
      ctx.moveTo(0, s * 0.92);
      ctx.bezierCurveTo(-s * 1.05, s * 0.35, -s * 1.12, -s * 0.72, -s * 0.28, -s * 0.88);
      ctx.quadraticCurveTo(0, -s * 0.56, s * 0.28, -s * 0.88);
      ctx.bezierCurveTo(s * 1.12, -s * 0.72, s * 1.05, s * 0.35, 0, s * 0.92);
      ctx.closePath();

      ctx.fillStyle = grad;
      ctx.fill();

      // Delicate midrib shadow vein for tactile depth
      ctx.beginPath();
      ctx.moveTo(0, s * 0.76);
      ctx.quadraticCurveTo(s * 0.05, 0, 0, -s * 0.5);
      ctx.strokeStyle = 'rgba(255, 224, 215, 0.16)';
      ctx.lineWidth = 0.6;
      ctx.stroke();

      ctx.restore();
    };

    const loop = () => {
      tickCount++;
      ctx.clearRect(0, 0, width, height);

      const intensity = Math.max(0, Math.min(1, intensityRef.current));
      const visibleCount = Math.max(2, Math.round(petals.length * intensity));

      for (let i = 0; i < petals.length; i++) {
        const p = petals[i];
        p.y += p.speedY;
        p.x += p.speedX;
        p.rotation += p.rotSpeed;
        p.tilt += p.tiltSpeed;

        if (p.y > height + 40) {
          petals[i] = createPetal(width, height, false);
          continue;
        }
        if (p.x < -50) p.x = width + 40;
        if (p.x > width + 50) p.x = -40;

        if (i < visibleCount) {
          drawPetal(p, 0.45 + 0.55 * intensity);
        }
      }

      rafId = window.requestAnimationFrame(loop);
    };

    rafId = window.requestAnimationFrame(loop);

    return () => {
      window.removeEventListener('resize', resize);
      window.cancelAnimationFrame(rafId);
    };
  }, [intensityRef]);

  return (
    <canvas
      ref={canvasRef}
      data-testid="rose-petals-canvas"
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[15] opacity-70"
    />
  );
}
