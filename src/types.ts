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
  rank?: number;
};

export type DailyTiming = {
  mainFrames: number;
  closingFrames: number;
  /** Frame when narration starts inside MainSegment */
  narrationStartFrame: number;
  /** Duration of narration in frames (defaults to mainFrames - narrationStartFrame - 18) */
  narrationFrames: number;
};

export type DailyReelProps = ProductProps & {
  /** Audio filename under public/. Optional; BGM-only when omitted. */
  narration?: string;
  /** Audio filename under public/. Default "bgm-theme.mp3". */
  bgm?: string;
  /** Narration duration in seconds; render script fills this from ffprobe. */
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
  products: ProductProps[];
  /**
   * Audio filenames under public/, aligned as
   * [hook, product1, ..., productN, closing]. Optional.
   */
  narrationSegments?: string[];
  bgm?: string;
  /** Per-segment durations in seconds, same alignment as narrationSegments. */
  segmentDurations?: (number | null)[];
  durationInFrames?: number;
  _timing?: WeeklyTiming;
};

export const FPS = 30;
