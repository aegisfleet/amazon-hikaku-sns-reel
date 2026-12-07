import React from 'react';
import {Img, interpolate, staticFile, useCurrentFrame} from 'remotion';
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
  const illScale = interpolate(zoom, [0, 1], [1, 1.08]);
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
            transform: `scale(${illScale})`,
          }}
        />
      </div>
      <CornerMark x={120} y={276} sx={1} sy={1} />
      <CornerMark x={960} y={276} sx={-1} sy={1} />
      <CornerMark x={120} y={736} sx={1} sy={-1} />
      <CornerMark x={960} y={736} sx={-1} sy={-1} />

      {/* Score starburst overlapping panel top-right (center 945,268) */}
      <Starburst score={product.score} style={{left: 945 - 118, top: 268 - 118}} />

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
        <div>{product.name1}</div>
        {product.name2 ? <div>{product.name2}</div> : null}
      </div>

      {/* Pochi badge overlapping panel bottom-left */}
      <PochiBadge cx={148} cy={838} d={168} />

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
