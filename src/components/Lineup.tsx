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
import {FollowPill} from './Engagement';
import {DisclaimerNote, RadialSunburst, SparkleCluster} from './Motion';
import {PochiBadge} from './PochiBadge';

/**
 * Weekly hook frame: best-N lineup.
 * - Punchy title slam + staggered bouncy tile entrances + glowing Rank 1
 *   showcase (radial burst & sparkles) while keeping all text crisp from frame 0.
 */
export const Lineup: React.FC<{
  periodLabel: string;
  products: ProductProps[];
  frames?: number;
  isStill?: boolean;
  variant?: 'best' | 'worst';
}> = ({periodLabel, products, isStill = false, variant = 'best'}) => {
  const n = products.length;
  const tileW = 468;
  const tileH = 306;
  const gap = 24;
  const gridTop = 328;
  const rows = Math.ceil(n / 2);
  const rawFrame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const frame = isStill ? 60 : rawFrame;

  const titlePop = isStill
    ? 1
    : spring({
        frame,
        fps,
        config: {damping: 12, stiffness: 220, mass: 0.72},
        durationInFrames: 16,
      });

  const tileIn = (i: number) =>
    isStill
      ? 1
      : spring({
          frame: frame - i * 3,
          fps,
          config: {damping: 13, stiffness: 210, mass: 0.72},
          durationInFrames: 18,
        });

  const gridBottom = gridTop + rows * tileH + (rows - 1) * gap;
  const arrowBounce = isStill ? 0 : Math.abs(Math.sin(frame / 5)) * 10;

  return (
    <div style={{position: 'absolute', inset: 0, fontFamily: FONT_FAMILY}}>
      {!isStill ? (
        <RadialSunburst cx={540} cy={680} radius={640} color={WHITE} opacity={0.28} rays={18} speed={0.65} />
      ) : null}

      {/* Title band (1.2x -> 1.0 slam) */}
      <div
        style={{
          position: 'absolute',
          left: 60,
          top: 156,
          width: 960,
          height: 108,
          borderRadius: 36,
          backgroundColor: NAVY,
          border: `4px solid ${GOLD}`,
          boxShadow: '0 12px 28px rgba(23,43,74,0.3)',
          boxSizing: 'border-box',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          transform: `scale(${interpolate(titlePop, [0, 1], [1.2, 1])})`,
        }}
      >
        <div style={{color: WHITE, fontWeight: 800, fontSize: 54}}>
          今週の調査{variant === 'worst' ? 'ワースト' : 'ベスト'}{n}
        </div>
      </div>
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 276,
          width: 1080,
          textAlign: 'center',
          color: NAVY,
          fontWeight: 800,
          fontSize: 34,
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
        const isFirst = rank === 1;
        const illScale = isStill
          ? 1
          : interpolate(frame, [0, 90], [1, isFirst ? 1.09 : 1.04], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            });

        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left,
              top,
              width: tileW,
              height: tileH,
              borderRadius: 26,
              backgroundColor: WHITE,
              border: `5px solid ${isFirst ? RED : NAVY}`,
              boxShadow: isFirst
                ? '0 14px 30px rgba(232,49,60,0.34)'
                : '0 8px 18px rgba(23,43,74,0.18)',
              boxSizing: 'border-box',
              overflow: 'hidden',
              transform: `translateY(${interpolate(tileIn(i), [0, 1], [28, 0])}px) scale(${interpolate(tileIn(i), [0, 1], [0.9, 1])})`,
            }}
          >
            <div
              style={{
                height: 214,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '12px 18px 0',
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
                padding: '6px 18px 0',
                color: NAVY,
                fontWeight: 700,
                fontSize: 27,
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
                left: 12,
                top: 12,
                width: 60,
                height: 60,
                borderRadius: '50%',
                backgroundColor: isFirst ? RED : NAVY,
                color: isFirst ? WHITE : GOLD,
                fontWeight: 800,
                fontSize: 34,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transform: `scale(${interpolate(tileIn(i), [0, 1], [0.6, 1])})`,
              }}
            >
              {rank}
            </div>
            {/* Score pill */}
            <div
              style={{
                position: 'absolute',
                right: 12,
                top: 12,
                backgroundColor: RED,
                color: WHITE,
                fontWeight: 800,
                fontSize: 28,
                lineHeight: 1,
                padding: '9px 14px',
                borderRadius: 999,
                transform: `scale(${interpolate(tileIn(i), [0, 1], [1.28, 1])})`,
              }}
            >
              {p.score}点
            </div>
          </div>
        );
      })}

      {!isStill ? (
        <SparkleCluster cx={460} cy={360} spread={130} startFrame={10} color={GOLD} />
      ) : null}

      <DisclaimerNote top={gridBottom + 20} />

      <PochiBadge
        cx={132}
        cy={Math.min(1442, gridBottom + 132)}
        d={136}
        scale={isStill ? 1 : interpolate(tileIn(0), [0, 1], [0.8, 1])}
      />
      {/* Full-width caption bar (symmetrical centered text + arrow bounce) */}
      <div
        style={{
          position: 'absolute',
          left: 230,
          top: Math.min(1408, gridBottom + 96),
          width: 790,
          height: 76,
          borderRadius: 38,
          backgroundColor: NAVY,
          border: `3px solid ${GOLD}`,
          boxShadow: '0 8px 20px rgba(23,43,74,0.28)',
          color: WHITE,
          fontWeight: 800,
          fontSize: 34,
          padding: '0 40px',
          boxSizing: 'border-box',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 12,
          transform: `translateY(${isStill ? 0 : interpolate(tileIn(0), [0, 1], [18, 0])}px)`,
        }}
      >
        <span>
          このあと
          {Math.max(...products.map((p, i) => p.rank ?? i + 1))}
          位から紹介
        </span>
        <FollowPill />
        <span
          style={{
            color: GOLD,
            display: 'inline-block',
            transform: `translateX(${arrowBounce}px)`,
          }}
        >
          ▶
        </span>
      </div>
    </div>
  );
};
