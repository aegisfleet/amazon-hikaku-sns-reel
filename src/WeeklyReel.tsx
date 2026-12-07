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
import {HookLabel, ShineSweep} from './components/Motion';
import {Telop} from './components/Telop';
import {useLoadFonts} from './fonts';
import {NAVY, stripeBackground} from './theme';
import {weeklyTiming} from './timing';
import {ProductProps, WeeklyReelProps} from './types';

const ProductSegment: React.FC<{
  product: ProductProps;
  frames: number;
  index: number;
}> = ({product, frames, index}) => {
  const zoom = useZoomProgress(frames);
  const pose = index % 2 === 0 ? 'pochi-point.webp' : 'pochi-check.webp';
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const enter = spring({
    frame,
    fps,
    config: {damping: 200},
    durationInFrames: 20,
  });
  const pipIn = spring({
    frame: frame - 10,
    fps,
    config: {damping: 16, stiffness: 170, mass: 0.8},
    durationInFrames: 24,
  });
  return (
    <AbsoluteFill>
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 140,
          transform: `translateY(${interpolate(enter, [0, 1], [30, 0])}px) scale(${interpolate(enter, [0, 1], [0.99, 1])})`,
        }}
      >
        <CoverCard product={product} zoom={zoom} />
      </div>
      <HookLabel text={`第${product.rank ?? index + 1}位`} />
      <Telop text={product.reason} appearAt={9} top={1520} width={720} />
      {/* Pochi picture-in-picture, bottom-right */}
      <Img
        src={staticFile(pose)}
        style={{
          position: 'absolute',
          right: 36,
          bottom: 28,
          width: 230,
          height: 290,
          objectFit: 'contain',
          borderRadius: 24,
          border: `4px solid ${NAVY}`,
          boxSizing: 'border-box',
          filter: 'drop-shadow(0 6px 14px rgba(23,43,74,0.35))',
          transform: `translateY(${interpolate(pipIn, [0, 1], [60, 0]) + Math.sin(frame / 9) * 6}px)`,
          opacity: interpolate(frame, [10, 20], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          }),
        }}
      />
    </AbsoluteFill>
  );
};

/**
 * Weekly reel (~30s) per reel-format.md: 0-3s best-N lineup hook,
 * per-product B cover + reason telop, closing with follow invitation.
 * narrationSegments align as [hook, product1..N, closing].
 */
export const WeeklyReel: React.FC<WeeklyReelProps> = (props) => {
  useLoadFonts();
  const timing =
    props._timing ?? weeklyTiming(props.products.length, []);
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
      <Sequence key={segmentIndex} from={from + 9}>
        <Audio src={staticFile(segments[segmentIndex])} />
      </Sequence>
    ) : null;

  return (
    <AbsoluteFill style={{background: stripeBackground}}>
      <Sequence durationInFrames={timing.hookFrames}>
        <Lineup periodLabel={props.periodLabel} products={props.products} />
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
            index={i}
          />
        </Sequence>
      ))}
      <Sequence from={closingFrom} durationInFrames={timing.closingFrames}>
        <Closing text="詳しい調査はプロフィールのリンクから。毎週土曜に調査ベスト5を投稿中、フォローしてね" />
      </Sequence>
      {narrationAt(0, hookFrom)}
      {props.products.map((_, i) => narrationAt(i + 1, productFrom[i]))}
      {narrationAt(props.products.length + 1, closingFrom)}
      <Bgm src={props.bgm} />
      <ShineSweep />
    </AbsoluteFill>
  );
};
