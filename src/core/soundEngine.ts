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
        void cachedContext.resume().catch(() => {});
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
      void cachedContext.resume().catch(() => {});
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
    // Silent no-op when audio playback is blocked or unavailable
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
