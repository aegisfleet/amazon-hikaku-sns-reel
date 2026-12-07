import React from 'react';
import {interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {FONT_FAMILY, GOLD, NAVY, WHITE} from '../theme';

/**
 * Reason telop: navy band with gold accent bar, slides up shortly after
 * the segment starts (with the narration). Text is the reason only —
 * product name/score/price are already on the card.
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
  const fontSize = em > (width - 140) / 46 ? 40 : 46;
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
        padding: '30px 40px 30px 48px',
        boxSizing: 'border-box',
        display: 'flex',
        alignItems: 'stretch',
        gap: 24,
      }}
    >
      <div style={{width: 10, borderRadius: 5, backgroundColor: GOLD}} />
      <div
        style={{
          color: WHITE,
          fontFamily: FONT_FAMILY,
          fontWeight: 700,
          fontSize,
          lineHeight: 1.35,
        }}
      >
        {text}
      </div>
    </div>
  );
};
