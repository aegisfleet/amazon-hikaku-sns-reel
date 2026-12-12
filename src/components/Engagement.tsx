import React from 'react';
import {interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {FONT_FAMILY, GOLD, NAVY, RED, WHITE} from '../theme';

/**
 * Engagement cues added 2026-12-13 to fix near-zero viewer->follow
 * conversion: series identity + follow prompt in the opening seconds,
 * and a save prompt where the verdict lands. Display-only; narration
 * and scene timing are unchanged.
 */

export const BookmarkIcon: React.FC<{size?: number; color?: string}> = ({
  size = 30,
  color = GOLD,
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill={color}
    style={{display: 'block', flexShrink: 0}}
  >
    <path d="M6 2.5h12a1 1 0 0 1 1 1V21l-7-4.6L5 21V3.5a1 1 0 0 1 1-1z" />
  </svg>
);

/** Red follow prompt pill shown inside the opening series bar. */
export const FollowPill: React.FC<{text?: string}> = ({
  text = 'フォローしてね',
}) => (
  <span
    style={{
      backgroundColor: RED,
      color: WHITE,
      fontFamily: FONT_FAMILY,
      fontWeight: 800,
      fontSize: 29,
      lineHeight: 1,
      padding: '9px 22px',
      borderRadius: 999,
      border: `3px solid ${WHITE}`,
      whiteSpace: 'nowrap',
      flexShrink: 0,
    }}
  >
    {text}
  </span>
);

/** Save prompt pill that pops in after the verdict is readable. */
export const SavePill: React.FC<{
  text?: string;
  top: number;
  right?: number;
  appearAt?: number;
  isStill?: boolean;
}> = ({
  text = '買う前に保存してね',
  top,
  right = 60,
  appearAt = 18,
  isStill = false,
}) => {
  const rawFrame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const frame = isStill ? appearAt + 30 : rawFrame;
  const pop = isStill
    ? 1
    : spring({
        frame: frame - appearAt,
        fps,
        config: {damping: 12, stiffness: 210, mass: 0.7},
        durationInFrames: 16,
      });
  const pulse = isStill ? 1 : 1 + Math.sin(frame / 9) * 0.02;
  return (
    <div
      style={{
        position: 'absolute',
        top,
        right,
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        backgroundColor: NAVY,
        color: WHITE,
        fontFamily: FONT_FAMILY,
        fontWeight: 800,
        fontSize: 30,
        lineHeight: 1,
        padding: '12px 26px',
        borderRadius: 999,
        border: `4px solid ${GOLD}`,
        boxShadow: '0 8px 20px rgba(23,43,74,0.3)',
        whiteSpace: 'nowrap',
        opacity: isStill
          ? 1
          : interpolate(frame, [appearAt, appearAt + 6], [0, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            }),
        transform: `translateY(${interpolate(pop, [0, 1], [26, 0])}px) scale(${interpolate(pop, [0, 1], [0.8, 1]) * pulse})`,
        transformOrigin: 'right center',
      }}
    >
      <BookmarkIcon size={28} />
      <span>{text}</span>
    </div>
  );
};
