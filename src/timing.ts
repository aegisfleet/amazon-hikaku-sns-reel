import {staticFile} from 'remotion';
import {DailyTiming, FPS, WeeklyTiming} from './types';

export const DAILY_DEFAULT_MAIN_FRAMES = Math.round(10.0 * FPS);
export const DAILY_MIN_MAIN_FRAMES = Math.round(4.0 * FPS);
export const DAILY_NARRATION_START_FRAME = 10;
export const DAILY_CLOSING_FRAMES = Math.round(2.5 * FPS);

export const WEEKLY_HOOK_FRAMES = 3 * FPS;
export const WEEKLY_MIN_HOOK_FRAMES = Math.round(2.0 * FPS);
export const WEEKLY_PRODUCT_FRAMES = Math.round(4.5 * FPS);
export const WEEKLY_MIN_PRODUCT_FRAMES = Math.round(2.8 * FPS);
export const WEEKLY_CLOSING_FRAMES = Math.round(2.5 * FPS);
export const WEEKLY_MIN_CLOSING_FRAMES = Math.round(2.0 * FPS);
export const WEEKLY_NARRATION_OFFSET = 8;
/** Soft target ceiling for WeeklyReel total duration (30s = 900f). */
export const WEEKLY_TARGET_MAX_FRAMES = 30 * FPS;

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
 * When narration is present, fit mainFrames directly to narration duration
 * (start offset + narration + short ~0.7s breathing room), avoiding dead air.
 */
export const dailyTiming = (narrationSeconds: number | null): DailyTiming => {
  if (narrationSeconds && narrationSeconds > 0) {
    const narrationFrames = Math.ceil(narrationSeconds * FPS);
    const tailPad = Math.round(0.7 * FPS);
    const mainFrames = Math.max(
      DAILY_MIN_MAIN_FRAMES,
      DAILY_NARRATION_START_FRAME + narrationFrames + tailPad,
    );
    return {
      mainFrames,
      closingFrames: DAILY_CLOSING_FRAMES,
      narrationStartFrame: DAILY_NARRATION_START_FRAME,
      narrationFrames,
    };
  }
  return {
    mainFrames: DAILY_DEFAULT_MAIN_FRAMES,
    closingFrames: DAILY_CLOSING_FRAMES,
    narrationStartFrame: DAILY_NARRATION_START_FRAME,
    narrationFrames: DAILY_DEFAULT_MAIN_FRAMES - DAILY_NARRATION_START_FRAME - 24,
  };
};

/**
 * segmentSeconds aligned as [hook, product1..N, closing]; null = default.
 * Fits each segment to its narration + breathing room, then trims padding
 * across segments if the total exceeds WEEKLY_TARGET_MAX_FRAMES (30s)
 * without cutting into actual narration audio.
 */
export const weeklyTiming = (
  productCount: number,
  segmentSeconds: (number | null)[],
  maxTotalFrames: number = WEEKLY_TARGET_MAX_FRAMES,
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

  // Soft ceiling: trim excess padding proportionally when total exceeds maxTotalFrames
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
