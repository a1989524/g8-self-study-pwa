/**
 * Zero-dependency Web Audio API micro-sound synthesizer for subtle tactile feedback.
 * Gracefully no-ops under jsdom, headless tests, unsupported browsers, or suspended iPad audio contexts.
 */

interface AudioContextLike {
  readonly state: string;
  readonly currentTime: number;
  readonly destination: AudioNode;
  resume(): Promise<void>;
  createOscillator(): OscillatorNode;
  createGain(): GainNode;
}

let cachedContext: AudioContextLike | null = null;

function getAudioContext(): AudioContextLike | null {
  try {
    if (typeof window === 'undefined') return null;
    if (cachedContext) {
      if (cachedContext.state === 'suspended') {
        void cachedContext.resume().catch(() => undefined);
      }
      return cachedContext;
    }
    const win = window as unknown as {
      AudioContext?: new () => AudioContextLike;
      webkitAudioContext?: new () => AudioContextLike;
    };
    const Ctor = win.AudioContext ?? win.webkitAudioContext;
    if (typeof Ctor !== 'function') return null;
    cachedContext = new Ctor();
    if (cachedContext.state === 'suspended') {
      void cachedContext.resume().catch(() => undefined);
    }
    return cachedContext;
  } catch {
    return null;
  }
}

interface ToneSpec {
  freq: number;
  endFreq?: number;
  delaySec?: number;
  durationSec: number;
  type?: OscillatorType;
  peakGain?: number;
}

function scheduleTones(tones: ToneSpec[]): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const baseTime = ctx.currentTime;
    for (const tone of tones) {
      const start = baseTime + (tone.delaySec ?? 0);
      const end = start + Math.max(0.02, tone.durationSec);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = tone.type ?? 'sine';
      osc.frequency.setValueAtTime(tone.freq, start);
      if (tone.endFreq !== undefined && tone.endFreq > 0) {
        osc.frequency.exponentialRampToValueAtTime(tone.endFreq, end);
      }

      const peak = Math.max(0.005, Math.min(0.18, tone.peakGain ?? 0.08));
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(peak, start + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, end);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(end + 0.01);
    }
  } catch {
    return;
  }
}

/** Subtle crisp tap feedback for interactive buttons and hotspots. */
export function playTap(enabled: boolean): void {
  if (!enabled) return;
  scheduleTones([
    { freq: 540, endFreq: 420, durationSec: 0.04, type: 'triangle', peakGain: 0.055 },
  ]);
}

/** Bright rising chime for a correct answer; pitch lifts gently with consecutive streak. */
export function playCorrect(enabled: boolean, streak: number = 1): void {
  if (!enabled) return;
  const clampedStreak = Math.max(0, Math.min(6, Math.floor(streak) - 1));
  const lift = Math.pow(2, clampedStreak / 12);
  scheduleTones([
    { freq: 523.25 * lift, durationSec: 0.09, delaySec: 0, type: 'triangle', peakGain: 0.085 },
    { freq: 659.25 * lift, durationSec: 0.14, delaySec: 0.075, type: 'triangle', peakGain: 0.095 },
  ]);
}

/** Soft, warm, non-punitive nudge for a wrong attempt (zero harsh buzzer). */
export function playGentleWrong(enabled: boolean): void {
  if (!enabled) return;
  scheduleTones([
    { freq: 293.66, endFreq: 246.94, durationSec: 0.14, delaySec: 0, type: 'sine', peakGain: 0.065 },
  ]);
}

/** Cheerful completion fanfare scaled by earned stars (1-3). */
export function playLevelClear(enabled: boolean, stars: 1 | 2 | 3 = 3): void {
  if (!enabled) return;
  const notes: ToneSpec[] = [
    { freq: 523.25, durationSec: 0.11, delaySec: 0, type: 'triangle', peakGain: 0.09 },
    { freq: 659.25, durationSec: 0.11, delaySec: 0.09, type: 'triangle', peakGain: 0.09 },
    { freq: 783.99, durationSec: 0.18, delaySec: 0.18, type: 'triangle', peakGain: 0.1 },
  ];
  if (stars >= 2) {
    notes.push({
      freq: 1046.5,
      durationSec: 0.24,
      delaySec: 0.28,
      type: 'triangle',
      peakGain: 0.11,
    });
  }
  if (stars >= 3) {
    notes.push({
      freq: 1318.51,
      durationSec: 0.28,
      delaySec: 0.39,
      type: 'sine',
      peakGain: 0.095,
    });
  }
  scheduleTones(notes);
}

/** Sparkly ascending chime when opening a milestone reward chest. */
export function playChestOpen(enabled: boolean): void {
  if (!enabled) return;
  scheduleTones([
    { freq: 587.33, durationSec: 0.08, delaySec: 0, type: 'triangle', peakGain: 0.085 },
    { freq: 783.99, durationSec: 0.08, delaySec: 0.065, type: 'triangle', peakGain: 0.09 },
    { freq: 987.77, durationSec: 0.1, delaySec: 0.13, type: 'triangle', peakGain: 0.095 },
    { freq: 1174.66, durationSec: 0.22, delaySec: 0.2, type: 'sine', peakGain: 0.1 },
  ]);
}

/** Playful capsule rattle when shaking the Star Cabin gacha machine. */
export function playGachaShake(enabled: boolean): void {
  if (!enabled) return;
  scheduleTones([
    { freq: 380, endFreq: 490, durationSec: 0.055, delaySec: 0, type: 'triangle', peakGain: 0.06 },
    { freq: 440, endFreq: 350, durationSec: 0.055, delaySec: 0.075, type: 'triangle', peakGain: 0.065 },
    { freq: 520, endFreq: 420, durationSec: 0.06, delaySec: 0.15, type: 'triangle', peakGain: 0.06 },
  ]);
}

/** Bright celebratory pop and chime when a gacha capsule opens. */
export function playGachaPop(enabled: boolean): void {
  if (!enabled) return;
  scheduleTones([
    { freq: 420, endFreq: 840, durationSec: 0.07, delaySec: 0, type: 'sine', peakGain: 0.085 },
    { freq: 783.99, durationSec: 0.09, delaySec: 0.07, type: 'triangle', peakGain: 0.09 },
    { freq: 1046.5, durationSec: 0.11, delaySec: 0.14, type: 'triangle', peakGain: 0.095 },
    { freq: 1318.51, durationSec: 0.22, delaySec: 0.21, type: 'sine', peakGain: 0.1 },
  ]);
}

/** Soft tactile thud and chime when placing furniture or equipping an outfit. */
export function playPlaceFurniture(enabled: boolean): void {
  if (!enabled) return;
  scheduleTones([
    { freq: 240, endFreq: 180, durationSec: 0.06, delaySec: 0, type: 'sine', peakGain: 0.075 },
    { freq: 587.33, durationSec: 0.1, delaySec: 0.045, type: 'triangle', peakGain: 0.065 },
  ]);
}

/** Cute bouncy chirp when tapping the Star Dango mascot. */
export function playMascotBoop(enabled: boolean): void {
  if (!enabled) return;
  scheduleTones([
    { freq: 520, endFreq: 780, durationSec: 0.07, delaySec: 0, type: 'sine', peakGain: 0.07 },
    { freq: 880, endFreq: 1046.5, durationSec: 0.08, delaySec: 0.06, type: 'triangle', peakGain: 0.06 },
  ]);
}

/**
 * Tiered celebratory reveal fanfare for Star Cabin gacha drops:
 * - 3-star: crisp two-note bell chime
 * - 4-star: ascending sky-blue to violet three-note triad
 * - 5-star: radiant five-note golden arpeggio
 */
export function playGachaTierReveal(enabled: boolean, starTier: 3 | 4 | 5): void {
  if (!enabled) return;
  if (starTier === 5) {
    scheduleTones([
      { freq: 523.25, durationSec: 0.11, delaySec: 0, type: 'triangle', peakGain: 0.085 },
      { freq: 659.25, durationSec: 0.12, delaySec: 0.075, type: 'triangle', peakGain: 0.09 },
      { freq: 783.99, durationSec: 0.14, delaySec: 0.15, type: 'triangle', peakGain: 0.095 },
      { freq: 1046.5, durationSec: 0.18, delaySec: 0.225, type: 'sine', peakGain: 0.105 },
      { freq: 1318.51, durationSec: 0.34, delaySec: 0.305, type: 'sine', peakGain: 0.11 },
    ]);
    return;
  }
  if (starTier === 4) {
    scheduleTones([
      { freq: 587.33, durationSec: 0.095, delaySec: 0, type: 'triangle', peakGain: 0.082 },
      { freq: 739.99, durationSec: 0.11, delaySec: 0.085, type: 'triangle', peakGain: 0.09 },
      { freq: 1174.66, durationSec: 0.24, delaySec: 0.175, type: 'sine', peakGain: 0.1 },
    ]);
    return;
  }
  scheduleTones([
    { freq: 659.25, durationSec: 0.09, delaySec: 0, type: 'triangle', peakGain: 0.08 },
    { freq: 987.77, durationSec: 0.16, delaySec: 0.075, type: 'sine', peakGain: 0.09 },
  ]);
}

/** Light upward glide when picking up a furniture item or character doll. */
export function playDragLift(enabled: boolean): void {
  if (!enabled) return;
  scheduleTones([
    { freq: 340, endFreq: 560, durationSec: 0.075, delaySec: 0, type: 'sine', peakGain: 0.06 },
    { freq: 620, endFreq: 740, durationSec: 0.055, delaySec: 0.045, type: 'triangle', peakGain: 0.04 },
  ]);
}

/** Soft jelly-bounce landing tone when dropping a furniture item or character doll. */
export function playDragDrop(enabled: boolean): void {
  if (!enabled) return;
  scheduleTones([
    { freq: 290, endFreq: 175, durationSec: 0.075, delaySec: 0, type: 'sine', peakGain: 0.075 },
    { freq: 240, endFreq: 390, durationSec: 0.065, delaySec: 0.055, type: 'sine', peakGain: 0.055 },
    { freq: 360, endFreq: 280, durationSec: 0.055, delaySec: 0.115, type: 'triangle', peakGain: 0.04 },
  ]);
}

/** Crisp stamp-down thud plus clean resolution chime when a mistake is conquered. */
export function playStampResolved(enabled: boolean): void {
  if (!enabled) return;
  scheduleTones([
    { freq: 195, endFreq: 95, durationSec: 0.055, delaySec: 0, type: 'triangle', peakGain: 0.095 },
    { freq: 740, endFreq: 680, durationSec: 0.045, delaySec: 0.025, type: 'sine', peakGain: 0.055 },
    { freq: 880, durationSec: 0.09, delaySec: 0.075, type: 'triangle', peakGain: 0.075 },
    { freq: 1174.66, durationSec: 0.15, delaySec: 0.14, type: 'sine', peakGain: 0.08 },
  ]);
}

/** Warm golden rolled chord when an achievement milestone unlocks. */
export function playAchievementUnlock(enabled: boolean): void {
  if (!enabled) return;
  scheduleTones([
    { freq: 440, durationSec: 0.34, delaySec: 0, type: 'sine', peakGain: 0.07 },
    { freq: 554.37, durationSec: 0.34, delaySec: 0.045, type: 'triangle', peakGain: 0.065 },
    { freq: 659.25, durationSec: 0.36, delaySec: 0.09, type: 'triangle', peakGain: 0.07 },
    { freq: 880, durationSec: 0.4, delaySec: 0.145, type: 'sine', peakGain: 0.08 },
    { freq: 1108.73, durationSec: 0.34, delaySec: 0.21, type: 'sine', peakGain: 0.06 },
  ]);
}

export type FoleyMaterialKind = 'plush' | 'fabric' | 'paper' | 'wood' | 'ceramic' | 'metal';

const MATERIAL_HARDNESS: Readonly<Record<FoleyMaterialKind, number>> = {
  plush: 1,
  fabric: 2,
  paper: 3,
  wood: 4,
  ceramic: 5,
  metal: 6,
};

/**
 * Resolve Unpacking-style dual-surface foley rule: when two materials collide,
 * the softer material governs the audible impact timbre.
 */
export function resolveSoftestMaterial(
  itemMaterial: FoleyMaterialKind,
  surfaceMaterial: FoleyMaterialKind
): FoleyMaterialKind {
  return MATERIAL_HARDNESS[itemMaterial] <= MATERIAL_HARDNESS[surfaceMaterial]
    ? itemMaterial
    : surfaceMaterial;
}

/** Zero-attack 1-frame tactile lift pop for immediate drag responsiveness. */
export function playInstantLift(enabled: boolean): void {
  if (!enabled) return;
  scheduleTones([
    { freq: 410, endFreq: 620, durationSec: 0.042, delaySec: 0, type: 'sine', peakGain: 0.058 },
  ]);
}

/** Magnetic surface-slot snap micro-chime when an item docks onto a desk/vanity/shelf. */
export function playSurfaceSnap(enabled: boolean): void {
  if (!enabled) return;
  scheduleTones([
    { freq: 740, endFreq: 988, durationSec: 0.055, delaySec: 0, type: 'triangle', peakGain: 0.06 },
  ]);
}

/** Six-material synthesized landing foley following "softest material wins". */
export function playMaterialSettle(
  enabled: boolean,
  itemMaterial: FoleyMaterialKind,
  surfaceMaterial: FoleyMaterialKind = 'wood'
): void {
  if (!enabled) return;
  const winner = resolveSoftestMaterial(itemMaterial, surfaceMaterial);
  if (winner === 'plush') {
    scheduleTones([
      { freq: 195, endFreq: 135, durationSec: 0.065, delaySec: 0, type: 'sine', peakGain: 0.06 },
    ]);
    return;
  }
  if (winner === 'fabric') {
    scheduleTones([
      { freq: 230, endFreq: 155, durationSec: 0.06, delaySec: 0, type: 'sine', peakGain: 0.068 },
    ]);
    return;
  }
  if (winner === 'paper') {
    scheduleTones([
      { freq: 690, endFreq: 510, durationSec: 0.04, delaySec: 0, type: 'triangle', peakGain: 0.048 },
    ]);
    return;
  }
  if (winner === 'ceramic') {
    scheduleTones([
      { freq: 1180, endFreq: 960, durationSec: 0.06, delaySec: 0, type: 'sine', peakGain: 0.052 },
      { freq: 1760, durationSec: 0.055, delaySec: 0.015, type: 'sine', peakGain: 0.032 },
    ]);
    return;
  }
  if (winner === 'metal') {
    scheduleTones([
      { freq: 1420, endFreq: 1240, durationSec: 0.065, delaySec: 0, type: 'triangle', peakGain: 0.05 },
      { freq: 2130, durationSec: 0.07, delaySec: 0.012, type: 'sine', peakGain: 0.03 },
    ]);
    return;
  }
  // wood
  scheduleTones([
    { freq: 330, endFreq: 215, durationSec: 0.055, delaySec: 0, type: 'triangle', peakGain: 0.075 },
    { freq: 520, endFreq: 420, durationSec: 0.04, delaySec: 0.018, type: 'sine', peakGain: 0.04 },
  ]);
}

/** Starlight glass-elevator floor transition chime (ascending when going up, descending when going down). */
export function playElevatorChime(
  enabled: boolean,
  direction: 'up' | 'down' = 'up'
): void {
  if (!enabled) return;
  if (direction === 'down') {
    scheduleTones([
      { freq: 783.99, durationSec: 0.09, delaySec: 0, type: 'sine', peakGain: 0.065 },
      { freq: 659.25, durationSec: 0.1, delaySec: 0.07, type: 'sine', peakGain: 0.068 },
      { freq: 523.25, durationSec: 0.16, delaySec: 0.14, type: 'triangle', peakGain: 0.072 },
    ]);
    return;
  }
  scheduleTones([
    { freq: 523.25, durationSec: 0.085, delaySec: 0, type: 'sine', peakGain: 0.064 },
    { freq: 659.25, durationSec: 0.095, delaySec: 0.065, type: 'sine', peakGain: 0.07 },
    { freq: 783.99, durationSec: 0.12, delaySec: 0.13, type: 'triangle', peakGain: 0.074 },
    { freq: 1046.5, durationSec: 0.18, delaySec: 0.2, type: 'sine', peakGain: 0.06 },
  ]);
}
