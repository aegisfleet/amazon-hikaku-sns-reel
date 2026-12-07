import React from 'react';
import {
  AbsoluteFill,
  Audio,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import {Bgm} from './components/Bgm';
import {Closing} from './components/Closing';
import {CoverCard, useZoomProgress} from './components/CoverCard';
import {
  AnimatedStripeBackground,
  CutInWipe,
  ProgressSteps,
  ShineSweep,
} from './components/Motion';
import {Telop} from './components/Telop';
import {useLoadFonts} from './fonts';
import {dailyTiming} from './timing';
import {DailyReelProps, DailyTiming} from './types';

const MainSegment: React.FC<{props: DailyReelProps; timing: DailyTiming}> = ({
  props,
  timing,
}) => {
  const zoom = useZoomProgress(timing.mainFrames);
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const enter = spring({
    frame,
    fps,
    config: {damping: 16, stiffness: 180},
    durationInFrames: 18,
  });
  return (
    <AbsoluteFill>
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 175,
          width: 1080,
          transformOrigin: 'top center',
          transform: `translateY(${interpolate(enter, [0, 1], [32, 0])}px) scale(${interpolate(enter, [0, 1], [0.94, 0.95])})`,
        }}
      >
        <CoverCard product={props} zoom={zoom} />
      </div>
      <Telop
        text={props.reason}
        appearAt={timing.narrationStartFrame}
        narrationFrames={timing.narrationFrames}
        top={1468}
      />
    </AbsoluteFill>
  );
};

/**
 * Daily reel: active motion from frame 0, narration-synced duration & telop,
 * diagonal cut-in wipe to closing.
 */
export const DailyReel: React.FC<DailyReelProps> = (props) => {
  useLoadFonts();
  const timing = props._timing ?? dailyTiming(props.narrationSeconds ?? null);
  const frame = useCurrentFrame();
  // Muted-viewing story position: 結論 (hook) → 理由 → 詳細 (closing).
  const activeStep =
    frame < timing.narrationStartFrame + 24
      ? 0
      : frame < timing.mainFrames
        ? 1
        : 2;
  const wipeStart = Math.max(0, timing.mainFrames - 7);

  return (
    <AnimatedStripeBackground>
      <Sequence durationInFrames={timing.mainFrames}>
        <MainSegment props={props} timing={timing} />
      </Sequence>
      <Sequence from={timing.mainFrames} durationInFrames={timing.closingFrames}>
        <Closing text="詳しい調査はプロフィールのリンクから" />
      </Sequence>
      <Sequence from={wipeStart} durationInFrames={14}>
        <CutInWipe label="詳しく見る！" durationFrames={14} />
      </Sequence>
      {props.narration ? (
        <Sequence from={timing.narrationStartFrame}>
          <Audio src={staticFile(props.narration)} />
        </Sequence>
      ) : null}
      <Bgm src={props.bgm} />
      <ShineSweep />
      <ProgressSteps steps={['結論', '理由', '詳細']} active={activeStep} />
    </AnimatedStripeBackground>
  );
};

/** Static cover image (<Still>) for SNS thumbnail export. */
export const DailyCover: React.FC<DailyReelProps> = (props) => {
  useLoadFonts();
  return (
    <AnimatedStripeBackground>
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 175,
          width: 1080,
          transformOrigin: 'top center',
          transform: 'scale(0.95)',
        }}
      >
        <CoverCard product={props} isStill />
      </div>
    </AnimatedStripeBackground>
  );
};
