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
import {ConfettiBurst, RadialSunburst, SparkleCluster} from './Motion';
import {PochiBadge} from './PochiBadge';
import {Starburst} from './Starburst';

/** Rough text width in em units (fullwidth=1, halfwidth~=0.55). */
const emWidth = (s: string): number =>
  [...s].reduce((acc, ch) => acc + (ch.charCodeAt(0) > 0xff ? 1 : 0.55), 0);

/** PIL single-line name: shrink 56 -> 30 until it fits 750px. */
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

/** Animated circular SVG score meter gauge around the Starburst. */
const ScoreMeterRing: React.FC<{
  cx: number;
  cy: number;
  score: number;
  progress: number;
}> = ({cx, cy, score, progress}) => {
  const r = 128;
  const size = (r + 14) * 2;
  const half = size / 2;
  const circ = 2 * Math.PI * r;
  const clampedScore = Math.max(0, Math.min(100, score));
  const fillRatio = (clampedScore / 100) * progress;
  const dashOffset = circ * (1 - fillRatio);

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      style={{
        position: 'absolute',
        left: cx - half,
        top: cy - half,
        pointerEvents: 'none',
        zIndex: 4,
      }}
    >
      <circle
        cx={half}
        cy={half}
        r={r}
        fill="none"
        stroke="rgba(23,43,74,0.16)"
        strokeWidth={11}
      />
      <circle
        cx={half}
        cy={half}
        r={r}
        fill="none"
        stroke={GOLD}
        strokeWidth={11}
        strokeLinecap="round"
        strokeDasharray={circ}
        strokeDashoffset={dashOffset}
        transform={`rotate(-90 ${half} ${half})`}
      />
    </svg>
  );
};

/**
 * B-design cover card in its native 1080x1350 coordinate space.
 * Pro motion-graphics showcase:
 *  - Frame 0: Full opacity, real score, product illustration, name, and price readable.
 *  - 3D product tilt + reactive drop-shadow + rotating showcase sunburst.
 *  - Animated SVG ScoreMeterRing + Starburst landing + ConfettiBurst + SparkleCluster.
 *  - Gold-bordered PRICE band with bouncy scale pop & dual shimmer sweep.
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
          config: {damping: 16, stiffness: 200},
          durationInFrames: 14,
        });
  const pop = (delay: number) =>
    isStill
      ? 1
      : spring({
          frame: frame - delay,
          fps,
          config: {damping: 11, stiffness: 210, mass: 0.72},
          durationInFrames: 18,
        });

  // 1. ぼかし→ピント + 一瞬ズームイン + continuous Ken Burns + subtle 3D Y-tilt
  const illBlur = isStill ? 0 : interpolate(frame, [0, 12], [8, 0], clamp);
  const illPunch = isStill
    ? 1
    : interpolate(frame, [0, 8, 15], [1.32, 0.97, 1], clamp);
  const illPanX = isStill ? 0 : interpolate(zoom, [0, 1], [-10, 12]);
  const illDynamicScale = isStill
    ? 1
    : interpolate(zoom, [0, 1], [1.0, 1.1]) * illPunch;
  const illRotateY = isStill ? 0 : Math.sin(frame / 18) * 4.5;

  // AF CornerMark snap-in + gold flash
  const cornerSpread = isStill
    ? 0
    : interpolate(frame, [0, 12], [20, 0], clamp);
  const cornerColor = isStill
    ? NAVY
    : interpolateColors(frame, [8, 12, 19], [NAVY, GOLD, NAVY]);

  // 2. Real score from frame 0: big impact landing + ScoreMeterRing sweep
  const starSettle = isStill
    ? 1
    : spring({
        frame,
        fps,
        config: {damping: 11, stiffness: 200, mass: 0.72},
        durationInFrames: 18,
      });
  const meterProgress = isStill
    ? 1
    : interpolate(frame, [2, 26], [0, 1], clamp);
  const starWobble = isStill ? 0 : Math.sin(frame / 10) * 3;
  const starScale = isStill
    ? 1
    : interpolate(starSettle, [0, 1], [1.55, 1]);
  const starRotate =
    interpolate(starSettle, [0, 1], [-9, 0]) + starWobble;

  // Impact ring when score lands (frames 8..22)
  const ringProgress = isStill
    ? 1
    : interpolate(frame, [8, 22], [0, 1], clamp);
  const ringOpacity = isStill
    ? 0
    : interpolate(frame, [8, 12, 22], [0, 0.8, 0], clamp);

  // 3. Price band: entrance number pop + dual shimmer sweep
  const priceCycle = frame % 78;
  const priceShimmerX = interpolate(priceCycle, [12, 36], [-280, 1100], clamp);
  const priceShimmerOpacity = isStill
    ? 0
    : interpolate(priceCycle, [12, 18, 30, 36], [0, 0.55, 0.55, 0], clamp);
  const priceScale = isStill
    ? 1
    : interpolate(pop(5), [0, 1], [1.22, 1]) *
      interpolate(priceCycle, [14, 22, 32], [1, 1.06, 1], clamp);

  // 4. Lively Pochi micro-bounce every ~2s
  const pochiCycle = frame % 60;
  const pochiBounce = isStill
    ? 0
    : -Math.sin(interpolate(pochiCycle, [18, 32], [0, Math.PI], clamp)) * 9;

  const nameSize = product.name2
    ? Math.min(
        fitFontSize(product.name1, 50, 750),
        fitFontSize(product.name2, 50, 750),
      )
    : fitFontSize(product.name1, 56, 750);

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
          transform: `translateY(${interpolate(slide(0), [0, 1], [-16, 0])}px)`,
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
            transform: `scale(${isStill ? 1 : interpolate(frame % 75, [20, 27, 36], [1, 1.1, 1], clamp)})`,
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
      {/* Illustration frame with rotating showcase sunburst + 3D product tilt */}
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
          backgroundColor: '#FFFDF7',
        }}
      >
        {!isStill ? (
          <RadialSunburst
            cx={444}
            cy={254}
            radius={520}
            color={GOLD}
            opacity={0.18}
            rays={16}
            speed={0.6}
          />
        ) : null}
        <Img
          src={staticFile(product.illustration)}
          style={{
            maxWidth: 800,
            maxHeight: 470,
            objectFit: 'contain',
            filter: `blur(${illBlur}px) drop-shadow(${(-illRotateY * 2.4).toFixed(1)}px 16px 20px rgba(23,43,74,0.22))`,
            transform: `perspective(1000px) rotateY(${illRotateY}deg) translateX(${illPanX}px) scale(${illDynamicScale})`,
            zIndex: 2,
          }}
        />
      </div>
      <CornerMark x={120 - cornerSpread} y={276 - cornerSpread} sx={1} sy={1} color={cornerColor} />
      <CornerMark x={960 + cornerSpread} y={276 - cornerSpread} sx={-1} sy={1} color={cornerColor} />
      <CornerMark x={120 - cornerSpread} y={736 + cornerSpread} sx={1} sy={-1} color={cornerColor} />
      <CornerMark x={960 + cornerSpread} y={736 + cornerSpread} sx={-1} sy={-1} color={cornerColor} />

      {/* ScoreMeterRing + impact ring + confetti + sparkles */}
      <ScoreMeterRing cx={940} cy={298} score={product.score} progress={meterProgress} />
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
            transform: `scale(${interpolate(ringProgress, [0, 1], [0.85, 1.55])})`,
            pointerEvents: 'none',
          }}
        />
      ) : null}
      {!isStill ? (
        <>
          <ConfettiBurst cx={940} cy={298} startFrame={6} count={20} spread={220} zIndex={3} />
          <SparkleCluster cx={940} cy={298} spread={150} startFrame={6} color={GOLD} />
        </>
      ) : null}

      {/* Score starburst */}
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
          transform: `translateX(${interpolate(slide(2), [0, 1], [-22, 0])}px)`,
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
              transform: `translateY(${interpolate(slide(3 + i * 3), [0, 1], [14, 0])}px)`,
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
        scale={interpolate(pop(4), [0, 1], [0.8, 1])}
      />

      {/* Price band with gold accent border & shimmer */}
      <div
        style={{
          position: 'absolute',
          left: 60,
          top: 1050,
          width: 960,
          height: 160,
          borderRadius: 32,
          backgroundColor: NAVY,
          border: `4px solid ${GOLD}`,
          boxShadow: '0 14px 28px rgba(23,43,74,0.28)',
          boxSizing: 'border-box',
          overflow: 'hidden',
          transform: `translateY(${interpolate(slide(4), [0, 1], [20, 0])}px)`,
        }}
      >
        {priceShimmerOpacity > 0 ? (
          <div
            style={{
              position: 'absolute',
              top: -40,
              bottom: -40,
              left: 0,
              width: 150,
              opacity: priceShimmerOpacity,
              transform: `translateX(${priceShimmerX}px) rotate(18deg)`,
              background:
                'linear-gradient(90deg, rgba(255,255,255,0), rgba(255,211,77,0.55), rgba(255,255,255,0))',
              pointerEvents: 'none',
            }}
          />
        ) : null}
        <div
          style={{
            position: 'absolute',
            left: 44,
            top: 38,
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
            top: 84,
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

      {!isStill ? (
        <SparkleCluster cx={860} cy={1130} spread={130} startFrame={16} color={GOLD} />
      ) : null}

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
