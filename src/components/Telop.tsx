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
  const parts = text.match(/[^、・。]+[、・。]?/g) ?? [text];
  if (parts.length > 1) return parts;
  const chars = [...text];
  const n = Math.min(4, Math.max(2, Math.ceil(chars.length / 8)));
  const size = Math.ceil(chars.length / n);
  return Array.from({length: n}, (_, i) =>
    chars.slice(i * size, (i + 1) * size).join(''),
  ).filter(Boolean);
};

/**
 * Reason telop synced to narration duration:
 * - Reveals and highlights chunks sequentially across `narrationFrames`
 *   so the telop stays active until the narration finishes (no dead air).
 * - Active chunk glows in GOLD with a subtle pop; completed chunks stay crisp WHITE.
 * - Includes a slim bottom progress bar synced to narration progress.
 */
export const Telop: React.FC<{
  text: string;
  /** Frame within the segment when the telop appears / narration starts. */
  appearAt?: number;
  /** Duration of narration in frames; chunks pace evenly across this span. */
  narrationFrames?: number;
  top?: number;
  width?: number;
}> = ({text, appearAt = 10, narrationFrames = 180, top = 1480, width = 960}) => {
  const em = [...text].reduce(
    (acc, ch) => acc + (ch.charCodeAt(0) > 0xff ? 1 : 0.55),
    0,
  );
  const fontSize = em > (width - 140) / 46 ? (width < 900 ? 38 : 40) : 46;
  const chunks = splitChunks(text);
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const clamp = {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  } as const;

  const progress = spring({
    frame: frame - appearAt + 2,
    fps,
    config: {damping: 18, stiffness: 180},
    durationInFrames: 16,
  });
  const translateY = interpolate(progress, [0, 1], [54, 0]);
  const opacity = interpolate(frame, [appearAt - 2, appearAt + 6], [0, 1], clamp);

  const safeSpan = Math.max(chunks.length * 14, narrationFrames);
  const perChunk = safeSpan / chunks.length;
  const narrationProgress = interpolate(
    frame,
    [appearAt, appearAt + safeSpan],
    [0, 1],
    clamp,
  );
  const dotScale = 0.85 + Math.abs(Math.sin(frame / 7)) * 0.35;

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
        padding: '24px 40px 32px 44px',
        boxShadow: '0 12px 28px rgba(23,43,74,0.32)',
        boxSizing: 'border-box',
        overflow: 'hidden',
        display: 'flex',
        alignItems: 'stretch',
        gap: 22,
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
          flexShrink: 0,
        }}
      />
      <div style={{flex: 1}}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            color: GOLD,
            fontWeight: 800,
            fontSize: 28,
            lineHeight: 1,
            marginBottom: 12,
          }}
        >
          <span
            style={{
              width: 14,
              height: 14,
              borderRadius: '50%',
              backgroundColor: GOLD,
              display: 'inline-block',
              transform: `scale(${dotScale})`,
            }}
          />
          <span>✓ 高得点の理由</span>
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
            const start = appearAt + i * perChunk;
            const end = start + perChunk;
            const isActive = frame >= start && frame < end;
            const chunkPop = spring({
              frame: frame - start,
              fps,
              config: {damping: 14, stiffness: 200, mass: 0.7},
              durationInFrames: 16,
            });
            const chunkOpacity = interpolate(
              frame,
              [start - 4, start + 6],
              [0.32, 1],
              clamp,
            );
            const chunkY = isActive
              ? interpolate(chunkPop, [0, 1], [10, -2])
              : 0;
            const chunkScale = isActive
              ? interpolate(chunkPop, [0, 1], [0.95, 1.03])
              : 1;
            const color =
              frame < start
                ? 'rgba(255,255,255,0.45)'
                : isActive
                  ? GOLD
                  : interpolateColors(frame, [end, end + 8], [GOLD, WHITE]);
            return (
              <span
                key={i}
                style={{
                  display: 'inline-block',
                  opacity: chunkOpacity,
                  transform: `translateY(${chunkY}px) scale(${chunkScale})`,
                  transformOrigin: 'left center',
                  color,
                  textDecoration: isActive ? 'underline' : 'none',
                  textDecorationColor: GOLD,
                  textDecorationThickness: 4,
                  textUnderlineOffset: 6,
                }}
              >
                {chunk}
              </span>
            );
          })}
        </div>
      </div>

      {/* Slim narration timeline progress bar */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          height: 8,
          backgroundColor: 'rgba(255,255,255,0.14)',
        }}
      >
        <div
          style={{
            height: '100%',
            width: `${narrationProgress * 100}%`,
            backgroundColor: GOLD,
            borderRadius: '0 4px 4px 0',
          }}
        />
      </div>
    </div>
  );
};
