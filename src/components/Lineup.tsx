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
import {FONT_FAMILY, GOLD, NAVY, RED, WHITE} from '../theme';
import {PochiBadge} from './PochiBadge';

/**
 * Weekly hook frame: best-N lineup.
 * - Tiles pop in rapidly, then a spotlight cycles across them so the hook
 *   never sits static while the hook narration plays.
 * - Layout fits comfortably within Reels safe zones (top >= 100, bottom <= 1670).
 */
export const Lineup: React.FC<{
  periodLabel: string;
  products: ProductProps[];
  frames?: number;
  isStill?: boolean;
}> = ({periodLabel, products, frames = 90, isStill = false}) => {
  const n = products.length;
  const tileW = 452;
  const tileH = 374;
  const gap = 24;
  const gridTop = 338;
  const rows = Math.ceil(n / 2);
  const rawFrame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const frame = isStill ? 60 : rawFrame;
  const clamp = {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  } as const;

  const tileIn = (i: number) =>
    isStill
      ? 1
      : spring({
          frame: frame - i * 4,
          fps,
          config: {damping: 13, stiffness: 200, mass: 0.75},
          durationInFrames: 20,
        });

  // Spotlight cycles through tiles after they land (from frame 24 to segment end)
  const spotlightStart = 24;
  const spotlightSpan = Math.max(1, frames - spotlightStart);
  const activeTile =
    !isStill && frame >= spotlightStart
      ? Math.min(
          n - 1,
          Math.floor(((frame - spotlightStart) / spotlightSpan) * n),
        )
      : -1;

  const arrowShift = isStill ? 0 : Math.abs(Math.sin(frame / 6)) * 10;

  return (
    <div style={{position: 'absolute', inset: 0, fontFamily: FONT_FAMILY}}>
      {/* Title band */}
      <div
        style={{
          position: 'absolute',
          left: 60,
          top: 96,
          width: 960,
          height: 142,
          borderRadius: 40,
          backgroundColor: NAVY,
          boxShadow: '0 10px 24px rgba(23,43,74,0.28)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          transform: `translateY(${interpolate(
            isStill ? 1 : spring({frame, fps, config: {damping: 16}, durationInFrames: 16}),
            [0, 1],
            [-36, 0],
          )}px)`,
        }}
      >
        <div style={{color: WHITE, fontWeight: 800, fontSize: 60}}>
          今週の調査ベスト{n}
        </div>
      </div>
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 260,
          width: 1080,
          textAlign: 'center',
          color: NAVY,
          fontWeight: 800,
          fontSize: 40,
          opacity: isStill ? 1 : interpolate(frame, [4, 14], [0, 1], clamp),
        }}
      >
        {periodLabel}
      </div>

      {products.map((p, i) => {
        const row = Math.floor(i / 2);
        const col = i % 2;
        const inRow = row === rows - 1 ? n - row * 2 : 2;
        const rowWidth = inRow * tileW + (inRow - 1) * gap;
        const left = (1080 - rowWidth) / 2 + col * (tileW + gap);
        const top = gridTop + row * (tileH + gap);
        const rank = p.rank ?? i + 1;
        const isSpot = i === activeTile;
        const spotScale = isSpot ? 1.04 : 1;
        const illScale = isStill
          ? 1
          : isSpot
            ? 1.08
            : 1 + Math.sin((frame + i * 10) / 14) * 0.025;

        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left,
              top,
              width: tileW,
              height: tileH,
              borderRadius: 28,
              backgroundColor: WHITE,
              border: `5px solid ${isSpot ? RED : NAVY}`,
              boxShadow: isSpot
                ? '0 14px 30px rgba(232,49,60,0.34)'
                : '0 8px 18px rgba(23,43,74,0.18)',
              boxSizing: 'border-box',
              overflow: 'hidden',
              transform: `translateY(${interpolate(tileIn(i), [0, 1], [44, 0])}px) scale(${interpolate(tileIn(i), [0, 1], [0.9, 1]) * spotScale})`,
              opacity: isStill
                ? 1
                : interpolate(frame, [i * 4, i * 4 + 8], [0.4, 1], clamp),
              zIndex: isSpot ? 4 : 1,
            }}
          >
            <div
              style={{
                height: 264,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '16px 20px 0',
                boxSizing: 'border-box',
                overflow: 'hidden',
              }}
            >
              <Img
                src={staticFile(p.illustration)}
                style={{
                  maxWidth: '100%',
                  maxHeight: '100%',
                  objectFit: 'contain',
                  transform: `scale(${illScale})`,
                }}
              />
            </div>
            <div
              style={{
                padding: '6px 20px 0',
                color: NAVY,
                fontWeight: 700,
                fontSize: 28,
                lineHeight: 1.25,
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {p.name1}
              {p.name2 ? ` ${p.name2}` : ''}
            </div>
            {/* Rank badge */}
            <div
              style={{
                position: 'absolute',
                left: 14,
                top: 14,
                width: 68,
                height: 68,
                borderRadius: '50%',
                backgroundColor: NAVY,
                color: GOLD,
                fontWeight: 800,
                fontSize: 38,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transform: `scale(${interpolate(tileIn(i), [0, 1], [0.4, 1])})`,
              }}
            >
              {rank}
            </div>
            {/* Score pill */}
            <div
              style={{
                position: 'absolute',
                right: 14,
                top: 14,
                backgroundColor: RED,
                color: WHITE,
                fontWeight: 800,
                fontSize: 32,
                lineHeight: 1,
                padding: '11px 16px',
                borderRadius: 999,
                transform: `scale(${interpolate(tileIn(i), [0, 1], [1.35, 1])}) rotate(${interpolate(tileIn(i), [0, 1], [8, 0])}deg)`,
              }}
            >
              {p.score}点
            </div>
          </div>
        );
      })}

      <PochiBadge
        cx={146}
        cy={Math.min(1585, gridTop + rows * (tileH + gap) + 52)}
        d={160}
        scale={isStill ? 1 : interpolate(frame, [14, 24], [0.65, 1], clamp)}
        opacity={isStill ? 1 : interpolate(frame, [12, 20], [0, 1], clamp)}
      />
      {/* Muted-viewing caption inside safe zone */}
      <div
        style={{
          position: 'absolute',
          left: 256,
          top: Math.min(1554, gridTop + rows * (tileH + gap) + 22),
          width: 764,
          height: 78,
          borderRadius: 39,
          backgroundColor: NAVY,
          boxShadow: '0 8px 20px rgba(23,43,74,0.28)',
          color: WHITE,
          fontWeight: 800,
          fontSize: 35,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 14,
          transform: `translateY(${isStill ? 0 : interpolate(frame, [18, 30], [32, 0], clamp)}px)`,
          opacity: isStill ? 1 : interpolate(frame, [18, 28], [0, 1], clamp),
        }}
      >
        <span>このあと順位順に理由を紹介</span>
        <span
          style={{
            color: GOLD,
            display: 'inline-block',
            transform: `translateX(${arrowShift}px)`,
          }}
        >
          ▶
        </span>
      </div>
    </div>
  );
};
