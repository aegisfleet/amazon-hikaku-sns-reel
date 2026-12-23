import {staticFile} from 'remotion';
import {DailyTalkTiming, DailyTiming, FPS, TalkTurn, WeeklyTiming} from './types';

export const DAILY_DEFAULT_HOOK_FRAMES = Math.round(2.4 * FPS);
export const DAILY_MIN_HOOK_FRAMES = Math.round(1.8 * FPS);
export const DAILY_HOOK_NARRATION_OFFSET = 4;

export const DAILY_DEFAULT_MAIN_FRAMES = Math.round(6.5 * FPS);
export const DAILY_MIN_MAIN_FRAMES = Math.round(4.0 * FPS);
export const DAILY_NARRATION_START_FRAME = 10;

export const DAILY_DEFAULT_CAUTION_FRAMES = Math.round(3.6 * FPS);
export const DAILY_MIN_CAUTION_FRAMES = Math.round(2.6 * FPS);
export const DAILY_CAUTION_NARRATION_OFFSET = 8;

export const DAILY_CLOSING_FRAMES = Math.round(2.8 * FPS);
export const DAILY_MIN_CLOSING_FRAMES = Math.round(2.5 * FPS);
export const DAILY_CLOSING_NARRATION_OFFSET = 6;

export const WEEKLY_HOOK_FRAMES = 3 * FPS;
export const WEEKLY_MIN_HOOK_FRAMES = Math.round(2.0 * FPS);
export const WEEKLY_PRODUCT_FRAMES = Math.round(4.5 * FPS);
export const WEEKLY_MIN_PRODUCT_FRAMES = Math.round(2.8 * FPS);
export const WEEKLY_CLOSING_FRAMES = Math.round(2.8 * FPS);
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

export type DailyAudioSlots = {
  hookSec: number | null;
  reasonSec: number | null;
  /** Per-point narration seconds when props.points is used. */
  pointSecs?: (number | null)[];
  cautionSec: number | null;
  questionSec?: number | null;
  closingSec: number | null;
};

/**
 * Fits DailyReel acts ([hook?, reason, caution?, question?, closing]) directly
 * to each scene's narration duration.
 */
export const dailyTiming = (
  hasHook: boolean,
  hasCaution: boolean,
  slots: DailyAudioSlots = {
    hookSec: null,
    reasonSec: null,
    pointSecs: undefined,
    cautionSec: null,
    closingSec: null,
  },
  hasQuestion: boolean = false,
): DailyTiming => {
  const hookFrames = !hasHook
    ? 0
    : slots.hookSec && slots.hookSec > 0
      ? Math.max(
          DAILY_MIN_HOOK_FRAMES,
          DAILY_HOOK_NARRATION_OFFSET +
            Math.ceil(slots.hookSec * FPS) +
            Math.round(0.4 * FPS),
        )
      : DAILY_DEFAULT_HOOK_FRAMES;

  const hookNarrationFrames =
    slots.hookSec && slots.hookSec > 0
      ? Math.ceil(slots.hookSec * FPS)
      : Math.max(1, hookFrames - DAILY_HOOK_NARRATION_OFFSET - 10);

  const pointFrames =
    slots.pointSecs && slots.pointSecs.length > 1
      ? slots.pointSecs.map((sec, i) => {
          const lead = i === 0 ? DAILY_NARRATION_START_FRAME : 6;
          const narration =
            sec && sec > 0 ? Math.ceil(sec * FPS) : Math.round(4 * FPS);
          return lead + narration + 15;
        })
      : [];
  const mainFrames =
    pointFrames.length > 0
      ? pointFrames.reduce((a, b) => a + b, 0)
      : slots.reasonSec && slots.reasonSec > 0
        ? Math.max(
            DAILY_MIN_MAIN_FRAMES,
            DAILY_NARRATION_START_FRAME +
              Math.ceil(slots.reasonSec * FPS) +
              Math.round(0.7 * FPS),
          )
        : DAILY_DEFAULT_MAIN_FRAMES;

  const narrationFrames =
    slots.reasonSec && slots.reasonSec > 0
      ? Math.ceil(slots.reasonSec * FPS)
      : DAILY_DEFAULT_MAIN_FRAMES - DAILY_NARRATION_START_FRAME - 18;

  const cautionFrames = !hasCaution
    ? 0
    : slots.cautionSec && slots.cautionSec > 0
      ? Math.max(
          DAILY_MIN_CAUTION_FRAMES,
          DAILY_CAUTION_NARRATION_OFFSET +
            Math.ceil(slots.cautionSec * FPS) +
            Math.round(0.6 * FPS),
        )
      : DAILY_DEFAULT_CAUTION_FRAMES;

  const cautionNarrationFrames =
    slots.cautionSec && slots.cautionSec > 0
      ? Math.ceil(slots.cautionSec * FPS)
      : Math.max(1, cautionFrames - DAILY_CAUTION_NARRATION_OFFSET - 14);

  // Two-choice question (2026-12-21 trial): shown/spoken at the start of
  // the closing act, then the fixed CTA follows.
  const questionNarrationFrames =
    slots.questionSec && slots.questionSec > 0
      ? Math.ceil(slots.questionSec * FPS)
      : Math.round(2.2 * FPS);
  const questionFrames = hasQuestion
    ? DAILY_CLOSING_NARRATION_OFFSET +
      questionNarrationFrames +
      Math.round(0.4 * FPS)
    : 0;
  const closingNarrationOffset =
    questionFrames + DAILY_CLOSING_NARRATION_OFFSET;
  const closingFrames =
    slots.closingSec && slots.closingSec > 0
      ? Math.max(
          DAILY_MIN_CLOSING_FRAMES + questionFrames,
          closingNarrationOffset +
            Math.ceil(slots.closingSec * FPS) +
            Math.round(0.5 * FPS),
        )
      : DAILY_CLOSING_FRAMES + questionFrames;

  return {
    hookFrames,
    mainFrames,
    pointFrames,
    cautionFrames,
    questionFrames,
    closingFrames,
    hookNarrationOffset: DAILY_HOOK_NARRATION_OFFSET,
    hookNarrationFrames,
    narrationStartFrame: DAILY_NARRATION_START_FRAME,
    narrationFrames,
    cautionNarrationOffset: DAILY_CAUTION_NARRATION_OFFSET,
    cautionNarrationFrames,
    questionNarrationOffset: DAILY_CLOSING_NARRATION_OFFSET,
    questionNarrationFrames: hasQuestion ? questionNarrationFrames : 0,
    closingNarrationOffset,
  };
};

export const dailyTotalFrames = (t: DailyTiming): number =>
  t.hookFrames + t.mainFrames + t.cautionFrames + t.closingFrames;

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

export const TALK_TURN_LEAD_FRAMES = 4;
export const TALK_TURN_TAIL_FRAMES = 8;
export const TALK_MIN_TURN_FRAMES = Math.round(1.5 * FPS);

/**
 * Computes frame-accurate timing for DailyTalkReel from per-turn audio durations
 * (falling back to natural Japanese speech rate ~6.5 chars/sec when audio is absent).
 */
export const dailyTalkTiming = (
  dialogue: TalkTurn[],
  hasCtaTail: boolean = false,
  ctaDurationSec?: number | null,
): DailyTalkTiming => {
  const turnFrames: number[] = [];
  const turnNarrationOffsets: number[] = [];
  const turnNarrationFrames: number[] = [];

  for (let i = 0; i < dialogue.length; i++) {
    const t = dialogue[i];
    const lead = i === 0 ? 4 : TALK_TURN_LEAD_FRAMES;
    const tail = t.tone === 'score' ? Math.round(0.6 * FPS) : TALK_TURN_TAIL_FRAMES;
    const estSec = Math.max(1.8, Math.min(6.5, t.text.trim().length / 6.5));
    const sec = t.durationSec && t.durationSec > 0 ? t.durationSec : estSec;
    const narFrames = Math.ceil(sec * FPS);
    const total = Math.max(TALK_MIN_TURN_FRAMES, lead + narFrames + tail);
    turnFrames.push(total);
    turnNarrationOffsets.push(lead);
    turnNarrationFrames.push(narFrames);
  }

  const closingFrames = hasCtaTail
    ? Math.max(
        Math.round(2.2 * FPS),
        4 + Math.ceil((ctaDurationSec && ctaDurationSec > 0 ? ctaDurationSec : 2.2) * FPS) + 12,
      )
    : 0;

  return {turnFrames, turnNarrationOffsets, turnNarrationFrames, closingFrames};
};

export const dailyTalkTotalFrames = (t: DailyTalkTiming): number =>
  t.turnFrames.reduce((a, b) => a + b, 0) + t.closingFrames;
