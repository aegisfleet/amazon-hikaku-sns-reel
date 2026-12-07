import React from 'react';
import {CalculateMetadataFunction, Composition} from 'remotion';
import {DailyReel} from './DailyReel';
import {
  dailyTiming,
  probeAudioDuration,
  weeklyTiming,
  weeklyTotalFrames,
} from './timing';
import {DailyReelProps, FPS, WeeklyReelProps} from './types';
import {WeeklyReel} from './WeeklyReel';

const dailyMetadata: CalculateMetadataFunction<DailyReelProps> = async ({
  props,
}) => {
  const narrationSeconds = props.narration
    ? await probeAudioDuration(props.narration)
    : null;
  const timing = dailyTiming(narrationSeconds);
  return {
    durationInFrames:
      props.durationInFrames ?? timing.mainFrames + timing.closingFrames,
    props: {...props, _timing: timing},
  };
};

const weeklyMetadata: CalculateMetadataFunction<WeeklyReelProps> = async ({
  props,
}) => {
  const segments = props.narrationSegments ?? [];
  const durations: (number | null)[] = [];
  for (let i = 0; i < props.products.length + 2; i++) {
    if (props.segmentDurations?.[i] != null) {
      durations.push(props.segmentDurations[i]);
    } else if (segments[i]) {
      durations.push(await probeAudioDuration(segments[i]));
    } else {
      durations.push(null);
    }
  }
  const timing = weeklyTiming(props.products.length, durations);
  return {
    durationInFrames: props.durationInFrames ?? weeklyTotalFrames(timing),
    props: {...props, _timing: timing},
  };
};

const sampleProduct = {
  category: 'アクションカメラ',
  name1: 'DJI Osmo Action 4',
  name2: 'スタンダードコンボ',
  score: 89,
  price: '28,709',
  illustration: 'sample-illustration.webp',
  reason: '1/1.3型センサーで夕暮れでもノイズ少なめ',
};

export const RemotionRoot: React.FC = () => (
  <>
    <Composition
      id="DailyReel"
      component={DailyReel}
      durationInFrames={450}
      fps={FPS}
      width={1080}
      height={1920}
      defaultProps={sampleProduct}
      calculateMetadata={dailyMetadata}
    />
    <Composition
      id="WeeklyReel"
      component={WeeklyReel}
      durationInFrames={900}
      fps={FPS}
      width={1080}
      height={1920}
      defaultProps={{
        periodLabel: '11/30〜12/5',
        products: Array.from({length: 5}, (_, i) => ({
          ...sampleProduct,
          rank: i + 1,
        })),
      }}
      calculateMetadata={weeklyMetadata}
    />
  </>
);
