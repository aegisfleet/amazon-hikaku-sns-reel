import React from 'react';
import {
  Audio,
  Img,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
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
import {Bgm} from './components/Bgm';
import {SafeZoneOverlay} from './components/SafeZoneOverlay';
import {Starburst} from './components/Starburst';
import {COVER_ACCENT_BY_ICON, CoverCategoryIcon} from './DailyTalkReel';
import {useLoadFonts} from './fonts';
import {SE_IMPACT, SE_POP, SE_SPARKLE, SE_WHOOSH} from './se';
import {FONT_FAMILY, GOLD, NAVY, RED, SITE_NAME, WHITE, YELLOW} from './theme';
import {dailyTalkTiming} from './timing';
import {
  CompareItem,
  CompareTalkReelProps,
  CompareTalkTurn,
  DailyTalkTiming,
  TalkPose,
} from './types';

const NARRATION_VOLUME = 1.4;
const SE_VOLUME = 0.3;
const POCHI_BUBBLE_BG = '#FFF8D6';
const POCHI_CARD_BG = '#EFECE2';
const CAUTION_ORANGE = '#EA580C';

const DEFAULT_COMPARE_CTA =
  '詳しい比較表と採点内訳はプロフィールのリンクからチェックしてね！';

const POSE_SRC: Record<TalkPose, string> = {
  point: 'pochi-point.webp',
  check: 'pochi-check.webp',
  search: 'pochi-search.webp',
};

const pickPose = (turn: CompareTalkTurn, index: number): TalkPose => {
  if (turn.pose) return turn.pose;
  if (turn.tone === 'score') return 'check';
  if (turn.tone === 'caution') return 'search';
  if (index === 0) return 'point';
  return index % 2 === 1 ? 'point' : 'check';
};

const pickHeadlineFontSize = (text: string, isTwo: boolean): number => {
  const len = text.trim().length;
  if (len <= 12) return isTwo ? 74 : 70;
  if (len <= 18) return isTwo ? 62 : 58;
  if (len <= 24) return 52;
  return 46;
};

const pickBubbleFontSize = (text: string): number => {
  const len = text.trim().length;
  if (len <= 22) return 46;
  if (len <= 34) return 41;
  if (len <= 48) return 37;
  return 33;
};

const pickItemNameSize = (text: string, compact = false): number => {
  const len = text.trim().length;
  if (compact) {
    if (len <= 10) return 36;
    if (len <= 16) return 30;
    return 26;
  }
  if (len <= 10) return 46;
  if (len <= 15) return 38;
  if (len <= 22) return 32;
  return 28;
};

/**
 * Center-screen spring popup for climax turns (~1.2s), matching DailyTalkReel.
 */
const TurnPopup: React.FC<{
  text: string;
  marker?: boolean;
  localFrame: number;
  isCaution?: boolean;
}> = ({text, marker = false, localFrame, isCaution = false}) => {
  const {fps} = useVideoConfig();
  if (localFrame > 42) return null;
  const enter = spring({
    frame: localFrame,
    fps,
    config: {damping: 10, stiffness: 250},
    durationInFrames: 12,
  });
  const exit = interpolate(localFrame, [28, 42], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const markerWidth = marker
    ? interpolate(localFrame, [6, 18], [0, 100], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      })
    : 0;
  return (
    <div
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        top: 640,
        display: 'flex',
        justifyContent: 'center',
        pointerEvents: 'none',
        zIndex: 40,
        opacity: Math.min(enter, exit),
        transform: `scale(${interpolate(enter, [0, 1], [0.5, 1]) * interpolate(exit, [0, 1], [0.9, 1])})`,
        fontFamily: FONT_FAMILY,
      }}
    >
      <div
        style={{
          position: 'relative',
          backgroundColor: isCaution ? CAUTION_ORANGE : RED,
          color: WHITE,
          fontSize: text.length <= 7 ? 74 : 60,
          fontWeight: 800,
          padding: '18px 46px',
          borderRadius: 28,
          border: `8px solid ${WHITE}`,
          boxShadow: '0 22px 54px rgba(23,43,74,0.45)',
          overflow: 'hidden',
        }}
      >
        {marker ? (
          <div
            style={{
              position: 'absolute',
              left: 0,
              bottom: 12,
              height: 22,
              width: `${markerWidth}%`,
              backgroundColor: 'rgba(255,216,26,0.6)',
              zIndex: 0,
            }}
          />
        ) : null}
        <span style={{position: 'relative', zIndex: 1}}>{text}</span>
      </div>
    </div>
  );
};

/**
 * Grid-safe Comparison Cover (all critical elements inside y=240..1680 for
 * Instagram's 3:4 profile grid crop). Used both as CompareTalkCover (<Still>)
 * and as the animated cover-intro hook (introFrame set).
 */
const CompareCoverView: React.FC<{
  props: CompareTalkReelProps;
  introFrame?: number;
}> = ({props, introFrame}) => {
  const {fps} = useVideoConfig();
  const items = props.items.slice(0, 3);
  const isTwo = items.length === 2;
  const icon = props.coverIcon ?? 'generic';
  const accent = props.coverAccent?.trim() || COVER_ACCENT_BY_ICON[icon] || NAVY;
  const categoryLabel = props.coverCategoryLabel?.trim() || props.category;
  const badge =
    props.badge?.trim() || (isTwo ? '2商品ガチ比較' : `厳選${items.length}選比較`);
  const headline = props.headline.trim();
  const keyword = props.coverKeyword?.trim();

  const f = introFrame ?? 9999;
  const prog = (delay: number, damping = 14, stiffness = 170) =>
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
  const rise = (delay: number, dist = 70): React.CSSProperties => {
    const p = prog(delay);
    return {opacity: fadeIn(delay), transform: `translateY(${(1 - p) * dist}px)`};
  };
  const pop = (delay: number, from = 0.35): React.CSSProperties => {
    const p = prog(delay, 9, 220);
    return {opacity: fadeIn(delay), transform: `scale(${from + (1 - from) * p})`};
  };

  return (
    <AnimatedStripeBackground>
      {/* Full-width category band; badge & headline sit strictly below y=240 */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: 0,
          height: 610,
          backgroundColor: accent,
          borderBottom: `10px solid ${NAVY}`,
          fontFamily: FONT_FAMILY,
          overflow: 'hidden',
          transform: `translateY(${(1 - prog(0, 16, 140)) * -620}px)`,
        }}
      >
        <div
          style={{
            position: 'absolute',
            right: -30,
            top: 195,
            opacity: 0.24 * fadeIn(6),
            transform: `scale(${0.6 + 0.4 * prog(6, 10, 170)})`,
          }}
        >
          <CoverCategoryIcon
            icon={icon}
            size={420}
            stroke={WHITE}
            fill="rgba(255,255,255,0.16)"
          />
        </div>
        <div style={{position: 'absolute', left: 52, right: 52, top: 266}}>
          <div style={{display: 'flex', alignItems: 'center', gap: 14, ...pop(4)}}>
            <div
              style={{
                backgroundColor: RED,
                color: WHITE,
                fontSize: 32,
                fontWeight: 800,
                padding: '7px 26px',
                borderRadius: 999,
                border: `4px solid ${WHITE}`,
              }}
            >
              ● {badge}
            </div>
            <div
              style={{
                backgroundColor: 'rgba(23,43,74,0.88)',
                color: GOLD,
                fontSize: 30,
                fontWeight: 800,
                padding: '7px 24px',
                borderRadius: 999,
                border: `3px solid ${GOLD}`,
              }}
            >
              {categoryLabel}
            </div>
          </div>
          <div
            style={{
              marginTop: 22,
              color: WHITE,
              fontSize: pickHeadlineFontSize(headline, isTwo),
              fontWeight: 800,
              lineHeight: 1.18,
              textShadow: '0 6px 18px rgba(0,0,0,0.38)',
              wordBreak: 'keep-all',
              overflowWrap: 'anywhere',
              ...rise(8, 50),
            }}
          >
            {headline}
          </div>
        </div>
      </div>

      {/* Main comparison block (y=640..1300) */}
      {isTwo ? (
        <div
          style={{
            position: 'absolute',
            left: 38,
            right: 38,
            top: 636,
            height: 650,
            display: 'flex',
            gap: 24,
            fontFamily: FONT_FAMILY,
          }}
        >
          {items.map((item, i) => {
            const displayScore =
              introFrame === undefined
                ? item.score
                : Math.round(
                    interpolate(f, [24 + i * 5, 42 + i * 5], [0, item.score], {
                      extrapolateLeft: 'clamp',
                      extrapolateRight: 'clamp',
                    }),
                  );
            return (
              <div
                key={item.id}
                style={{
                  flex: 1,
                  minWidth: 0,
                  backgroundColor: WHITE,
                  border: `9px solid ${NAVY}`,
                  borderRadius: 34,
                  padding: '28px 24px',
                  boxShadow: '0 22px 48px rgba(23,43,74,0.3)',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  textAlign: 'center',
                  ...rise(12 + i * 6, 90),
                }}
              >
                <div
                  style={{
                    backgroundColor: i === 0 ? NAVY : accent,
                    color: i === 0 ? GOLD : WHITE,
                    fontSize: 28,
                    fontWeight: 800,
                    padding: '6px 24px',
                    borderRadius: 999,
                  }}
                >
                  {item.badge?.trim() || (i === 0 ? 'エントリー A' : 'エントリー B')}
                </div>
                <div style={{width: '100%'}}>
                  <div
                    style={{
                      fontSize: pickItemNameSize(item.name1),
                      fontWeight: 800,
                      color: NAVY,
                      lineHeight: 1.18,
                      wordBreak: 'keep-all',
                      overflowWrap: 'anywhere',
                    }}
                  >
                    {item.name1}
                  </div>
                  {item.name2 ? (
                    <div
                      style={{
                        marginTop: 8,
                        fontSize: 26,
                        fontWeight: 700,
                        color: '#475569',
                        lineHeight: 1.2,
                      }}
                    >
                      {item.name2}
                    </div>
                  ) : null}
                </div>
                <div
                  style={{
                    position: 'relative',
                    width: 224,
                    height: 224,
                    ...pop(20 + i * 5, 0.3),
                  }}
                >
                  <Starburst score={displayScore} rOut={112} style={{left: 0, top: 0}} />
                </div>
                <div
                  style={{
                    width: '100%',
                    backgroundColor: '#FEF9C3',
                    border: `4px solid ${NAVY}`,
                    borderRadius: 18,
                    padding: '10px 14px',
                    boxSizing: 'border-box',
                  }}
                >
                  <div style={{fontSize: 22, fontWeight: 800, color: NAVY}}>
                    参考価格
                  </div>
                  <div style={{fontSize: 44, fontWeight: 800, color: RED, lineHeight: 1.1}}>
                    ¥{item.price}
                  </div>
                </div>
              </div>
            );
          })}
          {/* Center VS badge */}
          <div
            style={{
              position: 'absolute',
              left: '50%',
              top: '46%',
              width: 112,
              height: 112,
              marginLeft: -56,
              marginTop: -56,
              borderRadius: '50%',
              backgroundColor: RED,
              border: `8px solid ${WHITE}`,
              color: WHITE,
              fontSize: 46,
              fontWeight: 800,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 14px 32px rgba(232,49,60,0.45)',
              ...pop(22, 0.2),
            }}
          >
            VS
          </div>
        </div>
      ) : (
        <div
          style={{
            position: 'absolute',
            left: 42,
            right: 42,
            top: 636,
            height: 650,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            gap: 20,
            fontFamily: FONT_FAMILY,
          }}
        >
          {items.map((item, i) => {
            const displayScore =
              introFrame === undefined
                ? item.score
                : Math.round(
                    interpolate(f, [22 + i * 5, 38 + i * 5], [0, item.score], {
                      extrapolateLeft: 'clamp',
                      extrapolateRight: 'clamp',
                    }),
                  );
            return (
              <div
                key={item.id}
                style={{
                  flex: 1,
                  backgroundColor: WHITE,
                  border: `8px solid ${NAVY}`,
                  borderRadius: 30,
                  padding: '18px 28px',
                  boxShadow: '0 16px 38px rgba(23,43,74,0.28)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 22,
                  ...rise(12 + i * 5, 60),
                }}
              >
                <div
                  style={{
                    width: 68,
                    height: 68,
                    borderRadius: '50%',
                    backgroundColor: i === 0 ? RED : NAVY,
                    color: i === 0 ? WHITE : GOLD,
                    fontSize: 38,
                    fontWeight: 800,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  {i + 1}
                </div>
                <div style={{flex: 1, minWidth: 0}}>
                  <div
                    style={{
                      fontSize: pickItemNameSize(item.name1, true),
                      fontWeight: 800,
                      color: NAVY,
                      lineHeight: 1.18,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {item.name1}
                  </div>
                  <div
                    style={{
                      marginTop: 6,
                      fontSize: 27,
                      fontWeight: 700,
                      color: '#334155',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {item.point}
                  </div>
                </div>
                <div style={{textAlign: 'right', flexShrink: 0}}>
                  <div
                    style={{
                      backgroundColor: RED,
                      color: WHITE,
                      fontSize: 44,
                      fontWeight: 800,
                      padding: '4px 20px',
                      borderRadius: 16,
                      lineHeight: 1.1,
                    }}
                  >
                    {displayScore}
                    <span style={{fontSize: 24, marginLeft: 2}}>点</span>
                  </div>
                  <div
                    style={{
                      marginTop: 6,
                      fontSize: 28,
                      fontWeight: 800,
                      color: NAVY,
                    }}
                  >
                    ¥{item.price}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Lower strip inside y=240..1680: Pochi + keyword / save cue */}
      <div
        style={{
          position: 'absolute',
          left: 42,
          right: 42,
          top: 1316,
          height: 320,
          display: 'flex',
          alignItems: 'center',
          gap: 24,
          fontFamily: FONT_FAMILY,
        }}
      >
        <div
          style={{
            width: 276,
            height: 320,
            borderRadius: 32,
            backgroundColor: POCHI_CARD_BG,
            border: `8px solid ${NAVY}`,
            boxShadow: '0 20px 44px rgba(23,43,74,0.32)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
            ...rise(28, 70),
          }}
        >
          <Img
            src={staticFile('pochi-point.webp')}
            style={{width: '94%', height: '94%', objectFit: 'contain'}}
          />
        </div>
        <div
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            gap: 16,
            ...rise(32, 60),
          }}
        >
          {keyword ? (
            <div
              style={{
                backgroundColor: RED,
                color: WHITE,
                fontSize: 40,
                fontWeight: 800,
                padding: '16px 28px',
                borderRadius: 24,
                border: `5px solid ${WHITE}`,
                textAlign: 'center',
                boxShadow: '0 14px 30px rgba(232,49,60,0.38)',
                lineHeight: 1.2,
              }}
            >
              {keyword}
            </div>
          ) : null}
          <div
            style={{
              backgroundColor: NAVY,
              color: GOLD,
              fontSize: 34,
              fontWeight: 800,
              padding: '16px 26px',
              borderRadius: 22,
              border: `5px solid ${GOLD}`,
              textAlign: 'center',
              lineHeight: 1.25,
            }}
          >
            🔖 買う前に保存して比較！
          </div>
        </div>
      </div>

      {/* Decorative site footer (below 3:4 grid crop) */}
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
          fontFamily: FONT_FAMILY,
        }}
      >
        {SITE_NAME}
      </div>
    </AnimatedStripeBackground>
  );
};

/**
 * Upper comparison stage (y=222..1118, full width x=36..1044).
 */
const CompareStageUpper: React.FC<{
  props: CompareTalkReelProps;
  turn: CompareTalkTurn;
  localFrame: number;
  isStill?: boolean;
}> = ({props, turn, localFrame, isStill = false}) => {
  const {fps} = useVideoConfig();
  const items = props.items.slice(0, 3);
  const isTwo = items.length === 2;
  const focus = turn.focus ?? 'all';
  const focusedItem: CompareItem | undefined =
    focus !== 'all' && focus !== 'verdict'
      ? items.find((it) => it.id === focus)
      : undefined;
  const isVerdict = focus === 'verdict' || turn.tone === 'score';
  const isCaution = turn.tone === 'caution';
  const enter = isStill
    ? 1
    : spring({
        frame: localFrame,
        fps,
        config: {damping: 14, stiffness: 210},
        durationInFrames: 14,
      });

  // Shared top context strip
  const headerBar = (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: NAVY,
        borderRadius: '24px 24px 0 0',
        border: `6px solid ${NAVY}`,
        borderBottom: 'none',
        padding: '14px 26px',
        color: WHITE,
      }}
    >
      <div
        style={{
          fontSize: 30,
          fontWeight: 800,
          color: GOLD,
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          maxWidth: '66%',
        }}
      >
        {isVerdict
          ? props.verdictLabel?.trim() || `${props.category} 最終比較まとめ`
          : props.headline}
      </div>
      <div
        style={{
          backgroundColor: isCaution ? CAUTION_ORANGE : isVerdict ? RED : GOLD,
          color: isCaution || isVerdict ? WHITE : NAVY,
          fontSize: 24,
          fontWeight: 800,
          padding: '5px 18px',
          borderRadius: 999,
          whiteSpace: 'nowrap',
        }}
      >
        {isCaution
          ? '⚠ 注意点チェック'
          : isVerdict
            ? '🏆 スコアまとめ'
            : focusedItem
              ? `${focusedItem.badge || focusedItem.name1}を深掘り`
              : props.badge || '徹底比較'}
      </div>
    </div>
  );

  // Mode 1: Single focused item with large highlight callout
  if (focusedItem) {
    const label =
      turn.highlightLabel?.trim() ||
      (isCaution ? 'ここだけは注意' : '注目ポイント');
    const value =
      turn.highlightValue?.trim() ||
      (isCaution ? focusedItem.caution || '購入前に条件チェック' : focusedItem.point);
    const sub = turn.highlightSub?.trim();

    return (
      <div
        style={{
          position: 'absolute',
          left: 36,
          right: 36,
          top: 222,
          height: 890,
          fontFamily: FONT_FAMILY,
          display: 'flex',
          flexDirection: 'column',
          transform: `translateY(${interpolate(enter, [0, 1], [22, 0])}px)`,
          opacity: enter,
        }}
      >
        {headerBar}
        <div
          style={{
            flex: 1,
            backgroundColor: WHITE,
            border: `7px solid ${NAVY}`,
            borderTop: `8px solid ${isCaution ? CAUTION_ORANGE : GOLD}`,
            borderRadius: '0 0 32px 32px',
            padding: '28px 32px',
            boxSizing: 'border-box',
            boxShadow: '0 22px 48px rgba(23,43,74,0.28)',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
          }}
        >
          {/* Compact switcher row showing all compared items */}
          <div style={{display: 'flex', gap: 14}}>
            {items.map((it) => {
              const active = it.id === focusedItem.id;
              return (
                <div
                  key={it.id}
                  style={{
                    flex: 1,
                    minWidth: 0,
                    backgroundColor: active ? NAVY : '#F1F5F9',
                    color: active ? WHITE : '#64748B',
                    borderRadius: 18,
                    padding: '10px 16px',
                    border: `4px solid ${active ? GOLD : '#CBD5E1'}`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                    opacity: active ? 1 : 0.72,
                  }}
                >
                  <div
                    style={{
                      fontSize: 24,
                      fontWeight: 800,
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {it.name1}
                  </div>
                  <div
                    style={{
                      fontSize: 24,
                      fontWeight: 800,
                      color: active ? GOLD : '#64748B',
                      flexShrink: 0,
                    }}
                  >
                    {it.score}点
                  </div>
                </div>
              );
            })}
          </div>

          {/* Focused item title + score badge */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 24,
              backgroundColor: '#F8FAFC',
              borderRadius: 26,
              border: '4px solid #E2E8F0',
              padding: '22px 26px',
            }}
          >
            <div style={{flex: 1, minWidth: 0}}>
              {focusedItem.badge ? (
                <div
                  style={{
                    display: 'inline-block',
                    backgroundColor: isCaution ? CAUTION_ORANGE : NAVY,
                    color: isCaution ? WHITE : GOLD,
                    fontSize: 24,
                    fontWeight: 800,
                    padding: '4px 18px',
                    borderRadius: 999,
                    marginBottom: 10,
                  }}
                >
                  {focusedItem.badge}
                </div>
              ) : null}
              <div
                style={{
                  fontSize: pickItemNameSize(focusedItem.name1),
                  fontWeight: 800,
                  color: NAVY,
                  lineHeight: 1.2,
                }}
              >
                {focusedItem.name1}
              </div>
              {focusedItem.name2 ? (
                <div
                  style={{
                    marginTop: 6,
                    fontSize: 26,
                    fontWeight: 700,
                    color: '#475569',
                  }}
                >
                  {focusedItem.name2}
                </div>
              ) : null}
              <div
                style={{
                  marginTop: 12,
                  display: 'inline-flex',
                  alignItems: 'baseline',
                  gap: 8,
                  backgroundColor: '#FEF9C3',
                  border: `3px solid ${NAVY}`,
                  borderRadius: 12,
                  padding: '4px 16px',
                }}
              >
                <span style={{fontSize: 22, fontWeight: 800, color: NAVY}}>
                  参考価格
                </span>
                <span style={{fontSize: 34, fontWeight: 800, color: RED}}>
                  ¥{focusedItem.price}
                </span>
              </div>
            </div>
            <div style={{position: 'relative', width: 200, height: 200, flexShrink: 0}}>
              <Starburst score={focusedItem.score} rOut={100} style={{left: 0, top: 0}} />
            </div>
          </div>

          {/* Giant highlighted takeaway panel */}
          <div
            style={{
              backgroundColor: isCaution ? '#FFF7ED' : '#FEFCE8',
              border: `6px solid ${isCaution ? CAUTION_ORANGE : GOLD}`,
              borderRadius: 28,
              padding: '28px 30px',
              textAlign: 'center',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 12,
            }}
          >
            <div
              style={{
                backgroundColor: isCaution ? CAUTION_ORANGE : NAVY,
                color: isCaution ? WHITE : GOLD,
                fontSize: 28,
                fontWeight: 800,
                padding: '6px 26px',
                borderRadius: 999,
              }}
            >
              {label}
            </div>
            <div
              style={{
                fontSize: value.length <= 10 ? 70 : value.length <= 18 ? 52 : 42,
                fontWeight: 800,
                color: isCaution ? '#9A3412' : NAVY,
                lineHeight: 1.2,
                wordBreak: 'keep-all',
                overflowWrap: 'anywhere',
              }}
            >
              {value}
            </div>
            {sub ? (
              <div
                style={{
                  fontSize: 28,
                  fontWeight: 700,
                  color: '#334155',
                  lineHeight: 1.35,
                }}
              >
                {sub}
              </div>
            ) : null}
          </div>
        </div>
      </div>
    );
  }

  // Mode 2: All items / Verdict summary board
  return (
    <div
      style={{
        position: 'absolute',
        left: 36,
        right: 36,
        top: 222,
        height: 890,
        fontFamily: FONT_FAMILY,
        display: 'flex',
        flexDirection: 'column',
        transform: `translateY(${interpolate(enter, [0, 1], [18, 0])}px)`,
        opacity: enter,
      }}
    >
      {headerBar}
      <div
        style={{
          flex: 1,
          backgroundColor: isVerdict ? '#FFFBEB' : WHITE,
          border: `7px solid ${NAVY}`,
          borderTop: `8px solid ${isVerdict ? RED : GOLD}`,
          borderRadius: '0 0 32px 32px',
          padding: '26px 26px',
          boxSizing: 'border-box',
          boxShadow: '0 22px 48px rgba(23,43,74,0.28)',
          display: 'flex',
          flexDirection: isTwo ? 'row' : 'column',
          gap: 20,
          position: 'relative',
        }}
      >
        {isVerdict ? (
          <RadialSunburst
            cx={504}
            cy={380}
            radius={520}
            rays={16}
            color="rgba(255, 216, 26, 0.25)"
            speed={0.45}
          />
        ) : null}
        {items.map((item, i) => (
          <div
            key={item.id}
            style={{
              position: 'relative',
              zIndex: 1,
              flex: 1,
              minWidth: 0,
              backgroundColor: WHITE,
              border: `6px solid ${NAVY}`,
              borderRadius: 28,
              padding: isTwo ? '24px 20px' : '18px 26px',
              display: 'flex',
              flexDirection: isTwo ? 'column' : 'row',
              alignItems: 'center',
              justifyContent: isTwo ? 'space-between' : 'flex-start',
              textAlign: isTwo ? 'center' : 'left',
              gap: isTwo ? 14 : 20,
              boxShadow: '0 12px 28px rgba(23,43,74,0.16)',
            }}
          >
            {isTwo ? (
              <>
                <div
                  style={{
                    backgroundColor: i === 0 ? NAVY : '#0E7C7B',
                    color: i === 0 ? GOLD : WHITE,
                    fontSize: 26,
                    fontWeight: 800,
                    padding: '6px 22px',
                    borderRadius: 999,
                  }}
                >
                  {item.badge || (i === 0 ? '比較 A' : '比較 B')}
                </div>
                <div>
                  <div
                    style={{
                      fontSize: pickItemNameSize(item.name1),
                      fontWeight: 800,
                      color: NAVY,
                      lineHeight: 1.18,
                    }}
                  >
                    {item.name1}
                  </div>
                  {item.name2 ? (
                    <div
                      style={{
                        fontSize: 24,
                        fontWeight: 700,
                        color: '#475569',
                        marginTop: 4,
                      }}
                    >
                      {item.name2}
                    </div>
                  ) : null}
                </div>
                <div style={{position: 'relative', width: 204, height: 204}}>
                  <Starburst score={item.score} rOut={102} style={{left: 0, top: 0}} />
                </div>
                <div
                  style={{
                    width: '100%',
                    backgroundColor: '#F8FAFC',
                    border: '3px solid #CBD5E1',
                    borderRadius: 16,
                    padding: '12px 14px',
                    boxSizing: 'border-box',
                    fontSize: 26,
                    fontWeight: 800,
                    color: NAVY,
                    lineHeight: 1.3,
                  }}
                >
                  ✅ {item.point}
                </div>
                {item.caution ? (
                  <div
                    style={{
                      width: '100%',
                      backgroundColor: '#FFF7ED',
                      border: `3px solid ${CAUTION_ORANGE}`,
                      borderRadius: 16,
                      padding: '10px 14px',
                      boxSizing: 'border-box',
                      fontSize: 23,
                      fontWeight: 700,
                      color: '#9A3412',
                      lineHeight: 1.3,
                    }}
                  >
                    ⚠ {item.caution}
                  </div>
                ) : null}
                <div
                  style={{
                    width: '100%',
                    backgroundColor: '#FEF9C3',
                    border: `4px solid ${NAVY}`,
                    borderRadius: 16,
                    padding: '8px 12px',
                    boxSizing: 'border-box',
                  }}
                >
                  <span style={{fontSize: 22, fontWeight: 800, color: NAVY, marginRight: 8}}>
                    参考価格
                  </span>
                  <span style={{fontSize: 38, fontWeight: 800, color: RED}}>
                    ¥{item.price}
                  </span>
                </div>
              </>
            ) : (
              <>
                <div
                  style={{
                    width: 68,
                    height: 68,
                    borderRadius: '50%',
                    backgroundColor: i === 0 ? RED : NAVY,
                    color: i === 0 ? WHITE : GOLD,
                    fontSize: 36,
                    fontWeight: 800,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  {i + 1}
                </div>
                <div style={{flex: 1, minWidth: 0}}>
                  <div
                    style={{
                      fontSize: pickItemNameSize(item.name1, true),
                      fontWeight: 800,
                      color: NAVY,
                      lineHeight: 1.2,
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {item.name1}
                  </div>
                  <div
                    style={{
                      fontSize: 26,
                      fontWeight: 700,
                      color: '#334155',
                      marginTop: 6,
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    ✅ {item.point}
                  </div>
                  {item.caution ? (
                    <div
                      style={{
                        fontSize: 23,
                        fontWeight: 700,
                        color: '#9A3412',
                        marginTop: 4,
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      ⚠ {item.caution}
                    </div>
                  ) : null}
                </div>
                <div style={{textAlign: 'right', flexShrink: 0}}>
                  <div
                    style={{
                      backgroundColor: RED,
                      color: WHITE,
                      fontSize: 44,
                      fontWeight: 800,
                      padding: '6px 20px',
                      borderRadius: 16,
                      lineHeight: 1.1,
                    }}
                  >
                    {item.score}
                    <span style={{fontSize: 24}}>点</span>
                  </div>
                  <div
                    style={{
                      marginTop: 8,
                      fontSize: 30,
                      fontWeight: 800,
                      color: NAVY,
                    }}
                  >
                    ¥{item.price}
                  </div>
                </div>
              </>
            )}
          </div>
        ))}
        {isTwo && !isVerdict ? (
          <div
            style={{
              position: 'absolute',
              left: '50%',
              top: '36%',
              width: 96,
              height: 96,
              marginLeft: -48,
              marginTop: -48,
              borderRadius: '50%',
              backgroundColor: RED,
              border: `7px solid ${WHITE}`,
              color: WHITE,
              fontSize: 38,
              fontWeight: 800,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 12px 26px rgba(232,49,60,0.4)',
              zIndex: 2,
            }}
          >
            VS
          </div>
        ) : null}
      </div>
    </div>
  );
};

/**
 * Lower talk stage (y=1134..1540, x=36..892 — strictly clear of IG right buttons & bottom caption).
 */
const CompareLowerTalk: React.FC<{
  turn: CompareTalkTurn;
  turnIndex: number;
  localFrame: number;
  narrationFrames: number;
  isStill?: boolean;
}> = ({turn, turnIndex, localFrame, narrationFrames, isStill = false}) => {
  const {fps} = useVideoConfig();
  const pose = pickPose(turn, turnIndex);
  const isCaution = turn.tone === 'caution';
  const bubblePop = isStill
    ? 1
    : spring({
        frame: localFrame,
        fps,
        config: {damping: 14, stiffness: 240},
        durationInFrames: 12,
      });
  const shakeX =
    isStill || !isCaution || localFrame > 16
      ? 0
      : Math.sin(localFrame * 2.2) * (1 - localFrame / 16) * 12;
  const talkBounce = isStill ? 0 : Math.abs(Math.sin(localFrame * 0.42)) * -8;
  const text = turn.text.trim();
  const revealRatio = isStill
    ? 1
    : interpolate(localFrame, [2, Math.max(8, narrationFrames - 4)], [0.08, 1], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      });
  const visibleChars = Math.max(1, Math.ceil(text.length * revealRatio));

  return (
    <div
      style={{
        position: 'absolute',
        left: 36,
        top: 1140,
        width: 856,
        height: 400,
        display: 'flex',
        alignItems: 'center',
        gap: 20,
        fontFamily: FONT_FAMILY,
      }}
    >
      {/* Pochi card */}
      <div
        style={{
          width: 240,
          height: 300,
          borderRadius: 28,
          backgroundColor: POCHI_CARD_BG,
          border: `7px solid ${NAVY}`,
          boxShadow: '0 16px 36px rgba(23,43,74,0.32)',
          overflow: 'hidden',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
          transform: `translateY(${talkBounce}px)`,
        }}
      >
        <Img
          src={staticFile(POSE_SRC[pose])}
          style={{width: '94%', height: '94%', objectFit: 'contain'}}
        />
      </div>

      {/* Speech bubble */}
      <div
        style={{
          flex: 1,
          minWidth: 0,
          transform: `translateX(${shakeX}px) scale(${interpolate(bubblePop, [0, 1], [0.94, 1])})`,
          opacity: bubblePop,
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: -12,
            paddingLeft: 16,
            paddingRight: 16,
            position: 'relative',
            zIndex: 2,
          }}
        >
          <div
            style={{
              backgroundColor: isCaution ? CAUTION_ORANGE : NAVY,
              color: isCaution ? WHITE : YELLOW,
              fontSize: 24,
              fontWeight: 800,
              padding: '4px 20px',
              borderRadius: 999,
              border: `3px solid ${WHITE}`,
            }}
          >
            {isCaution ? '⚠ 注意点' : '🐶 ポち'}
          </div>
          {!isStill ? (
            <AudioWaveBars active color={NAVY} height={26} />
          ) : null}
        </div>
        <div
          style={{
            backgroundColor: POCHI_BUBBLE_BG,
            border: `7px solid ${isCaution ? CAUTION_ORANGE : NAVY}`,
            borderRadius: 28,
            padding: '28px 26px 24px',
            minHeight: 210,
            boxShadow: '0 14px 32px rgba(23,43,74,0.22)',
            display: 'flex',
            alignItems: 'center',
          }}
        >
          <div
            style={{
              position: 'relative',
              width: '100%',
              fontSize: pickBubbleFontSize(text),
              fontWeight: 800,
              lineHeight: 1.32,
              color: NAVY,
              wordBreak: 'keep-all',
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
        </div>
      </div>
    </div>
  );
};

/**
 * Multi-item comparison reel (2 or 3 products, zero Amazon images, Pochi-only).
 */
export const CompareTalkReel: React.FC<CompareTalkReelProps> = (props) => {
  useLoadFonts();
  const timing: DailyTalkTiming =
    props._timing ?? dailyTalkTiming(props.dialogue, Boolean(props.ctaAudio));
  const frame = useCurrentFrame();
  const showCoverIntro = props.coverIntro !== false;

  const turnRanges: Array<{
    turn: CompareTalkTurn;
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
  const inClosingTail = timing.closingFrames > 0 && frame >= closingFrom;
  const activeTurn =
    turnRanges.find((r) => frame >= r.from && frame < r.from + r.frames) ??
    turnRanges[turnRanges.length - 1];

  const steps = ['比較', ...props.items.slice(0, 3).map((it, i) => it.badge || `商品${i + 1}`), '結論'];
  let activeStep = 0;
  if (inClosingTail || activeTurn?.turn.focus === 'verdict' || activeTurn?.turn.tone === 'score') {
    activeStep = steps.length - 1;
  } else if (activeTurn?.turn.focus && activeTurn.turn.focus !== 'all') {
    const idx = props.items.slice(0, 3).findIndex((it) => it.id === activeTurn.turn.focus);
    if (idx >= 0) activeStep = idx + 1;
  }

  const scoreRange = turnRanges.find((r) => r.turn.tone === 'score' || r.turn.focus === 'verdict');
  const shakeTriggers = [
    2,
    ...(scoreRange ? [scoreRange.from + 4] : []),
    ...(timing.closingFrames > 0 ? [closingFrom + 4] : []),
  ];

  return (
    <AnimatedStripeBackground>
      <CameraShake triggers={shakeTriggers}>
        <KineticWatermark label="COMPARE" opacity={0.07} />

        {activeTurn ? (
          <>
            <CompareStageUpper
              props={props}
              turn={activeTurn.turn}
              localFrame={frame - activeTurn.from}
            />
            {activeTurn.turn.tone === 'score' || activeTurn.turn.focus === 'verdict' ? (
              <>
                <ConfettiBurst
                  cx={540}
                  cy={500}
                  startFrame={activeTurn.from}
                  count={34}
                  spread={420}
                />
                <SparkleCluster
                  startFrame={activeTurn.from + 4}
                  cx={760}
                  cy={420}
                  spread={150}
                />
              </>
            ) : null}
          </>
        ) : null}

        {inClosingTail ? (
          <div
            style={{
              position: 'absolute',
              left: 36,
              top: 1150,
              width: 856,
              fontFamily: FONT_FAMILY,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 18,
            }}
          >
            <div
              style={{
                width: '100%',
                backgroundColor: NAVY,
                color: WHITE,
                borderRadius: 28,
                border: `7px solid ${GOLD}`,
                padding: '26px 28px',
                textAlign: 'center',
                boxShadow: '0 20px 44px rgba(23,43,74,0.35)',
              }}
            >
              <div style={{fontSize: 36, fontWeight: 800, color: YELLOW, lineHeight: 1.32}}>
                {props.ctaText?.trim() || DEFAULT_COMPARE_CTA}
              </div>
              <div
                style={{
                  marginTop: 16,
                  display: 'inline-block',
                  backgroundColor: RED,
                  color: WHITE,
                  fontSize: 28,
                  fontWeight: 800,
                  padding: '8px 28px',
                  borderRadius: 999,
                }}
              >
                プロフィールのリンクからチェック 👆
              </div>
            </div>
            <TapRipple color={GOLD} />
          </div>
        ) : activeTurn ? (
          <CompareLowerTalk
            turn={activeTurn.turn}
            turnIndex={activeTurn.index}
            localFrame={frame - activeTurn.from}
            narrationFrames={activeTurn.narrationFrames}
          />
        ) : null}

        {activeTurn?.turn.popup && !inClosingTail && !(showCoverIntro && frame < 78) ? (
          <TurnPopup
            text={activeTurn.turn.popup}
            marker={activeTurn.turn.popupMarker}
            localFrame={frame - activeTurn.from}
            isCaution={activeTurn.turn.tone === 'caution'}
          />
        ) : null}
      </CameraShake>

      <ImpactFlash triggers={scoreRange ? [scoreRange.from] : []} />

      <Sequence from={2} durationInFrames={15}>
        <Audio src={SE_IMPACT} volume={SE_VOLUME} />
      </Sequence>
      {turnRanges.slice(1).map((r) => (
        <Sequence key={`se-cmp-${r.index}`} from={r.from} durationInFrames={12}>
          <Audio
            src={r.turn.tone === 'score' ? SE_IMPACT : SE_WHOOSH}
            volume={SE_VOLUME * 0.85}
          />
        </Sequence>
      ))}
      {scoreRange ? (
        <Sequence from={scoreRange.from + 8} durationInFrames={16}>
          <Audio src={SE_SPARKLE} volume={SE_VOLUME} />
        </Sequence>
      ) : null}

      {turnRanges.map((r) =>
        r.turn.audio ? (
          <Sequence key={`cmp-audio-${r.index}`} from={r.from + r.narrationOffset}>
            <Audio src={staticFile(r.turn.audio)} volume={NARRATION_VOLUME} />
          </Sequence>
        ) : null,
      )}
      {props.ctaAudio && timing.closingFrames > 0 ? (
        <Sequence from={closingFrom + 4}>
          <Audio src={staticFile(props.ctaAudio)} volume={NARRATION_VOLUME} />
        </Sequence>
      ) : null}

      {/* Decorative footer band in IG bottom caption zone */}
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
          買う前に比較・保存してチェックしてね
        </div>
      </div>

      <Bgm src={props.bgm} />
      <ShineSweep />
      <ProgressSteps steps={steps} active={activeStep} />

      {showCoverIntro && frame < 78 ? (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            zIndex: 50,
            opacity: interpolate(frame, [60, 78], [1, 0], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            }),
            transform: `scale(${interpolate(frame, [0, 60, 78], [1, 1.015, 1.08], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            })})`,
          }}
        >
          <CompareCoverView props={props} introFrame={frame} />
        </div>
      ) : null}
    </AnimatedStripeBackground>
  );
};

/** Matching 1080x1920 grid-safe cover thumbnail (<Still>). */
export const CompareTalkCover: React.FC<CompareTalkReelProps> = (props) => {
  useLoadFonts();
  return <CompareCoverView props={props} />;
};

/** QA Still: CompareTalkReel with Instagram SafeZone overlay. */
export const SafeZoneCompareTalk: React.FC<CompareTalkReelProps> = (props) => {
  useLoadFonts();
  const turn = props.dialogue[0] ?? {speaker: 'pochi', text: props.headline, focus: 'all'};
  const steps = ['比較', ...props.items.slice(0, 3).map((it, i) => it.badge || `商品${i + 1}`), '結論'];
  return (
    <AnimatedStripeBackground>
      <CompareStageUpper props={props} turn={turn} localFrame={20} isStill />
      <CompareLowerTalk
        turn={turn}
        turnIndex={0}
        localFrame={20}
        narrationFrames={60}
        isStill
      />
      <ProgressSteps steps={steps} active={0} />
      <SafeZoneOverlay />
    </AnimatedStripeBackground>
  );
};
