import React from 'react';
import {
  AbsoluteFill,
  Audio,
  Img,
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
import {Lineup} from './components/Lineup';
import {
  AnimatedStripeBackground,
  CutInWipe,
  HookLabel,
  ShineSweep,
} from './components/Motion';
import {Telop} from './components/Telop';
import {useLoadFonts} from './fonts';
import {NAVY} from './theme';
import {WEEKLY_NARRATION_OFFSET, weeklyTiming} from './timing';
import {ProductProps, WeeklyReelProps} from './types';

const ProductSegment: React.FC<{
  product: ProductProps;
  frames: number;
  narrationFrames: number;
  index: number;
}> = ({product, frames, narrationFrames, index}) => {
  const zoom = useZoomProgress(frames);
  const pose = index % 2 === 0 ? 'pochi-point.webp' : 'pochi-check.webp';
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const enter = spring({
    frame,
    fps,
    config: {damping: 16, stiffness: 180},
    durationInFrames: 18,
  });
  const pipIn = spring({
    frame: frame - 6,
    fps,
    config: {damping: 13, stiffness: 190, mass: 0.75},
    durationInFrames: 20,
  });
  const pipBounce = Math.sin(frame / 7) * 8;
  const pipTilt = Math.sin(frame / 14) * 2.5;

  return (
    <AbsoluteFill>
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 175,
          width: 1080,
          transformOrigin: 'top center',
          transform: `translateY(${interpolate(enter, [0, 1], [32, 0])}px) scale(${interpolate(enter, [0, 1], [0.93, 0.94])})`,
        }}
      >
        <CoverCard product={product} zoom={zoom} />
      </div>
      <HookLabel text={`第${product.rank ?? index + 1}位`} top={104} />
      <Telop
        text={product.reason}
        appearAt={WEEKLY_NARRATION_OFFSET}
        narrationFrames={narrationFrames}
        top={1460}
        width={700}
      />
      {/* Pochi picture-in-picture, raised above bottom-right Reels UI */}
      <Img
        src={staticFile(pose)}
        style={{
          position: 'absolute',
          right: 48,
          bottom: 180,
          width: 224,
          height: 280,
          objectFit: 'contain',
          borderRadius: 24,
          border: `4px solid ${NAVY}`,
          boxSizing: 'border-box',
          filter: 'drop-shadow(0 8px 16px rgba(23,43,74,0.35))',
          transform: `translateY(${interpolate(pipIn, [0, 1], [64, 0]) + pipBounce}px) rotate(${pipTilt}deg)`,
          opacity: interpolate(frame, [6, 16], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          }),
        }}
      />
    </AbsoluteFill>
  );
};

/**
 * Weekly reel: best-N lineup hook with spotlight cycle, cut-in wipes between
 * ranks, narration-synced telops, and bouncy closing.
 */
export const WeeklyReel: React.FC<WeeklyReelProps> = (props) => {
  useLoadFonts();
  const timing =
    props._timing ??
    weeklyTiming(props.products.length, props.segmentDurations ?? []);
  const segments = props.narrationSegments ?? [];

  let cursor = 0;
  const hookFrom = cursor;
  cursor += timing.hookFrames;
  const productFrom = timing.productFrames.map((f) => {
    const from = cursor;
    cursor += f;
    return from;
  });
  const closingFrom = cursor;

  const narrationAt = (segmentIndex: number, from: number) =>
    segments[segmentIndex] ? (
      <Sequence key={segmentIndex} from={from + WEEKLY_NARRATION_OFFSET}>
        <Audio src={staticFile(segments[segmentIndex])} />
      </Sequence>
    ) : null;

  return (
    <AnimatedStripeBackground>
      <Sequence durationInFrames={timing.hookFrames}>
        <Lineup
          periodLabel={props.periodLabel}
          products={props.products}
          frames={timing.hookFrames}
        />
      </Sequence>
      {props.products.map((p, i) => (
        <Sequence
          key={i}
          from={productFrom[i]}
          durationInFrames={timing.productFrames[i]}
        >
          <ProductSegment
            product={p}
            frames={timing.productFrames[i]}
            narrationFrames={timing.productNarrationFrames[i]}
            index={i}
          />
        </Sequence>
      ))}
      <Sequence from={closingFrom} durationInFrames={timing.closingFrames}>
        <Closing text="詳しい調査はプロフィールのリンクから。毎週土曜に調査ベスト5を投稿中、フォローしてね" />
      </Sequence>

      {/* Diagonal cut-in wipes between segments */}
      {props.products.map((p, i) => (
        <Sequence
          key={`wipe-${i}`}
          from={Math.max(0, productFrom[i] - 7)}
          durationInFrames={14}
        >
          <CutInWipe
            label={`第${p.rank ?? i + 1}位！`}
            durationFrames={14}
          />
        </Sequence>
      ))}
      <Sequence from={Math.max(0, closingFrom - 7)} durationInFrames={14}>
        <CutInWipe label="まとめ" durationFrames={14} />
      </Sequence>

      {narrationAt(0, hookFrom)}
      {props.products.map((_, i) => narrationAt(i + 1, productFrom[i]))}
      {narrationAt(props.products.length + 1, closingFrom)}
      <Bgm src={props.bgm} />
      <ShineSweep />
    </AnimatedStripeBackground>
  );
};

/** Static cover image (<Still>) for WeeklyReel thumbnail export. */
export const WeeklyCover: React.FC<WeeklyReelProps> = (props) => {
  useLoadFonts();
  return (
    <AnimatedStripeBackground>
      <Lineup
        periodLabel={props.periodLabel}
        products={props.products}
        isStill
      />
    </AnimatedStripeBackground>
  );
};
