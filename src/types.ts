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
  /** Frame when reason narration starts inside MainSegment */
  narrationStartFrame: number;
  /** Duration of reason narration in frames */
  narrationFrames: number;
  /** Frame offset when closing narration starts inside Closing segment */
  closingNarrationOffset: number;
};

export type DailyReelProps = ProductProps & {
  /**
   * Audio filenames under public/, aligned as [reason, closing] (preferred).
   * Matches WeeklyReel's narrationSegments convention.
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
