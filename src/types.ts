export type ProductProps = {
  category: string;
  name1: string;
  name2?: string;
  score: number;
  /** Comma-formatted number only, e.g. "28,709" */
  price: string;
  /** Filename under public/ (render script stages absolute paths there) */
  illustration: string;
  /** Reason telop text (~30 chars). Narration explains the same reason. */
  reason: string;
  /** Optional opening hook question/angle for DailyReel Act 1. */
  hook?: string;
  /** Optional honest caveat / comparison note for DailyReel Act 3. */
  caution?: string;
  /** Optional custom CTA text for Closing. */
  ctaText?: string;
  rank?: number;
};

export type DailyTiming = {
  hookFrames: number;
  mainFrames: number;
  /** Per-point scene lengths inside the main act (presentation points). */
  pointFrames: number[];
  cautionFrames: number;
  /** Frames allotted to the optional two-choice question before the CTA. */
  questionFrames: number;
  closingFrames: number;
  hookNarrationOffset: number;
  hookNarrationFrames: number;
  narrationStartFrame: number;
  narrationFrames: number;
  cautionNarrationOffset: number;
  cautionNarrationFrames: number;
  questionNarrationOffset: number;
  questionNarrationFrames: number;
  closingNarrationOffset: number;
};

export type DailyReelProps = ProductProps & {
  /**
   * Optional generated hook clip (filename under public/, render script stages
   * absolute paths there). When set, Act 1 shows this video in the teaser
   * frame instead of the product illustration (2026-12-14).
   */
  hookVideo?: string;
  /**
   * Presentation points (telops, 2-3) shown one by one in the main act.
   * When set, narrationSegments align as [hook?, ...points, caution?, closing]
   * and `reason` should mirror points[0] for cover/legacy use.
   */
  points?: string[];
  /**
   * Optional two-choice question telop shown at the start of the closing
   * act, before the fixed CTA (comment-prompt trial, 2026-12-21).
   * When set, narrationSegments align as
   * [hook?, ...points, caution?, question, closing].
   */
  question?: string;
  /**
   * Audio filenames under public/, aligned to the active scenes in order:
   * - With hook, caution & question: [hook, reason, caution, question, closing]
   * - With hook & caution: [hook, reason, caution, closing]
   * - With hook only:      [hook, reason, closing]
   * - With caution only:   [reason, caution, closing]
   * - Plain (2-act):       [reason, closing]
   */
  narrationSegments?: string[];
  /** Per-segment durations in seconds, same alignment as narrationSegments. */
  segmentDurations?: (number | null)[];
  /** Legacy single reason-only audio filename (kept for backward compatibility). */
  narration?: string;
  /** Audio filename under public/. Default "bgm-theme.mp3". */
  bgm?: string;
  /** Legacy narration duration in seconds; render script fills this from ffprobe. */
  narrationSeconds?: number;
  /** Explicit total duration; render script fills this from ffprobe. */
  durationInFrames?: number;
  /** Injected by calculateMetadata. */
  _timing?: DailyTiming;
};

export type WeeklyTiming = {
  hookFrames: number;
  productFrames: number[];
  closingFrames: number;
  hookNarrationFrames: number;
  productNarrationFrames: number[];
  closingNarrationFrames: number;
};

export type WeeklyReelProps = {
  periodLabel: string;
  /** 'best' (Saturday) or 'worst' (Sunday low-score edition). Default 'best'. */
  variant?: 'best' | 'worst';
  /** Closing card text. Defaults to the Saturday best-5 wording. */
  closingText?: string;
  products: ProductProps[];
  /**
   * Audio filenames under public/, aligned as
   * [hook, product1, ..., productN, closing] in rank order (1..N).
   * Presentation is a countdown (lowest rank first, Rank 1 last);
   * each product's narration follows it. Optional.
   */
  narrationSegments?: string[];
  bgm?: string;
  /** Per-segment durations in seconds, same alignment as narrationSegments. */
  segmentDurations?: (number | null)[];
  durationInFrames?: number;
  _timing?: WeeklyTiming;
};

export const FPS = 30;
