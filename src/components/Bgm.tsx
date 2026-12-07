import React from 'react';
import {Audio, interpolate, staticFile, useVideoConfig} from 'remotion';

const BGM_BASE_VOLUME = 0.22;

/**
 * Theme BGM from its start: fade-in ~1s, fade-out over the last ~3s,
 * constant volume in between, NO ducking and NO mid-video silence breaks
 * (continuous playback across scene transitions).
 * Gain 0.22 matches the previous ffmpeg mix (RMS ~ -26dBFS).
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
