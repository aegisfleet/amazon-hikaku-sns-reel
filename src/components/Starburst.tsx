import React from 'react';
import {FONT_FAMILY, RED, WHITE} from '../theme';

/** Red 12-point starburst score badge, geometry from make_cover_b.py. */
export const Starburst: React.FC<{
  score: number;
  /** Outer radius in px (PIL: 118, inner 92). */
  rOut?: number;
  style?: React.CSSProperties;
}> = ({score, rOut = 118, style}) => {
  const rIn = (rOut * 92) / 118;
  const points = 12;
  const pts: string[] = [];
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? rOut : rIn;
    const a = (Math.PI * i) / points - Math.PI / 2;
    pts.push(`${rOut + r * Math.cos(a)},${rOut + r * Math.sin(a)}`);
  }
  const digits = String(score).length;
  const scoreSize = ((digits >= 3 ? 62 : 74) * rOut) / 118;
  const tenSize = (34 * rOut) / 118;
  return (
    <div
      style={{
        position: 'absolute',
        width: rOut * 2,
        height: rOut * 2,
        filter: 'drop-shadow(0 8px 16px rgba(23,43,74,0.28))',
        ...style,
      }}
    >
      <svg width={rOut * 2} height={rOut * 2}>
        <polygon points={pts.join(' ')} fill={RED} />
      </svg>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          fontFamily: FONT_FAMILY,
          fontWeight: 800,
          color: WHITE,
          lineHeight: 1,
        }}
      >
        <div style={{fontSize: scoreSize, marginTop: -tenSize * 0.35}}>
          {score}
        </div>
        <div style={{fontSize: tenSize, marginTop: 2}}>点</div>
      </div>
    </div>
  );
};
