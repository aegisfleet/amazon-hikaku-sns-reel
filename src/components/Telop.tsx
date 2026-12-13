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

/**
 * Reason telop optimized for muted viewing, narration sync, and balanced framing:
 * - Symmetrical padding keeps typography visually clean and centered within
 *   the card rhythm without awkward lopsided spacing.
 * - Full reason text becomes 100% crisp white within ~0.5s.
 * - Smooth left-to-right karaoke-style gradient sweep (GOLD -> WHITE) tracks
 *   `narrationFrames` across wrapped lines without awkward mid-word splits.
 */
export const Telop: React.FC<{
  text: string;
  /** Frame within the segment when the telop appears / narration starts. */
  appearAt?: number;
  /** Duration of narration in frames; gradient sweep paces evenly across this span. */
  narrationFrames?: number;
  top?: number;
  width?: number;
  paddingRight?: number;
  isStill?: boolean;
  label?: string;
}> = ({
  text,
  appearAt = 10,
  narrationFrames = 180,
  top = 1360,
  width = 960,
  paddingRight = 44,
  isStill = false,
  label = '✓ 高得点の理由',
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
  const chars = [...text];
  const rawFrame = useCurrentFrame();
  const frame = isStill ? appearAt + Math.round(narrationFrames * 0.45) : rawFrame;
  const {fps} = useVideoConfig();
  const clamp = {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  } as const;

  const progress = isStill
    ? 1
    : spring({
        frame: frame - appearAt + 2,
        fps,
        config: {damping: 20, stiffness: 190},
        durationInFrames: 14,
      });
  const translateY = interpolate(progress, [0, 1], [44, 0]);
  const opacity = isStill
    ? 1
    : interpolate(frame, [appearAt - 2, appearAt + 6], [0, 1], clamp);

  const safeSpan = Math.max(30, narrationFrames);
  const narrationProgress = interpolate(
    frame,
    [appearAt, appearAt + safeSpan],
    [0, 1],
    clamp,
  );
  const isSpeaking = !isStill && narrationProgress > 0 && narrationProgress < 1;
  // Smooth gradient sweep head from before char 0 to past last char
  const sweepHead = interpolate(narrationProgress, [0, 1], [-0.08, 1.14], clamp);
  const gradientWidth = 0.18;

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
          <span>{label}</span>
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
          {chars.map((ch, i) => {
            const pos = chars.length <= 1 ? 0 : i / (chars.length - 1);
            const color = interpolateColors(
              pos,
              [sweepHead - gradientWidth, sweepHead],
              [GOLD, WHITE],
            );
            return (
              <span key={i} style={{color}}>
                {ch}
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
