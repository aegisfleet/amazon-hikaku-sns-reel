import React from 'react';
import {
  Img,
  interpolate,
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

const CornerMark: React.FC<{x: number; y: number; sx: number; sy: number}> = ({
  x,
  y,
  sx,
  sy,
}) => (
  <>
    <div
      style={{
        position: 'absolute',
        left: sx > 0 ? x : x - 34,
        top: y - 3,
        width: 34,
        height: 6,
        backgroundColor: NAVY,
      }}
    />
    <div
      style={{
        position: 'absolute',
        left: x - 3,
        top: sy > 0 ? y : y - 34,
        width: 6,
        height: 34,
        backgroundColor: NAVY,
      }}
    />
  </>
);

/**
 * B-design cover card in its native 1080x1350 coordinate space,
 * coordinates ported from make_cover_b.py. Parent positions/scales it.
 * `zoom` (0..1) slowly scales the illustration inside its frame.
 */
export const CoverCard: React.FC<{
  product: ProductProps;
  zoom?: number;
  showSwipeLine?: boolean;
}> = ({product, zoom = 0, showSwipeLine = false}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const clamp = {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  } as const;
  const slide = (delay: number) =>
    spring({
      frame: frame - delay,
      fps,
      config: {damping: 200},
      durationInFrames: 20,
    });
  const pop = (delay: number) =>
    spring({
      frame: frame - delay,
      fps,
      config: {damping: 13, stiffness: 190, mass: 0.7},
      durationInFrames: 24,
    });
  // ぼかし→ピント + 一瞬ズームイン, then the slow zoom takes over.
  const illBlur = interpolate(frame, [0, 18], [10, 0], clamp);
  const illPunch = interpolate(frame, [0, 9, 20], [1.13, 1.03, 1], clamp);
  const illPan = interpolate(zoom, [0, 1], [-10, 10]);
  const illScale = interpolate(zoom, [0, 1], [1, 1.08]) * illPunch;
  // 数字ドン出し: score starburst lands big and settles.
  const starScale = interpolate(pop(4), [0, 1], [1.35, 1]);
  const starRotate = interpolate(pop(4), [0, 1], [-7, 0]);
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
          display: 'flex',
          alignItems: 'center',
          paddingLeft: 40,
          paddingRight: 24,
          boxSizing: 'border-box',
          transform: `translateY(${interpolate(slide(0), [0, 1], [-26, 0])}px)`,
          opacity: interpolate(frame, [0, 8], [0.85, 1], clamp),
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
            fontWeight: 700,
            fontSize: 32,
            lineHeight: 1,
            padding: '18px 28px',
            borderRadius: 34,
            whiteSpace: 'nowrap',
            transform: `scale(${interpolate(frame, [34, 42, 54], [1, 1.08, 1], clamp)})`,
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
            transform: `translateX(${illPan}px) scale(${illScale})`,
          }}
        />
      </div>
      <CornerMark x={120} y={276} sx={1} sy={1} />
      <CornerMark x={960} y={276} sx={-1} sy={1} />
      <CornerMark x={120} y={736} sx={1} sy={-1} />
      <CornerMark x={960} y={736} sx={-1} sy={-1} />

      {/* Score starburst overlapping panel top-right (center 945,268) */}
      <Starburst
        score={product.score}
        style={{
          left: 945 - 118,
          top: 268 - 118,
          transform: `rotate(${starRotate}deg) scale(${starScale})`,
          transformOrigin: '50% 50%',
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
          transform: `translateX(${interpolate(slide(7), [0, 1], [-36, 0])}px)`,
          opacity: interpolate(frame, [4, 12], [0, 1], clamp),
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
              transform: `translateY(${interpolate(slide(9 + i * 5), [0, 1], [20, 0])}px)`,
              opacity: interpolate(frame, [6 + i * 5, 14 + i * 5], [0, 1], clamp),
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
        scale={interpolate(pop(12), [0, 1], [0.65, 1])}
        opacity={interpolate(frame, [8, 16], [0, 1], clamp)}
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
          boxSizing: 'border-box',
          transform: `translateY(${interpolate(slide(14), [0, 1], [44, 0])}px)`,
          opacity: interpolate(frame, [10, 18], [0, 1], clamp),
        }}
      >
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
              transform: `scale(${interpolate(frame, [24, 32, 44], [1, 1.07, 1], clamp)})`,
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
