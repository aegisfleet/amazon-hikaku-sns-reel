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
import {ProgressSteps, ShineSweep} from './components/Motion';
import {Telop} from './components/Telop';
import {useLoadFonts} from './fonts';
import {stripeBackground} from './theme';
import {dailyTiming} from './timing';
import {DailyReelProps} from './types';

const MainSegment: React.FC<{props: DailyReelProps; frames: number}> = ({
  props,
  frames,
}) => {
  const zoom = useZoomProgress(frames);
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const enter = spring({
    frame,
    fps,
    config: {damping: 200},
    durationInFrames: 20,
  });
  return (
    <AbsoluteFill>
      {/* B-design cover readable from frame 0 (the hook) */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 140,
          transform: `translateY(${interpolate(enter, [0, 1], [30, 0])}px) scale(${interpolate(enter, [0, 1], [0.99, 1])})`,
        }}
      >
        <CoverCard product={props} zoom={zoom} />
      </div>
      <Telop text={props.reason} appearAt={12} top={1520} />
    </AbsoluteFill>
  );
};

/**
 * Daily reel (~15s): cover frame full-screen from frame 0 with a slow
 * illustration zoom, reason telop with narration, Pochi closing.
 * Narration never reads name/score/price — it explains the reason only.
 */
export const DailyReel: React.FC<DailyReelProps> = (props) => {
  useLoadFonts();
  const timing = props._timing ?? dailyTiming(null);
  const frame = useCurrentFrame();
  // Muted-viewing story position: 結論 (hook) → 理由 → 詳細 (closing).
  const activeStep = frame < 45 ? 0 : frame < timing.mainFrames ? 1 : 2;
  return (
    <AbsoluteFill style={{background: stripeBackground}}>
      <Sequence durationInFrames={timing.mainFrames}>
        <MainSegment props={props} frames={timing.mainFrames} />
      </Sequence>
      <Sequence from={timing.mainFrames} durationInFrames={timing.closingFrames}>
        <Closing text="詳しい調査はプロフィールのリンクから" />
      </Sequence>
      {props.narration ? (
        <Sequence from={12}>
          <Audio src={staticFile(props.narration)} />
        </Sequence>
      ) : null}
      <Bgm src={props.bgm} />
      <ShineSweep />
      <ProgressSteps steps={['結論', '理由', '詳細']} active={activeStep} />
    </AbsoluteFill>
  );
};
