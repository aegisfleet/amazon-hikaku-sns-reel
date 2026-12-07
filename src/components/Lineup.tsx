import React from 'react';
import {Img, staticFile} from 'remotion';
import {ProductProps} from '../types';
import {FONT_FAMILY, GOLD, NAVY, RED, WHITE} from '../theme';
import {PochiBadge} from './PochiBadge';

/**
 * Weekly hook frame: best-N lineup (yellow stripes come from the parent).
 * Navy title band + illustration tiles with rank + score + period + badge,
 * readable within the first second. Doubles as the reel cover image.
 */
export const Lineup: React.FC<{
  periodLabel: string;
  products: ProductProps[];
}> = ({periodLabel, products}) => {
  const n = products.length;
  const tileW = 452;
  const tileH = 408;
  const gap = 28;
  const gridTop = 330;
  const rows = Math.ceil(n / 2);

  return (
    <div style={{position: 'absolute', inset: 0, fontFamily: FONT_FAMILY}}>
      {/* Title band */}
      <div
        style={{
          position: 'absolute',
          left: 60,
          top: 64,
          width: 960,
          height: 150,
          borderRadius: 40,
          backgroundColor: NAVY,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <div style={{color: WHITE, fontWeight: 800, fontSize: 62}}>
          今週の調査ベスト{n}
        </div>
      </div>
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 238,
          width: 1080,
          textAlign: 'center',
          color: NAVY,
          fontWeight: 700,
          fontSize: 40,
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
              border: `4px solid ${NAVY}`,
              boxSizing: 'border-box',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                height: 292,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '18px 22px 0',
                boxSizing: 'border-box',
              }}
            >
              <Img
                src={staticFile(p.illustration)}
                style={{maxWidth: '100%', maxHeight: '100%', objectFit: 'contain'}}
              />
            </div>
            <div
              style={{
                padding: '6px 22px 0',
                color: NAVY,
                fontWeight: 700,
                fontSize: 29,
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
                left: 16,
                top: 16,
                width: 72,
                height: 72,
                borderRadius: '50%',
                backgroundColor: NAVY,
                color: GOLD,
                fontWeight: 800,
                fontSize: 40,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {rank}
            </div>
            {/* Score pill */}
            <div
              style={{
                position: 'absolute',
                right: 16,
                top: 16,
                backgroundColor: RED,
                color: WHITE,
                fontWeight: 800,
                fontSize: 34,
                lineHeight: 1,
                padding: '12px 18px',
                borderRadius: 999,
              }}
            >
              {p.score}点
            </div>
          </div>
        );
      })}

      <PochiBadge cx={150} cy={gridTop + rows * (tileH + gap) + 60} d={180} />
    </div>
  );
};
