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
  DisclaimerNote,
  ProgressSteps,
  ShineSweep,
} from './components/Motion';
import {SafeZoneOverlay} from './components/SafeZoneOverlay';
import {Telop} from './components/Telop';
import {useLoadFonts} from './fonts';
import {dailyTiming} from './timing';
import {DailyReelProps, DailyTiming} from './types';

const NARRATION_VOLUME = 1.4;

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
    config: {damping: 20, stiffness: 190},
    durationInFrames: 14,
  });
  return (
    <AbsoluteFill>
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 190,
          width: 1080,
          transformOrigin: 'top center',
          transform: `translateY(${interpolate(enter, [0, 1], [14, 0])}px) scale(0.91)`,
        }}
      >
        <CoverCard product={props} zoom={zoom} />
      </div>
      <DisclaimerNote top={1330} />
      <Telop
        text={props.reason}
        appearAt={timing.narrationStartFrame}
        narrationFrames={timing.narrationFrames}
        top={1360}
        width={960}
        paddingRight={130}
      />
    </AbsoluteFill>
  );
};

/**
 * Daily reel: conclusion-first from frame 0, narration-synced main & closing
 * (supports narrationSegments: [reason, closing] and legacy single narration),
 * full-width balanced framing with safe-zone text padding.
 */
export const DailyReel: React.FC<DailyReelProps> = (props) => {
  useLoadFonts();
  const reasonSec =
    props.segmentDurations?.[0] ?? props.narrationSeconds ?? null;
  const closingSec = props.segmentDurations?.[1] ?? null;
  const timing = props._timing ?? dailyTiming(reasonSec, closingSec);
  const frame = useCurrentFrame();
  const reasonAudio = props.narrationSegments?.[0] ?? props.narration;
  const closingAudio = props.narrationSegments?.[1];

  // Muted-viewing story position: 結論 (hook) → 理由 → 詳細 (closing).
  const activeStep =
    frame < timing.narrationStartFrame + 20
      ? 0
      : frame < timing.mainFrames
        ? 1
        : 2;
  const wipeStart = Math.max(0, timing.mainFrames - 4);

  return (
    <AnimatedStripeBackground>
      <Sequence durationInFrames={timing.mainFrames}>
        <MainSegment props={props} timing={timing} />
      </Sequence>
      <Sequence from={timing.mainFrames} durationInFrames={timing.closingFrames}>
        <Closing text="詳しい調査はプロフィールのリンクから" />
      </Sequence>
      <Sequence from={wipeStart} durationInFrames={8}>
        <CutInWipe durationFrames={8} />
      </Sequence>
      {reasonAudio ? (
        <Sequence from={timing.narrationStartFrame}>
          <Audio src={staticFile(reasonAudio)} volume={NARRATION_VOLUME} />
        </Sequence>
      ) : null}
      {closingAudio ? (
        <Sequence from={timing.mainFrames + timing.closingNarrationOffset}>
          <Audio src={staticFile(closingAudio)} volume={NARRATION_VOLUME} />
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
          top: 190,
          width: 1080,
          transformOrigin: 'top center',
          transform: 'scale(0.91)',
        }}
      >
        <CoverCard product={props} isStill />
      </div>
      <DisclaimerNote top={1330} />
    </AnimatedStripeBackground>
  );
};

/** QA Still with Instagram Reels / Threads UI safe-zone overlay. */
export const SafeZoneDaily: React.FC<DailyReelProps> = (props) => {
  useLoadFonts();
  return (
    <AnimatedStripeBackground>
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 190,
          width: 1080,
          transformOrigin: 'top center',
          transform: 'scale(0.91)',
        }}
      >
        <CoverCard product={props} isStill />
      </div>
      <DisclaimerNote top={1330} />
      <Telop
        text={props.reason}
        appearAt={0}
        narrationFrames={120}
        top={1360}
        width={960}
        paddingRight={130}
        isStill
      />
      <ProgressSteps steps={['結論', '理由', '詳細']} active={1} />
      <SafeZoneOverlay />
    </AnimatedStripeBackground>
  );
};
