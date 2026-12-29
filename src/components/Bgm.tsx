import React from 'react';
import {Audio, interpolate, staticFile, useVideoConfig} from 'remotion';

const BGM_BASE_VOLUME = 0.22;

/**
 * Theme BGM from its start: fade-in ~1s, fade-out over the last ~3s,
 * constant volume in between, NO ducking and NO mid-video silence breaks
 * (continuous playback across scene transitions).
 * Gain 0.22 matches the previous ffmpeg mix (RMS ~ -26dBFS).
 * The asset itself is a seamless loop baked from the stable section
 * of Bright Horizon (from 31.95s, 8 bars, 1-bar equal-power crossfade,
 * ~186s total; 2026-12-29, applied from 2026-12-30 posts). The full
 * song has a breakdown dip at 64-73s inside typical reel length.
 * Original kept at ~/workspace/amazon-hikaku-sns/bgm-bright-horizon-2026-12-29.mp3.
 */
export const Bgm: React.FC<{src?: string}> = ({src = 'bgm-theme.mp3'}) => {
  const {durationInFrames, fps} = useVideoConfig();
  const fadeIn = fps;
  const fadeOutStart = Math.max(fadeIn, durationInFrames - 3 * fps);
  return (
    <Audio
      src={staticFile(src)}
      volume={(f) =>
        interpolate(
          f,
          [0, fadeIn, fadeOutStart, durationInFrames],
          [0, BGM_BASE_VOLUME, BGM_BASE_VOLUME, 0],
          {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'},
        )
      }
    />
  );
};
