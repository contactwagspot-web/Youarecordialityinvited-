import { useEffect, useRef } from 'react';

interface SmokeParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  life: number;
  maxLife: number;
  wobblePhase: number;
  wobbleAmp: number;
  alpha: number;
}

/**
 * Pierced brass traditional oud incense burner (mabkhara) with a dedicated
 * HTML5 canvas emitting wispy, curling translucent smoke directly from the
 * top finial opening — never random floating fog.
 */
export function OudIncenseBurner({ className = '' }: { className?: string }) {
  const smokeCanvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = smokeCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = 200;
    const height = 280;
    canvas.width = width;
    canvas.height = height;
    ctx.setTransform(1, 0, 0, 1, 0, 0);

    // Exact origin: directly at the pierced dome opening / finial nozzle
    const nozzleX = 100;
    const nozzleY = 258;

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const spawn = (ageRatio = 0): SmokeParticle => {
      const maxLife = 150 + Math.random() * 85;
      const life = ageRatio * maxLife;
      return {
        x: nozzleX + (Math.random() - 0.5) * 4,
        y: nozzleY - ageRatio * 205,
        vx: (Math.random() - 0.42) * 0.22,
        vy: -(0.78 + Math.random() * 0.52),
        radius: 6 + ageRatio * 28,
        life,
        maxLife,
        wobblePhase: Math.random() * Math.PI * 2,
        wobbleAmp: 0.42 + Math.random() * 0.65,
        alpha: 0.26 + Math.random() * 0.14,
      };
    };

    // Pre-populate along the plume so smoke is immediately visible on first frame
    const particles: SmokeParticle[] = Array.from({ length: 30 }, (_, i) =>
      spawn(i / 30)
    );

    const drawPlume = (t: number) => {
      ctx.clearRect(0, 0, width, height);

      for (const p of particles) {
        const progress = p.life / p.maxLife;
        const fadeIn = Math.min(1, progress * 6.5);
        const fadeOut = Math.pow(Math.max(0, 1 - progress), 1.45);
        const a = p.alpha * fadeIn * fadeOut;
        if (a <= 0.005) continue;

        const r = p.radius;
        const grad = ctx.createRadialGradient(p.x, p.y, r * 0.08, p.x, p.y, r);
        grad.addColorStop(0, `rgba(250, 238, 220, ${a})`);
        grad.addColorStop(0.45, `rgba(232, 212, 188, ${a * 0.55})`);
        grad.addColorStop(1, 'rgba(218, 194, 166, 0)');

        ctx.beginPath();
        ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
        ctx.fillStyle = grad;
        ctx.fill();
      }

      // Layered translucent core wisps anchored directly to the finial for unmistakable origin
      ctx.save();
      const wave1 = Math.sin(t * 0.03) * 9;
      const wave2 = Math.cos(t * 0.022) * 18;
      const coreGrad = ctx.createLinearGradient(nozzleX, nozzleY, nozzleX, nozzleY - 165);
      coreGrad.addColorStop(0, 'rgba(255, 246, 230, 0.36)');
      coreGrad.addColorStop(0.4, 'rgba(242, 226, 206, 0.16)');
      coreGrad.addColorStop(1, 'rgba(235, 216, 192, 0)');
      ctx.strokeStyle = coreGrad;
      ctx.lineCap = 'round';

      const wispWidths = [16, 9, 4];
      const wispAlphas = [0.22, 0.34, 0.52];
      for (let i = 0; i < wispWidths.length; i++) {
        ctx.globalAlpha = wispAlphas[i];
        ctx.lineWidth = wispWidths[i];
        ctx.beginPath();
        ctx.moveTo(nozzleX, nozzleY + 4);
        ctx.bezierCurveTo(
          nozzleX + wave1 * 0.5,
          nozzleY - 44,
          nozzleX - wave1,
          nozzleY - 98,
          nozzleX + wave2,
          nozzleY - 162
        );
        ctx.stroke();
      }
      ctx.restore();
    };

    drawPlume(12);
    if (reduceMotion) return;

    let rafId = 0;
    let tick = 12;
    let visible = true;

    const io = new IntersectionObserver(
      (entries) => {
        visible = entries.some((entry) => entry.isIntersecting);
      },
      { threshold: 0.01 }
    );
    io.observe(canvas);

    const animate = () => {
      if (visible) {
        tick++;
        for (let i = 0; i < particles.length; i++) {
          const p = particles[i];
          p.life += 1;
          const progress = p.life / p.maxLife;
          p.x += p.vx + Math.sin(tick * 0.026 + p.wobblePhase + progress * 4.2) * p.wobbleAmp * 0.72;
          p.y += p.vy;
          p.radius += 0.22 + progress * 0.14;

          if (p.life >= p.maxLife) {
            particles[i] = spawn(0);
          }
        }
        drawPlume(tick);
      }
      rafId = window.requestAnimationFrame(animate);
    };

    rafId = window.requestAnimationFrame(animate);
    return () => {
      io.disconnect();
      window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <div
      className={`pointer-events-none relative flex flex-col items-center select-none ${className}`}
      aria-hidden="true"
    >
      {/* Rising smoke plume anchored squarely over the pierced brass finial */}
      <canvas
        ref={smokeCanvasRef}
        data-testid="oud-smoke-canvas"
        className="pointer-events-none absolute -top-[218px] left-1/2 h-[280px] w-[200px] -translate-x-1/2"
      />

      {/* Ornate brass mabkhara (oud incense burner) SVG */}
      <svg
        viewBox="0 0 180 210"
        className="relative z-10 h-32 w-28 sm:h-40 sm:w-36 lg:h-44 lg:w-40"
        fill="none"
      >
        <defs>
          <linearGradient id="brassGold" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#6c4916" />
            <stop offset="22%" stopColor="#d9b25e" />
            <stop offset="48%" stopColor="#f8e3a8" />
            <stop offset="76%" stopColor="#b58330" />
            <stop offset="100%" stopColor="#5a3b10" />
          </linearGradient>
          <linearGradient id="brassRim" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#fae8b8" />
            <stop offset="55%" stopColor="#c79540" />
            <stop offset="100%" stopColor="#724d18" />
          </linearGradient>
          <radialGradient id="emberGlow" cx="50%" cy="60%" r="48%">
            <stop offset="0%" stopColor="#ffbc59" stopOpacity="0.95" />
            <stop offset="55%" stopColor="#d85c1b" stopOpacity="0.6" />
            <stop offset="100%" stopColor="#450a04" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Warm interior glowing ember behind the dome lattice */}
        <ellipse cx="90" cy="82" rx="34" ry="22" fill="url(#emberGlow)" className="animate-candle-flicker" />

        {/* Finial tip (smoke origin) */}
        <circle cx="90" cy="24" r="6" fill="url(#brassGold)" />
        <path d="M84 34 Q90 26 96 34 L98 44 H82 Z" fill="url(#brassGold)" />
        <ellipse cx="90" cy="44" rx="14" ry="4" fill="url(#brassRim)" />

        {/* Pierced lattice dome */}
        <path
          d="M42 96 C44 62, 64 46, 90 46 C116 46, 136 62, 138 96 Z"
          fill="url(#brassGold)"
        />
        {/* Filigree pierced cutouts revealing warm ember */}
        <g fill="#420e09" opacity="0.72">
          <ellipse cx="90" cy="64" rx="4.5" ry="7" />
          <ellipse cx="73" cy="68" rx="4" ry="6.5" transform="rotate(-18 73 68)" />
          <ellipse cx="107" cy="68" rx="4" ry="6.5" transform="rotate(18 107 68)" />
          <ellipse cx="60" cy="82" rx="4.5" ry="7" transform="rotate(-26 60 82)" />
          <ellipse cx="76" cy="83" rx="4" ry="6.5" />
          <ellipse cx="90" cy="82" rx="4.2" ry="6.8" />
          <ellipse cx="104" cy="83" rx="4" ry="6.5" />
          <ellipse cx="120" cy="82" rx="4.5" ry="7" transform="rotate(26 120 82)" />
        </g>

        {/* Ornate scalloped waist collar */}
        <ellipse cx="90" cy="96" rx="52" ry="9" fill="url(#brassRim)" />
        <ellipse cx="90" cy="99" rx="54" ry="7" fill="#6b4614" opacity="0.55" />

        {/* Lower bowl */}
        <path
          d="M42 100 C42 134, 62 150, 90 150 C118 150, 138 134, 138 100 Z"
          fill="url(#brassGold)"
        />
        {/* Engraved waist band */}
        <path
          d="M48 118 Q90 130 132 118"
          stroke="#5c3c11"
          strokeWidth="1.6"
          opacity="0.55"
        />
        <path
          d="M52 124 Q90 136 128 124"
          stroke="#f8e6b4"
          strokeWidth="1"
          opacity="0.5"
        />

        {/* Turned pedestal stem */}
        <path
          d="M78 148 Q74 166 64 176 H116 Q106 166 102 148 Z"
          fill="url(#brassGold)"
        />
        <ellipse cx="90" cy="158" rx="16" ry="4.5" fill="url(#brassRim)" />

        {/* Circular stepped base */}
        <ellipse cx="90" cy="178" rx="40" ry="8" fill="url(#brassRim)" />
        <path d="M48 178 C48 190, 132 190, 132 178 L128 184 C128 194, 52 194, 52 184 Z" fill="url(#brassGold)" />
        <ellipse cx="90" cy="196" rx="46" ry="8" fill="rgba(5,0,2,0.58)" />
      </svg>
    </div>
  );
}

/**
 * Small decorative hammered brass bowl of glossy Medjool dates.
 */
export function DatesBowlDecoration({ className = '' }: { className?: string }) {
  return (
    <div className={`pointer-events-none select-none ${className}`} aria-hidden="true">
      <svg
        viewBox="0 0 200 135"
        className="h-24 w-36 sm:h-28 sm:w-44 lg:h-32 lg:w-48"
        fill="none"
      >
        <defs>
          <linearGradient id="datesBowlGold" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#6c4916" />
            <stop offset="28%" stopColor="#d9b25e" />
            <stop offset="52%" stopColor="#fae5af" />
            <stop offset="80%" stopColor="#a9792b" />
            <stop offset="100%" stopColor="#5a3b10" />
          </linearGradient>
          <linearGradient id="datesInner" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#3e2409" />
            <stop offset="100%" stopColor="#1b0b04" />
          </linearGradient>
          <radialGradient id="dateSkin" cx="38%" cy="32%" r="65%">
            <stop offset="0%" stopColor="#8f4522" />
            <stop offset="48%" stopColor="#4c1b0c" />
            <stop offset="100%" stopColor="#220904" />
          </radialGradient>
        </defs>

        {/* Ground shadow */}
        <ellipse cx="100" cy="118" rx="68" ry="9" fill="rgba(5,0,2,0.58)" />

        {/* Back rim */}
        <ellipse cx="100" cy="60" rx="74" ry="18" fill="url(#datesInner)" />

        {/* Clustered glossy Medjool dates */}
        <g>
          <ellipse cx="72" cy="54" rx="18" ry="11" transform="rotate(-18 72 54)" fill="url(#dateSkin)" />
          <ellipse cx="99" cy="48" rx="19" ry="11.5" transform="rotate(6 99 48)" fill="url(#dateSkin)" />
          <ellipse cx="128" cy="53" rx="18" ry="11" transform="rotate(20 128 53)" fill="url(#dateSkin)" />
          <ellipse cx="83" cy="62" rx="19" ry="11.5" transform="rotate(14 83 62)" fill="url(#dateSkin)" />
          <ellipse cx="114" cy="61" rx="19" ry="11" transform="rotate(-12 114 61)" fill="url(#dateSkin)" />
          <ellipse cx="64" cy="65" rx="15" ry="9.5" transform="rotate(-8 64 65)" fill="url(#dateSkin)" />
          <ellipse cx="137" cy="64" rx="15" ry="9.5" transform="rotate(10 137 64)" fill="url(#dateSkin)" />
          {/* Subtle warm specular highlights on dates */}
          <ellipse cx="94" cy="43" rx="6" ry="2.2" fill="#d99a6c" opacity="0.45" />
          <ellipse cx="68" cy="50" rx="5" ry="2" transform="rotate(-18 68 50)" fill="#d99a6c" opacity="0.38" />
          <ellipse cx="124" cy="49" rx="5" ry="2" transform="rotate(20 124 49)" fill="#d99a6c" opacity="0.42" />
          <ellipse cx="80" cy="57" rx="5.5" ry="2" transform="rotate(14 80 57)" fill="#d99a6c" opacity="0.38" />
          <ellipse cx="110" cy="56" rx="5.5" ry="2" transform="rotate(-12 110 56)" fill="#d99a6c" opacity="0.42" />
        </g>

        {/* Outer pierced hammered brass bowl body */}
        <path
          d="M26 60 C28 102, 56 116, 100 116 C144 116, 172 102, 174 60 C150 76, 50 76, 26 60 Z"
          fill="url(#datesBowlGold)"
        />
        {/* Filigree diamond pattern across bowl */}
        <g stroke="#5b3b10" strokeWidth="1.2" opacity="0.52">
          <path d="M44 74 Q100 94 156 74" />
          <path d="M52 92 Q100 108 148 92" />
          <circle cx="64" cy="84" r="3" />
          <circle cx="82" cy="89" r="3" />
          <circle cx="100" cy="91" r="3" />
          <circle cx="118" cy="89" r="3" />
          <circle cx="136" cy="84" r="3" />
        </g>
        {/* Front golden lip highlight */}
        <path
          d="M26 60 C50 76, 150 76, 174 60"
          stroke="#fdf0c9"
          strokeWidth="2.4"
          opacity="0.72"
        />
      </svg>
    </div>
  );
}

/**
 * Delicate hanging golden lanterns & fairy chandelier string framing the top edge.
 */
export function HangingLanterns({ className = '' }: { className?: string }) {
  const drops = [
    { left: '8%', height: 68, scale: 0.78, delay: '0s' },
    { left: '19%', height: 108, scale: 0.94, delay: '1.2s' },
    { left: '34%', height: 54, scale: 0.68, delay: '0.6s' },
    { left: '66%', height: 58, scale: 0.72, delay: '1.7s' },
    { left: '81%', height: 112, scale: 0.96, delay: '0.4s' },
    { left: '92%', height: 72, scale: 0.8, delay: '2.1s' },
  ];

  return (
    <div
      className={`pointer-events-none absolute inset-x-0 top-0 h-44 overflow-hidden ${className}`}
      aria-hidden="true"
    >
      {/* Subtle draped golden fairy wire */}
      <svg viewBox="0 0 1440 80" preserveAspectRatio="none" className="absolute inset-x-0 top-0 h-16 w-full opacity-55">
        <path
          d="M0 12 Q360 66 720 18 Q1080 66 1440 12"
          stroke="#d8b36b"
          strokeWidth="1"
          fill="none"
          opacity="0.55"
        />
        {[90, 220, 360, 500, 620, 820, 940, 1080, 1220, 1350].map((cx, i) => {
          const cy = i < 5
            ? 12 + Math.sin((cx / 720) * Math.PI) * 32
            : 12 + Math.sin(((cx - 720) / 720) * Math.PI) * 32;
          return (
            <g key={cx}>
              <circle cx={cx} cy={cy} r="9" fill="#f7cf78" opacity="0.2" className="animate-candle-flicker" />
              <circle cx={cx} cy={cy} r="2.2" fill="#fff2c8" opacity="0.92" />
            </g>
          );
        })}
      </svg>

      {drops.map((d, idx) => (
        <div
          key={d.left}
          className={`absolute top-0 flex flex-col items-center animate-gentle-sway ${
            idx === 2 || idx === 3 ? 'hidden sm:flex' : 'flex'
          }`}
          style={{
            left: d.left,
            animationDelay: d.delay,
            transformOrigin: 'top center',
          }}
        >
          <div
            className="w-px bg-gradient-to-b from-[#d8b36b]/80 via-[#f3db9e]/50 to-[#d8b36b]/85"
            style={{ height: `${d.height}px` }}
          />
          <div
            className="relative -mt-0.5 flex flex-col items-center"
            style={{ transform: `scale(${d.scale})` }}
          >
            {/* Warm golden halo */}
            <div
              className="animate-candle-flicker absolute top-1/2 left-1/2 h-14 w-14 -translate-x-1/2 -translate-y-1/2 rounded-full"
              style={{
                background:
                  'radial-gradient(circle, rgba(255,214,122,0.52) 0%, rgba(216,154,54,0.14) 52%, transparent 74%)',
                animationDelay: d.delay,
              }}
            />
            <svg viewBox="0 0 36 52" className="relative h-12 w-8">
              <circle cx="18" cy="4" r="2.4" stroke="#e9cb84" strokeWidth="1.2" fill="none" />
              <path d="M10 15 Q18 6 26 15 Z" fill="#c99c47" />
              <path
                d="M11 15 L9 32 L18 42 L27 32 L25 15 Z"
                fill="rgba(255, 219, 130, 0.34)"
                stroke="#e9cb84"
                strokeWidth="1.2"
              />
              <path d="M18 15 V42 M10 24 H26" stroke="#c99c47" strokeWidth="0.9" opacity="0.7" />
              <ellipse cx="18" cy="27" rx="3" ry="5.5" fill="#fff3c9" />
              <circle cx="18" cy="45" r="2" fill="#e9cb84" />
            </svg>
          </div>
        </div>
      ))}
    </div>
  );
}

/**
 * Ornate botanical rose blossom cluster SVG matching the burgundy velvet & blush rose palette.
 */
export function RoseClusterCorner({
  className = '',
  flip = false,
}: {
  className?: string;
  flip?: boolean;
}) {
  return (
    <svg
      viewBox="0 0 180 140"
      aria-hidden="true"
      className={`pointer-events-none select-none ${flip ? '-scale-x-100' : ''} ${className}`}
      fill="none"
    >
      <defs>
        <radialGradient id="crimsonRose" cx="44%" cy="40%" r="58%">
          <stop offset="0%" stopColor="#c42038" />
          <stop offset="52%" stopColor="#7e0e21" />
          <stop offset="100%" stopColor="#35030b" />
        </radialGradient>
        <radialGradient id="blushRose" cx="45%" cy="40%" r="60%">
          <stop offset="0%" stopColor="#f7d5d1" />
          <stop offset="55%" stopColor="#d99a98" />
          <stop offset="100%" stopColor="#8d4e50" />
        </radialGradient>
        <linearGradient id="goldLeaf" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#f2d692" />
          <stop offset="100%" stopColor="#8b6224" />
        </linearGradient>
      </defs>

      {/* Gold leaves */}
      <path d="M18 112 C6 92, 10 68, 32 58 C34 80, 32 98, 18 112 Z" fill="url(#goldLeaf)" opacity="0.72" />
      <path d="M68 126 C92 134, 120 124, 134 102 C108 100, 84 108, 68 126 Z" fill="url(#goldLeaf)" opacity="0.65" />
      <path d="M108 114 C126 118, 152 108, 166 90 C142 88, 122 96, 108 114 Z" fill="#465836" opacity="0.65" />

      {/* Crimson main rose with organic scalloped outer petals */}
      <g transform="translate(52, 86)">
        <path
          d="M0 -34 C12 -36, 22 -26, 28 -18 C36 -8, 34 8, 28 18 C22 28, 10 34, 0 32 C-12 34, -24 28, -30 16 C-36 4, -34 -12, -24 -22 C-16 -30, -10 -32, 0 -34 Z"
          fill="url(#crimsonRose)"
        />
        <path d="M-24 -6 C-26 -20, -8 -30, 8 -26 C22 -22, 28 -6, 22 10 C16 24, -6 28, -18 18" fill="none" stroke="#9d172c" strokeWidth="1.6" opacity="0.65" />
        <path d="M-18 -8 C-14 -24, 14 -24, 18 -8 C22 10, 6 22, -10 18 C-24 14, -22 -2, -12 -10" stroke="#e44b61" strokeWidth="1.3" opacity="0.58" />
        <path d="M-10 -2 C-6 -14, 10 -12, 11 0 C12 10, -2 13, -8 6 C-12 0, -6 -6, 2 -4" stroke="#42050f" strokeWidth="1.9" opacity="0.72" />
        <circle cx="1" cy="0" r="4.5" fill="#47050f" />
      </g>

      {/* Soft blush rose with delicate ruffled petals */}
      <g transform="translate(96, 104)">
        <path
          d="M0 -24 C9 -25, 18 -18, 22 -10 C26 -2, 24 9, 18 16 C12 23, 2 25, -8 22 C-18 19, -24 10, -23 -2 C-22 -13, -12 -23, 0 -24 Z"
          fill="url(#blushRose)"
        />
        <path d="M-16 -4 C-15 -16, 4 -20, 14 -12 C21 -4, 18 12, 6 16 C-6 20, -18 10, -16 -4" stroke="#b97276" strokeWidth="1.2" opacity="0.52" />
        <path d="M-12 -5 C-8 -16, 10 -15, 13 -4 C15 7, 4 15, -7 12 C-16 8, -14 -2, -6 -7" stroke="#fff0ec" strokeWidth="1.15" opacity="0.68" />
        <path d="M-6 -1 C-3 -9, 6 -8, 7 0 C7 7, -1 8, -5 3" stroke="#995858" strokeWidth="1.4" opacity="0.6" />
        <circle cx="1" cy="0" r="3" fill="#854546" opacity="0.78" />
      </g>

      {/* Tiny ivory baby's breath buds */}
      <g fill="#f8ecd4" opacity="0.82">
        <circle cx="30" cy="48" r="3.4" />
        <circle cx="38" cy="40" r="2.6" />
        <circle cx="22" cy="58" r="2.2" />
        <circle cx="84" cy="64" r="2.8" />
        <circle cx="94" cy="58" r="2.2" />
        <circle cx="132" cy="96" r="2.8" />
        <circle cx="142" cy="88" r="2" />
      </g>
    </svg>
  );
}

/**
 * Refined gold ornamental divider for the invitation card and venue section.
 */
export function GoldOrnamentDivider({ className = '', dark = false }: { className?: string; dark?: boolean }) {
  const stroke = dark ? '#9f7531' : '#d8b36b';
  const fill = dark ? '#8f6422' : '#ecd18e';
  return (
    <div className={`flex items-center justify-center gap-3 ${className}`} aria-hidden="true">
      <div
        className="h-px w-12 sm:w-20"
        style={{
          background: `linear-gradient(90deg, transparent, ${stroke})`,
        }}
      />
      <svg viewBox="0 0 40 16" className="h-4 w-10 shrink-0" fill="none">
        <path
          d="M2 8 L12 8 M28 8 L38 8 M20 1.5 L26.5 8 L20 14.5 L13.5 8 Z"
          stroke={stroke}
          strokeWidth="1.2"
        />
        <circle cx="20" cy="8" r="2.2" fill={fill} />
      </svg>
      <div
        className="h-px w-12 sm:w-20"
        style={{
          background: `linear-gradient(270deg, transparent, ${stroke})`,
        }}
      />
    </div>
  );
}
