import {staticFile} from 'remotion';
import {DailyTiming, FPS, WeeklyTiming} from './types';

export const DAILY_DEFAULT_MAIN_FRAMES = Math.round(12.5 * FPS);
export const DAILY_CLOSING_FRAMES = Math.round(2.5 * FPS);
export const WEEKLY_HOOK_FRAMES = 3 * FPS;
export const WEEKLY_PRODUCT_FRAMES = Math.round(4.5 * FPS);
export const WEEKLY_CLOSING_FRAMES = 3 * FPS;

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

export const dailyTiming = (narrationSeconds: number | null): DailyTiming => {
  const mainFrames = narrationSeconds
    ? Math.max(
        DAILY_DEFAULT_MAIN_FRAMES,
        Math.ceil((narrationSeconds + 1.4) * FPS),
      )
    : DAILY_DEFAULT_MAIN_FRAMES;
  return {mainFrames, closingFrames: DAILY_CLOSING_FRAMES};
};

/**
 * segmentSeconds aligned as [hook, product1..N, closing]; null = default.
 */
export const weeklyTiming = (
  productCount: number,
  segmentSeconds: (number | null)[],
): WeeklyTiming => {
  const seg = (i: number, fallback: number, pad: number) => {
    const s = segmentSeconds[i];
    return s ? Math.max(fallback, Math.ceil((s + pad) * FPS)) : fallback;
  };
  return {
    hookFrames: seg(0, WEEKLY_HOOK_FRAMES, 0.6),
    productFrames: Array.from({length: productCount}, (_, i) =>
      seg(i + 1, WEEKLY_PRODUCT_FRAMES, 0.9),
    ),
    closingFrames: seg(productCount + 1, WEEKLY_CLOSING_FRAMES, 0.6),
  };
};

export const weeklyTotalFrames = (t: WeeklyTiming): number =>
  t.hookFrames +
  t.productFrames.reduce((a, b) => a + b, 0) +
  t.closingFrames;
