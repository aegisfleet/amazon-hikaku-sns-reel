import React from 'react';
import {Audio, interpolate, staticFile, useVideoConfig} from 'remotion';

const BGM_BASE_VOLUME = 0.22;
const BREAK_FRAMES = 8; // ~0.27s silence break ("一瞬無音→ドン")

/**
 * Theme BGM from its start: fade-in ~1s, fade-out over the last ~3s,
 * constant volume in between, NO narration ducking (2026-11-23 user rule).
 * Optional `breaks` inserts a crisp ~0.27s silence right before a major drop
 * ("一瞬無音→ドン") to heighten impact on Conclusion / Rank 1 reveals.
 * Gain 0.22 matches the previous ffmpeg mix (RMS ~ -26dBFS).
 */
export const Bgm: React.FC<{src?: string; breaks?: number[]}> = ({
  src = 'bgm-theme.mp3',
  breaks = [],
}) => {
  const {durationInFrames, fps} = useVideoConfig();
  const fadeIn = fps;
  const fadeOutStart = Math.max(fadeIn, durationInFrames - 3 * fps);
  return (
    <Audio
      src={staticFile(src)}
      volume={(f) => {
        const base = interpolate(
          f,
          [0, fadeIn, fadeOutStart, durationInFrames],
          [0, BGM_BASE_VOLUME, BGM_BASE_VOLUME, 0],
          {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'},
        );
        for (const dropFrame of breaks) {
          const breakStart = dropFrame - BREAK_FRAMES;
          if (f >= breakStart - 1 && f < dropFrame) {
            if (f < breakStart) return base * 0.35;
            return 0;
          }
        }
        return base;
      }}
    />
  );
};
