import React from 'react';
import {AbsoluteFill, Audio, Img, Sequence, staticFile} from 'remotion';
import {Bgm} from './components/Bgm';
import {Closing} from './components/Closing';
import {CoverCard, useZoomProgress} from './components/CoverCard';
import {Lineup} from './components/Lineup';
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
  return (
    <AbsoluteFill>
      <div style={{position: 'absolute', left: 0, top: 140}}>
        <CoverCard product={product} zoom={zoom} />
      </div>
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
    </AbsoluteFill>
  );
};
