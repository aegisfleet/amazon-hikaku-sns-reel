import React from 'react';
import {
  AbsoluteFill,
  Audio,
  Img,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import {Bgm} from './components/Bgm';
import {
  AnimatedStripeBackground,
  AudioWaveBars,
  CameraShake,
  ConfettiBurst,
  ImpactFlash,
  KineticWatermark,
  ProgressSteps,
  RadialSunburst,
  ShineSweep,
  SparkleCluster,
  TapRipple,
} from './components/Motion';
import {SafeZoneOverlay} from './components/SafeZoneOverlay';
import {SiteWalkthroughStage} from './components/SiteWalkthrough';
import {Starburst} from './components/Starburst';
import {useLoadFonts} from './fonts';
import {SE_IMPACT, SE_POP, SE_SPARKLE, SE_WHOOSH} from './se';
import {FONT_FAMILY, GOLD, NAVY, RED, SITE_NAME, WHITE, YELLOW} from './theme';
import {dailyTalkTiming} from './timing';
import {DailyTalkReelProps, DailyTalkTiming, TalkPose, TalkTurn} from './types';

const NARRATION_VOLUME = 1.4;
const SE_VOLUME = 0.3;

const POCHI_BUBBLE_BG = '#FFF8D6';
const POCHI_BUBBLE_BORDER = NAVY;
const LISTENER_BUBBLE_BG = '#FFE4EE';
const LISTENER_BUBBLE_BORDER = '#E11D48';
const LISTENER_CHIP_BG = '#E11D48';
const POCHI_CARD_BG = '#EFECE2';

const DEFAULT_TALK_CTA = '採点内訳とライバル比較表はプロフィールのリンクから！';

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

const pickHeadlineFontSize = (text: string): number => {
  const len = text.trim().length;
  if (len <= 14) return 76;
  if (len <= 22) return 66;
  if (len <= 32) return 56;
  return 48;
};

const pickBubbleFontSize = (text: string): number => {
  const len = text.trim().length;
  if (len <= 24) return 52;
  if (len <= 38) return 47;
  if (len <= 52) return 42;
  return 37;
};

/**
 * Scroll-stopping 0..3s TV-shopping Hook Billboard (upper stage, y=210..735).
 * Designed to grab muted and unmuted viewers within 0.5s with zero fake product art.
 */
const TalkHookBoard: React.FC<{
  props: DailyTalkReelProps;
  turn: TalkTurn;
  localFrame: number;
  isStill?: boolean;
}> = ({props, turn, localFrame, isStill = false}) => {
  const {fps} = useVideoConfig();
  const slam = isStill
    ? 1
    : spring({
        frame: localFrame,
        fps,
        config: {damping: 12, stiffness: 260},
        durationInFrames: 14,
      });
  const badgePop = isStill
    ? 1
    : spring({
        frame: Math.max(0, localFrame - 6),
        fps,
        config: {damping: 13, stiffness: 240},
        durationInFrames: 14,
      });
  const pulse = isStill ? 1 : 1 + Math.sin(localFrame * 0.28) * 0.03;

  const headline = (props.hookHeadline || turn.boardTitle || turn.text).trim();
  const headlineSize = pickHeadlineFontSize(headline);
  const teaserBadge =
    props.hookBadge?.trim() ||
    turn.boardValue?.trim() ||
    `徹底調査 ${props.category}`;

  return (
    <div
      style={{
        position: 'absolute',
        left: 44,
        right: 44,
        top: 222,
        height: 520,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        fontFamily: FONT_FAMILY,
      }}
    >
      {/* Rotating comic/TV-shopping speedlines behind the billboard */}
      <RadialSunburst
        cx={496}
        cy={260}
        radius={560}
        rays={18}
        color="rgba(255, 255, 255, 0.34)"
        speed={0.55}
      />

      {/* Breaking TV-shopping header strip */}
      <div
        style={{
          position: 'relative',
          display: 'flex',
          alignItems: 'center',
          gap: 14,
          marginBottom: 18,
          transform: `scale(${interpolate(badgePop, [0, 1], [0.7, 1])})`,
          opacity: badgePop,
        }}
      >
        <div
          style={{
            backgroundColor: RED,
            color: WHITE,
            fontSize: 30,
            fontWeight: 800,
            padding: '8px 24px',
            borderRadius: 999,
            border: `4px solid ${WHITE}`,
            boxShadow: '0 8px 20px rgba(232,49,60,0.4)',
            letterSpacing: '0.06em',
          }}
        >
          ● 徹底検証
        </div>
        <div
          style={{
            backgroundColor: NAVY,
            color: GOLD,
            fontSize: 30,
            fontWeight: 800,
            padding: '8px 26px',
            borderRadius: 999,
            border: `4px solid ${GOLD}`,
            boxShadow: '0 8px 20px rgba(23,43,74,0.35)',
          }}
        >
          {props.category}
        </div>
      </div>

      {/* Giant high-contrast hook billboard */}
      <div
        style={{
          position: 'relative',
          width: '100%',
          backgroundColor: NAVY,
          borderRadius: 34,
          border: `8px solid ${GOLD}`,
          padding: '34px 36px 32px',
          boxSizing: 'border-box',
          boxShadow: '0 24px 54px rgba(23,43,74,0.42)',
          transform: `scale(${interpolate(slam, [0, 1], [1.22, 1])}) translateY(${interpolate(slam, [0, 1], [-24, 0])}px)`,
          opacity: Math.min(1, slam * 1.4),
          textAlign: 'center',
        }}
      >
        <div
          style={{
            color: WHITE,
            fontSize: headlineSize,
            fontWeight: 800,
            lineHeight: 1.24,
            letterSpacing: '-0.01em',
            textShadow: '0 4px 12px rgba(0,0,0,0.45)',
            wordBreak: 'keep-all',
            overflowWrap: 'anywhere',
          }}
        >
          {headline}
        </div>

        {/* Impact teaser pill */}
        <div
          style={{
            marginTop: 22,
            display: 'inline-flex',
            alignItems: 'center',
            gap: 12,
            backgroundColor: YELLOW,
            color: NAVY,
            fontSize: 34,
            fontWeight: 800,
            padding: '10px 30px',
            borderRadius: 999,
            transform: `scale(${pulse})`,
            boxShadow: '0 8px 20px rgba(0,0,0,0.28)',
          }}
        >
          <span>{teaserBadge}</span>
        </div>
      </div>
    </div>
  );
};

/**
 * Upper TV-Shopping Info/Data Board during Q&A dialogue turns (y=205..735).
 * Automatically adapts whether Muse supplies rich boardValue/boardTitle/boardSub
 * or minimal text-only turns.
 */
const TalkDataBoard: React.FC<{
  props: DailyTalkReelProps;
  turn: TalkTurn;
  turnIndex: number;
  localFrame: number;
  isStill?: boolean;
}> = ({props, turn, turnIndex, localFrame, isStill = false}) => {
  const {fps} = useVideoConfig();
  const enter = isStill
    ? 1
    : spring({
        frame: localFrame,
        fps,
        config: {damping: 15, stiffness: 220},
        durationInFrames: 14,
      });

  const isCaution = turn.tone === 'caution';
  const isListener = turn.speaker === 'listener';
  const accentColor = isCaution ? RED : isListener ? LISTENER_CHIP_BG : GOLD;
  const headerTag = isCaution
    ? '⚠ ここだけ注意'
    : isListener
      ? '視聴者のギモン'
      : `ポちの検証ポイント ${Math.max(1, Math.ceil(turnIndex / 2))}`;

  const bigValue = turn.boardValue?.trim();
  const boardTitle =
    turn.boardTitle?.trim() ||
    (isListener
      ? `${props.name1} の気になる点`
      : `${props.name1}${props.name2 ? ` ${props.name2}` : ''}`);
  const boardSub = turn.boardSub?.trim();

  return (
    <div
      style={{
        position: 'absolute',
        left: 44,
        right: 44,
        top: 222,
        height: 515,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        fontFamily: FONT_FAMILY,
        transform: `translateY(${interpolate(enter, [0, 1], [24, 0])}px) scale(${interpolate(enter, [0, 1], [0.95, 1])})`,
        opacity: enter,
      }}
    >
      {/* Compact product context bar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          backgroundColor: NAVY,
          color: WHITE,
          borderRadius: '24px 24px 0 0',
          padding: '14px 26px',
          border: `6px solid ${NAVY}`,
          borderBottom: 'none',
        }}
      >
        <div
          style={{
            fontSize: 28,
            fontWeight: 800,
            color: GOLD,
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            maxWidth: '64%',
          }}
        >
          {props.name1}
        </div>
        <div
          style={{
            backgroundColor: accentColor,
            color: isCaution || isListener ? WHITE : NAVY,
            fontSize: 24,
            fontWeight: 800,
            padding: '4px 18px',
            borderRadius: 999,
            whiteSpace: 'nowrap',
          }}
        >
          {headerTag}
        </div>
      </div>

      {/* Main data panel */}
      <div
        style={{
          backgroundColor: WHITE,
          borderRadius: '0 0 30px 30px',
          border: `6px solid ${isCaution ? RED : NAVY}`,
          borderTop: `6px solid ${accentColor}`,
          padding: '30px 34px',
          minHeight: 330,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'center',
          boxShadow: '0 20px 44px rgba(23,43,74,0.28)',
          gap: 16,
        }}
      >
        {bigValue ? (
          <>
            <div
              style={{
                fontSize: 32,
                fontWeight: 800,
                color: isCaution ? RED : '#475569',
                lineHeight: 1.25,
              }}
            >
              {boardTitle}
            </div>
            <div
              style={{
                fontSize: bigValue.length <= 8 ? 88 : bigValue.length <= 14 ? 66 : 52,
                fontWeight: 800,
                color: isCaution ? RED : NAVY,
                lineHeight: 1.1,
                background: isCaution
                  ? 'rgba(232,49,60,0.1)'
                  : 'linear-gradient(180deg, transparent 58%, rgba(255,216,26,0.75) 58%)',
                padding: '4px 20px',
                borderRadius: 14,
              }}
            >
              {bigValue}
            </div>
          </>
        ) : (
          <div
            style={{
              fontSize: boardTitle.length <= 18 ? 54 : 44,
              fontWeight: 800,
              color: isCaution ? RED : NAVY,
              lineHeight: 1.28,
            }}
          >
            {boardTitle}
          </div>
        )}

        {boardSub ? (
          <div
            style={{
              marginTop: 4,
              backgroundColor: isCaution ? '#FEF2F2' : '#F1F5F9',
              border: `3px solid ${isCaution ? RED : '#CBD5E1'}`,
              color: isCaution ? '#991B1B' : NAVY,
              fontSize: 28,
              fontWeight: 700,
              padding: '10px 24px',
              borderRadius: 16,
              lineHeight: 1.35,
              maxWidth: '100%',
            }}
          >
            {boardSub}
          </div>
        ) : null}
      </div>
    </div>
  );
};

/**
 * Climax Score Reveal + Pure-Text Product Spec Card (zero fake product illustration).
 * Price is displayed strictly on this card (never spoken in dialogue).
 */
const TalkScoreClimaxBoard: React.FC<{
  props: DailyTalkReelProps;
  localFrame: number;
  isStill?: boolean;
}> = ({props, localFrame, isStill = false}) => {
  const {fps} = useVideoConfig();
  const cardIn = isStill
    ? 1
    : spring({
        frame: localFrame,
        fps,
        config: {damping: 14, stiffness: 220},
        durationInFrames: 16,
      });
  const badgeSlam = isStill
    ? 1
    : spring({
        frame: Math.max(0, localFrame - 4),
        fps,
        config: {damping: 11, stiffness: 260},
        durationInFrames: 18,
      });

  return (
    <div
      style={{
        position: 'absolute',
        left: 44,
        right: 44,
        top: 222,
        height: 550,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        fontFamily: FONT_FAMILY,
      }}
    >
      <RadialSunburst
        cx={496}
        cy={265}
        radius={560}
        rays={16}
        color="rgba(255, 255, 255, 0.36)"
        speed={0.45}
      />

      <div
        style={{
          position: 'relative',
          width: '100%',
          backgroundColor: WHITE,
          borderRadius: 34,
          border: `8px solid ${NAVY}`,
          padding: '32px 34px 30px',
          boxSizing: 'border-box',
          boxShadow: '0 24px 54px rgba(23,43,74,0.38)',
          transform: `scale(${interpolate(cardIn, [0, 1], [0.9, 1])})`,
          opacity: cardIn,
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 20,
          }}
        >
          <div style={{flex: 1, minWidth: 0}}>
            <div
              style={{
                display: 'inline-block',
                backgroundColor: NAVY,
                color: GOLD,
                fontSize: 24,
                fontWeight: 800,
                padding: '6px 18px',
                borderRadius: 999,
                marginBottom: 14,
              }}
            >
              {props.category}
            </div>
            <div
              style={{
                fontSize: props.name1.length <= 14 ? 46 : 38,
                fontWeight: 800,
                color: NAVY,
                lineHeight: 1.22,
                wordBreak: 'keep-all',
                overflowWrap: 'anywhere',
              }}
            >
              {props.name1}
            </div>
            {props.name2 ? (
              <div
                style={{
                  fontSize: 28,
                  fontWeight: 700,
                  color: '#475569',
                  marginTop: 6,
                  lineHeight: 1.25,
                }}
              >
                {props.name2}
              </div>
            ) : null}

            {/* Price pill (visual only — never spoken in script) */}
            <div
              style={{
                marginTop: 18,
                display: 'inline-flex',
                alignItems: 'baseline',
                gap: 6,
                backgroundColor: '#FEF9C3',
                border: `4px solid ${NAVY}`,
                borderRadius: 16,
                padding: '8px 22px',
              }}
            >
              <span style={{fontSize: 24, fontWeight: 800, color: NAVY}}>参考価格</span>
              <span style={{fontSize: 40, fontWeight: 800, color: RED}}>
                ¥{props.price}
              </span>
            </div>
          </div>

          {/* 12-point Red Starburst Score Badge */}
          <div
            style={{
              position: 'relative',
              width: 256,
              height: 256,
              flexShrink: 0,
              transform: `scale(${interpolate(badgeSlam, [0, 1], [1.6, 1])}) rotate(${interpolate(badgeSlam, [0, 1], [-18, 0])}deg)`,
              opacity: Math.min(1, badgeSlam * 1.4),
            }}
          >
            <Starburst score={props.score} rOut={128} style={{left: 0, top: 0}} />
          </div>
        </div>

        {/* Honest 1-line caveat or site disclaimer */}
        <div
          style={{
            marginTop: 20,
            paddingTop: 14,
            borderTop: '3px dashed #CBD5E1',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            fontSize: 22,
            fontWeight: 700,
            color: '#475569',
          }}
        >
          <span>{SITE_NAME}</span>
          <span>※価格は調査時点・AI作成</span>
        </div>
      </div>

      {/* Optional two-choice comment question pill */}
      {props.question ? (
        <div
          style={{
            position: 'relative',
            marginTop: 18,
            backgroundColor: LISTENER_CHIP_BG,
            color: WHITE,
            fontSize: 30,
            fontWeight: 800,
            padding: '12px 28px',
            borderRadius: 999,
            border: `4px solid ${WHITE}`,
            boxShadow: '0 10px 26px rgba(225,29,72,0.35)',
            textAlign: 'center',
            maxWidth: '100%',
          }}
        >
          💬 {props.question}
        </div>
      ) : null}
    </div>
  );
};

/**
 * Lower Talk Stage (y=755..1540, x=40..892 — strictly clear of IG right buttons & bottom caption).
 * Shows Pochi on the left with animated talk bounce + soundwave bars, and color-coded
 * synced speech bubbles (Yellow = Pochi, Pink = Listener).
 */
const TalkCharacterAndBubble: React.FC<{
  turn: TalkTurn;
  turnIndex: number;
  localFrame: number;
  narrationFrames: number;
  listenerName: string;
  isStill?: boolean;
}> = ({turn, turnIndex, localFrame, narrationFrames, listenerName, isStill = false}) => {
  const {fps} = useVideoConfig();
  const isPochi = turn.speaker === 'pochi';
  const pose = pickPose(turn, turnIndex);

  const bubblePop = isStill
    ? 1
    : spring({
        frame: localFrame,
        fps,
        config: {damping: 14, stiffness: 240},
        durationInFrames: 12,
      });

  // Lively speaking bounce for Pochi when Pochi talks; attentive lean when Listener talks
  const talkBounce =
    isStill || !isPochi ? 0 : Math.abs(Math.sin(localFrame * 0.42)) * -10;
  const talkTilt =
    isStill || !isPochi ? (isPochi ? 0 : -2) : Math.sin(localFrame * 0.25) * 2.2;

  // Word-synced progressive reveal (keeps full height reserved via invisible ghost)
  const text = turn.text.trim();
  const revealRatio = isStill
    ? 1
    : interpolate(localFrame, [2, Math.max(8, narrationFrames - 4)], [0.08, 1], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      });
  const visibleChars = Math.max(1, Math.ceil(text.length * revealRatio));
  const bubbleFontSize = pickBubbleFontSize(text);

  return (
    <div
      style={{
        position: 'absolute',
        left: 40,
        top: 765,
        width: 852, // Strictly clear of IG right-side icons (x >= 910)
        height: 770, // Strictly clear of IG bottom caption bar (y >= 1560)
        fontFamily: FONT_FAMILY,
      }}
    >
      {/* Speech Bubble (upper part of lower stage so it's big, readable, and never hits bottom IG bar) */}
      <div
        style={{
          position: 'relative',
          width: '100%',
          transform: `translateY(${interpolate(bubblePop, [0, 1], [18, 0])}px) scale(${interpolate(bubblePop, [0, 1], [0.94, 1])})`,
          transformOrigin: isPochi ? 'bottom left' : 'bottom right',
          opacity: bubblePop,
        }}
      >
        {/* Speaker name chip */}
        <div
          style={{
            display: 'flex',
            justifyContent: isPochi ? 'flex-start' : 'flex-end',
            marginBottom: -14,
            paddingLeft: isPochi ? 22 : 0,
            paddingRight: isPochi ? 0 : 22,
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
              padding: '6px 24px',
              borderRadius: 999,
              border: `4px solid ${WHITE}`,
              boxShadow: '0 6px 14px rgba(0,0,0,0.2)',
            }}
          >
            {isPochi ? '🐶 ポち' : `👩 ${listenerName}`}
          </div>
        </div>

        {/* Speech bubble box */}
        <div
          style={{
            position: 'relative',
            backgroundColor: isPochi ? POCHI_BUBBLE_BG : LISTENER_BUBBLE_BG,
            border: `7px solid ${isPochi ? POCHI_BUBBLE_BORDER : LISTENER_BUBBLE_BORDER}`,
            borderRadius: 32,
            padding: '28px 30px 24px',
            boxShadow: '0 16px 36px rgba(23,43,74,0.25)',
            minHeight: 220,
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
              wordBreak: 'keep-all',
              overflowWrap: 'anywhere',
            }}
          >
            {/* Full-height invisible ghost prevents vertical jitter during progressive reveal */}
            <span aria-hidden style={{visibility: 'hidden'}}>
              {text}
            </span>
            <span style={{position: 'absolute', inset: 0}}>
              <span>{text.slice(0, visibleChars)}</span>
              <span style={{opacity: 0.22}}>{text.slice(visibleChars)}</span>
            </span>
          </div>
          {isPochi ? (
            <svg
              width={44}
              height={28}
              viewBox="0 0 44 28"
              style={{
                position: 'absolute',
                left: 132,
                bottom: -27,
                overflow: 'visible',
                pointerEvents: 'none',
              }}
            >
              <polygon
                points="0,0 44,0 14,26"
                fill={POCHI_BUBBLE_BG}
              />
              <polyline
                points="3,0 14,24 40,0"
                fill="none"
                stroke={POCHI_BUBBLE_BORDER}
                strokeWidth={7}
                strokeLinejoin="round"
                strokeLinecap="round"
              />
            </svg>
          ) : null}
        </div>
      </div>

      {/* Pochi Studio Presenter Row (bottom-left of safe area, y=1090..1535) */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          height: 410,
          display: 'flex',
          alignItems: 'flex-end',
          gap: 24,
        }}
      >
        {/* Pochi character card */}
        <div
          style={{
            width: 340,
            height: 400,
            borderRadius: 34,
            backgroundColor: POCHI_CARD_BG,
            border: `8px solid ${isPochi ? NAVY : '#64748B'}`,
            boxShadow: isPochi
              ? '0 20px 44px rgba(23,43,74,0.38)'
              : '0 10px 22px rgba(23,43,74,0.2)',
            overflow: 'hidden',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            transform: `translateY(${talkBounce}px) rotate(${talkTilt}deg) scale(${isPochi ? 1.03 : 0.72})`,
            transformOrigin: 'bottom left',
            opacity: isPochi ? 1 : 0.55,
            filter: isPochi ? undefined : 'saturate(0.35)',
          }}
        >
          <Img
            src={staticFile(POSE_SRC[pose])}
            style={{width: '94%', height: '94%', objectFit: 'contain'}}
          />
        </div>

        {/* Live studio indicator / CTA hint on right side of Pochi (still x <= 892) */}
        <div
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'flex-end',
            paddingBottom: 16,
            gap: 14,
          }}
        >
          <div
            style={{
              backgroundColor: isPochi ? NAVY : LISTENER_CHIP_BG,
              color: WHITE,
              borderRadius: 22,
              padding: '14px 22px',
              border: `4px solid ${WHITE}`,
              boxShadow: '0 12px 26px rgba(23,43,74,0.28)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 14,
            }}
          >
            <div>
              <div
                style={{
                  fontSize: 20,
                  fontWeight: 800,
                  color: isPochi ? GOLD : '#FFE4EE',
                  letterSpacing: '0.06em',
                }}
              >
                {isPochi ? 'ON AIR' : 'QUESTION'}
              </div>
              <div style={{fontSize: 28, fontWeight: 800, marginTop: 2}}>
                {isPochi ? 'ポちが徹底解説中' : `${listenerName}がツッコミ中`}
              </div>
            </div>
            {!isStill ? (
              <AudioWaveBars
                active
                color={isPochi ? YELLOW : WHITE}
                height={42}
              />
            ) : null}
          </div>

          <div
            style={{
              backgroundColor: 'rgba(23, 43, 74, 0.88)',
              color: WHITE,
              borderRadius: 18,
              padding: '10px 18px',
              fontSize: 22,
              fontWeight: 700,
              lineHeight: 1.35,
            }}
          >
            🔖 買う前に保存して比較しよう
          </div>
        </div>
      </div>
    </div>
  );
};

/**
 * TV-Shopping Talk Reel (1080x1920, 30fps, ~25-35s).
 * Script-agnostic: Muse provides `dialogue` turns + product metadata;
 * this template delivers a high-impact 0..3s hook, dynamic Q&A data cards,
 * color-coded synced bubbles, Pochi pose switching, and a Starburst score climax.
 */
export const DailyTalkReel: React.FC<DailyTalkReelProps> = (props) => {
  useLoadFonts();
  const timing: DailyTalkTiming =
    props._timing ?? dailyTalkTiming(props.dialogue, Boolean(props.ctaAudio));
  const frame = useCurrentFrame();
  const listenerName = props.listenerName?.trim() || '聞き手';

  // Build frame ranges for each dialogue turn
  const turnRanges: Array<{
    turn: TalkTurn;
    index: number;
    from: number;
    frames: number;
    narrationOffset: number;
    narrationFrames: number;
  }> = [];
  let cursor = 0;
  for (let i = 0; i < props.dialogue.length; i++) {
    const frames = timing.turnFrames[i] ?? 90;
    turnRanges.push({
      turn: props.dialogue[i],
      index: i,
      from: cursor,
      frames,
      narrationOffset: timing.turnNarrationOffsets[i] ?? 4,
      narrationFrames: timing.turnNarrationFrames[i] ?? Math.max(1, frames - 10),
    });
    cursor += frames;
  }

  const closingFrom = cursor;
  const hasExplicitScoreTurn = props.dialogue.some((t) => t.tone === 'score');
  const scoreTurnRange = hasExplicitScoreTurn
    ? turnRanges.find((r) => r.turn.tone === 'score')
    : turnRanges[turnRanges.length - 1];

  // Progress steps follow the page-order section flow (2026-12-24 prototype):
  // 紹介 -> 良い点 -> 悪い点 -> おすすめ -> 注意点 -> 購入者の声 (hero-card order). Active step is derived
  // from the current turn's siteSection so it stays in sync with scrolling.
  const steps = props.siteHtmlPath
    ? ['紹介', '良い点', '悪い点', 'おすすめ', '注意点', '購入者の声']
    : ['注目', '徹底検証', 'ポイント', 'スコア'];
  const stepBySection: Record<string, number> = {
    hero: 0,
    plus: 1,
    pros: 1,
    features: 1,
    minus: 2,
    cons: 2,
    recommended: 3,
    caution: 4,
    reviews: 5,
    compare: 5,
    summary: 5,
    cospa: 5,
  };
  const currentRange =
    turnRanges.find((r) => frame >= r.from && frame < r.from + r.frames) ??
    turnRanges[turnRanges.length - 1];
  let activeStep = props.siteHtmlPath
    ? (stepBySection[currentRange?.turn.siteSection ?? 'hero'] ?? 0)
    : 0;
  if (!props.siteHtmlPath) {
    if (frame >= closingFrom || (scoreTurnRange && frame >= scoreTurnRange.from && hasExplicitScoreTurn)) {
      activeStep = 3;
    } else if (turnRanges.length > 2 && frame >= turnRanges[Math.floor(turnRanges.length / 2)].from) {
      activeStep = 2;
    } else if (turnRanges.length > 1 && frame >= turnRanges[1].from) {
      activeStep = 1;
    }
  } else if (frame >= closingFrom) {
    activeStep = steps.length - 1;
  }

  const shakeTriggers = [
    2,
    ...(scoreTurnRange ? [scoreTurnRange.from + 4] : []),
    ...(timing.closingFrames > 0 ? [closingFrom + 4] : []),
  ];
  const flashTriggers = [
    ...(scoreTurnRange ? [scoreTurnRange.from] : []),
  ];

  // Find active dialogue turn
  const activeTurn =
    turnRanges.find((r) => frame >= r.from && frame < r.from + r.frames) ??
    turnRanges[turnRanges.length - 1];

  const inClosingTail = timing.closingFrames > 0 && frame >= closingFrom;

  return (
    <AnimatedStripeBackground>
      <CameraShake triggers={shakeTriggers}>
        <KineticWatermark label={`${props.score}PT`} opacity={0.07} />

        {/* Live Site Walkthrough Mode (when sanitized amazon-hikaku.com HTML is attached) */}
        {props.siteHtmlPath && !inClosingTail && activeTurn ? (
          <>
            <SiteWalkthroughStage
              props={props}
              turn={activeTurn.turn}
              prevTurn={activeTurn.index > 0 ? turnRanges[activeTurn.index - 1]?.turn : undefined}
              turnIndex={activeTurn.index}
              totalTurns={turnRanges.length}
              localFrame={frame - activeTurn.from}
              turnFrames={activeTurn.frames}
              narrationFrames={activeTurn.narrationFrames}
              listenerName={listenerName}
            />
            {activeTurn.turn.tone === 'score' ? (
              <>
                <ConfettiBurst
                  cx={540}
                  cy={520}
                  startFrame={activeTurn.from}
                  count={36}
                  spread={420}
                />
                <SparkleCluster
                  startFrame={activeTurn.from + 4}
                  cx={760}
                  cy={440}
                  spread={150}
                />
              </>
            ) : null}
          </>
        ) : (
        <>
        {/* Upper stage: Hook (turn 0) -> Q&A Data Board -> Score Climax */}
        {inClosingTail || (activeTurn && activeTurn.turn.tone === 'score') ? (
          <>
            <TalkScoreClimaxBoard
              props={props}
              localFrame={
                inClosingTail
                  ? frame - closingFrom
                  : frame - activeTurn.from
              }
            />
            <ConfettiBurst
              cx={540}
              cy={420}
              startFrame={inClosingTail ? closingFrom : activeTurn.from}
              count={36}
              spread={420}
            />
            <SparkleCluster
              startFrame={(inClosingTail ? closingFrom : activeTurn.from) + 4}
              cx={820}
              cy={390}
              spread={160}
            />
          </>
        ) : activeTurn && activeTurn.index === 0 ? (
          <TalkHookBoard
            props={props}
            turn={activeTurn.turn}
            localFrame={frame - activeTurn.from}
          />
        ) : activeTurn ? (
          <TalkDataBoard
            props={props}
            turn={activeTurn.turn}
            turnIndex={activeTurn.index}
            localFrame={frame - activeTurn.from}
          />
        ) : null}

        {/* Lower stage: Pochi + color-coded synced speech bubble (or closing CTA card) */}
        {inClosingTail ? (
          <div
            style={{
              position: 'absolute',
              left: 44,
              top: 800,
              width: 844,
              fontFamily: FONT_FAMILY,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 24,
            }}
          >
            <div
              style={{
                width: '100%',
                backgroundColor: NAVY,
                color: WHITE,
                borderRadius: 32,
                border: `7px solid ${GOLD}`,
                padding: '32px 30px',
                textAlign: 'center',
                boxShadow: '0 22px 48px rgba(23,43,74,0.38)',
              }}
            >
              <div style={{fontSize: 38, fontWeight: 800, color: YELLOW, lineHeight: 1.35}}>
                {props.ctaText?.trim() || DEFAULT_TALK_CTA}
              </div>
              <div
                style={{
                  marginTop: 18,
                  display: 'inline-block',
                  backgroundColor: RED,
                  color: WHITE,
                  fontSize: 30,
                  fontWeight: 800,
                  padding: '10px 30px',
                  borderRadius: 999,
                }}
              >
                プロフィールのリンクからチェック 👆
              </div>
            </div>
            <TapRipple color={GOLD} />
          </div>
        ) : activeTurn ? (
          <TalkCharacterAndBubble
            turn={activeTurn.turn}
            turnIndex={activeTurn.index}
            localFrame={frame - activeTurn.from}
            narrationFrames={activeTurn.narrationFrames}
            listenerName={listenerName}
          />
        ) : null}
        </>
        )}
      </CameraShake>

      <ImpactFlash triggers={flashTriggers} />

      {/* Synced Sound Effects */}
      <Sequence from={2} durationInFrames={15}>
        <Audio src={SE_IMPACT} volume={SE_VOLUME} />
      </Sequence>
      {turnRanges.slice(1).map((r) => (
        <Sequence key={`se-turn-${r.index}`} from={r.from} durationInFrames={12}>
          <Audio
            src={r.turn.tone === 'score' ? SE_IMPACT : r.turn.speaker === 'listener' ? SE_POP : SE_WHOOSH}
            volume={SE_VOLUME * 0.85}
          />
        </Sequence>
      ))}
      {scoreTurnRange ? (
        <Sequence from={scoreTurnRange.from + 8} durationInFrames={16}>
          <Audio src={SE_SPARKLE} volume={SE_VOLUME} />
        </Sequence>
      ) : null}

      {/* Per-turn TTS narration audio */}
      {turnRanges.map((r) =>
        r.turn.audio ? (
          <Sequence key={`audio-${r.index}`} from={r.from + r.narrationOffset}>
            <Audio src={staticFile(r.turn.audio)} volume={NARRATION_VOLUME} />
          </Sequence>
        ) : null,
      )}
      {props.ctaAudio && timing.closingFrames > 0 ? (
        <Sequence from={closingFrom + 4}>
          <Audio src={staticFile(props.ctaAudio)} volume={NARRATION_VOLUME} />
        </Sequence>
      ) : null}

      {/* Decorative footer band in the IG bottom-caption zone (y=1580..1920).
          Non-critical branding only: IG caption/buttons overlay this area, so
          nothing essential is placed here; it just fills the empty stripes. */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: 1580,
          height: 340,
          backgroundColor: NAVY,
          borderTop: `8px solid ${GOLD}`,
          fontFamily: FONT_FAMILY,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'flex-start',
          paddingTop: 34,
          gap: 16,
        }}
      >
        <div style={{color: GOLD, fontSize: 40, fontWeight: 800, letterSpacing: '0.04em'}}>
          {SITE_NAME}
        </div>
        <div
          style={{
            backgroundColor: RED,
            color: WHITE,
            fontSize: 32,
            fontWeight: 800,
            padding: '10px 34px',
            borderRadius: 999,
            border: `4px solid ${WHITE}`,
          }}
        >
          平日18時 Amazon商品を採点中・フォローしてね
        </div>
      </div>

      <Bgm src={props.bgm} />
      <ShineSweep />
      <ProgressSteps steps={steps} active={activeStep} />
    </AnimatedStripeBackground>
  );
};

/** Matching 1080x1920 cover thumbnail (<Still>) with zero fake product illustration. */
export const DailyTalkCover: React.FC<DailyTalkReelProps> = (props) => {
  useLoadFonts();
  const firstTurn = props.dialogue[0] ?? {speaker: 'pochi', text: props.hookHeadline ?? props.name1};
  return (
    <AnimatedStripeBackground>
      <KineticWatermark label={`${props.score}PT`} opacity={0.07} />
      <TalkHookBoard props={props} turn={firstTurn} localFrame={18} isStill />

      {/* Lower cover: Pochi + Score Starburst + Pure-Text Product Banner */}
      <div
        style={{
          position: 'absolute',
          left: 44,
          right: 44,
          top: 760,
          height: 760,
          fontFamily: FONT_FAMILY,
        }}
      >
        <div
          style={{
            position: 'absolute',
            left: 16,
            top: 20,
            width: 470,
            height: 550,
            borderRadius: 36,
            backgroundColor: POCHI_CARD_BG,
            border: `9px solid ${NAVY}`,
            boxShadow: '0 24px 50px rgba(23,43,74,0.35)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Img
            src={staticFile('pochi-point.webp')}
            style={{width: '94%', height: '94%', objectFit: 'contain'}}
          />
        </div>

        <div style={{position: 'absolute', right: 32, top: 44}}>
          <Starburst score={props.score} rOut={162} style={{left: -324, top: 0}} />
        </div>

        <div
          style={{
            position: 'absolute',
            right: 16,
            top: 396,
            width: 450,
            backgroundColor: WHITE,
            border: `7px solid ${NAVY}`,
            borderRadius: 26,
            padding: '20px 24px',
            boxSizing: 'border-box',
            boxShadow: '0 16px 34px rgba(23,43,74,0.28)',
          }}
        >
          <div
            style={{
              fontSize:
                props.name1.length <= 11 ? 32 : props.name1.length <= 16 ? 27 : 24,
              fontWeight: 800,
              color: NAVY,
              lineHeight: 1.25,
              wordBreak: 'keep-all',
              overflowWrap: 'anywhere',
            }}
          >
            {props.name1}
          </div>
          <div style={{fontSize: 36, fontWeight: 800, color: RED, marginTop: 8}}>
            ¥{props.price}
          </div>
        </div>

        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 24,
            backgroundColor: NAVY,
            color: GOLD,
            borderRadius: 20,
            padding: '14px 24px',
            textAlign: 'center',
            fontSize: 28,
            fontWeight: 800,
          }}
        >
          {SITE_NAME}
        </div>
      </div>
    </AnimatedStripeBackground>
  );
};

/** QA Still: Hook frame with Instagram/Threads SafeZone overlay. */
export const SafeZoneDailyTalkHook: React.FC<DailyTalkReelProps> = (props) => {
  useLoadFonts();
  const turn = props.dialogue[0] ?? {speaker: 'pochi', text: props.hookHeadline ?? props.name1};
  return (
    <AnimatedStripeBackground>
      {props.siteHtmlPath ? (
        <SiteWalkthroughStage
          props={props}
          turn={turn}
          turnIndex={0}
          totalTurns={props.dialogue.length}
          localFrame={20}
          turnFrames={90}
          narrationFrames={60}
          listenerName={props.listenerName?.trim() || '聞き手'}
          isStill
        />
      ) : (
        <>
          <TalkHookBoard props={props} turn={turn} localFrame={20} isStill />
          <TalkCharacterAndBubble
            turn={turn}
            turnIndex={0}
            localFrame={20}
            narrationFrames={60}
            listenerName={props.listenerName?.trim() || '聞き手'}
            isStill
          />
        </>
      )}
      <ProgressSteps steps={props.siteHtmlPath ? ['紹介', '良い点', '悪い点', 'おすすめ', '注意点', '購入者の声'] : ['注目', '徹底検証', 'ポイント', 'スコア']} active={0} />
      <SafeZoneOverlay />
    </AnimatedStripeBackground>
  );
};

/** QA Still: Q&A Dialogue turn with Instagram/Threads SafeZone overlay. */
export const SafeZoneDailyTalkDialogue: React.FC<DailyTalkReelProps> = (props) => {
  useLoadFonts();
  const listenerIdx = props.dialogue.findIndex((t) => t.speaker === 'listener');
  const idx =
    listenerIdx >= 0
      ? listenerIdx
      : Math.min(1, Math.max(0, props.dialogue.length - 1));
  const turn = props.dialogue[idx];
  return (
    <AnimatedStripeBackground>
      {props.siteHtmlPath ? (
        <SiteWalkthroughStage
          props={props}
          turn={turn}
          prevTurn={idx > 0 ? props.dialogue[idx - 1] : undefined}
          turnIndex={idx}
          totalTurns={props.dialogue.length}
          localFrame={20}
          turnFrames={90}
          narrationFrames={60}
          listenerName={props.listenerName?.trim() || '聞き手'}
          isStill
        />
      ) : (
        <>
          <TalkDataBoard props={props} turn={turn} turnIndex={idx} localFrame={20} isStill />
          <TalkCharacterAndBubble
            turn={turn}
            turnIndex={idx}
            localFrame={20}
            narrationFrames={60}
            listenerName={props.listenerName?.trim() || '聞き手'}
            isStill
          />
        </>
      )}
      <ProgressSteps steps={props.siteHtmlPath ? ['紹介', '良い点', '悪い点', 'おすすめ', '注意点', '購入者の声'] : ['注目', '徹底検証', 'ポイント', 'スコア']} active={1} />
      <SafeZoneOverlay />
    </AnimatedStripeBackground>
  );
};

/** QA Still: Score Climax & CTA with Instagram/Threads SafeZone overlay. */
export const SafeZoneDailyTalkScore: React.FC<DailyTalkReelProps> = (props) => {
  useLoadFonts();
  const idx = Math.max(0, props.dialogue.length - 1);
  const turn = props.dialogue[idx];
  return (
    <AnimatedStripeBackground>
      {props.siteHtmlPath ? (
        <SiteWalkthroughStage
          props={props}
          turn={turn}
          prevTurn={idx > 0 ? props.dialogue[idx - 1] : undefined}
          turnIndex={idx}
          totalTurns={props.dialogue.length}
          localFrame={20}
          turnFrames={90}
          narrationFrames={60}
          listenerName={props.listenerName?.trim() || '聞き手'}
          isStill
        />
      ) : (
        <>
          <TalkScoreClimaxBoard props={props} localFrame={20} isStill />
          <TalkCharacterAndBubble
            turn={turn}
            turnIndex={idx}
            localFrame={20}
            narrationFrames={60}
            listenerName={props.listenerName?.trim() || '聞き手'}
            isStill
          />
        </>
      )}
      <ProgressSteps steps={props.siteHtmlPath ? ['紹介', '良い点', '悪い点', 'おすすめ', '注意点', '購入者の声'] : ['注目', '徹底検証', 'ポイント', 'スコア']} active={5} />
      <SafeZoneOverlay />
    </AnimatedStripeBackground>
  );
};
