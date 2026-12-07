import React from 'react';
import {CalculateMetadataFunction, Composition, Still} from 'remotion';
import {DailyCover, DailyReel, SafeZoneDaily} from './DailyReel';
import {
  dailyTiming,
  probeAudioDuration,
  weeklyTiming,
  weeklyTotalFrames,
} from './timing';
import {DailyReelProps, FPS, WeeklyReelProps} from './types';
import {SafeZoneWeekly, WeeklyCover, WeeklyReel} from './WeeklyReel';

const dailyMetadata: CalculateMetadataFunction<DailyReelProps> = async ({
  props,
}) => {
  const narrationSeconds =
    props.narrationSeconds ??
    (props.narration ? await probeAudioDuration(props.narration) : null);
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

const sampleWeeklyProps: WeeklyReelProps = {
  periodLabel: '11/30〜12/5',
  products: Array.from({length: 5}, (_, i) => ({
    ...sampleProduct,
    rank: i + 1,
  })),
};

export const RemotionRoot: React.FC = () => (
  <>
    <Composition
      id="DailyReel"
      component={DailyReel}
      durationInFrames={375}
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
      defaultProps={sampleWeeklyProps}
      calculateMetadata={weeklyMetadata}
    />
    <Still
      id="DailyCover"
      component={DailyCover}
      width={1080}
      height={1920}
      defaultProps={sampleProduct}
    />
    <Still
      id="WeeklyCover"
      component={WeeklyCover}
      width={1080}
      height={1920}
      defaultProps={sampleWeeklyProps}
    />
    <Still
      id="SafeZoneDaily"
      component={SafeZoneDaily}
      width={1080}
      height={1920}
      defaultProps={sampleProduct}
    />
    <Still
      id="SafeZoneWeekly"
      component={SafeZoneWeekly}
      width={1080}
      height={1920}
      defaultProps={sampleWeeklyProps}
    />
  </>
);
