import React from 'react';
import {Img, staticFile} from 'remotion';
import {FONT_FAMILY, GOLD, NAVY} from '../theme';

/**
 * Circular Pochi face badge. public/pochi-badge.png is pre-cropped from the
 * search pose at x=15%, y=4.5%, side=60% of width (make_cover_b.py params).
 * Positioned by center coordinates, like PIL's face_badge(cx, cy, d).
 */
export const PochiBadge: React.FC<{
  cx: number;
  cy: number;
  d?: number;
  tag?: string | null;
  scale?: number;
  opacity?: number;
}> = ({cx, cy, d = 168, tag = 'ポち', scale = 1, opacity = 1}) => {
  const ring = 7;
  return (
    <div
      style={{
        position: 'absolute',
        left: cx - d / 2 - ring,
        top: cy - d / 2 - ring,
        width: d + ring * 2,
        height: d + ring * 2,
        transform: `scale(${scale})`,
        transformOrigin: '50% 45%',
        opacity,
      }}
    >
      <div
        style={{
          width: d,
          height: d,
          borderRadius: '50%',
          border: `${ring}px solid ${NAVY}`,
          overflow: 'hidden',
          boxSizing: 'content-box',
          backgroundColor: '#F0E7D6',
        }}
      >
        <Img
          src={staticFile('pochi-badge.png')}
          style={{width: d, height: d, objectFit: 'cover'}}
        />
      </div>
      {tag ? (
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: d + ring * 2 - 6,
            transform: 'translateX(-50%)',
            backgroundColor: NAVY,
            color: GOLD,
            fontFamily: FONT_FAMILY,
            fontWeight: 700,
            fontSize: 30,
            lineHeight: 1,
            padding: '8px 16px',
            borderRadius: 23,
            whiteSpace: 'nowrap',
          }}
        >
          {tag}
        </div>
      ) : null}
    </div>
  );
};
