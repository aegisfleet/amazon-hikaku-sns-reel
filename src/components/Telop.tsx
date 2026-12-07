import React from 'react';
import {
  interpolate,
  interpolateColors,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import {FONT_FAMILY, GOLD, NAVY, WHITE} from '../theme';

/** Split the reason into phrase chunks for sequential reveal. */
const splitChunks = (text: string): string[] => {
  const parts = text.match(/[^、・／/。]+[、・／/。]?/g) ?? [text];
  if (parts.length > 1) return parts;
  const chars = [...text];
  const n = Math.min(4, Math.max(1, Math.ceil(chars.length / 9)));
  const size = Math.ceil(chars.length / n);
  return Array.from({length: n}, (_, i) =>
    chars.slice(i * size, (i + 1) * size).join(''),
  ).filter(Boolean);
};

/**
 * Reason telop for muted viewing: a 「高得点の理由」 label plus the reason
 * revealed phrase by phrase (gold highlight sweeping to white), synced
 * with the narration start. Product name/score/price stay on the card.
 */
export const Telop: React.FC<{
  text: string;
  /** Frame within the segment when the telop appears. */
  appearAt?: number;
  top?: number;
  width?: number;
}> = ({text, appearAt = 12, top = 1520, width = 960}) => {
  const em = [...text].reduce(
    (acc, ch) => acc + (ch.charCodeAt(0) > 0xff ? 1 : 0.55),
    0,
  );
  const fontSize = em > (width - 140) / 46 ? (width < 900 ? 38 : 40) : 46;
  const chunks = splitChunks(text);
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const progress = spring({
    frame: frame - appearAt,
    fps,
    config: {damping: 200},
    durationInFrames: 18,
  });
  const translateY = interpolate(progress, [0, 1], [60, 0]);
  const opacity = interpolate(frame, [appearAt, appearAt + 8], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <div
      style={{
        position: 'absolute',
        left: 60,
        top,
        width,
        opacity,
        transform: `translateY(${translateY}px)`,
        backgroundColor: NAVY,
        borderRadius: 28,
        padding: '24px 40px 30px 48px',
        boxSizing: 'border-box',
        display: 'flex',
        alignItems: 'stretch',
        gap: 24,
        fontFamily: FONT_FAMILY,
      }}
    >
      <div
        style={{
          width: 10,
          borderRadius: 5,
          backgroundColor: GOLD,
          transform: `scaleY(${progress})`,
          transformOrigin: 'top',
        }}
      />
      <div>
        <div
          style={{
            color: GOLD,
            fontWeight: 800,
            fontSize: 28,
            lineHeight: 1,
            marginBottom: 12,
          }}
        >
          ✓ 高得点の理由
        </div>
        <div
          style={{
            color: WHITE,
            fontWeight: 700,
            fontSize,
            lineHeight: 1.35,
          }}
        >
          {chunks.map((chunk, i) => {
            const start = appearAt + 6 + i * 10;
            const chunkOpacity = interpolate(
              frame,
              [start, start + 8],
              [0.25, 1],
              {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'},
            );
            const chunkY = interpolate(frame, [start, start + 8], [12, 0], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            });
            const color = interpolateColors(
              frame,
              [start, start + 14],
              [GOLD, WHITE],
            );
            return (
              <span
                key={i}
                style={{
                  display: 'inline-block',
                  opacity: chunkOpacity,
                  transform: `translateY(${chunkY}px)`,
                  color,
                }}
              >
                {chunk}
              </span>
            );
          })}
        </div>
      </div>
    </div>
  );
};
