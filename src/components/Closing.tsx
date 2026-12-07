import React from 'react';
import {Img, interpolate, staticFile, useCurrentFrame} from 'remotion';
import {FONT_FAMILY, GOLD, NAVY, SITE_NAME, WHITE} from '../theme';

/** Closing: Pochi point pose + guidance text + site name. */
export const Closing: React.FC<{text: string}> = ({text}) => {
  const frame = useCurrentFrame();
  const opacity = interpolate(frame, [0, 10], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const scale = interpolate(frame, [0, 75], [1, 1.04], {
    extrapolateRight: 'clamp',
  });

  return (
    <div style={{position: 'absolute', inset: 0, opacity}}>
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 180,
          width: 1080,
          display: 'flex',
          justifyContent: 'center',
        }}
      >
        <Img
          src={staticFile('pochi-point.webp')}
          style={{
            width: 880,
            height: 1100,
            objectFit: 'contain',
            borderRadius: 36,
            border: `5px solid ${NAVY}`,
            boxSizing: 'border-box',
            transform: `scale(${scale})`,
          }}
        />
      </div>
      <div
        style={{
          position: 'absolute',
          left: 60,
          top: 1330,
          width: 960,
          backgroundColor: NAVY,
          borderRadius: 32,
          padding: '36px 44px',
          boxSizing: 'border-box',
          textAlign: 'center',
        }}
      >
        <div
          style={{
            color: WHITE,
            fontFamily: FONT_FAMILY,
            fontWeight: 700,
            fontSize: 46,
            lineHeight: 1.45,
          }}
        >
          {text}
        </div>
        <div
          style={{
            color: GOLD,
            fontFamily: FONT_FAMILY,
            fontWeight: 800,
            fontSize: 40,
            marginTop: 18,
          }}
        >
          {SITE_NAME}
        </div>
      </div>
    </div>
  );
};
