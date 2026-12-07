import React from 'react';
import {
  interpolate,
  interpolateColors,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import {FONT_FAMILY, GOLD, NAVY, WHITE} from '../theme';

/** Split the reason into phrase chunks for sequential highlight. */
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
 * Reason telop optimized for both muted viewing and narration sync:
 * - Full reason text becomes 100% crisp & readable within ~0.6s of appearing
 *   (so muted viewers can read the entire reason immediately).
 * - Only the gold highlight + underline sweeps across chunks in sync with
 *   `narrationFrames`, accompanied by a slim bottom progress bar.
 */
export const Telop: React.FC<{
  text: string;
  /** Frame within the segment when the telop appears / narration starts. */
  appearAt?: number;
  /** Duration of narration in frames; highlight paces evenly across this span. */
  narrationFrames?: number;
  top?: number;
  width?: number;
}> = ({text, appearAt = 10, narrationFrames = 180, top = 1468, width = 880}) => {
  const em = [...text].reduce(
    (acc, ch) => acc + (ch.charCodeAt(0) > 0xff ? 1 : 0.55),
    0,
  );
  const fontSize = em > (width - 140) / 46 ? (width < 760 ? 36 : 40) : 44;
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
    config: {damping: 20, stiffness: 190},
    durationInFrames: 14,
  });
  const translateY = interpolate(progress, [0, 1], [44, 0]);
  const opacity = interpolate(frame, [appearAt - 2, appearAt + 6], [0, 1], clamp);

  const safeSpan = Math.max(chunks.length * 14, narrationFrames);
  const perChunk = safeSpan / chunks.length;
  const narrationProgress = interpolate(
    frame,
    [appearAt, appearAt + safeSpan],
    [0, 1],
    clamp,
  );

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
        padding: '24px 36px 32px 42px',
        boxShadow: '0 12px 28px rgba(23,43,74,0.3)',
        boxSizing: 'border-box',
        overflow: 'hidden',
        display: 'flex',
        alignItems: 'stretch',
        gap: 20,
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
            const start = appearAt + i * perChunk;
            const end = start + perChunk;
            const isActive = frame >= start && frame < end;
            // Full text is readable within ~0.6s (staggered 3f per chunk)
            const revealStart = appearAt + i * 3;
            const chunkOpacity = interpolate(
              frame,
              [revealStart, revealStart + 8],
              [0.65, 1],
              clamp,
            );
            const chunkPop = spring({
              frame: frame - start,
              fps,
              config: {damping: 16, stiffness: 200, mass: 0.7},
              durationInFrames: 12,
            });
            const chunkY = isActive
              ? interpolate(chunkPop, [0, 1], [3, -2])
              : 0;
            const color = isActive
              ? GOLD
              : frame >= end
                ? interpolateColors(frame, [end, end + 8], [GOLD, WHITE])
                : WHITE;
            return (
              <span
                key={i}
                style={{
                  display: 'inline-block',
                  opacity: chunkOpacity,
                  transform: `translateY(${chunkY}px)`,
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
