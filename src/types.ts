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

export type TalkSpeaker = 'pochi' | 'listener';
export type TalkPose = 'point' | 'check' | 'search';
export type TalkTone = 'normal' | 'emphasis' | 'caution' | 'score';
export type TalkSiteSection =
  | 'hero'
  | 'plus'
  | 'minus'
  | 'reviews'
  | 'features'
  | 'compare'
  | 'summary'
  | 'pros'
  | 'cons'
  | 'recommended'
  | 'caution'
  | 'cospa';

export type TalkTurn = {
  /** 'pochi' (male host, yellow bubble) or 'listener' (female questioner, pink bubble) */
  speaker: TalkSpeaker;
  /** Spoken & displayed telop text synced to audio */
  text: string;
  /** Audio file path (render script stages absolute paths into public/staged/) */
  audio?: string;
  /** Duration in seconds (auto-probed via ffprobe / decodeAudioData when audio is set) */
  durationSec?: number;
  /** Optional upper TV-shopping board headline for this turn */
  boardTitle?: string;
  /** Optional big highlighted stat/keyword on the upper board (e.g. "約190g", "食洗機OK") */
  boardValue?: string;
  /** Optional 1-line subtext or honest caveat on the upper board */
  boardSub?: string;
  /** Optional Pochi pose override; auto-cycles by speaker/tone if omitted */
  pose?: TalkPose;
  /** Visual emphasis mode: 'score' triggers the Starburst + product spec card climax */
  tone?: TalkTone;
  /** Semantic section of amazon-hikaku.com to auto-scroll to (auto-measured from live DOM) */
  siteSection?: TalkSiteSection;
  /** Optional explicit scroll offset override (in mobile CSS px) when siteHtmlPath/siteUrl is enabled */
  siteScrollY?: number;
  /** Optional short status badge shown on the browser header bar (e.g. "採点内訳をチェック") */
  siteLabel?: string;
  /**
   * Optional big center-screen popup text for this turn (2026-12-24 trial).
   * Shown for ~1.2s at the turn start with a spring pop, then shrinks/fades.
   * Set only on climax turns (hook score, key plus point, first minus,
   * closing CTA) — 3-4 per reel. Omit = no popup; existing renders unchanged.
   */
  popup?: string;
  /**
   * Optional marker-line sweep across the popup text (2026-12-24 trial,
   * "保存して！" hook popup): a gold highlighter stroke is drawn left to
   * right over the lower half of the popup text shortly after it pops in.
   * Only meaningful together with `popup`. Omit = plain popup.
   */
  popupMarker?: boolean;
};

export type DailyTalkTiming = {
  turnFrames: number[];
  turnNarrationOffsets: number[];
  turnNarrationFrames: number[];
  closingFrames: number;
};

export type DailyTalkReelProps = {
  category: string;
  name1: string;
  name2?: string;
  score: number;
  /** Comma-formatted number only, e.g. "2,980" (displayed on card only, never spoken) */
  price: string;
  /** Giant 0..3s hook headline shown on the opening billboard (defaults to dialogue[0].text) */
  hookHeadline?: string;
  /** Pulsing yellow teaser badge on the opening billboard (e.g. "パッキン外さずOK!?") */
  hookBadge?: string;
  /** Name chip for the female questioner (default: "聞き手") */
  listenerName?: string;
  /** Ordered TV-shopping Q&A turns (first turn = hook, last turn tone='score' = climax) */
  dialogue: TalkTurn[];
  /** Optional two-choice comment question shown on the climax card */
  question?: string;
  /**
   * Telop motion effects trial (2026-12-24): score count-up on hook/score
   * turns, short horizontal shake on the first minus turn, shine sweep on
   * the closing CTA bubble. Default off; existing renders are unchanged.
   */
  telopEffects?: boolean;
  /**
   * Cover thumbnail variant (2026-12-25, variant 'b' adopted for daily):
   * 'a' = huge product name + generic category pictogram + keyword line;
   * 'b' = A plus a full-width category colour band with a huge category
   * label. Omit = legacy cover (weekly/reference only).
   */
  coverVariant?: 'a' | 'b';
  /** Short category label for the cover (e.g. "ダウンジャケット"); falls back to category. */
  coverCategoryLabel?: string;
  /** Generic category pictogram key for the cover (never a product likeness). */
  coverIcon?: CoverIconKey;
  /** One-line selling keyword for the cover; falls back to hookBadge. */
  coverKeyword?: string;
  /** Explicit cover name lines (brand / product); falls back to name1. */
  coverNameLines?: string[];
  /** Accent colour (hex) for cover variant 'b'; auto-picked from coverIcon if omitted. */
  coverAccent?: string;
  /**
   * Cover-intro hook trial (2026-12-26): show the cover thumbnail
   * (coverVariant) full-screen for the first ~2s of the reel, then
   * fade/zoom out into the site walkthrough, so the product, category
   * and score read the moment the reel opens. The hook score count-up is delayed until after the
   * transition; the hook popup is omitted in this form. Requires
   * coverVariant; default off, existing renders unchanged.
   */
  coverIntro?: boolean;
  /** Optional closing CTA text */
  ctaText?: string;
  /** Optional extra closing audio after the final dialogue turn */
  ctaAudio?: string;
  /** Optional closing audio duration in seconds */
  ctaDurationSec?: number;
  /** Audio filename under public/. Default "bgm-theme.mp3". */
  bgm?: string;
  /** Explicit total duration; render script fills this from ffprobe. */
  durationInFrames?: number;
  /** Live amazon-hikaku.com product detail URL (fetched & sanitized by render.mjs with zero Amazon images) */
  siteUrl?: string;
  /** Relative path under public/ to sanitized site HTML (auto-populated by render.mjs when siteUrl is set) */
  siteHtmlPath?: string;
  /** Injected by calculateMetadata. */
  _timing?: DailyTalkTiming;
};

export type CoverIconKey =
  | 'jacket'
  | 'earbuds'
  | 'bottle'
  | 'watch'
  | 'game'
  | 'cosmetics'
  | 'appliance'
  | 'food'
  | 'toy'
  | 'shoes'
  | 'bag'
  | 'smartphone'
  | 'book'
  | 'kitchen'
  | 'camera'
  | 'battery'
  | 'clothing'
  | 'chair'
  | 'generic';

export type CompareItem = {
  /** Short unique key referenced by CompareTalkTurn.focus (e.g. "a", "b", "c") */
  id: string;
  /** Optional short badge shown on the card (e.g. "定番", "新作", "コスパ", "高音質") */
  badge?: string;
  /** Main product name line (short brand/model) */
  name1: string;
  /** Optional second line (model number / key spec) */
  name2?: string;
  /** Investigation score 0..100 */
  score: number;
  /** Comma-formatted digits only, e.g. "14,990" (visual only, never spoken) */
  price: string;
  /** Short strongest selling point (~18 chars) */
  point: string;
  /** Optional honest caveat / trade-off (~22 chars) */
  caution?: string;
  /** Optional per-item pictogram override */
  coverIcon?: CoverIconKey;
};

export type CompareTalkTurn = {
  /** Currently Pochi-only ('pochi'), keeping TalkTurn schema compatibility */
  speaker: TalkSpeaker;
  /** Spoken & displayed telop text synced to audio (never include prices) */
  text: string;
  /** Audio file path (render script stages absolute paths into public/staged/) */
  audio?: string;
  /** Duration in seconds (auto-probed via ffprobe / decodeAudioData when audio is set) */
  durationSec?: number;
  /**
   * Which card state to show in the upper comparison stage:
   * - 'all': all items side-by-side / stacked (opening comparison or overview)
   * - 'verdict': final score & winner / recommendation board
   * - item.id (e.g. 'a', 'b', 'c'): zoom-focus that item with highlight board
   */
  focus?: 'all' | 'verdict' | string;
  /** Optional upper highlight label for this turn (e.g. "最大の強み", "注意点") */
  highlightLabel?: string;
  /** Optional big highlighted keyword/value (e.g. "最大48時間", "aptX非対応") */
  highlightValue?: string;
  /** Optional 1-line supporting note */
  highlightSub?: string;
  /** Optional Pochi pose override */
  pose?: TalkPose;
  /** Visual emphasis mode: 'score' triggers Starburst/confetti climax; 'caution' adds warning tag & bubble shake */
  tone?: TalkTone;
  /** Optional big center-screen popup text (~1.2s spring pop) */
  popup?: string;
  /** Optional gold highlighter sweep across the popup text */
  popupMarker?: boolean;
};

export type CompareTalkReelProps = {
  category: string;
  /** Giant cover & hook headline (e.g. "Anker vs Sony どっちが買い？") */
  headline: string;
  /** Optional top pill badge (e.g. "2商品ガチ比較", "厳選3選") */
  badge?: string;
  /** Short category label for the cover band; falls back to category */
  coverCategoryLabel?: string;
  /** Generic category pictogram key for the cover (never a product likeness) */
  coverIcon?: CoverIconKey;
  /** Accent colour (hex) for the cover category band */
  coverAccent?: string;
  /** One-line keyword pill on the cover (never include prices) */
  coverKeyword?: string;
  /** Show animated cover-intro assembly for the first ~2s (default true) */
  coverIntro?: boolean;
  /** 2 or 3 products to compare */
  items: CompareItem[];
  /** Ordered narration turns (first = hook, last tone='score' = verdict/CTA) */
  dialogue: CompareTalkTurn[];
  /** Optional verdict headline shown on focus='verdict' turns */
  verdictLabel?: string;
  /** Optional closing CTA text */
  ctaText?: string;
  /** Optional extra closing audio after the final dialogue turn */
  ctaAudio?: string;
  /** Optional closing audio duration in seconds */
  ctaDurationSec?: number;
  /** Audio filename under public/. Default "bgm-theme.mp3". */
  bgm?: string;
  /** Explicit total duration; render script fills this from ffprobe. */
  durationInFrames?: number;
  /** Injected by calculateMetadata. */
  _timing?: DailyTalkTiming;
};
