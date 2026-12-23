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
import {DailyTalkReelProps, TalkPose, TalkTurn} from '../types';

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

/** Default scroll stops (in mobile CSS px before 2x scale) when turn.siteScrollY is omitted. */
export const resolveTurnScrollY = (
  turn: TalkTurn,
  index: number,
  totalTurns: number,
): number => {
  if (typeof turn.siteScrollY === 'number' && Number.isFinite(turn.siteScrollY)) {
    return Math.max(0, turn.siteScrollY);
  }
  if (index === 0) return 0;
  if (turn.tone === 'score') return 0;
  if (turn.tone === 'caution') return 820;
  const presets = [0, 260, 560, 860, 1220, 0];
  if (index < presets.length) return presets[index];
  return Math.round((index / Math.max(1, totalTurns - 1)) * 1200);
};

const formatDisplayUrl = (siteUrl?: string): string => {
  if (!siteUrl) return 'www.amazon-hikaku.com';
  return siteUrl.replace(/^https?:\/\//, '').replace(/\/$/, '');
};

const pickCompactBubbleFontSize = (text: string): number => {
  const len = text.trim().length;
  if (len <= 24) return 38;
  if (len <= 36) return 34;
  if (len <= 48) return 30;
  return 27;
};

/**
 * Live Site Walkthrough Stage (100% Amazon-TOS safe: renders sanitized amazon-hikaku.com
 * HTML/CSS with ZERO Amazon product images inside a smartphone browser frame).
 *
 * Strictly stays inside IG/Threads SafeZone: x=36..892, y=204..1544.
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
  const isCaution = turn.tone === 'caution';
  const pose = pickPose(turn, turnIndex);

  // Smooth spring scroll from previous turn's Y offset to current turn's Y offset + gentle reading drift
  const targetY = resolveTurnScrollY(turn, turnIndex, totalTurns);
  const prevY =
    prevTurn && turnIndex > 0
      ? resolveTurnScrollY(prevTurn, turnIndex - 1, totalTurns)
      : targetY;

  const scrollSpring = isStill
    ? 1
    : spring({
        frame: localFrame,
        fps,
        config: {damping: 18, stiffness: 110},
        durationInFrames: 24,
      });
  const readingDrift = isStill
    ? 0
    : interpolate(localFrame, [0, Math.max(1, turnFrames)], [0, isScore ? 0 : 28], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      });
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const [iframeHandle] = useState(() =>
    props.siteHtmlPath ? delayRender('Loading sanitized site page') : null,
  );
  const [iframeReady, setIframeReady] = useState(false);

  const currentScrollY =
    interpolate(scrollSpring, [0, 1], [prevY, targetY]) + readingDrift;

  useEffect(() => {
    const win = iframeRef.current?.contentWindow;
    if (win) {
      win.scrollTo(0, Math.round(currentScrollY));
    }
  }, [currentScrollY, iframeReady]);

  const handleIframeLoad = () => {
    const win = iframeRef.current?.contentWindow;
    if (win) {
      win.scrollTo(0, Math.round(currentScrollY));
    }
    setIframeReady(true);
    if (iframeHandle !== null) {
      continueRender(iframeHandle);
    }
  };

  // Banner / bubble animations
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

  const text = turn.text.trim();
  const revealRatio = isStill
    ? 1
    : interpolate(localFrame, [2, Math.max(8, narrationFrames - 4)], [0.08, 1], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      });
  const visibleChars = Math.max(1, Math.ceil(text.length * revealRatio));
  const bubbleFontSize = pickCompactBubbleFontSize(text);

  const hookHeadline = (props.hookHeadline || turn.boardTitle || turn.text).trim();
  const calloutLabel =
    turn.siteLabel?.trim() ||
    (isScore
      ? '総合採点スコア発表'
      : isCaution
        ? 'ここだけ注意'
        : isHook
          ? '実データ徹底検証'
          : isPochi
            ? 'ポちの検証ポイント'
            : '視聴者のギモン');

  return (
    <div
      style={{
        position: 'absolute',
        left: 36,
        top: 204,
        width: 856, // x = 36..892 (strictly clear of IG right action icons at x >= 910)
        height: 1340, // y = 204..1544 (strictly clear of IG bottom caption bar at y >= 1560)
        fontFamily: FONT_FAMILY,
      }}
    >
      {/* 1. Top High-Impact Hook / Evidence Callout Bar (y=204..324) */}
      <div
        style={{
          position: 'relative',
          width: '100%',
          height: 120,
          backgroundColor: isCaution ? '#991B1B' : NAVY,
          borderRadius: 24,
          border: `5px solid ${isCaution ? '#FCA5A5' : GOLD}`,
          padding: '10px 22px',
          boxSizing: 'border-box',
          boxShadow: '0 14px 30px rgba(23,43,74,0.34)',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          gap: 6,
          transform: `scale(${interpolate(bannerPop, [0, 1], [0.95, 1])})`,
          opacity: bannerPop,
        }}
      >
        <div style={{display: 'flex', alignItems: 'center', gap: 12}}>
          <span
            style={{
              backgroundColor: isCaution ? RED : isHook ? RED : YELLOW,
              color: isCaution || isHook ? WHITE : NAVY,
              fontSize: 22,
              fontWeight: 800,
              padding: '3px 16px',
              borderRadius: 999,
              whiteSpace: 'nowrap',
            }}
          >
            {isHook ? '● 徹底検証' : `📍 ${calloutLabel}`}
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
            {props.category} ｜ {props.name1}
          </span>
        </div>

        <div
          style={{
            color: WHITE,
            fontSize: isHook
              ? hookHeadline.length <= 22
                ? 36
                : 30
              : 32,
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
              ? `独自採点 ${props.score}点！ 参考価格 ¥${props.price}`
              : turn.boardValue
                ? `${turn.boardTitle ? `${turn.boardTitle}：` : ''}${turn.boardValue}`
                : turn.boardTitle || props.hookBadge || props.name1}
        </div>
      </div>

      {/* 2. Real Sanitized amazon-hikaku.com Smartphone Browser Frame (y=336..1162) */}
      <div
        style={{
          position: 'relative',
          marginTop: 12,
          width: '100%',
          height: 826,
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
            height: 50,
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
              padding: '5px 16px',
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
              padding: '4px 12px',
              borderRadius: 999,
              whiteSpace: 'nowrap',
            }}
          >
            実データ画面
          </div>
        </div>

        {/* Scrollable Real Site Viewport (2x Retina Crisp DOM) */}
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
                width: 422, // 422 * 2 = 844px exact fit inside 856 - 12px border
                height: 383, // 383 * 2 = 766px exact viewport height (prevents GPU texture clipping)
                border: 'none',
                pointerEvents: 'none',
                transformOrigin: 'top left',
                transform: 'scale(2)',
              }}
            />
          ) : null}

          {/* Subtle top/bottom vignette to frame the scrollable page cleanly */}
          <div
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: 0,
              height: 44,
              background:
                'linear-gradient(180deg, rgba(15,23,42,0) 0%, rgba(15,23,42,0.16) 100%)',
              pointerEvents: 'none',
            }}
          />

          {/* Climax Starburst Score Badge + Two-Choice Question Pill over real page */}
          {isScore ? (
            <>
              <div
                style={{
                  position: 'absolute',
                  right: 18,
                  top: 18,
                  width: 224,
                  height: 224,
                  transform: `scale(${interpolate(badgeSlam, [0, 1], [1.6, 1])}) rotate(${interpolate(badgeSlam, [0, 1], [-16, 0])}deg)`,
                  opacity: Math.min(1, badgeSlam * 1.4),
                }}
              >
                <Starburst score={props.score} rOut={112} style={{left: 0, top: 0}} />
              </div>
              {props.question ? (
                <div
                  style={{
                    position: 'absolute',
                    left: 16,
                    right: 16,
                    bottom: 18,
                    backgroundColor: LISTENER_CHIP_BG,
                    color: WHITE,
                    fontSize: props.question.length > 26 ? 22 : 25,
                    fontWeight: 800,
                    padding: '12px 20px',
                    lineHeight: 1.25,
                    borderRadius: 999,
                    border: `4px solid ${WHITE}`,
                    boxShadow: '0 12px 28px rgba(225,29,72,0.45)',
                    textAlign: 'center',
                  }}
                >
                  💬 {props.question}
                </div>
              ) : null}
            </>
          ) : null}
        </div>
      </div>

      {/* 3. Compact Lower Talk Stage (y=1178..1544, 100% inside IG SafeZone) */}
      <div
        style={{
          position: 'relative',
          marginTop: 14,
          width: '100%',
          height: 368,
          display: 'flex',
          alignItems: 'flex-end',
          gap: 18,
        }}
      >
        {/* Left: Compact Pochi Presenter Card + ON AIR Wave */}
        <div
          style={{
            width: 224,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 10,
            flexShrink: 0,
          }}
        >
          <div
            style={{
              width: 224,
              height: 264,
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
              transform: `translateY(${talkBounce}px) rotate(${talkTilt}deg) scale(${isPochi ? 1.03 : 0.96})`,
              opacity: isPochi ? 1 : 0.88,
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
                fontSize: 24,
                fontWeight: 800,
                padding: '5px 20px',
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
              padding: '26px 24px 22px',
              boxShadow: '0 16px 34px rgba(23,43,74,0.26)',
              minHeight: 196,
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

            {/* Left-pointing speech tail toward Pochi */}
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
    </div>
  );
};
