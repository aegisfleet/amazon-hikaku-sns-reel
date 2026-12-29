import React from 'react';
import {Audio, interpolate, staticFile, useVideoConfig} from 'remotion';

const BGM_BASE_VOLUME = 0.3;

/**
 * Theme BGM played from its start, no looping: fade-in ~1s, fade-out
 * over the last ~3s, constant volume in between, NO ducking and NO
 * mid-video silence breaks (continuous playback across transitions).
 * The asset is Bright Horizon as provided by the user (119.5s, longer
 * than any reel, so no loop needed; breakdown dip at 64-73s included
 * as-is per user decision 2026-12-29, applied from 2026-12-30 posts),
 * peak-normalized (max_volume -1.0dB) with the near-silent 1.25s intro
 * swell trimmed (RMS stayed below -40dB for the first 1.0s; first
 * full hit at 1.32s, trimmed to 118.3s on 2026-12-29). Original kept at
 * ~/workspace/amazon-hikaku-sns/bgm-bright-horizon-2026-12-29.mp3.
 * Gain 0.30 (raised from 0.22): the new song measured ~2.7dB quieter
 * than the previous theme at equal gain.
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
