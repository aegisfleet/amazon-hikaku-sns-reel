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
import {SavePill} from './components/Engagement';
import {Lineup} from './components/Lineup';
import {
  AnimatedStripeBackground,
  CameraShake,
  CutInWipe,
  DisclaimerNote,
  HookLabel,
  ImpactFlash,
  KineticWatermark,
  ShineSweep,
} from './components/Motion';
import {SafeZoneOverlay} from './components/SafeZoneOverlay';
import {Telop} from './components/Telop';
import {useLoadFonts} from './fonts';
import {SE_IMPACT, SE_POP, SE_SPARKLE, SE_WHOOSH} from './se';
import {GOLD, NAVY, RED} from './theme';
import {WEEKLY_NARRATION_OFFSET, weeklyTiming} from './timing';
import {ProductProps, WeeklyReelProps} from './types';

const NARRATION_VOLUME = 1.4;
const SE_VOLUME = 0.3;

const ProductSegment: React.FC<{
  product: ProductProps;
  frames: number;
  narrationFrames: number;
  index: number;
  isStill?: boolean;
  variant?: 'best' | 'worst';
}> = ({product, frames, narrationFrames, index, isStill = false, variant = 'best'}) => {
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
        config: {damping: 16, stiffness: 200},
        durationInFrames: 14,
      });
  const pipIn = isStill
    ? 1
    : spring({
        frame: frame - 4,
        fps,
        config: {damping: 13, stiffness: 200, mass: 0.75},
        durationInFrames: 18,
      });
  const pipBounce = isStill ? 0 : Math.sin(frame / 8) * 6;
  const rank = product.rank ?? index + 1;

  return (
    <AbsoluteFill>
      {!isStill ? <KineticWatermark label={`NO.${rank}`} opacity={0.075} /> : null}
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 190,
          width: 1080,
          transformOrigin: 'top center',
          transform: `translateY(${interpolate(enter, [0, 1], [18, 0])}px) scale(0.91)`,
        }}
      >
        <CoverCard product={product} zoom={zoom} isStill={isStill} />
      </div>
      <HookLabel text={`第${rank}位`} top={148} isStill={isStill} />
      {rank === 1 ? (
        <SavePill
          text={variant === 'worst' ? '保存して回避してね' : undefined}
          top={1294}
          appearAt={WEEKLY_NARRATION_OFFSET + 12}
          isStill={isStill}
        />
      ) : null}
      <DisclaimerNote top={1330} />
      <Telop
        label={variant === 'worst' ? '✕ 低得点の理由' : undefined}
        text={product.reason}
        appearAt={isStill ? 0 : WEEKLY_NARRATION_OFFSET}
        narrationFrames={narrationFrames}
        top={1360}
        width={710}
        paddingRight={32}
        isStill={isStill}
      />
      {/* Pochi PiP aligned with card right edge (x=1020) */}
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
          transform: `translateY(${interpolate(pipIn, [0, 1], [44, 0]) + pipBounce}px)`,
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
 * Weekly reel: energetic lineup hook, countdown presentation from the
 * lowest rank up to Rank 1, punchy cut-in wipes between ranks,
 * impact flash + camera shake on the Rank 1 reveal,
 * synced procedural SE, and symmetrically centered closing CTA.
 */
export const WeeklyReel: React.FC<WeeklyReelProps> = (props) => {
  useLoadFonts();
  const timing =
    props._timing ??
    weeklyTiming(props.products.length, props.segmentDurations ?? []);
  const segments = props.narrationSegments ?? [];

  // Countdown presentation: introduce from the lowest rank up to Rank 1.
  // props.products and narrationSegments stay in rank order (1..N); only
  // the on-screen order is reversed, and each product keeps its own
  // narration segment and segment length.
  const order = props.products
    .map((p, i) => ({i, rank: p.rank ?? i + 1}))
    .sort((a, b) => b.rank - a.rank)
    .map(({i}) => i);

  let cursor = 0;
  const hookFrom = cursor;
  cursor += timing.hookFrames;
  const productFrom: number[] = new Array(props.products.length);
  for (const i of order) {
    productFrom[i] = cursor;
    cursor += timing.productFrames[i];
  }
  const closingFrom = cursor;

  const rank1Index = props.products.findIndex((p, i) => (p.rank ?? i + 1) === 1);
  const rank1From = rank1Index >= 0 ? productFrom[rank1Index] : undefined;
  const shakeTriggers = [
    hookFrom + 2,
    ...(rank1From ? [rank1From + 6] : []),
  ];
  const flashTriggers = rank1From ? [rank1From] : [];

  const narrationAt = (segmentIndex: number, from: number) =>
    segments[segmentIndex] ? (
      <Sequence key={segmentIndex} from={from + WEEKLY_NARRATION_OFFSET}>
        <Audio src={staticFile(segments[segmentIndex])} volume={NARRATION_VOLUME} />
      </Sequence>
    ) : null;

  return (
    <AnimatedStripeBackground>
      <CameraShake triggers={shakeTriggers}>
        <Sequence durationInFrames={timing.hookFrames}>
          <Lineup
            periodLabel={props.periodLabel}
            products={props.products}
            frames={timing.hookFrames}
            variant={props.variant}
          />
        </Sequence>
        {order.map((i, slot) => (
          <Sequence
            key={i}
            from={productFrom[i]}
            durationInFrames={timing.productFrames[i]}
          >
            <ProductSegment
              product={{
                ...props.products[i],
                rank: props.products[i].rank ?? i + 1,
              }}
              frames={timing.productFrames[i]}
              narrationFrames={timing.productNarrationFrames[i]}
              index={slot}
              variant={props.variant}
            />
          </Sequence>
        ))}
        <Sequence from={closingFrom} durationInFrames={timing.closingFrames}>
          <Closing
            text={
              props.closingText ??
              (props.variant === 'worst'
                ? '採点内訳と全商品の詳細比較はプロフィールのリンクから。毎週日曜にワースト5を投稿中、フォローしてね'
                : '採点内訳と全商品の詳細比較はプロフィールのリンクから。毎週土曜にベスト5を投稿中、フォローしてね')
            }
          />
        </Sequence>
      </CameraShake>

      {/* Punchy 10-frame cut-in wipes (accented for Rank 1) */}
      {props.products.map((p, i) => {
        const rank = p.rank ?? i + 1;
        return (
          <Sequence
            key={`wipe-${i}`}
            from={Math.max(0, productFrom[i] - 5)}
            durationInFrames={10}
          >
            <CutInWipe
              label={rank === 1 ? 'ついに第1位！' : undefined}
              accentColor={rank === 1 ? RED : GOLD}
              durationFrames={10}
            />
          </Sequence>
        );
      })}
      <Sequence from={Math.max(0, closingFrom - 5)} durationInFrames={10}>
        <CutInWipe durationFrames={10} />
      </Sequence>
      <ImpactFlash triggers={flashTriggers} />

      {/* Synced procedural sound effects */}
      <Sequence from={hookFrom + 2} durationInFrames={12}>
        <Audio src={SE_POP} volume={SE_VOLUME} />
      </Sequence>
      <Sequence from={hookFrom + 12} durationInFrames={15}>
        <Audio src={SE_SPARKLE} volume={SE_VOLUME * 0.85} />
      </Sequence>
      {props.products.map((p, i) => {
        const rank = p.rank ?? i + 1;
        return (
          <React.Fragment key={`se-${i}`}>
            <Sequence from={Math.max(0, productFrom[i] - 4)} durationInFrames={12}>
              <Audio src={SE_WHOOSH} volume={SE_VOLUME} />
            </Sequence>
            <Sequence from={productFrom[i] + 6} durationInFrames={15}>
              <Audio src={rank === 1 ? SE_IMPACT : SE_POP} volume={SE_VOLUME} />
            </Sequence>
          </React.Fragment>
        );
      })}
      <Sequence from={Math.max(0, closingFrom - 4)} durationInFrames={12}>
        <Audio src={SE_WHOOSH} volume={SE_VOLUME} />
      </Sequence>
      <Sequence from={closingFrom + 10} durationInFrames={15}>
        <Audio src={SE_SPARKLE} volume={SE_VOLUME * 0.85} />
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
        variant={props.variant}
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
          variant={props.variant}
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
        variant={props.variant}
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
