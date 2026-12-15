/**
 * Zero-dependency Canvas2D star, heart, and crescent-moon confetti engine.
 * - Self-drawn vector paths (no emoji, no external assets).
 * - Respects `prefers-reduced-motion: reduce`.
 * - Safe no-op in SSR / jsdom / headless environments without Canvas2D.
 * - Automatically cancels timers/frames and removes the overlay canvas on completion.
 */

export type ConfettiTier = 3 | 4 | 5 | 'celebrate';

type ParticleShape = 'star' | 'heart' | 'moon';

interface ConfettiParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  gravity: number;
  drag: number;
  size: number;
  rotation: number;
  rotationSpeed: number;
  alpha: number;
  decay: number;
  color: string;
  shape: ParticleShape;
  twinklePhase: number;
  twinkleSpeed: number;
}

interface WaveConfig {
  delayMs: number;
  count: number;
  originYRatio: number;
  spreadX: number;
  minSpeed: number;
  maxSpeed: number;
}

interface TierPreset {
  palette: readonly string[];
  shapes: readonly ParticleShape[];
  waves: readonly WaveConfig[];
  maxDurationMs: number;
  baseSizeMin: number;
  baseSizeMax: number;
}

const TIER_PRESETS: Record<ConfettiTier, TierPreset> = {
  // 3-star: 28 particles, starry ocean blue-white
  3: {
    palette: ['#38BDF8', '#60A5FA', '#93C5FD', '#BAE6FD', '#FFFFFF'],
    shapes: ['star', 'moon', 'star', 'heart'],
    waves: [
      { delayMs: 0, count: 28, originYRatio: 0.42, spreadX: 0.34, minSpeed: 3.2, maxSpeed: 7.4 },
    ],
    maxDurationMs: 2400,
    baseSizeMin: 6,
    baseSizeMax: 11,
  },
  // 4-star: 65 particles, purple-pink dual wave
  4: {
    palette: ['#A855F7', '#C084FC', '#E879F9', '#F472B6', '#F9A8D4', '#FFFFFF'],
    shapes: ['star', 'heart', 'moon', 'star', 'heart'],
    waves: [
      { delayMs: 0, count: 35, originYRatio: 0.44, spreadX: 0.42, minSpeed: 4.0, maxSpeed: 8.8 },
      { delayMs: 260, count: 30, originYRatio: 0.36, spreadX: 0.5, minSpeed: 3.6, maxSpeed: 8.2 },
    ],
    maxDurationMs: 3000,
    baseSizeMin: 6.5,
    baseSizeMax: 12.5,
  },
  // 5-star: 120 particles, flowing gold + purple + pink triple wave
  5: {
    palette: ['#FDE68A', '#FBBF24', '#F59E0B', '#A855F7', '#F472B6', '#E879F9', '#FFFFFF'],
    shapes: ['star', 'star', 'moon', 'heart', 'star'],
    waves: [
      { delayMs: 0, count: 44, originYRatio: 0.46, spreadX: 0.48, minSpeed: 4.6, maxSpeed: 10.2 },
      { delayMs: 230, count: 40, originYRatio: 0.38, spreadX: 0.56, minSpeed: 4.2, maxSpeed: 9.6 },
      { delayMs: 480, count: 36, originYRatio: 0.3, spreadX: 0.62, minSpeed: 3.8, maxSpeed: 9.0 },
    ],
    maxDurationMs: 3600,
    baseSizeMin: 7,
    baseSizeMax: 14,
  },
  // Celebrate: 40 particles, warm gold
  celebrate: {
    palette: ['#FDE68A', '#FBBF24', '#F59E0B', '#FB923C', '#FEF3C7', '#FFFFFF'],
    shapes: ['star', 'heart', 'moon', 'star'],
    waves: [
      { delayMs: 0, count: 24, originYRatio: 0.42, spreadX: 0.4, minSpeed: 3.6, maxSpeed: 8.2 },
      { delayMs: 200, count: 16, originYRatio: 0.35, spreadX: 0.46, minSpeed: 3.2, maxSpeed: 7.4 },
    ],
    maxDurationMs: 2800,
    baseSizeMin: 6.5,
    baseSizeMax: 12,
  },
};

const activeCleanups = new Set<() => void>();

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  try {
    return Boolean(window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  } catch {
    return false;
  }
}

function drawFivePointStar(ctx: CanvasRenderingContext2D, radius: number): void {
  const innerRadius = radius * 0.45;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const angle = (Math.PI / 5) * i - Math.PI / 2;
    const r = i % 2 === 0 ? radius : innerRadius;
    const px = Math.cos(angle) * r;
    const py = Math.sin(angle) * r;
    if (i === 0) {
      ctx.moveTo(px, py);
    } else {
      ctx.lineTo(px, py);
    }
  }
  ctx.closePath();
  ctx.fill();
}

function drawHeart(ctx: CanvasRenderingContext2D, size: number): void {
  const s = size * 0.9;
  ctx.beginPath();
  ctx.moveTo(0, s * 0.35);
  ctx.bezierCurveTo(s * 0.05, -s * 0.35, -s * 1.05, -s * 0.25, -s * 0.85, s * 0.38);
  ctx.bezierCurveTo(-s * 0.68, s * 0.88, -s * 0.15, s * 1.05, 0, s * 1.2);
  ctx.bezierCurveTo(s * 0.15, s * 1.05, s * 0.68, s * 0.88, s * 0.85, s * 0.38);
  ctx.bezierCurveTo(s * 1.05, -s * 0.25, -s * 0.05, -s * 0.35, 0, s * 0.35);
  ctx.closePath();
  ctx.fill();
}

function drawCrescentMoon(ctx: CanvasRenderingContext2D, radius: number): void {
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0.25 * Math.PI, 1.75 * Math.PI, false);
  ctx.arc(radius * 0.42, 0, radius * 0.78, 1.62 * Math.PI, 0.38 * Math.PI, true);
  ctx.closePath();
  ctx.fill();
}

function drawParticle(ctx: CanvasRenderingContext2D, p: ConfettiParticle, timeMs: number): void {
  const twinkle = 0.78 + 0.22 * Math.sin(p.twinklePhase + timeMs * p.twinkleSpeed);
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.rotation);
  ctx.globalAlpha = Math.max(0, Math.min(1, p.alpha * twinkle));
  ctx.fillStyle = p.color;

  if (p.shape === 'star') {
    drawFivePointStar(ctx, p.size);
  } else if (p.shape === 'heart') {
    drawHeart(ctx, p.size * 0.82);
  } else {
    drawCrescentMoon(ctx, p.size * 0.92);
  }
  ctx.restore();
}

function spawnWave(
  particles: ConfettiParticle[],
  preset: TierPreset,
  wave: WaveConfig,
  viewportW: number,
  viewportH: number
): void {
  const centerX = viewportW * 0.5;
  const originY = viewportH * wave.originYRatio;
  const spreadPx = viewportW * wave.spreadX;

  for (let i = 0; i < wave.count; i++) {
    const ratio = wave.count > 1 ? i / (wave.count - 1) : 0.5;
    const jitter = (Math.random() - 0.5) * 0.32;
    const angle = -Math.PI * (0.14 + 0.72 * Math.min(1, Math.max(0, ratio + jitter)));
    const speed = wave.minSpeed + Math.random() * (wave.maxSpeed - wave.minSpeed);
    const color = preset.palette[i % preset.palette.length] ?? '#FDE68A';
    const shape = preset.shapes[i % preset.shapes.length] ?? 'star';
    const size = preset.baseSizeMin + Math.random() * (preset.baseSizeMax - preset.baseSizeMin);

    particles.push({
      x: centerX + (Math.random() - 0.5) * spreadPx,
      y: originY + (Math.random() - 0.5) * 32,
      vx: Math.cos(angle) * speed * (0.85 + Math.random() * 0.35),
      vy: Math.sin(angle) * speed - 1.2 - Math.random() * 1.8,
      gravity: 0.16 + Math.random() * 0.08,
      drag: 0.985,
      size,
      rotation: Math.random() * Math.PI * 2,
      rotationSpeed: (Math.random() - 0.5) * 0.14,
      alpha: 1,
      decay: 0.0085 + Math.random() * 0.0055,
      color,
      shape,
      twinklePhase: Math.random() * Math.PI * 2,
      twinkleSpeed: 0.006 + Math.random() * 0.006,
    });
  }
}

/**
 * Cancel and dispose all currently active confetti overlays immediately.
 */
export function cancelActiveConfetti(): void {
  const callbacks = Array.from(activeCleanups);
  for (const cleanup of callbacks) {
    cleanup();
  }
}

/**
 * Fire a non-interactive fullscreen Canvas2D star/heart/moon confetti celebration.
 * - tier 3: 28 starry blue-white particles
 * - tier 4: 65 purple-pink particles (2 waves)
 * - tier 5: 120 gold-purple-pink particles (3 waves)
 * - 'celebrate': 40 warm gold particles
 */
export function fireStarConfetti(tier: ConfettiTier): void {
  if (typeof window === 'undefined' || typeof document === 'undefined' || !document.body) {
    return;
  }
  if (prefersReducedMotion()) {
    return;
  }
  if (typeof window.requestAnimationFrame !== 'function') {
    return;
  }

  const preset = TIER_PRESETS[tier];
  if (!preset) {
    return;
  }

  const canvas = document.createElement('canvas');
  let ctx: CanvasRenderingContext2D | null = null;
  try {
    ctx = canvas.getContext('2d');
  } catch {
    ctx = null;
  }
  if (!ctx) {
    return;
  }

  const dpr = Math.min(2, Math.max(1, window.devicePixelRatio || 1));
  let viewportW = Math.max(320, window.innerWidth || 800);
  let viewportH = Math.max(320, window.innerHeight || 600);

  const syncCanvasSize = (): void => {
    viewportW = Math.max(320, window.innerWidth || 800);
    viewportH = Math.max(320, window.innerHeight || 600);
    canvas.width = Math.floor(viewportW * dpr);
    canvas.height = Math.floor(viewportH * dpr);
    if (ctx && typeof ctx.setTransform === 'function') {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
  };

  canvas.setAttribute('aria-hidden', 'true');
  canvas.dataset.confettiTier = String(tier);
  canvas.style.position = 'fixed';
  canvas.style.top = '0';
  canvas.style.left = '0';
  canvas.style.width = '100vw';
  canvas.style.height = '100vh';
  canvas.style.pointerEvents = 'none';
  canvas.style.zIndex = '9999';

  syncCanvasSize();
  document.body.appendChild(canvas);

  const particles: ConfettiParticle[] = [];
  const waveTimers: number[] = [];
  let pendingWaves = preset.waves.length;
  let rafId: number | null = null;
  let disposed = false;
  let startTimeMs: number | null = null;
  let lastFrameMs: number | null = null;

  const cleanup = (): void => {
    if (disposed) return;
    disposed = true;
    activeCleanups.delete(cleanup);
    for (const timerId of waveTimers) {
      window.clearTimeout(timerId);
    }
    waveTimers.length = 0;
    if (rafId !== null && typeof window.cancelAnimationFrame === 'function') {
      window.cancelAnimationFrame(rafId);
      rafId = null;
    }
    window.removeEventListener('resize', syncCanvasSize);
    particles.length = 0;
    if (canvas.parentNode) {
      canvas.parentNode.removeChild(canvas);
    }
  };

  activeCleanups.add(cleanup);
  window.addEventListener('resize', syncCanvasSize);

  for (const wave of preset.waves) {
    if (wave.delayMs <= 0) {
      spawnWave(particles, preset, wave, viewportW, viewportH);
      pendingWaves -= 1;
    } else {
      const id = window.setTimeout(() => {
        if (disposed) return;
        spawnWave(particles, preset, wave, viewportW, viewportH);
        pendingWaves -= 1;
      }, wave.delayMs);
      waveTimers.push(id);
    }
  }

  const tick = (nowMs: number): void => {
    if (disposed || !ctx) {
      cleanup();
      return;
    }
    if (startTimeMs === null) {
      startTimeMs = nowMs;
      lastFrameMs = nowMs;
    }
    const elapsed = nowMs - startTimeMs;
    const rawDelta = lastFrameMs === null ? 16.67 : nowMs - lastFrameMs;
    const stepScale = Math.min(2.5, Math.max(0.5, rawDelta / 16.67));
    lastFrameMs = nowMs;

    ctx.clearRect(0, 0, viewportW, viewportH);

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i]!;
      const dragPow = Math.pow(p.drag, stepScale);
      p.vx *= dragPow;
      p.vy = p.vy * dragPow + p.gravity * stepScale;
      p.x += p.vx * stepScale;
      p.y += p.vy * stepScale;
      p.rotation += p.rotationSpeed * stepScale;
      p.alpha -= p.decay * stepScale;

      if (p.alpha <= 0.02 || p.y > viewportH + 40) {
        particles.splice(i, 1);
      } else {
        drawParticle(ctx, p, elapsed);
      }
    }

    if ((particles.length === 0 && pendingWaves <= 0) || elapsed >= preset.maxDurationMs) {
      cleanup();
      return;
    }

    rafId = window.requestAnimationFrame(tick);
  };

  rafId = window.requestAnimationFrame(tick);
}
