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
 * When a segment has narration, its length fits narration + breathing room.
 */
export const weeklyTiming = (
  productCount: number,
  segmentSeconds: (number | null)[],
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
      const frames = Math.max(
        minFrames,
        WEEKLY_NARRATION_OFFSET + nFrames + Math.round(tailPadSeconds * FPS),
      );
      return {frames, narrationFrames: nFrames};
    }
    return {
      frames: fallbackFrames,
      narrationFrames: fallbackFrames - WEEKLY_NARRATION_OFFSET - 15,
    };
  };

  const hook = fitSegment(0, WEEKLY_HOOK_FRAMES, WEEKLY_MIN_HOOK_FRAMES, 0.45);
  const products = Array.from({length: productCount}, (_, i) =>
    fitSegment(i + 1, WEEKLY_PRODUCT_FRAMES, WEEKLY_MIN_PRODUCT_FRAMES, 0.65),
  );
  const closing = fitSegment(
    productCount + 1,
    WEEKLY_CLOSING_FRAMES,
    WEEKLY_MIN_CLOSING_FRAMES,
    0.5,
  );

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
