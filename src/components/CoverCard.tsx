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

/** PIL single-line name: shrink 56 -> 32 until it fits 750px. */
const fitFontSize = (text: string, base: number, maxWidth: number): number => {
  const w = emWidth(text);
  if (w === 0) return base;
  return Math.max(30, Math.min(base, Math.floor(maxWidth / w)));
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
 * Follows a strict motion budget (one focal movement at a time):
 *  - Frame 0: Full opacity (no washed-out 0.85 tint), real score positioned
 *    cleanly below the CHECK! pill, readable illustration, name, and price.
 *  - 0..0.5s: Real score lands oversized (1.28x -> 1x, bottom-right origin so
 *    it never overlaps CHECK!) with a single impact ring; illustration snaps
 *    from subtle blur(3px) + 1.16x zoom into focus.
 *  - Mid-segment: Gentle continuous Ken Burns zoom on the illustration.
 *  - Late segment (zoom 0.64..0.84): Single gold shimmer sweep on PRICE band.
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
          durationInFrames: 14,
        });
  const pop = (delay: number) =>
    isStill
      ? 1
      : spring({
          frame: frame - delay,
          fps,
          config: {damping: 13, stiffness: 200, mass: 0.7},
          durationInFrames: 18,
        });

  // 1. Subtle focus lock (3px -> 0px) + crisp punch zoom -> steady Ken Burns
  const illBlur = isStill ? 0 : interpolate(frame, [0, 10], [3, 0], clamp);
  const illPunch = isStill
    ? 1
    : interpolate(frame, [0, 7, 14], [1.16, 0.99, 1], clamp);
  const illPanX = isStill ? 0 : interpolate(zoom, [0, 1], [-8, 10]);
  const illDynamicScale = isStill
    ? 1
    : interpolate(zoom, [0, 1], [1.0, 1.09]) * illPunch;

  // AF CornerMark snap-in + brief gold lock flash
  const cornerSpread = isStill
    ? 0
    : interpolate(frame, [0, 10], [14, 0], clamp);
  const cornerColor = isStill
    ? NAVY
    : interpolateColors(frame, [7, 11, 17], [NAVY, GOLD, NAVY]);

  // 2. Real score from frame 0: lands oversized with bottom-right origin
  //    so it never obscures the CHECK! pill above.
  const starSettle = isStill
    ? 1
    : spring({
        frame,
        fps,
        config: {damping: 12, stiffness: 190, mass: 0.75},
        durationInFrames: 18,
      });
  const starScale = interpolate(starSettle, [0, 1], [1.28, 1]);
  const starRotate = interpolate(starSettle, [0, 1], [-7, 0]);

  // Single impact ring when score locks in (frames 8..20)
  const ringProgress = isStill
    ? 1
    : interpolate(frame, [8, 20], [0, 1], clamp);
  const ringOpacity = isStill
    ? 0
    : interpolate(frame, [8, 11, 20], [0, 0.7, 0], clamp);

  // 3. Single late-segment shimmer on PRICE band (motion budget: fires once)
  const priceShimmerX = interpolate(zoom, [0.64, 0.84], [-260, 1080], clamp);
  const priceShimmerOpacity = isStill
    ? 0
    : interpolate(zoom, [0.64, 0.68, 0.8, 0.84], [0, 0.45, 0.45, 0], clamp);
  const priceScale = isStill
    ? 1
    : interpolate(zoom, [0.66, 0.72, 0.8], [1, 1.05, 1], clamp);

  const nameSize = product.name2
    ? Math.min(
        fitFontSize(product.name1, 50, 750),
        fitFontSize(product.name2, 50, 750),
      )
    : fitFontSize(product.name1, 56, 750);

  // Auto-shrink 7-digit+ prices so they never collide with "PRICE / 参考価格"
  const priceFontSize =
    product.price.length >= 9 ? 68 : product.price.length >= 7 ? 80 : 92;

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
          boxShadow: '0 10px 24px rgba(23,43,74,0.22)',
          display: 'flex',
          alignItems: 'center',
          paddingLeft: 40,
          paddingRight: 24,
          boxSizing: 'border-box',
          transform: `translateY(${interpolate(slide(0), [0, 1], [-12, 0])}px)`,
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
          boxShadow: '0 14px 32px rgba(23,43,74,0.2)',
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
            transform: `translateX(${illPanX}px) scale(${illDynamicScale})`,
          }}
        />
      </div>
      <CornerMark x={120 - cornerSpread} y={276 - cornerSpread} sx={1} sy={1} color={cornerColor} />
      <CornerMark x={960 + cornerSpread} y={276 - cornerSpread} sx={-1} sy={1} color={cornerColor} />
      <CornerMark x={120 - cornerSpread} y={736 + cornerSpread} sx={1} sy={-1} color={cornerColor} />
      <CornerMark x={960 + cornerSpread} y={736 + cornerSpread} sx={-1} sy={-1} color={cornerColor} />

      {/* Impact ring on starburst settle */}
      {ringOpacity > 0 ? (
        <div
          style={{
            position: 'absolute',
            left: 940 - 120,
            top: 298 - 120,
            width: 240,
            height: 240,
            borderRadius: '50%',
            border: `8px solid ${RED}`,
            boxSizing: 'border-box',
            opacity: ringOpacity,
            transform: `scale(${interpolate(ringProgress, [0, 1], [0.85, 1.45])})`,
            pointerEvents: 'none',
          }}
        />
      ) : null}

      {/* Score starburst: shifted down slightly + top-right origin so CHECK! stays visible */}
      <Starburst
        score={product.score}
        style={{
          left: 940 - 118,
          top: 298 - 118,
          transform: `rotate(${starRotate}deg) scale(${starScale})`,
          transformOrigin: '60% 25%',
          zIndex: 5,
        }}
      />

      {/* Category chip (full opacity from frame 0) */}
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
          transform: `translateX(${interpolate(slide(2), [0, 1], [-18, 0])}px)`,
        }}
      >
        {product.category}
      </div>

      {/* Product name (full opacity from frame 0) */}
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
          overflow: 'hidden',
          textOverflow: 'ellipsis',
        }}
      >
        {[product.name1, product.name2].filter(Boolean).map((line, i) => (
          <div
            key={i}
            style={{
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              transform: `translateY(${interpolate(slide(3 + i * 3), [0, 1], [12, 0])}px)`,
            }}
          >
            {line}
          </div>
        ))}
      </div>

      {/* Pochi badge overlapping panel bottom-left */}
      <PochiBadge
        cx={148}
        cy={838}
        d={168}
        scale={interpolate(pop(4), [0, 1], [0.85, 1])}
      />

      {/* Price band (full opacity from frame 0 so navy never looks washed out) */}
      <div
        style={{
          position: 'absolute',
          left: 60,
          top: 1050,
          width: 960,
          height: 160,
          borderRadius: 32,
          backgroundColor: NAVY,
          boxShadow: '0 12px 26px rgba(23,43,74,0.24)',
          boxSizing: 'border-box',
          overflow: 'hidden',
          transform: `translateY(${interpolate(slide(4), [0, 1], [18, 0])}px)`,
        }}
      >
        {priceShimmerOpacity > 0 ? (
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
              fontSize: priceFontSize,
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
