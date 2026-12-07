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
  DisclaimerNote,
  HookLabel,
  ShineSweep,
} from './components/Motion';
import {SafeZoneOverlay} from './components/SafeZoneOverlay';
import {Telop} from './components/Telop';
import {useLoadFonts} from './fonts';
import {NAVY} from './theme';
import {WEEKLY_NARRATION_OFFSET, weeklyTiming} from './timing';
import {ProductProps, WeeklyReelProps} from './types';

const NARRATION_VOLUME = 1.4;

const ProductSegment: React.FC<{
  product: ProductProps;
  frames: number;
  narrationFrames: number;
  index: number;
  isStill?: boolean;
}> = ({product, frames, narrationFrames, index, isStill = false}) => {
  const zoom = useZoomProgress(frames);
  const pose = index % 2 === 0 ? 'pochi-point.webp' : 'pochi-check.webp';
  const rawFrame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const frame = isStill ? 45 : rawFrame;
  const enter = isStill
    ? 1
    : spring({
        frame,
        fps,
        config: {damping: 20, stiffness: 190},
        durationInFrames: 14,
      });
  const pipIn = isStill
    ? 1
    : spring({
        frame: frame - 4,
        fps,
        config: {damping: 16, stiffness: 190, mass: 0.75},
        durationInFrames: 18,
      });
  const pipBreath = isStill ? 0 : Math.sin(frame / 14) * 3;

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
        <CoverCard product={product} zoom={zoom} isStill={isStill} />
      </div>
      <HookLabel text={`第${product.rank ?? index + 1}位`} top={148} isStill={isStill} />
      <DisclaimerNote top={1330} />
      <Telop
        text={product.reason}
        appearAt={isStill ? 0 : WEEKLY_NARRATION_OFFSET}
        narrationFrames={narrationFrames}
        top={1360}
        width={710}
        paddingRight={32}
        isStill={isStill}
      />
      {/* Pochi PiP aligned with card right edge (x=1020); face stays left of action column */}
      <Img
        src={staticFile(pose)}
        style={{
          position: 'absolute',
          left: 792,
          top: 1352,
          width: 228,
          height: 204,
          objectFit: 'contain',
          borderRadius: 22,
          border: `4px solid ${NAVY}`,
          boxSizing: 'border-box',
          filter: 'drop-shadow(0 8px 16px rgba(23,43,74,0.3))',
          transform: `translateY(${interpolate(pipIn, [0, 1], [32, 0]) + pipBreath}px)`,
          opacity: isStill
            ? 1
            : interpolate(frame, [4, 12], [0, 1], {
                extrapolateLeft: 'clamp',
                extrapolateRight: 'clamp',
              }),
        }}
      />
    </AbsoluteFill>
  );
};

/**
 * Weekly reel: best-N lineup hook readable from frame 0, crisp 8-frame slash
 * transitions, narration-synced telop highlights, and balanced full-width layout.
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
        <Audio src={staticFile(segments[segmentIndex])} volume={NARRATION_VOLUME} />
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
        <Closing text="採点内訳と全商品の詳細比較はプロフィールのリンクから。毎週土曜にベスト5を投稿中、フォローしてね" />
      </Sequence>

      {/* Lightweight 8-frame slash accents at segment boundaries */}
      {props.products.map((_, i) => (
        <Sequence
          key={`wipe-${i}`}
          from={Math.max(0, productFrom[i] - 4)}
          durationInFrames={8}
        >
          <CutInWipe durationFrames={8} />
        </Sequence>
      ))}
      <Sequence from={Math.max(0, closingFrom - 4)} durationInFrames={8}>
        <CutInWipe durationFrames={8} />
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

/** QA Still: Weekly product segment with IG/Threads safe-zone overlay. */
export const SafeZoneWeekly: React.FC<WeeklyReelProps> = (props) => {
  useLoadFonts();
  const first = props.products[0];
  return (
    <AnimatedStripeBackground>
      {first ? (
        <ProductSegment
          product={first}
          frames={120}
          narrationFrames={90}
          index={0}
          isStill
        />
      ) : null}
      <SafeZoneOverlay />
    </AnimatedStripeBackground>
  );
};

/** QA Still: Weekly lineup hook with IG/Threads safe-zone overlay. */
export const SafeZoneWeeklyHook: React.FC<WeeklyReelProps> = (props) => {
  useLoadFonts();
  return (
    <AnimatedStripeBackground>
      <Lineup
        periodLabel={props.periodLabel}
        products={props.products}
        isStill
      />
      <SafeZoneOverlay />
    </AnimatedStripeBackground>
  );
};

/** QA Still: Closing screen with IG/Threads safe-zone overlay. */
export const SafeZoneClosing: React.FC<{text?: string}> = ({
  text = '採点内訳と全商品の詳細比較はプロフィールのリンクから。毎週土曜にベスト5を投稿中、フォローしてね',
}) => {
  useLoadFonts();
  return (
    <AnimatedStripeBackground>
      <Closing text={text} isStill />
      <SafeZoneOverlay />
    </AnimatedStripeBackground>
  );
};
