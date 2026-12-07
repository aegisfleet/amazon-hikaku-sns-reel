import React from 'react';
import {AbsoluteFill, Audio, Sequence, staticFile} from 'remotion';
import {Bgm} from './components/Bgm';
import {Closing} from './components/Closing';
import {CoverCard, useZoomProgress} from './components/CoverCard';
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
  return (
    <AbsoluteFill>
      {/* B-design cover readable from frame 0 (the hook) */}
      <div style={{position: 'absolute', left: 0, top: 140}}>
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
    </AbsoluteFill>
  );
};
