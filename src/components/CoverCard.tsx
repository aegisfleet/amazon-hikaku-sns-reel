import React from 'react';
import {
  Img,
  interpolate,
  interpolateColors,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import {ProductProps} from '../types';
import {
  FONT_FAMILY,
  FRAME_BORDER,
  GOLD,
  NAVY,
  RED,
  SITE_NAME,
  WHITE,
} from '../theme';
import {PochiBadge} from './PochiBadge';
import {Starburst} from './Starburst';

/** Rough text width in em units (fullwidth=1, halfwidth~=0.55). */
const emWidth = (s: string): number =>
  [...s].reduce((acc, ch) => acc + (ch.charCodeAt(0) > 0xff ? 1 : 0.55), 0);

/** PIL single-line name: shrink 56 -> 36 until it fits 750px. */
const fitFontSize = (text: string, base: number, maxWidth: number): number => {
  const w = emWidth(text);
  if (w === 0) return base;
  return Math.max(34, Math.min(base, Math.floor(maxWidth / w)));
};

const CornerMark: React.FC<{
  x: number;
  y: number;
  sx: number;
  sy: number;
  color?: string;
}> = ({x, y, sx, sy, color = NAVY}) => (
  <>
    <div
      style={{
        position: 'absolute',
        left: sx > 0 ? x : x - 34,
        top: y - 3,
        width: 34,
        height: 6,
        backgroundColor: color,
      }}
    />
    <div
      style={{
        position: 'absolute',
        left: x - 3,
        top: sy > 0 ? y : y - 34,
        width: 6,
        height: 34,
        backgroundColor: color,
      }}
    />
  </>
);

/**
 * B-design cover card in its native 1080x1350 coordinate space.
 * Active motion throughout the segment:
 *  - 0..0.8s: Big score pop + count-up in center, then flies to top-right
 *  - 0..0.6s: Blur -> sharp focus + 1.42x punch zoom + AF corner snap
 *  - Mid-segment: Continuous Ken Burns + float, periodic shimmer on CHECK! & PRICE,
 *    gentle starburst wobble, and lively Pochi micro-bounces.
 */
export const CoverCard: React.FC<{
  product: ProductProps;
  zoom?: number;
  showSwipeLine?: boolean;
  isStill?: boolean;
}> = ({product, zoom = 0, showSwipeLine = false, isStill = false}) => {
  const rawFrame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const frame = isStill ? 60 : rawFrame;
  const clamp = {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  } as const;

  const slide = (delay: number) =>
    isStill
      ? 1
      : spring({
          frame: frame - delay,
          fps,
          config: {damping: 200},
          durationInFrames: 18,
        });
  const pop = (delay: number) =>
    isStill
      ? 1
      : spring({
          frame: frame - delay,
          fps,
          config: {damping: 12, stiffness: 200, mass: 0.7},
          durationInFrames: 22,
        });

  // 1. ぼかし→ピント + 一瞬ズームイン (1.42x -> 1.0x) + continuous Ken Burns & float
  const illBlur = isStill ? 0 : interpolate(frame, [0, 16], [14, 0], clamp);
  const illPunch = isStill
    ? 1
    : interpolate(frame, [0, 8, 18], [1.42, 0.97, 1], clamp);
  const illFloatX = isStill
    ? 0
    : Math.sin(zoom * Math.PI * 2) * 14 + interpolate(zoom, [0, 1], [-10, 12]);
  const illFloatY = isStill ? 0 : Math.cos(frame / 18) * 7;
  const illDynamicScale = isStill
    ? 1
    : interpolate(zoom, [0, 0.5, 1], [1.0, 1.12, 1.06]) * illPunch;

  // AF CornerMark snap-in + gold flash when focus locks
  const cornerSpread = isStill
    ? 0
    : interpolate(frame, [0, 14], [24, 0], clamp);
  const cornerColor = isStill
    ? NAVY
    : interpolateColors(frame, [10, 15, 22], [NAVY, GOLD, NAVY]);

  // 2. 数字ドン出し＋カウントアップ -> 右上定位置へ着地
  const starFly = isStill
    ? 1
    : spring({
        frame: frame - 11,
        fps,
        config: {damping: 14, stiffness: 180, mass: 0.75},
        durationInFrames: 16,
      });
  const starPopIn = isStill ? 1 : pop(0);
  const starLeft = interpolate(starFly, [0, 1], [540 - 118, 945 - 118]);
  const starTop = interpolate(starFly, [0, 1], [470 - 118, 268 - 118]);
  const starIdleWobble = isStill ? 0 : Math.sin(frame / 11) * 3.5;
  const starCyclePulse = isStill
    ? 1
    : 1 + Math.max(0, Math.sin(((frame % 75) / 18) * Math.PI)) * (frame % 75 < 18 ? 0.08 : 0);
  const starScale =
    interpolate(starPopIn, [0, 1], [0.5, 1]) *
    interpolate(starFly, [0, 1], [1.85, 1]) *
    starCyclePulse;
  const starRotate =
    interpolate(starFly, [0, 1], [-8, 0]) + starIdleWobble;
  const displayedScore = isStill
    ? product.score
    : Math.round(
        interpolate(frame, [0, 13], [0, product.score], clamp),
      );

  // Impact ring when starburst lands at top-right (around frame 22..36)
  const ringProgress = isStill
    ? 1
    : interpolate(frame, [20, 34], [0, 1], clamp);
  const ringOpacity = isStill
    ? 0
    : interpolate(frame, [20, 24, 34], [0, 0.8, 0], clamp);

  // 3. Periodic CHECK! pulse (every 75f / 2.5s)
  const checkCycle = frame % 75;
  const checkScale = isStill
    ? 1
    : interpolate(checkCycle, [24, 31, 40], [1, 1.12, 1], clamp);

  // 4. Periodic PRICE band shimmer + number pulse (every 90f / 3s)
  const priceCycle = frame % 90;
  const priceShimmerX = interpolate(priceCycle, [18, 44], [-320, 1100], clamp);
  const priceShimmerOpacity = interpolate(
    priceCycle,
    [18, 24, 38, 44],
    [0, 0.45, 0.45, 0],
    clamp,
  );
  const priceScale = isStill
    ? 1
    : interpolate(priceCycle, [22, 30, 42], [1, 1.07, 1], clamp);

  // 5. Pochi badge periodic bounce (every 60f / 2s)
  const pochiCycle = frame % 60;
  const pochiBounce = isStill
    ? 0
    : -Math.sin(interpolate(pochiCycle, [15, 30], [0, Math.PI], clamp)) * 10;

  const nameSize = product.name2
    ? Math.min(
        fitFontSize(product.name1, 50, 750),
        fitFontSize(product.name2, 50, 750),
      )
    : fitFontSize(product.name1, 56, 750);

  return (
    <div
      style={{
        position: 'relative',
        width: 1080,
        height: 1350,
        fontFamily: FONT_FAMILY,
      }}
    >
      {/* Top pill: site name + CHECK! */}
      <div
        style={{
          position: 'absolute',
          left: 60,
          top: 56,
          width: 960,
          height: 120,
          borderRadius: 60,
          backgroundColor: NAVY,
          boxShadow: '0 10px 24px rgba(23,43,74,0.25)',
          display: 'flex',
          alignItems: 'center',
          paddingLeft: 40,
          paddingRight: 24,
          boxSizing: 'border-box',
          transform: `translateY(${interpolate(slide(0), [0, 1], [-26, 0])}px)`,
          opacity: isStill ? 1 : interpolate(frame, [0, 8], [0.85, 1], clamp),
        }}
      >
        <div
          style={{
            color: WHITE,
            fontWeight: 700,
            fontSize: 44,
            whiteSpace: 'nowrap',
          }}
        >
          {SITE_NAME}
        </div>
        <div style={{flex: 1}} />
        <div
          style={{
            backgroundColor: GOLD,
            color: NAVY,
            fontWeight: 800,
            fontSize: 32,
            lineHeight: 1,
            padding: '18px 28px',
            borderRadius: 34,
            whiteSpace: 'nowrap',
            transform: `scale(${checkScale})`,
          }}
        >
          CHECK!
        </div>
      </div>

      {/* White panel */}
      <div
        style={{
          position: 'absolute',
          left: 60,
          top: 216,
          width: 960,
          height: 790,
          borderRadius: 36,
          backgroundColor: WHITE,
          border: `5px solid ${NAVY}`,
          boxShadow: '0 14px 32px rgba(23,43,74,0.22)',
          boxSizing: 'border-box',
        }}
      />
      {/* Illustration frame */}
      <div
        style={{
          position: 'absolute',
          left: 96,
          top: 252,
          width: 888,
          height: 508,
          borderRadius: 20,
          border: `3px solid ${FRAME_BORDER}`,
          boxSizing: 'border-box',
          overflow: 'hidden',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Img
          src={staticFile(product.illustration)}
          style={{
            maxWidth: 800,
            maxHeight: 470,
            objectFit: 'contain',
            filter: `blur(${illBlur}px)`,
            transform: `translate(${illFloatX}px, ${illFloatY}px) scale(${illDynamicScale})`,
          }}
        />
      </div>
      <CornerMark x={120 - cornerSpread} y={276 - cornerSpread} sx={1} sy={1} color={cornerColor} />
      <CornerMark x={960 + cornerSpread} y={276 - cornerSpread} sx={-1} sy={1} color={cornerColor} />
      <CornerMark x={120 - cornerSpread} y={736 + cornerSpread} sx={1} sy={-1} color={cornerColor} />
      <CornerMark x={960 + cornerSpread} y={736 + cornerSpread} sx={-1} sy={-1} color={cornerColor} />

      {/* Impact ring on starburst landing */}
      {ringOpacity > 0 ? (
        <div
          style={{
            position: 'absolute',
            left: 945 - 120,
            top: 268 - 120,
            width: 240,
            height: 240,
            borderRadius: '50%',
            border: `8px solid ${RED}`,
            boxSizing: 'border-box',
            opacity: ringOpacity,
            transform: `scale(${interpolate(ringProgress, [0, 1], [0.8, 1.55])})`,
            pointerEvents: 'none',
          }}
        />
      ) : null}

      {/* Score starburst: big center count-up -> flies to top-right */}
      <Starburst
        score={displayedScore}
        style={{
          left: starLeft,
          top: starTop,
          transform: `rotate(${starRotate}deg) scale(${starScale})`,
          transformOrigin: '50% 50%',
          zIndex: 5,
        }}
      />

      {/* Category chip */}
      <div
        style={{
          position: 'absolute',
          left: 230,
          top: 800,
          height: 56,
          borderRadius: 28,
          backgroundColor: GOLD,
          color: NAVY,
          fontWeight: 700,
          fontSize: 34,
          lineHeight: '56px',
          padding: '0 20px',
          whiteSpace: 'nowrap',
          transform: `translateX(${interpolate(slide(5), [0, 1], [-36, 0])}px)`,
          opacity: isStill ? 1 : interpolate(frame, [3, 10], [0, 1], clamp),
        }}
      >
        {product.category}
      </div>

      {/* Product name */}
      <div
        style={{
          position: 'absolute',
          left: 230,
          top: product.name2 ? 868 : 884,
          width: 760,
          color: NAVY,
          fontWeight: 800,
          fontSize: nameSize,
          lineHeight: 1.16,
          whiteSpace: 'nowrap',
        }}
      >
        {[product.name1, product.name2].filter(Boolean).map((line, i) => (
          <div
            key={i}
            style={{
              transform: `translateY(${interpolate(slide(7 + i * 4), [0, 1], [20, 0])}px)`,
              opacity: isStill
                ? 1
                : interpolate(frame, [5 + i * 4, 12 + i * 4], [0, 1], clamp),
            }}
          >
            {line}
          </div>
        ))}
      </div>

      {/* Pochi badge overlapping panel bottom-left */}
      <PochiBadge
        cx={148}
        cy={838 + pochiBounce}
        d={168}
        scale={interpolate(pop(9), [0, 1], [0.65, 1])}
        opacity={isStill ? 1 : interpolate(frame, [6, 14], [0, 1], clamp)}
      />

      {/* Price band */}
      <div
        style={{
          position: 'absolute',
          left: 60,
          top: 1050,
          width: 960,
          height: 160,
          borderRadius: 32,
          backgroundColor: NAVY,
          boxShadow: '0 12px 26px rgba(23,43,74,0.26)',
          boxSizing: 'border-box',
          overflow: 'hidden',
          transform: `translateY(${interpolate(slide(11), [0, 1], [44, 0])}px)`,
          opacity: isStill ? 1 : interpolate(frame, [8, 16], [0, 1], clamp),
        }}
      >
        {/* Periodic shimmer sweep inside price band */}
        {!isStill && priceShimmerOpacity > 0 ? (
          <div
            style={{
              position: 'absolute',
              top: -40,
              bottom: -40,
              left: 0,
              width: 140,
              opacity: priceShimmerOpacity,
              transform: `translateX(${priceShimmerX}px) rotate(18deg)`,
              background:
                'linear-gradient(90deg, rgba(255,255,255,0), rgba(255,211,77,0.5), rgba(255,255,255,0))',
              pointerEvents: 'none',
            }}
          />
        ) : null}
        <div
          style={{
            position: 'absolute',
            left: 44,
            top: 40,
            color: GOLD,
            fontWeight: 700,
            fontSize: 34,
            lineHeight: 1.25,
          }}
        >
          PRICE
        </div>
        <div
          style={{
            position: 'absolute',
            left: 44,
            top: 86,
            color: WHITE,
            fontWeight: 700,
            fontSize: 32,
            lineHeight: 1.25,
          }}
        >
          参考価格
        </div>
        <div
          style={{
            position: 'absolute',
            right: 44,
            top: '50%',
            transform: 'translateY(-52%)',
            display: 'flex',
            alignItems: 'baseline',
            gap: 10,
          }}
        >
          <span
            style={{
              color: GOLD,
              fontWeight: 800,
              fontSize: 92,
              lineHeight: 1,
              display: 'inline-block',
              transform: `scale(${priceScale})`,
              transformOrigin: 'right center',
            }}
          >
            {product.price}
          </span>
          <span
            style={{
              color: WHITE,
              fontWeight: 800,
              fontSize: 44,
              lineHeight: 1,
            }}
          >
            円
          </span>
        </div>
      </div>

      {showSwipeLine ? (
        <div
          style={{
            position: 'absolute',
            left: 0,
            top: 1252,
            width: 1080,
            textAlign: 'center',
            color: NAVY,
            fontWeight: 700,
            fontSize: 40,
          }}
        >
          スライドして調査結果を見る →
        </div>
      ) : null}
    </div>
  );
};

/** Hook: 0..1 zoom progress across a segment, eased linearly (slow zoom). */
export const useZoomProgress = (segmentFrames: number): number => {
  const frame = useCurrentFrame();
  return interpolate(frame, [0, Math.max(1, segmentFrames)], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
};
