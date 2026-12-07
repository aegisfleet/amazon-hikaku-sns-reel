import {staticFile} from 'remotion';
import {DailyTiming, FPS, WeeklyTiming} from './types';

export const DAILY_DEFAULT_MAIN_FRAMES = Math.round(10.0 * FPS);
export const DAILY_MIN_MAIN_FRAMES = Math.round(4.0 * FPS);
export const DAILY_NARRATION_START_FRAME = 10;
export const DAILY_CLOSING_FRAMES = Math.round(2.5 * FPS);
export const DAILY_MIN_CLOSING_FRAMES = Math.round(2.5 * FPS);
export const DAILY_CLOSING_NARRATION_OFFSET = 6;

export const WEEKLY_HOOK_FRAMES = 3 * FPS;
export const WEEKLY_MIN_HOOK_FRAMES = Math.round(2.0 * FPS);
export const WEEKLY_PRODUCT_FRAMES = Math.round(4.5 * FPS);
export const WEEKLY_MIN_PRODUCT_FRAMES = Math.round(2.8 * FPS);
export const WEEKLY_CLOSING_FRAMES = Math.round(2.5 * FPS);
export const WEEKLY_MIN_CLOSING_FRAMES = Math.round(2.0 * FPS);
export const WEEKLY_NARRATION_OFFSET = 8;

/** Runaway guard ceilings for WeeklyReel (warn >40s, hard fail >60s). */
export const WEEKLY_WARN_MAX_FRAMES = 40 * FPS;
export const WEEKLY_HARD_MAX_FRAMES = 60 * FPS;

/** Decode an audio asset in the render browser to learn its duration. */
export const probeAudioDuration = async (
  filename: string,
): Promise<number | null> => {
  try {
    const res = await fetch(staticFile(filename));
    if (!res.ok) return null;
    const buf = await res.arrayBuffer();
    const ctx = new OfflineAudioContext(1, 1, 44100);
    const decoded = await ctx.decodeAudioData(buf);
    return decoded.duration;
  } catch {
    return null;
  }
};

/**
 * Fits DailyReel main & closing durations to their respective narrations
 * ([reasonSeconds, closingSeconds]). When closingSeconds is omitted (legacy
 * single-narration mode), closing stays at DAILY_CLOSING_FRAMES (2.5s).
 */
export const dailyTiming = (
  reasonSeconds: number | null,
  closingSeconds: number | null = null,
): DailyTiming => {
  const mainFrames =
    reasonSeconds && reasonSeconds > 0
      ? Math.max(
          DAILY_MIN_MAIN_FRAMES,
          DAILY_NARRATION_START_FRAME +
            Math.ceil(reasonSeconds * FPS) +
            Math.round(0.7 * FPS),
        )
      : DAILY_DEFAULT_MAIN_FRAMES;

  const narrationFrames =
    reasonSeconds && reasonSeconds > 0
      ? Math.ceil(reasonSeconds * FPS)
      : DAILY_DEFAULT_MAIN_FRAMES - DAILY_NARRATION_START_FRAME - 24;

  const closingFrames =
    closingSeconds && closingSeconds > 0
      ? Math.max(
          DAILY_MIN_CLOSING_FRAMES,
          DAILY_CLOSING_NARRATION_OFFSET +
            Math.ceil(closingSeconds * FPS) +
            Math.round(0.5 * FPS),
        )
      : DAILY_CLOSING_FRAMES;

  return {
    mainFrames,
    closingFrames,
    narrationStartFrame: DAILY_NARRATION_START_FRAME,
    narrationFrames,
    closingNarrationOffset: DAILY_CLOSING_NARRATION_OFFSET,
  };
};

/**
 * segmentSeconds aligned as [hook, product1..N, closing]; null = default.
 * Fits each segment naturally to its narration + breathing room. Only trims
 * excess padding if the total approaches the 60s runaway guard.
 */
export const weeklyTiming = (
  productCount: number,
  segmentSeconds: (number | null)[],
  maxTotalFrames: number = WEEKLY_HARD_MAX_FRAMES,
): WeeklyTiming => {
  const fitSegment = (
    i: number,
    fallbackFrames: number,
    minFrames: number,
    tailPadSeconds: number,
  ) => {
    const s = segmentSeconds[i];
    if (s && s > 0) {
      const nFrames = Math.ceil(s * FPS);
      const minNeeded = WEEKLY_NARRATION_OFFSET + nFrames + 4;
      const frames = Math.max(
        minFrames,
        WEEKLY_NARRATION_OFFSET + nFrames + Math.round(tailPadSeconds * FPS),
      );
      return {frames, minNeeded, narrationFrames: nFrames};
    }
    return {
      frames: fallbackFrames,
      minNeeded: minFrames,
      narrationFrames: fallbackFrames - WEEKLY_NARRATION_OFFSET - 15,
    };
  };

  const hook = fitSegment(0, WEEKLY_HOOK_FRAMES, WEEKLY_MIN_HOOK_FRAMES, 0.45);
  const products = Array.from({length: productCount}, (_, i) =>
    fitSegment(i + 1, WEEKLY_PRODUCT_FRAMES, WEEKLY_MIN_PRODUCT_FRAMES, 0.6),
  );
  const closing = fitSegment(
    productCount + 1,
    WEEKLY_CLOSING_FRAMES,
    WEEKLY_MIN_CLOSING_FRAMES,
    0.45,
  );

  const all = [hook, ...products, closing];
  const total = all.reduce((sum, seg) => sum + seg.frames, 0);
  if (total > maxTotalFrames) {
    const excess = total - maxTotalFrames;
    const trimmable = all.reduce(
      (sum, seg) => sum + Math.max(0, seg.frames - seg.minNeeded),
      0,
    );
    if (trimmable > 0) {
      const ratio = Math.min(1, excess / trimmable);
      for (const seg of all) {
        const slack = Math.max(0, seg.frames - seg.minNeeded);
        seg.frames -= Math.round(slack * ratio);
      }
    }
  }

  return {
    hookFrames: hook.frames,
    productFrames: products.map((p) => p.frames),
    closingFrames: closing.frames,
    hookNarrationFrames: hook.narrationFrames,
    productNarrationFrames: products.map((p) => p.narrationFrames),
    closingNarrationFrames: closing.narrationFrames,
  };
};

export const weeklyTotalFrames = (t: WeeklyTiming): number =>
  t.hookFrames +
  t.productFrames.reduce((a, b) => a + b, 0) +
  t.closingFrames;
