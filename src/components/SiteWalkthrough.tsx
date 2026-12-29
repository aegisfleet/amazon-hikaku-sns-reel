import React, {useEffect, useRef, useState} from 'react';
import {
  Img,
  continueRender,
  delayRender,
  interpolate,
  spring,
  staticFile,
  useVideoConfig,
} from 'remotion';
import {AudioWaveBars} from './Motion';
import {Starburst} from './Starburst';
import {FONT_FAMILY, GOLD, NAVY, RED, WHITE, YELLOW} from '../theme';
import {DailyTalkReelProps, TalkPose, TalkSiteSection, TalkTurn} from '../types';

const POCHI_BUBBLE_BG = '#FFF8D6';
const LISTENER_BUBBLE_BG = '#FFE4EE';
const LISTENER_CHIP_BG = '#E11D48';
const POCHI_CARD_BG = '#EFECE2';

const POSE_SRC: Record<TalkPose, string> = {
  point: 'pochi-point.webp',
  check: 'pochi-check.webp',
  search: 'pochi-search.webp',
};

const pickPose = (turn: TalkTurn, index: number): TalkPose => {
  if (turn.pose) return turn.pose;
  if (turn.speaker === 'listener') return 'search';
  if (turn.tone === 'score') return 'check';
  if (turn.tone === 'caution') return 'search';
  if (index === 0) return 'point';
  return index % 2 === 1 ? 'point' : 'check';
};

type SectionOffsets = Partial<Record<TalkSiteSection, number>>;

/**
 * Scroll positioning (2026-12-23 user feedback): a section must arrive from
 * slightly ABOVE its top and drift down gradually, so the section heading /
 * first item is still on screen when the listener's question turn ends.
 * Previously the lead-in pad was only 18-24 CSS px while each turn drifted
 * 24px, so after the listener turn the section top had already scrolled off.
 * Now: arrive SECTION_LEAD_PX above the section top, drift DRIFT_PX_PER_TURN
 * per turn, capped at MAX_SECTION_DRIFT_PX within one section run. With the
 * usual listener+pochi pair the section top ends 56-28=28 CSS px (56 display
 * px at 2x) below the viewport top — still clearly visible.
 * All values are CSS px inside the iframe (displayed at 2x).
 */
const SECTION_LEAD_PX = 56;
const DRIFT_PX_PER_TURN = 14;
const MAX_SECTION_DRIFT_PX = 28;

const findHeadingByText = (doc: Document, keywords: string[]): HTMLElement | null => {
  const headings = Array.from(doc.querySelectorAll('h2, h3')) as HTMLElement[];
  for (const kw of keywords) {
    const match = headings.find((el) => (el.textContent || '').includes(kw));
    if (match) return match;
  }
  return null;
};

/**
 * Measure exact CSS pixel Y offsets of semantic sections directly from the
 * live sanitized amazon-hikaku.com DOM inside the iframe. Works for ANY product page.
 */
const measureSectionOffsets = (doc: Document, win: Window): SectionOffsets => {
  const topOf = (el: Element | null, pad = 16): number | undefined => {
    if (!el) return undefined;
    const rect = el.getBoundingClientRect();
    return Math.max(0, Math.round(rect.top + win.scrollY - pad));
  };

  return {
    hero: 0,
    plus:
      topOf(doc.querySelector('.hero-score-plus'), SECTION_LEAD_PX) ??
      topOf(doc.querySelector('.hero-score-rationale'), SECTION_LEAD_PX) ??
      182,
    minus:
      topOf(doc.querySelector('.hero-score-minus'), SECTION_LEAD_PX) ??
      topOf(doc.querySelector('.cons-card'), SECTION_LEAD_PX) ??
      524,
    reviews:
      topOf(findHeadingByText(doc, ['購入者の声', 'ユーザーレビュー']), SECTION_LEAD_PX) ??
      topOf(doc.querySelector('.pros-cons-grid'), SECTION_LEAD_PX) ??
      1308,
    features:
      topOf(findHeadingByText(doc, ['商品の特徴']), SECTION_LEAD_PX) ??
      topOf(doc.querySelector('.feature-grid'), SECTION_LEAD_PX) ??
      878,
    compare:
      topOf(findHeadingByText(doc, ['競合商品との比較']), SECTION_LEAD_PX) ??
      topOf(doc.querySelector('.competitor-cards'), SECTION_LEAD_PX) ??
      1858,
    summary:
      topOf(findHeadingByText(doc, ['まとめ']), SECTION_LEAD_PX) ?? 0,
    // 2026-12-24 section-order prototype (user-proposed order): the hero card
    // itself contains プラス値 -> マイナス値 -> こんな方におすすめ
    // (.hero-eval-pros) -> 購入時の注意点 (.hero-eval-cons), and 購入者の声
    // sits far below in ユーザーレビュー, so the narrative
    // hero -> plus -> minus -> recommended -> caution -> reviews scrolls
    // strictly top-to-bottom. pros/cons (ユーザーレビュー内の良い点/気になる点)
    // are kept only for backward compatibility and are not used in this flow.
    pros:
      topOf(doc.getElementById('-良い点'), SECTION_LEAD_PX) ??
      topOf(findHeadingByText(doc, ['良い点']), SECTION_LEAD_PX),
    cons:
      topOf(doc.getElementById('-気になる点'), SECTION_LEAD_PX) ??
      topOf(findHeadingByText(doc, ['気になる点']), SECTION_LEAD_PX),
    recommended:
      topOf(doc.querySelector('.hero-eval-pros'), SECTION_LEAD_PX) ??
      topOf(doc.getElementById('こんな方におすすめ'), SECTION_LEAD_PX) ??
      topOf(findHeadingByText(doc, ['こんな方におすすめ']), SECTION_LEAD_PX),
    caution:
      topOf(doc.querySelector('.hero-eval-cons'), SECTION_LEAD_PX) ??
      topOf(doc.getElementById('注意点'), SECTION_LEAD_PX) ??
      topOf(findHeadingByText(doc, ['注意点']), SECTION_LEAD_PX),
    cospa:
      topOf(doc.getElementById('コスパ評価'), SECTION_LEAD_PX) ??
      topOf(findHeadingByText(doc, ['コスパ評価']), SECTION_LEAD_PX),
  };
};

const inferSection = (turn: TalkTurn, index: number, totalTurns: number): TalkSiteSection => {
  if (turn.siteSection) return turn.siteSection;
  if (index === 0) return 'hero';
  if (turn.tone === 'caution') return 'minus';
  if (turn.tone === 'score') return 'reviews';
  if (index <= 2) return 'plus';
  if (index < totalTurns - 1) return 'minus';
  return 'reviews';
};

export const resolveTurnScrollY = (
  turn: TalkTurn,
  index: number,
  totalTurns: number,
  offsets: SectionOffsets,
): number => {
  if (typeof turn.siteScrollY === 'number' && Number.isFinite(turn.siteScrollY)) {
    return Math.max(0, turn.siteScrollY);
  }
  const section = inferSection(turn, index, totalTurns);
  const measured = offsets[section];
  if (typeof measured === 'number' && Number.isFinite(measured)) {
    return measured;
  }
  const fallback: Record<TalkSiteSection, number> = {
    hero: 0,
    plus: 182,
    minus: 524,
    reviews: 1308,
    features: 878,
    compare: 1858,
    summary: 0,
    pros: 1500,
    cons: 1750,
    // Hero-card blocks sit between minus and reviews in visual order.
    recommended: 800,
    caution: 1000,
    cospa: 3700,
  };
  return fallback[section];
};

/**
 * Computes strictly monotonic (always downward, never jumping back up) start/target/end
 * scroll Y coordinates for every dialogue turn. Even when two consecutive turns share
 * the same `siteSection` (e.g. listener asks -> Pochi explains), the second turn continues
 * seamlessly downward from the exact Y where the previous turn finished its drift.
 */
const computeMonotonicScrollPlan = (
  dialogue: TalkTurn[],
  offsets: SectionOffsets,
): Array<{startY: number; targetY: number; driftPx: number; endY: number}> => {
  const plan: Array<{startY: number; targetY: number; driftPx: number; endY: number}> = [];
  let cursorY = 0;
  let prevSection: TalkSiteSection | null = null;
  let sectionAnchorY = 0;
  for (let i = 0; i < dialogue.length; i++) {
    const rawTarget = resolveTurnScrollY(dialogue[i], i, dialogue.length, offsets);
    const section = inferSection(dialogue[i], i, dialogue.length);
    if (section !== prevSection) {
      // New section run: anchor the drift cap at this section's arrival Y
      // (SECTION_LEAD_PX above the section top) so cumulative drift can
      // never push the section top off screen, however many turns follow.
      sectionAnchorY = rawTarget;
      prevSection = section;
    }
    const startY = i === 0 ? rawTarget : cursorY;
    const targetY = Math.max(startY, rawTarget);
    const wantedDriftPx = i === 0 ? 8 : DRIFT_PX_PER_TURN;
    const endY = Math.max(
      targetY,
      Math.min(targetY + wantedDriftPx, sectionAnchorY + MAX_SECTION_DRIFT_PX),
    );
    plan.push({startY, targetY, driftPx: endY - targetY, endY});
    cursorY = endY;
  }
  return plan;
};

const formatDisplayUrl = (siteUrl?: string): string => {
  if (!siteUrl) return 'www.amazon-hikaku.com';
  return siteUrl.replace(/^https?:\/\//, '').replace(/\/$/, '');
};

const pickCompactBubbleFontSize = (text: string): number => {
  const len = text.trim().length;
  if (len <= 24) return 47;
  if (len <= 36) return 43;
  if (len <= 50) return 38;
  return 34;
};

/**
 * Live Site Walkthrough Stage (100% Amazon-TOS safe: renders sanitized amazon-hikaku.com
 * HTML/CSS with ZERO Amazon product images inside a full-width smartphone browser frame).
 *
 * Layout calibrated to real Instagram Reels UI:
 * - Upper half (y=204..1118): FULL WIDTH x=36..1044 (width=1008), since IG right icons
 *   only begin in the lower-right half (y >= 1100).
 * - Lower half (y=1134..1540): LEFT-ALIGNED x=36..892 (width=856), strictly clear of
 *   IG lower-right icons (x >= 910) and bottom caption bar (y >= 1560).
 */
export const SiteWalkthroughStage: React.FC<{
  props: DailyTalkReelProps;
  turn: TalkTurn;
  prevTurn?: TalkTurn;
  turnIndex: number;
  totalTurns: number;
  localFrame: number;
  turnFrames: number;
  narrationFrames: number;
  listenerName: string;
  isStill?: boolean;
}> = ({
  props,
  turn,
  prevTurn,
  turnIndex,
  totalTurns,
  localFrame,
  turnFrames,
  narrationFrames,
  listenerName,
  isStill = false,
}) => {
  const {fps} = useVideoConfig();
  const isPochi = turn.speaker === 'pochi';
  const isHook = turnIndex === 0;
  const isScore = turn.tone === 'score';
  const isCaution =
    turn.tone === 'caution' ||
    turn.siteSection === 'minus' ||
    turn.siteSection === 'cons' ||
    turn.siteSection === 'caution';
  const pose = pickPose(turn, turnIndex);
  const section = inferSection(turn, turnIndex, totalTurns);

  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const [iframeHandle] = useState(() =>
    props.siteHtmlPath ? delayRender('Loading sanitized site page') : null,
  );
  const [sectionOffsets, setSectionOffsets] = useState<SectionOffsets>({});
  const [iframeReady, setIframeReady] = useState(false);

  // Strictly monotonic downward scroll plan (never jumps back up across speaker turns)
  const scrollPlan = computeMonotonicScrollPlan(props.dialogue, sectionOffsets);
  const turnScroll = scrollPlan[turnIndex] ?? {
    startY: 0,
    targetY: 0,
    driftPx: DRIFT_PX_PER_TURN,
    endY: DRIFT_PX_PER_TURN,
  };

  const scrollSpring = isStill
    ? 1
    : spring({
        frame: localFrame,
        fps,
        config: {damping: 18, stiffness: 105},
        durationInFrames: 24,
      });
  const readingDrift = isStill
    ? 0
    : interpolate(localFrame, [0, Math.max(1, turnFrames)], [0, turnScroll.driftPx], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      });
  const currentScrollY =
    interpolate(scrollSpring, [0, 1], [turnScroll.startY, turnScroll.targetY]) + readingDrift;

  useEffect(() => {
    if (!iframeReady) return;
    const win = iframeRef.current?.contentWindow;
    if (win) {
      win.scrollTo(0, Math.round(currentScrollY));
    }
  }, [currentScrollY, iframeReady]);

  const handleIframeLoad = () => {
    const win = iframeRef.current?.contentWindow;
    const doc = iframeRef.current?.contentDocument;
    if (win && doc) {
      const measured = measureSectionOffsets(doc, win);
      setSectionOffsets(measured);
      const initialPlan = computeMonotonicScrollPlan(props.dialogue, measured);
      const initialY = initialPlan[turnIndex]?.targetY ?? 0;
      win.scrollTo(0, Math.round(initialY));
    }
    setIframeReady(true);
    if (iframeHandle !== null) {
      continueRender(iframeHandle);
    }
  };

  const bannerPop = isStill
    ? 1
    : spring({
        frame: localFrame,
        fps,
        config: {damping: 14, stiffness: 240},
        durationInFrames: 12,
      });
  const badgeSlam = isStill
    ? 1
    : spring({
        frame: Math.max(0, localFrame - 4),
        fps,
        config: {damping: 11, stiffness: 260},
        durationInFrames: 18,
      });

  const talkBounce =
    isStill || !isPochi ? 0 : Math.abs(Math.sin(localFrame * 0.42)) * -8;
  const talkTilt =
    isStill || !isPochi ? (isPochi ? 0 : -2) : Math.sin(localFrame * 0.25) * 2;

  // Telop motion effects (2026-12-24 trial, props.telopEffects opt-in):
  // 1) score count-up on hook/score turns, 2) short shake on the first
  // minus turn, 3) shine sweep across the closing CTA bubble.
  const fx = Boolean(props.telopEffects) && !isStill;
  // With the cover-intro hook (props.coverIntro), the first ~2.6s are
  // covered by the thumbnail, so the hook count-up runs after the
  // transition instead of underneath it.
  const countStart = isHook && props.coverIntro && props.coverVariant ? 80 : 4;
  const countProgress =
    fx && (isHook || isScore)
      ? interpolate(localFrame, [countStart, countStart + 30], [0, 1], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        })
      : 1;
  const easedCount = 1 - Math.pow(1 - countProgress, 3);
  const displayScore = Math.round(props.score * easedCount);
  const isFirstMinus =
    section === 'minus' &&
    !props.dialogue
      .slice(0, turnIndex)
      .some((t) => t.siteSection === 'minus' || t.siteSection === 'cons');
  const shakeX =
    fx && isFirstMinus && localFrame < 16
      ? Math.sin(localFrame * 2.4) * 10 * (1 - localFrame / 16)
      : 0;
  const shineProgress =
    fx && isScore
      ? interpolate(localFrame, [10, 40], [0, 1], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        })
      : -1;

  // Center-screen big-text popup (2026-12-24 trial, turn.popup opt-in):
  // springs in at the turn start, holds briefly, then shrinks/fades so the
  // site screen and bubble are covered for ~1.2s at most.
  const popupText = !isStill ? turn.popup?.trim() : undefined;
  const popupIn = popupText
    ? spring({
        frame: Math.max(0, localFrame - 4),
        fps,
        config: {damping: 10, stiffness: 260},
        durationInFrames: 16,
      })
    : 0;
  const popupOut = popupText
    ? interpolate(localFrame, [34, 44], [0, 1], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      })
    : 1;
  const popupScale =
    interpolate(popupIn, [0, 1], [0.3, 1]) * interpolate(popupOut, [0, 1], [1, 0.65]);
  const popupOpacity = Math.min(1, popupIn * 1.6) * (1 - popupOut);
  // Marker-line sweep for the hook "保存して！" popup (2026-12-24 trial):
  // gold highlighter stroke drawn left to right after the pop-in settles,
  // completing before the popup starts fading out (frame 34).
  const popupMarker = Boolean(popupText && turn.popupMarker);
  const markerProgress = popupMarker
    ? interpolate(localFrame, [12, 28], [0, 1], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      })
    : 0;
  const popupColors = popupMarker
    ? {bg: NAVY, fg: WHITE}
    : section === 'minus' || section === 'cons' || section === 'caution'
      ? {bg: RED, fg: WHITE}
      : isScore
        ? {bg: GOLD, fg: NAVY}
        : isHook
          ? {bg: RED, fg: WHITE}
          : {bg: NAVY, fg: YELLOW};

  const text = turn.text.trim();
  const revealRatio = isStill
    ? 1
    : interpolate(localFrame, [2, Math.max(8, narrationFrames - 4)], [0.08, 1], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      });
  const visibleChars = Math.max(1, Math.ceil(text.length * revealRatio));
  const bubbleFontSize = pickCompactBubbleFontSize(text);

  const sectionTagMap: Record<TalkSiteSection, string> = {
    hero: '本日の紹介',
    plus: '＋ プラス評価（良いところ）',
    minus: '− マイナス評価（注意点）',
    reviews: '🗣️ 実際に使った人の感想',
    features: '📦 商品の特徴',
    compare: '⚔️ ライバル比較',
    summary: '🎯 まとめ・総評',
    pros: '👍 良いところ',
    cons: '👎 悪いところ',
    recommended: '🎯 こんな方におすすめ',
    caution: '⚠️ 購入時の注意点',
    cospa: '🎯 まとめ・コスパ評価',
  };

  const calloutLabel = turn.siteLabel?.trim() || sectionTagMap[section];
  const hookHeadline = (
    props.hookHeadline ||
    `今日は「${props.name1}」の紹介です！`
  ).trim();

  return (
    <div
      style={{
        position: 'absolute',
        left: 36,
        top: 216,
        width: 1008, // Full width x=36..1044 for the upper half!
        height: 1344, // y=216..1560 (just above IG bottom caption zone y>=1560)
        fontFamily: FONT_FAMILY,
      }}
    >
      {/* 1. Full-Width Top Banner (y=204..320, x=36..1044) */}
      <div
        style={{
          position: 'relative',
          width: '100%',
          height: 116,
          backgroundColor: NAVY,
          borderRadius: 24,
          border: `5px solid ${GOLD}`,
          padding: '10px 24px',
          boxSizing: 'border-box',
          boxShadow: '0 14px 30px rgba(23,43,74,0.34)',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          gap: 6,
          transform: `scale(${interpolate(bannerPop, [0, 1], [0.96, 1])})`,
          opacity: bannerPop,
        }}
      >
        <div style={{display: 'flex', alignItems: 'center', gap: 12}}>
          <span
            style={{
              backgroundColor: isCaution ? '#F97316' : isHook ? RED : YELLOW,
              color: isCaution || isHook ? WHITE : NAVY,
              fontSize: 22,
              fontWeight: 800,
              padding: '3px 16px',
              borderRadius: 999,
              whiteSpace: 'nowrap',
            }}
          >
            {isHook ? '● 本日の徹底検証' : calloutLabel}
          </span>
          <span
            style={{
              color: GOLD,
              fontSize: 22,
              fontWeight: 800,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {props.category} ｜ 独自採点 {displayScore}点
          </span>
        </div>

        <div
          style={{
            color: WHITE,
            fontSize: isHook
              ? hookHeadline.length <= 24
                ? 38
                : 32
              : 34,
            fontWeight: 800,
            lineHeight: 1.2,
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
        >
          {isHook
            ? hookHeadline
            : isScore
              ? `総合 ${displayScore}点！ 参考価格 ¥${props.price}（調査時点）`
              : turn.boardValue
                ? `${turn.boardTitle ? `${turn.boardTitle}：` : ''}${turn.boardValue}`
                : turn.boardTitle || props.name1}
        </div>
      </div>

      {/* 2. Full-Width Real Sanitized amazon-hikaku.com Browser Frame (y=332..1118, x=36..1044) */}
      <div
        style={{
          position: 'relative',
          marginTop: 12,
          width: '100%',
          height: 692,
          borderRadius: 28,
          border: `6px solid ${NAVY}`,
          backgroundColor: '#0F172A',
          boxShadow: '0 22px 48px rgba(15,23,42,0.42)',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        {/* Browser Chrome Header */}
        <div
          style={{
            height: 48,
            backgroundColor: '#0F172A',
            padding: '0 18px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            flexShrink: 0,
            borderBottom: '2px solid #1E293B',
          }}
        >
          <div style={{display: 'flex', alignItems: 'center', gap: 7}}>
            <span style={{width: 11, height: 11, borderRadius: 99, backgroundColor: '#EF4444'}} />
            <span style={{width: 11, height: 11, borderRadius: 99, backgroundColor: '#F59E0B'}} />
            <span style={{width: 11, height: 11, borderRadius: 99, backgroundColor: '#22C55E'}} />
          </div>
          <div
            style={{
              flex: 1,
              backgroundColor: '#1E293B',
              color: '#E2E8F0',
              fontSize: 20,
              fontWeight: 700,
              padding: '4px 16px',
              borderRadius: 999,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              textAlign: 'center',
            }}
          >
            🔒 {formatDisplayUrl(props.siteUrl)}
          </div>
          <div
            style={{
              backgroundColor: '#16A34A',
              color: WHITE,
              fontSize: 18,
              fontWeight: 800,
              padding: '4px 14px',
              borderRadius: 999,
              whiteSpace: 'nowrap',
            }}
          >
            実データ画面
          </div>
        </div>

        {/* Full-Width Scrollable Real Site Viewport (996x726 at 2x Retina) */}
        <div
          style={{
            position: 'relative',
            flex: 1,
            width: '100%',
            backgroundColor: '#F1F5F9',
            overflow: 'hidden',
          }}
        >
          {props.siteHtmlPath ? (
            <iframe
              ref={iframeRef}
              src={staticFile(props.siteHtmlPath)}
              onLoad={handleIframeLoad}
              title="amazon-hikaku product detail"
              style={{
                position: 'absolute',
                left: 0,
                top: 0,
                width: 498, // 498 * 2 = 996px exact fit inside 1008 - 12px border
                height: 316, // 316 * 2 = 632px exact viewport height (692 frame - 48 chrome - 12 border)
                border: 'none',
                pointerEvents: 'none',
                transformOrigin: 'top left',
                transform: 'scale(2)',
              }}
            />
          ) : null}

          <div
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: 0,
              height: 40,
              background:
                'linear-gradient(180deg, rgba(15,23,42,0) 0%, rgba(15,23,42,0.14) 100%)',
              pointerEvents: 'none',
            }}
          />

          {/* Climax Starburst Score Badge + Two-Choice Question Pill */}
          {isScore ? (
            <>
              <div
                style={{
                  position: 'absolute',
                  right: 18,
                  top: 16,
                  width: 216,
                  height: 216,
                  transform: `scale(${interpolate(badgeSlam, [0, 1], [1.55, 1])}) rotate(${interpolate(badgeSlam, [0, 1], [-16, 0])}deg)`,
                  opacity: Math.min(1, badgeSlam * 1.4),
                }}
              >
                <Starburst score={displayScore} rOut={108} style={{left: 0, top: 0}} />
              </div>
              {props.question ? (
                <div
                  style={{
                    position: 'absolute',
                    left: 20,
                    right: 20,
                    bottom: 16,
                    backgroundColor: LISTENER_CHIP_BG,
                    color: WHITE,
                    fontSize: props.question.length > 28 ? 23 : 26,
                    fontWeight: 800,
                    padding: '12px 22px',
                    borderRadius: 999,
                    border: `4px solid ${WHITE}`,
                    boxShadow: '0 12px 28px rgba(225,29,72,0.45)',
                    textAlign: 'center',
                    lineHeight: 1.25,
                  }}
                >
                  💬 {props.question}
                </div>
              ) : null}
            </>
          ) : null}
        </div>
      </div>

      {/* 3. Lower-Left Talk Stage (y=1134..1540, width=856 -> x=36..892, strictly clear of IG lower-right icons!) */}
      <div
        style={{
          position: 'relative',
          marginTop: 14,
          width: 856,
          height: 502,
          display: 'flex',
          alignItems: 'flex-end',
          gap: 18,
        }}
      >
        {/* Left: Compact Pochi Presenter Card + ON AIR Wave */}
        <div
          style={{
            // Listener turn: Pochi steps back (narrower column -> bubble widens)
            width: isPochi ? 252 : 148,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'flex-end',
            gap: 10,
            flexShrink: 0,
          }}
        >
          <div
            style={{
              width: isPochi ? 252 : 148,
              height: isPochi ? 368 : 216,
              borderRadius: 28,
              backgroundColor: POCHI_CARD_BG,
              border: `7px solid ${isPochi ? NAVY : '#64748B'}`,
              boxShadow: isPochi
                ? '0 16px 34px rgba(23,43,74,0.36)'
                : '0 8px 18px rgba(23,43,74,0.2)',
              overflow: 'hidden',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transform: `translateY(${talkBounce}px) rotate(${talkTilt}deg) scale(${isPochi ? 1.03 : 0.92})`,
              opacity: isPochi ? 1 : 0.55,
              filter: isPochi ? undefined : 'saturate(0.35)',
            }}
          >
            <Img
              src={staticFile(POSE_SRC[pose])}
              style={{width: '94%', height: '94%', objectFit: 'contain'}}
            />
          </div>

          <div
            style={{
              width: '100%',
              backgroundColor: isPochi ? NAVY : LISTENER_CHIP_BG,
              color: WHITE,
              borderRadius: 16,
              padding: '8px 14px',
              border: `3px solid ${WHITE}`,
              boxSizing: 'border-box',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 8,
            }}
          >
            <span style={{fontSize: 20, fontWeight: 800, color: isPochi ? YELLOW : WHITE}}>
              {isPochi ? '🐶 ポち解説' : `👩 ${listenerName}`}
            </span>
            {!isStill ? (
              <AudioWaveBars active color={isPochi ? YELLOW : WHITE} height={24} />
            ) : null}
          </div>
        </div>

        {/* Right: Color-Coded Synced Speech Bubble */}
        <div
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            height: '100%',
            paddingBottom: 14,
            boxSizing: 'border-box',
            transform: shakeX !== 0 ? `translateX(${shakeX.toFixed(2)}px)` : undefined,
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: isPochi ? 'flex-start' : 'flex-end',
              marginBottom: -14,
              paddingLeft: isPochi ? 18 : 0,
              paddingRight: isPochi ? 0 : 18,
              position: 'relative',
              zIndex: 2,
            }}
          >
            <div
              style={{
                backgroundColor: isPochi ? NAVY : LISTENER_CHIP_BG,
                color: isPochi ? YELLOW : WHITE,
                fontSize: 28,
                fontWeight: 800,
                padding: '7px 24px',
                borderRadius: 999,
                border: `4px solid ${WHITE}`,
                boxShadow: '0 6px 14px rgba(0,0,0,0.2)',
              }}
            >
              {isPochi ? '🐶 ポち' : `👩 ${listenerName}`}
            </div>
          </div>

          <div
            style={{
              position: 'relative',
              backgroundColor: isPochi ? POCHI_BUBBLE_BG : LISTENER_BUBBLE_BG,
              border: `7px solid ${isPochi ? NAVY : LISTENER_CHIP_BG}`,
              borderRadius: 28,
              padding: '32px 30px 28px',
              boxShadow: '0 16px 34px rgba(23,43,74,0.26)',
              minHeight: 300,
              display: 'flex',
              alignItems: 'center',
            }}
          >
            <div
              style={{
                position: 'relative',
                width: '100%',
                fontSize: bubbleFontSize,
                fontWeight: 800,
                lineHeight: 1.34,
                color: isPochi ? NAVY : '#881337',
                wordBreak: 'normal',
                lineBreak: 'strict',
                overflowWrap: 'anywhere',
              }}
            >
              <span aria-hidden style={{visibility: 'hidden'}}>
                {text}
              </span>
              <span style={{position: 'absolute', inset: 0}}>
                <span>{text.slice(0, visibleChars)}</span>
                <span style={{opacity: 0.22}}>{text.slice(visibleChars)}</span>
              </span>
            </div>

            {shineProgress >= 0 && shineProgress < 1 ? (
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  borderRadius: 28,
                  overflow: 'hidden',
                  pointerEvents: 'none',
                }}
              >
                <div
                  style={{
                    position: 'absolute',
                    top: -80,
                    bottom: -80,
                    left: 0,
                    width: 170,
                    transform: `translateX(${interpolate(shineProgress, [0, 1], [-220, 760])}px) rotate(18deg)`,
                    background:
                      'linear-gradient(90deg, rgba(255,190,0,0), rgba(255,190,0,0.5), rgba(255,255,255,0.65), rgba(255,190,0,0))',
                  }}
                />
              </div>
            ) : null}

            {isPochi ? (
              <svg
                width={26}
                height={36}
                viewBox="0 0 26 36"
                style={{
                  position: 'absolute',
                  left: -25,
                  top: '50%',
                  marginTop: -18,
                  overflow: 'visible',
                  pointerEvents: 'none',
                }}
              >
                <polygon points="26,0 26,36 2,18" fill={POCHI_BUBBLE_BG} />
                <polyline
                  points="26,2 4,18 26,34"
                  fill="none"
                  stroke={NAVY}
                  strokeWidth={7}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
              </svg>
            ) : null}
          </div>
        </div>
      </div>

      {/* 4. Center-screen big-text popup (turn.popup, ~1.2s at turn start) */}
      {popupText && popupOpacity > 0.01 ? (
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: 470,
            display: 'flex',
            justifyContent: 'center',
            pointerEvents: 'none',
            zIndex: 10,
          }}
        >
          <div
            style={{
              backgroundColor: popupColors.bg,
              color: popupColors.fg,
              fontSize: popupText.length <= 6 ? 128 : popupText.length <= 9 ? 104 : 84,
              fontWeight: 900,
              lineHeight: 1.15,
              padding: '26px 56px',
              borderRadius: 36,
              border: `8px solid ${WHITE}`,
              boxShadow: '0 24px 56px rgba(15,23,42,0.5)',
              whiteSpace: 'nowrap',
              transform: `scale(${popupScale}) rotate(-3deg)`,
              opacity: popupOpacity,
            }}
          >
            {popupMarker ? (
              <span style={{position: 'relative', display: 'inline-block'}}>
                <span
                  style={{
                    position: 'absolute',
                    left: '-0.06em',
                    bottom: '0.04em',
                    width: `calc(${(markerProgress * 100).toFixed(1)}% + 0.12em)`,
                    height: '0.44em',
                    backgroundColor: GOLD,
                    opacity: 0.92,
                    borderRadius: '0.08em',
                    transform: 'skewX(-8deg)',
                    zIndex: 0,
                  }}
                />
                <span style={{position: 'relative', zIndex: 1}}>{popupText}</span>
              </span>
            ) : (
              popupText
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
};
