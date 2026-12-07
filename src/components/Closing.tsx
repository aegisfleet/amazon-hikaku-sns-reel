import React from 'react';
import {
  Img,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import {FONT_FAMILY, GOLD, NAVY, SITE_NAME, WHITE} from '../theme';

/** Closing: Bouncy Pochi point pose + animated guidance text + site name. */
export const Closing: React.FC<{text: string}> = ({text}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const clamp = {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  } as const;

  const pop = spring({
    frame,
    fps,
    config: {damping: 14, stiffness: 180, mass: 0.8},
    durationInFrames: 20,
  });
  const opacity = interpolate(frame, [0, 8], [0, 1], clamp);
  const scale = interpolate(pop, [0, 1], [0.92, 1.02]);
  const pochiY = interpolate(pop, [0, 1], [80, 0]);
  const pochiHop = -Math.abs(Math.sin(frame / 7)) * 14;
  const pochiTilt = Math.sin(frame / 14) * 1.5;

  // Preserve original punctuation; shrink to fit the longest line.
  const lines = text.match(/[^。]+。?/g)?.filter(Boolean) ?? [text];
  const emWidth = (s: string) =>
    [...s].reduce((acc, ch) => acc + (ch.charCodeAt(0) > 0xff ? 1 : 0.55), 0);
  const fontSize = Math.min(
    44,
    Math.floor(840 / Math.max(...lines.map(emWidth))),
  );
  const arrowPulse = Math.abs(Math.sin(frame / 6)) * 10;

  return (
    <div style={{position: 'absolute', inset: 0, opacity}}>
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 190,
          width: 1080,
          display: 'flex',
          justifyContent: 'center',
        }}
      >
        <Img
          src={staticFile('pochi-point.webp')}
          style={{
            width: 820,
            height: 1020,
            objectFit: 'contain',
            borderRadius: 36,
            border: `5px solid ${NAVY}`,
            boxShadow: '0 14px 32px rgba(23,43,74,0.25)',
            boxSizing: 'border-box',
            transform: `translateY(${pochiY + pochiHop}px) scale(${scale}) rotate(${pochiTilt}deg)`,
          }}
        />
      </div>
      <div
        style={{
          position: 'absolute',
          left: 60,
          top: 1260,
          width: 960,
          backgroundColor: NAVY,
          borderRadius: 32,
          padding: '34px 44px',
          boxShadow: '0 14px 32px rgba(23,43,74,0.32)',
          boxSizing: 'border-box',
          textAlign: 'center',
          transform: `translateY(${interpolate(frame, [4, 18], [44, 0], clamp)}px)`,
          opacity: interpolate(frame, [4, 14], [0, 1], clamp),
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
                transform: `translateY(${interpolate(frame, [10 + i * 7, 22 + i * 7], [18, 0], clamp)}px)`,
                opacity: interpolate(frame, [10 + i * 7, 20 + i * 7], [0, 1], clamp),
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
            margin: '18px auto 0',
            width: `${interpolate(frame, [20, 40], [0, 66], clamp)}%`,
          }}
        />
        <div
          style={{
            color: GOLD,
            fontFamily: FONT_FAMILY,
            fontWeight: 800,
            fontSize: 38,
            marginTop: 18,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 12,
          }}
        >
          <span>{SITE_NAME}</span>
          <span
            style={{
              display: 'inline-block',
              transform: `translateX(${arrowPulse}px)`,
            }}
          >
            ▶
          </span>
        </div>
      </div>
    </div>
  );
};
