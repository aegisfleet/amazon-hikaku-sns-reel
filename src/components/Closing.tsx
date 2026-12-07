import React from 'react';
import {Img, interpolate, staticFile, useCurrentFrame} from 'remotion';
import {FONT_FAMILY, GOLD, NAVY, SITE_NAME, WHITE} from '../theme';

/** Closing: Pochi point pose + guidance text + site name. */
export const Closing: React.FC<{text: string}> = ({text}) => {
  const frame = useCurrentFrame();
  const clamp = {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  } as const;
  const opacity = interpolate(frame, [0, 10], [0, 1], clamp);
  const scale = interpolate(frame, [0, 75], [1, 1.04], {
    extrapolateRight: 'clamp',
  });
  const pochiY = interpolate(frame, [0, 16], [70, 0], clamp);
  // Preserve original punctuation; shrink to fit the longest line.
  const lines = text.match(/[^。]+。?/g)?.filter(Boolean) ?? [text];
  const emWidth = (s: string) =>
    [...s].reduce((acc, ch) => acc + (ch.charCodeAt(0) > 0xff ? 1 : 0.55), 0);
  const fontSize = Math.min(
    46,
    Math.floor(860 / Math.max(...lines.map(emWidth))),
  );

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
            transform: `translateY(${pochiY}px) scale(${scale})`,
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
          transform: `translateY(${interpolate(frame, [8, 22], [44, 0], clamp)}px)`,
          opacity: interpolate(frame, [8, 20], [0, 1], clamp),
        }}
      >
        <div
          style={{
            color: WHITE,
            fontFamily: FONT_FAMILY,
            fontWeight: 700,
            fontSize,
            lineHeight: 1.45,
          }}
        >
          {lines.map((line, i) => (
            <div
              key={i}
              style={{
                transform: `translateY(${interpolate(frame, [14 + i * 8, 26 + i * 8], [18, 0], clamp)}px)`,
                opacity: interpolate(frame, [14 + i * 8, 24 + i * 8], [0, 1], clamp),
              }}
            >
              {line}
            </div>
          ))}
        </div>
        {/* Gold underline sweep */}
        <div
          style={{
            height: 6,
            borderRadius: 3,
            backgroundColor: GOLD,
            margin: '20px auto 0',
            width: `${interpolate(frame, [26, 46], [0, 62], clamp)}%`,
          }}
        />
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
