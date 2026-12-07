import React from 'react';
import {
  interpolate,
  interpolateColors,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import {FONT_FAMILY, GOLD, NAVY, WHITE} from '../theme';
import {AudioWaveBars} from './Motion';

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
 * Reason telop optimized for muted viewing, narration sync, and balanced framing:
 * - Symmetrical padding keeps typography visually clean and centered within
 *   the card rhythm without awkward lopsided spacing.
 * - Full reason text becomes 100% crisp white within ~0.6s; only the gold
 *   highlight, underline, audio equalizer bars, and slim bottom progress bar
 *   track `narrationFrames`.
 */
export const Telop: React.FC<{
  text: string;
  /** Frame within the segment when the telop appears / narration starts. */
  appearAt?: number;
  /** Duration of narration in frames; highlight paces evenly across this span. */
  narrationFrames?: number;
  top?: number;
  width?: number;
  paddingRight?: number;
  isStill?: boolean;
}> = ({
  text,
  appearAt = 10,
  narrationFrames = 180,
  top = 1360,
  width = 960,
  paddingRight = 44,
  isStill = false,
}) => {
  const em = [...text].reduce(
    (acc, ch) => acc + (ch.charCodeAt(0) > 0xff ? 1 : 0.55),
    0,
  );
  // Available text width excludes left padding (40) + accent bar (10) + gap (20) + paddingRight
  const innerWidth = Math.max(360, width - 70 - paddingRight);
  const fontSize =
    em > (innerWidth / 34) * 2
      ? 30
      : em > (innerWidth / 38) * 2
        ? 34
        : em > innerWidth / 44
          ? innerWidth < 620
            ? 36
            : 38
          : 44;
  const chunks = splitChunks(text);
  const rawFrame = useCurrentFrame();
  const frame = isStill ? appearAt + 30 : rawFrame;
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
  const opacity = isStill
    ? 1
    : interpolate(frame, [appearAt - 2, appearAt + 6], [0, 1], clamp);

  const safeSpan = Math.max(chunks.length * 14, narrationFrames);
  const perChunk = safeSpan / chunks.length;
  const narrationProgress = interpolate(
    frame,
    [appearAt, appearAt + safeSpan],
    [0, 1],
    clamp,
  );
  const isSpeaking = !isStill && narrationProgress > 0 && narrationProgress < 1;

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
        padding: `22px ${paddingRight}px 30px 40px`,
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
            marginBottom: 10,
            display: 'flex',
            alignItems: 'center',
            gap: 14,
          }}
        >
          <span>✓ 高得点の理由</span>
          <AudioWaveBars active={isSpeaking} color={GOLD} height={22} />
        </div>
        <div
          style={{
            color: WHITE,
            fontWeight: 700,
            fontSize,
            lineHeight: 1.34,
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
