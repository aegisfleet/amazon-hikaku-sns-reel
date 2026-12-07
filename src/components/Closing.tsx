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
import {DisclaimerNote} from './Motion';

/**
 * Closing: Pochi point pose + disclosure note + full-width guidance card.
 * Card spans x=60..1020 for visual symmetry, while right padding keeps
 * all text clear of the IG/Threads right-side action column (x<900).
 */
export const Closing: React.FC<{text: string; isStill?: boolean}> = ({
  text,
  isStill = false,
}) => {
  const rawFrame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const frame = isStill ? 45 : rawFrame;
  const clamp = {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  } as const;

  const pop = isStill
    ? 1
    : spring({
        frame,
        fps,
        config: {damping: 16, stiffness: 180, mass: 0.8},
        durationInFrames: 18,
      });
  const opacity = isStill ? 1 : interpolate(frame, [0, 8], [0, 1], clamp);
  const scale = isStill ? 1 : interpolate(frame, [0, 75], [1, 1.03], clamp);
  const pochiY = interpolate(pop, [0, 1], [56, 0]);

  // Fit inside safe text width (960 - 44 left - 130 right = 786px).
  const lines = text.match(/[^。]+。?/g)?.filter(Boolean) ?? [text];
  const emWidth = (s: string) =>
    [...s].reduce((acc, ch) => acc + (ch.charCodeAt(0) > 0xff ? 1 : 0.55), 0);
  const fontSize = Math.min(
    40,
    Math.floor(760 / Math.max(...lines.map(emWidth))),
  );

  return (
    <div style={{position: 'absolute', inset: 0, opacity}}>
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 224,
          width: 1080,
          display: 'flex',
          justifyContent: 'center',
        }}
      >
        <Img
          src={staticFile('pochi-point.webp')}
          style={{
            width: 740,
            height: 890,
            objectFit: 'contain',
            borderRadius: 34,
            border: `5px solid ${NAVY}`,
            boxShadow: '0 14px 32px rgba(23,43,74,0.24)',
            boxSizing: 'border-box',
            transform: `translateY(${pochiY}px) scale(${scale})`,
          }}
        />
      </div>

      <DisclaimerNote top={1142} />

      <div
        style={{
          position: 'absolute',
          left: 60,
          top: 1176,
          width: 960,
          backgroundColor: NAVY,
          borderRadius: 30,
          padding: '30px 130px 30px 44px',
          boxShadow: '0 14px 32px rgba(23,43,74,0.3)',
          boxSizing: 'border-box',
          textAlign: 'center',
          transform: `translateY(${isStill ? 0 : interpolate(frame, [4, 16], [36, 0], clamp)}px)`,
          opacity: isStill ? 1 : interpolate(frame, [4, 14], [0, 1], clamp),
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
                transform: `translateY(${isStill ? 0 : interpolate(frame, [10 + i * 6, 20 + i * 6], [14, 0], clamp)}px)`,
                opacity: isStill
                  ? 1
                  : interpolate(frame, [10 + i * 6, 18 + i * 6], [0, 1], clamp),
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
            margin: '16px auto 0',
            width: `${isStill ? 66 : interpolate(frame, [18, 36], [0, 66], clamp)}%`,
          }}
        />
        <div
          style={{
            color: GOLD,
            fontFamily: FONT_FAMILY,
            fontWeight: 800,
            fontSize: 34,
            marginTop: 16,
          }}
        >
          {SITE_NAME} ▶
        </div>
      </div>
    </div>
  );
};
