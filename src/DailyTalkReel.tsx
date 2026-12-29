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

      {/* Cover-intro hook (2026-12-26 trial, props.coverIntro opt-in):
          the variant-B cover thumbnail fills the screen for the first
          ~2s (slow push-in), then fades/zooms out over ~0.6s into the
          site walkthrough underneath, so product/category/score read
          the moment the reel opens. The hook count-up is delayed past
          the transition in SiteWalkthrough; the hook "保存して！"
          popup is dropped in this form (cover already carries the hook). */}
      {props.coverIntro && props.coverVariant && frame < 78 ? (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            zIndex: 50,
            opacity: interpolate(frame, [60, 78], [1, 0], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            }),
            transform: `scale(${interpolate(frame, [0, 60, 78], [1, 1.015, 1.09], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            })})`,
          }}
        >
          {/* Parts assemble with motion (2026-12-26): a static cover
              image read as too still for a hook, so each cover part
              (band, name, keyword, Pochi, starburst, price, site band)
              animates in over the first ~1.7s, holds, then crossfades. */}
          <DailyTalkCoverVariant props={props} introFrame={frame} />
        </div>
      ) : null}
    </AnimatedStripeBackground>
  );
};

/**
 * Cover variants (2026-12-25; 'b' adopted as the daily standard): the legacy
 * DailyTalkCover is mostly Pochi
 * + score with a small product-name card, so in the Instagram reels grid it
 * does not read as any particular product. Variants 'a'/'b' put a huge
 * product name, a generic category pictogram (never a product likeness or
 * Amazon image) and a one-line keyword in the centre-upper area so the tile
 * is identifiable at grid size (~360px wide, view count overlaid bottom-left).
 */
export const CoverCategoryIcon: React.FC<{
  icon: NonNullable<DailyTalkReelProps['coverIcon']>;
  size: number;
  stroke: string;
  fill: string;
}> = ({icon, size, stroke, fill}) => {
  const common = {
    fill,
    stroke,
    strokeWidth: 9,
    strokeLinejoin: 'round' as const,
    strokeLinecap: 'round' as const,
  };
  const line = {fill: 'none', stroke, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const};
  const body = (() => {
    switch (icon) {
      case 'jacket':
        return (
          <>
            {/* Generic puffer-jacket pictogram */}
            <path d="M90 30 L54 46 L30 168 L62 178 L62 210 L178 210 L178 178 L210 168 L186 46 L150 30 Q120 56 90 30 Z" {...common} />
            <path d="M120 56 L120 210" {...line} strokeWidth={7} />
            <path d="M62 104 L178 104 M62 142 L178 142 M62 178 L178 178" {...line} strokeWidth={6} opacity={0.55} />
            <path d="M90 30 Q120 56 150 30" {...line} strokeWidth={9} />
          </>
        );
      case 'earbuds':
        return (
          <>
            {/* Generic wireless-earbuds pictogram: two buds over an open case */}
            <circle cx={70} cy={62} r={36} {...common} />
            <path d="M88 88 L96 152" {...line} strokeWidth={19} />
            <circle cx={170} cy={62} r={36} {...common} />
            <path d="M152 88 L144 152" {...line} strokeWidth={19} />
            <circle cx={70} cy={62} r={14} fill={stroke} />
            <circle cx={170} cy={62} r={14} fill={stroke} />
            <path d="M28 176 L212 176 L202 218 Q200 228 188 228 L52 228 Q40 228 38 218 Z" {...common} />
            <circle cx={120} cy={202} r={7} fill={stroke} />
          </>
        );
      case 'bottle':
        return (
          <>
            {/* Generic bottle / mug pictogram */}
            <path d="M92 24 L148 24 L148 52 L92 52 Z" {...common} />
            <path d="M92 52 Q76 68 76 92 L76 198 Q76 218 96 218 L144 218 Q164 218 164 198 L164 92 Q164 68 148 52" {...common} />
            <path d="M76 128 Q98 112 120 128 Q142 144 164 128" {...line} strokeWidth={7} opacity={0.7} />
          </>
        );
      case 'watch':
        return (
          <>
            {/* Generic wristwatch pictogram */}
            <path d="M94 18 L146 18 L140 74 L100 74 Z" {...common} />
            <path d="M100 166 L140 166 L146 222 L94 222 Z" {...common} />
            <circle cx={120} cy={120} r={54} {...common} />
            <path d="M120 120 L120 88 M120 120 L144 134" {...line} strokeWidth={9} />
            <circle cx={120} cy={120} r={7} fill={stroke} />
          </>
        );
      case 'game':
        return (
          <>
            {/* Generic game-controller pictogram */}
            <path d="M58 78 L182 78 Q214 78 220 122 L226 168 Q228 196 200 192 Q182 189 166 166 L74 166 Q58 189 40 192 Q12 196 14 168 L20 122 Q26 78 58 78 Z" {...common} />
            <path d="M66 108 L66 142 M49 125 L83 125" {...line} strokeWidth={11} />
            <circle cx={164} cy={108} r={10} fill={stroke} />
            <circle cx={190} cy={130} r={10} fill={stroke} />
            <circle cx={138} cy={130} r={10} fill={stroke} />
          </>
        );
      case 'cosmetics':
        return (
          <>
            {/* Generic lipstick pictogram */}
            <path d="M96 92 L96 44 Q96 30 110 24 L132 14 Q144 9 144 24 L144 92 Z" {...common} />
            <path d="M84 92 L156 92 L156 122 L84 122 Z" {...common} />
            <path d="M78 122 L162 122 L162 216 Q162 226 152 226 L88 226 Q78 226 78 216 Z" {...common} />
          </>
        );
      case 'appliance':
        return (
          <>
            {/* Generic washing-machine / home-appliance pictogram */}
            <rect x={44} y={26} width={152} height={188} rx={18} {...common} />
            <path d="M44 72 L196 72" {...line} strokeWidth={7} />
            <circle cx={74} cy={49} r={8} fill={stroke} />
            <path d="M118 49 L172 49" {...line} strokeWidth={9} />
            <circle cx={120} cy={144} r={46} {...common} />
            <path d="M88 152 Q104 136 120 152 Q136 168 152 152" {...line} strokeWidth={7} opacity={0.7} />
          </>
        );
      case 'food':
        return (
          <>
            {/* Generic food bowl pictogram */}
            <path d="M84 84 Q72 62 88 44 M120 84 Q108 62 124 44 M156 84 Q144 62 160 44" {...line} strokeWidth={9} />
            <path d="M28 110 L212 110 Q204 184 150 200 L90 200 Q36 184 28 110 Z" {...common} />
            <path d="M84 222 L156 222" {...line} strokeWidth={11} />
          </>
        );
      case 'toy':
        return (
          <>
            {/* Generic toy-blocks pictogram */}
            <rect x={36} y={128} width={80} height={80} rx={10} {...common} />
            <rect x={124} y={128} width={80} height={80} rx={10} {...common} />
            <path d="M120 34 L168 116 L72 116 Z" {...common} />
            <circle cx={76} cy={168} r={14} fill={stroke} />
            <path d="M146 150 L182 186 M182 150 L146 186" {...line} strokeWidth={9} />
          </>
        );
      case 'shoes':
        return (
          <>
            {/* Generic sneaker pictogram */}
            <path d="M24 168 L24 128 Q24 112 42 106 L92 88 Q112 60 138 52 L150 84 Q186 104 208 116 Q222 124 220 144 L218 168 Z" {...common} />
            <path d="M24 188 L218 188" {...line} strokeWidth={13} />
            <path d="M104 92 L128 108 M120 76 L144 92" {...line} strokeWidth={8} />
          </>
        );
      case 'bag':
        return (
          <>
            {/* Generic bag / backpack pictogram */}
            <path d="M88 62 Q88 28 120 28 Q152 28 152 62" {...line} strokeWidth={11} />
            <path d="M52 74 Q52 56 72 56 L168 56 Q188 56 188 74 L196 202 Q197 220 178 220 L62 220 Q43 220 44 202 Z" {...common} />
            <path d="M82 138 L158 138 L164 198 L76 198 Z" {...common} />
            <path d="M52 102 L188 102" {...line} strokeWidth={7} opacity={0.65} />
          </>
        );
      case 'smartphone':
        return (
          <>
            {/* Generic smartphone pictogram */}
            <rect x={68} y={20} width={104} height={200} rx={20} {...common} />
            <path d="M102 46 L138 46" {...line} strokeWidth={9} />
            <circle cx={120} cy={192} r={9} fill={stroke} />
            <path d="M68 70 L172 70 M68 168 L172 168" {...line} strokeWidth={6} opacity={0.55} />
          </>
        );
      case 'book':
        return (
          <>
            {/* Generic open-book pictogram */}
            <path d="M120 62 Q88 40 40 48 L40 196 Q88 188 120 208 Q152 188 200 196 L200 48 Q152 40 120 62 Z" {...common} />
            <path d="M120 62 L120 208" {...line} strokeWidth={7} />
            <path d="M62 84 Q88 78 104 90 M62 116 Q88 110 104 122 M136 90 Q152 78 178 84 M136 122 Q152 110 178 116" {...line} strokeWidth={7} opacity={0.65} />
          </>
        );
      case 'kitchen':
        return (
          <>
            {/* Generic cooking-pot pictogram */}
            <path d="M44 104 L196 104 L188 198 Q186 218 164 218 L76 218 Q54 218 52 198 Z" {...common} />
            <path d="M36 104 Q120 66 204 104" {...line} strokeWidth={10} />
            <circle cx={120} cy={76} r={11} {...common} />
            <path d="M44 130 L22 130 M196 130 L218 130" {...line} strokeWidth={12} />
          </>
        );
      case 'camera':
        return (
          <>
            {/* Generic camera pictogram */}
            <path d="M84 62 L98 36 L142 36 L156 62" {...common} />
            <rect x={28} y={62} width={184} height={132} rx={20} {...common} />
            <circle cx={120} cy={128} r={44} {...common} />
            <circle cx={120} cy={128} r={20} fill={stroke} />
            <circle cx={184} cy={88} r={9} fill={stroke} />
          </>
        );
      case 'battery':
        return (
          <>
            {/* Generic battery / charger pictogram */}
            <rect x={30} y={72} width={164} height={96} rx={16} {...common} />
            <path d="M206 102 L222 102 L222 138 L206 138" {...common} />
            <path d="M124 84 L92 128 L114 128 L104 158 L146 112 L122 112 Z" fill={stroke} stroke={stroke} strokeWidth={4} strokeLinejoin="round" />
          </>
        );
      case 'clothing':
        return (
          <>
            {/* Generic T-shirt pictogram */}
            <path d="M84 34 L36 62 L58 108 L82 94 L82 210 L158 210 L158 94 L182 108 L204 62 L156 34 Q138 58 120 58 Q102 58 84 34 Z" {...common} />
            <path d="M84 34 Q102 58 120 58 Q138 58 156 34" {...line} strokeWidth={8} />
          </>
        );
      case 'chair':
        return (
          <>
            {/* Generic chair pictogram */}
            <path d="M64 24 L176 24 L176 108 L64 108 Z" {...common} />
            <path d="M48 128 L192 128 L192 152 L48 152 Z" {...common} />
            <path d="M64 152 L56 218 M176 152 L184 218" {...line} strokeWidth={12} />
            <path d="M64 66 L176 66" {...line} strokeWidth={7} opacity={0.6} />
          </>
        );
      default:
        return (
          <>
            {/* Generic shopping-tag pictogram */}
            <path d="M44 44 L128 44 L206 122 L122 206 L44 128 Z" {...common} />
            <circle cx={84} cy={84} r={16} fill={stroke} />
          </>
        );
    }
  })();
  return (
    <svg width={size} height={size} viewBox="0 0 240 240">
      {body}
    </svg>
  );
};

const coverNameFontSize = (line: string): number => {
  const len = line.trim().length;
  if (len <= 9) return 118;
  if (len <= 12) return 96;
  if (len <= 16) return 80;
  if (len <= 20) return 68;
  return 56;
};

export const COVER_ACCENT_BY_ICON: Record<string, string> = {
  jacket: '#0E7C7B',
  earbuds: '#5B4BC4',
  bottle: '#1479A8',
  watch: '#334155',
  game: '#4F46E5',
  cosmetics: '#BE185D',
  appliance: '#2563EB',
  food: '#15803D',
  toy: '#D97706',
  shoes: '#DC2626',
  bag: '#92400E',
  smartphone: '#0F766E',
  book: '#7C2D12',
  kitchen: '#EA580C',
  camera: '#1F2937',
  battery: '#4D7C0F',
  clothing: '#0891B2',
  chair: '#6D4C41',
  generic: NAVY,
};

const DailyTalkCoverVariant: React.FC<{
  props: DailyTalkReelProps;
  /** When set (cover-intro hook), parts assemble with motion over the
      first ~52 frames; omitted for the static cover still. */
  introFrame?: number;
}> = ({props, introFrame}) => {
  const {fps} = useVideoConfig();
  const variant = props.coverVariant ?? 'a';
  const icon = props.coverIcon ?? 'generic';
  const categoryLabel = props.coverCategoryLabel?.trim() || props.category;
  const keyword = props.coverKeyword?.trim() || props.hookBadge?.trim() || '';
  const nameLines = (props.coverNameLines?.filter((l) => l.trim()) ?? []).length
    ? (props.coverNameLines as string[])
    : [props.name1];
  const accent = props.coverAccent?.trim() || COVER_ACCENT_BY_ICON[icon] || NAVY;

  // --- Cover-intro part animation (static still: every progress = 1) ---
  const f = introFrame ?? 9999;
  const prog = (delay: number, damping = 14, stiffness = 160) =>
    introFrame === undefined
      ? 1
      : spring({frame: f - delay, fps, config: {damping, stiffness, mass: 0.9}});
  const fadeIn = (delay: number) =>
    introFrame === undefined
      ? 1
      : interpolate(f, [delay, delay + 6], [0, 1], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        });
  /** Rise from below with a spring settle. */
  const rise = (delay: number, dist = 90): React.CSSProperties => {
    const p = prog(delay);
    return {opacity: fadeIn(delay), transform: `translateY(${(1 - p) * dist}px)`};
  };
  /** Slide in horizontally (dist signed: negative = from the left). */
  const slideX = (delay: number, dist: number): React.CSSProperties => {
    const p = prog(delay);
    return {opacity: fadeIn(delay), transform: `translateX(${(1 - p) * dist}px)`};
  };
  /** Bouncy pop-in (overshoot via low damping). */
  const pop = (delay: number, from = 0.4): React.CSSProperties => {
    const p = prog(delay, 9, 200);
    return {opacity: fadeIn(delay), transform: `scale(${from + (1 - from) * p})`};
  };
  // Score counts up as the starburst pops in (frames 34..52).
  const displayScore =
    introFrame === undefined
      ? props.score
      : Math.round(
          interpolate(f, [34, 52], [0, props.score], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          }),
        );

  const nameBlock = (
    <div style={{textAlign: 'center'}}>
      {nameLines.map((line, i) => (
        <div
          key={i}
          style={{
            color: NAVY,
            fontSize: coverNameFontSize(line),
            fontWeight: 800,
            lineHeight: 1.16,
            letterSpacing: '-0.01em',
            wordBreak: 'keep-all',
            overflowWrap: 'anywhere',
            ...rise(14 + i * 6, 70),
          }}
        >
          {line}
        </div>
      ))}
      {keyword ? (
        <div
          style={{
            marginTop: 30,
            display: 'inline-block',
            backgroundColor: RED,
            color: WHITE,
            fontSize: 46,
            fontWeight: 800,
            padding: '12px 40px',
            borderRadius: 999,
            border: `5px solid ${WHITE}`,
            boxShadow: '0 10px 24px rgba(232,49,60,0.4)',
            ...pop(14 + nameLines.length * 6 + 2, 0.3),
          }}
        >
          {keyword}
        </div>
      ) : null}
    </div>
  );

  const lowerRow = (
    <div style={{position: 'absolute', left: 44, right: 44, top: 1184, height: 460}}>
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width: 396,
          height: 460,
          borderRadius: 36,
          backgroundColor: POCHI_CARD_BG,
          border: `9px solid ${NAVY}`,
          boxShadow: '0 24px 50px rgba(23,43,74,0.35)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          ...slideX(28, -480),
        }}
      >
        <Img src={staticFile('pochi-point.webp')} style={{width: '94%', height: '94%', objectFit: 'contain'}} />
      </div>
      <div
        style={{
          position: 'absolute',
          right: 90,
          top: -10,
          opacity: fadeIn(34),
          transform: `rotate(${(1 - prog(34, 9, 200)) * -140}deg) scale(${0.2 + 0.8 * prog(34, 9, 200)})`,
        }}
      >
        <Starburst score={displayScore} rOut={165} style={{left: -330, top: 0}} />
      </div>
      <div
        style={{
          position: 'absolute',
          right: 0,
          top: 350,
          width: 500,
          backgroundColor: NAVY,
          borderRadius: 24,
          padding: '16px 28px',
          boxSizing: 'border-box',
          textAlign: 'center',
          boxShadow: '0 16px 34px rgba(23,43,74,0.3)',
          ...slideX(40, 560),
        }}
      >
        <span style={{color: GOLD, fontSize: 34, fontWeight: 800, marginRight: 18}}>参考価格</span>
        <span style={{color: WHITE, fontSize: 66, fontWeight: 800}}>¥{props.price}</span>
      </div>
    </div>
  );

  const siteBand = (
    <div
      style={{
        position: 'absolute',
        left: 44,
        right: 44,
        top: 1724,
        backgroundColor: NAVY,
        color: GOLD,
        borderRadius: 20,
        padding: '16px 24px',
        textAlign: 'center',
        fontSize: 38,
        fontWeight: 800,
        ...rise(46, 60),
      }}
    >
      {SITE_NAME}
    </div>
  );

  if (variant === 'b') {
    return (
      <AnimatedStripeBackground>
        {/* Full-width category colour band: key badge & title sit below y=240
            so nothing clips in Instagram's 3:4 profile grid crop (y=240..1680). */}
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: 0,
            height: 670,
            backgroundColor: accent,
            borderBottom: `10px solid ${NAVY}`,
            fontFamily: FONT_FAMILY,
            overflow: 'hidden',
            transform: `translateY(${(1 - prog(0, 16, 140)) * -690}px)`,
          }}
        >
          <div
            style={{
              position: 'absolute',
              right: -30,
              top: 215,
              opacity: 0.32 * fadeIn(8),
              transform: `scale(${0.55 + 0.45 * prog(8, 10, 170)}) rotate(${(1 - prog(8, 10, 170)) * 14}deg)`,
            }}
          >
            <CoverCategoryIcon icon={icon} size={460} stroke={WHITE} fill="rgba(255,255,255,0.18)" />
          </div>
          <div style={{position: 'absolute', left: 56, top: 268}}>
            <div
              style={{
                display: 'inline-block',
                backgroundColor: RED,
                color: WHITE,
                fontSize: 34,
                fontWeight: 800,
                padding: '8px 28px',
                borderRadius: 999,
                border: `4px solid ${WHITE}`,
                letterSpacing: '0.06em',
                ...pop(4, 0.3),
              }}
            >
              ● 徹底検証
            </div>
            <div
              style={{
                marginTop: 22,
                color: WHITE,
                fontSize: categoryLabel.length <= 6 ? 112 : categoryLabel.length <= 8 ? 94 : categoryLabel.length <= 11 ? 78 : 64,
                fontWeight: 800,
                lineHeight: 1.12,
                textShadow: '0 6px 18px rgba(0,0,0,0.35)',
                maxWidth: 880,
                ...slideX(6, -140),
              }}
            >
              {categoryLabel}
            </div>
          </div>
        </div>

        <div
          style={{
            position: 'absolute',
            left: 44,
            right: 44,
            top: 634,
            height: 516,
            backgroundColor: WHITE,
            border: `9px solid ${NAVY}`,
            borderRadius: 40,
            boxShadow: '0 24px 54px rgba(23,43,74,0.35)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '36px 44px',
            boxSizing: 'border-box',
            fontFamily: FONT_FAMILY,
            ...rise(10, 150),
          }}
        >
          {nameBlock}
        </div>
        {lowerRow}
        {siteBand}
      </AnimatedStripeBackground>
    );
  }

  return (
    <AnimatedStripeBackground>
      <KineticWatermark label={`${props.score}PT`} opacity={0.07} />
      {/* Category pills */}
      <div
        style={{
          position: 'absolute',
          left: 44,
          right: 44,
          top: 72,
          display: 'flex',
          justifyContent: 'center',
          gap: 16,
          fontFamily: FONT_FAMILY,
          ...rise(0, -80),
        }}
      >
        <div
          style={{
            backgroundColor: RED,
            color: WHITE,
            fontSize: 38,
            fontWeight: 800,
            padding: '10px 32px',
            borderRadius: 999,
            border: `4px solid ${WHITE}`,
            letterSpacing: '0.06em',
          }}
        >
          ● 徹底検証
        </div>
        <div
          style={{
            backgroundColor: NAVY,
            color: GOLD,
            fontSize: 42,
            fontWeight: 800,
            padding: '10px 36px',
            borderRadius: 999,
            border: `4px solid ${GOLD}`,
          }}
        >
          {categoryLabel}
        </div>
      </div>

      {/* Centre panel: pictogram + huge product name + keyword */}
      <div
        style={{
          position: 'absolute',
          left: 44,
          right: 44,
          top: 196,
          height: 960,
          backgroundColor: WHITE,
          border: `9px solid ${NAVY}`,
          borderRadius: 40,
          boxShadow: '0 24px 54px rgba(23,43,74,0.35)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 36,
          padding: '44px',
          boxSizing: 'border-box',
          fontFamily: FONT_FAMILY,
          ...rise(8, 150),
        }}
      >
        <div
          style={{
            width: 430,
            height: 430,
            borderRadius: '50%',
            backgroundColor: '#FFF3C4',
            border: `8px solid ${GOLD}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
            ...pop(12, 0.3),
          }}
        >
          <CoverCategoryIcon icon={icon} size={340} stroke={NAVY} fill="#FFE9A8" />
        </div>
        {nameBlock}
      </div>
      {lowerRow}
      {siteBand}
    </AnimatedStripeBackground>
  );
};

/** Matching 1080x1920 cover thumbnail (<Still>) with zero fake product illustration. */
export const DailyTalkCover: React.FC<DailyTalkReelProps> = (props) => {
  useLoadFonts();
  if (props.coverVariant) {
    return <DailyTalkCoverVariant props={props} />;
  }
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
