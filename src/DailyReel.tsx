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
import {CautionScene} from './components/CautionScene';
import {Closing} from './components/Closing';
import {CoverCard, useZoomProgress} from './components/CoverCard';
import {SavePill} from './components/Engagement';
import {HookScene} from './components/HookScene';
import {
  AnimatedStripeBackground,
  CameraShake,
  CutInWipe,
  DisclaimerNote,
  ImpactFlash,
  KineticWatermark,
  ProgressSteps,
  ShineSweep,
} from './components/Motion';
import {SafeZoneOverlay} from './components/SafeZoneOverlay';
import {Telop} from './components/Telop';
import {useLoadFonts} from './fonts';
import {SE_IMPACT, SE_POP, SE_SPARKLE, SE_WHOOSH} from './se';
import {FONT_FAMILY, GOLD, NAVY, RED, WHITE} from './theme';
import {Img} from 'remotion';
import {Starburst} from './components/Starburst';
import {dailyTiming} from './timing';
import {DailyReelProps, DailyTiming} from './types';

const NARRATION_VOLUME = 1.4;
const SE_VOLUME = 0.3;
const DEFAULT_DAILY_CTA =
  '採点内訳とライバル比較表はプロフィールのリンクから。毎日調査結果を投稿中、フォローしてね';

/** Resolve scene-aligned audio slots for DailyReel (supports 2..4 acts + legacy). */
export const resolveDailyAudio = (props: DailyReelProps) => {
  const hasHook = Boolean(props.hook && props.hook.trim().length > 0);
  const hasCaution = Boolean(props.caution && props.caution.trim().length > 0);
  const hasQuestion = Boolean(props.question && props.question.trim().length > 0);
  const segs = props.narrationSegments ?? [];
  const durs = props.segmentDurations ?? [];

  if (segs.length > 0 || durs.length > 0) {
    let idx = 0;
    const hookAudio = hasHook ? segs[idx] : undefined;
    const hookSec = hasHook ? (durs[idx] ?? null) : null;
    if (hasHook) idx += 1;

    const pointCount = Math.max(1, props.points?.length ?? 1);
    const pointAudios: (string | undefined)[] = [];
    const pointSecs: (number | null)[] = [];
    for (let i = 0; i < pointCount; i++) {
      pointAudios.push(segs[idx]);
      pointSecs.push(durs[idx] ?? null);
      idx += 1;
    }
    const reasonAudio = pointAudios[0] ?? props.narration;
    const reasonSec = pointSecs[0] ?? props.narrationSeconds ?? null;

    const cautionAudio = hasCaution ? segs[idx] : undefined;
    const cautionSec = hasCaution ? (durs[idx] ?? null) : null;
    if (hasCaution) idx += 1;

    const questionAudio = hasQuestion ? segs[idx] : undefined;
    const questionSec = hasQuestion ? (durs[idx] ?? null) : null;
    if (hasQuestion) idx += 1;

    const closingAudio = segs[idx];
    const closingSec = durs[idx] ?? null;

    return {
      hasHook,
      hasCaution,
      hasQuestion,
      hookAudio,
      reasonAudio,
      pointAudios,
      cautionAudio,
      questionAudio,
      closingAudio,
      slots: {
        hookSec,
        reasonSec,
        pointSecs: pointCount > 1 ? pointSecs : undefined,
        cautionSec,
        questionSec,
        closingSec,
      },
    };
  }

  return {
    hasHook,
    hasCaution,
    hasQuestion,
    hookAudio: undefined,
    reasonAudio: props.narration,
    pointAudios: [props.narration],
    cautionAudio: undefined,
    questionAudio: undefined,
    closingAudio: undefined,
    slots: {
      hookSec: null,
      reasonSec: props.narrationSeconds ?? null,
      cautionSec: null,
      questionSec: null,
      closingSec: null,
    },
  };
};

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
    config: {damping: 16, stiffness: 200},
    durationInFrames: 14,
  });
  // Current presentation point (for per-point visual variety, 2026-12-17:
  // same picture through all points bores viewers; rotate 引き→寄り→ポち).
  const points = props.points ?? [];
  const hasPoints =
    points.length > 1 && timing.pointFrames.length === points.length;
  let currentPoint = 0;
  let pointStart = 0;
  if (hasPoints) {
    let acc = 0;
    for (let i = 0; i < points.length; i++) {
      if (frame < acc + timing.pointFrames[i]) {
        currentPoint = i;
        pointStart = acc;
        break;
      }
      acc += timing.pointFrames[i];
      currentPoint = i;
      pointStart = acc - timing.pointFrames[i];
    }
  }
  const localFrame = frame - pointStart;
  const pointEnter = spring({
    frame: localFrame,
    fps,
    config: {damping: 15, stiffness: 190},
    durationInFrames: 14,
  });
  const variant = hasPoints ? currentPoint % 3 : 0;
  return (
    <AbsoluteFill>
      <KineticWatermark label={`${props.score}PT`} opacity={0.075} />
      {variant === 0 ? (
        <div
          key={`v0-${currentPoint}`}
          style={{
            position: 'absolute',
            left: 0,
            top: 190,
            width: 1080,
            transformOrigin: 'top center',
            transform: `translateY(${interpolate(enter, [0, 1], [18, 0])}px) scale(0.91)`,
          }}
        >
          <CoverCard product={props} zoom={zoom} />
        </div>
      ) : variant === 1 ? (
        // 寄り: illustration close-up filling the frame, slow pan
        <div
          key={`v1-${currentPoint}`}
          style={{
            position: 'absolute',
            left: 60,
            top: 230,
            width: 960,
            height: 980,
            borderRadius: 36,
            overflow: 'hidden',
            border: `8px solid ${NAVY}`,
            boxShadow: '0 24px 60px rgba(20,33,61,0.35)',
            transform: `translateY(${interpolate(pointEnter, [0, 1], [36, 0])}px)`,
            opacity: pointEnter,
            backgroundColor: WHITE,
          }}
        >
          <Img
            src={staticFile(props.illustration)}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              transform: `scale(${interpolate(localFrame, [0, timing.pointFrames[currentPoint] || 150], [1.25, 1.45])}) translateX(${interpolate(localFrame, [0, timing.pointFrames[currentPoint] || 150], [24, -24])}px)`,
            }}
          />
          <div
            style={{
              position: 'absolute',
              left: 28,
              bottom: 28,
              backgroundColor: NAVY,
              color: WHITE,
              fontFamily: FONT_FAMILY,
              fontWeight: 800,
              fontSize: 40,
              borderRadius: 999,
              padding: '10px 28px',
            }}
          >
            {props.name1}
            {props.name2 ? ` ${props.name2}` : ''}
          </div>
        </div>
      ) : (
        // ポち: mascot large + score, illustration as a small card
        <div
          key={`v2-${currentPoint}`}
          style={{
            position: 'absolute',
            left: 0,
            top: 230,
            width: 1080,
            height: 980,
            transform: `translateY(${interpolate(pointEnter, [0, 1], [36, 0])}px)`,
            opacity: pointEnter,
          }}
        >
          <Img
            src={staticFile('pochi-search.webp')}
            style={{
              position: 'absolute',
              left: 40,
              bottom: 0,
              width: 620,
              height: 880,
              objectFit: 'contain',
              borderRadius: 36,
              border: `8px solid ${NAVY}`,
            }}
          />
          <div
            style={{
              position: 'absolute',
              right: 70,
              top: 30,
              width: 380,
              height: 380,
              borderRadius: 32,
              overflow: 'hidden',
              border: `8px solid ${NAVY}`,
              backgroundColor: WHITE,
              transform: 'rotate(3deg)',
              boxShadow: '0 20px 50px rgba(20,33,61,0.3)',
            }}
          >
            <Img
              src={staticFile(props.illustration)}
              style={{width: '100%', height: '100%', objectFit: 'cover'}}
            />
          </div>
          <div style={{position: 'absolute', right: 400, top: 450}}>
            <Starburst score={props.score} rOut={150} />
          </div>
        </div>
      )}
      <SavePill top={1294} appearAt={timing.narrationStartFrame + 12} />
      <DisclaimerNote top={1330} />
      {(() => {
        const points = props.points ?? [];
        if (points.length > 1 && timing.pointFrames.length === points.length) {
          let start = 0;
          let current = points.length - 1;
          let currentStart = 0;
          for (let i = 0; i < points.length; i++) {
            if (frame < start + timing.pointFrames[i]) {
              current = i;
              currentStart = start;
              break;
            }
            start += timing.pointFrames[i];
            currentStart = start - timing.pointFrames[i];
          }
          const lead = current === 0 ? timing.narrationStartFrame : 6;
          return (
            <>
              <div
                style={{
                  position: 'absolute',
                  top: 1308,
                  left: 60,
                  backgroundColor: GOLD,
                  color: '#14213D',
                  fontWeight: 800,
                  fontSize: 34,
                  borderRadius: 999,
                  padding: '6px 22px',
                }}
              >
                おすすめ理由 {current + 1}/{points.length}
              </div>
              <Telop
                key={current}
                text={points[current]}
                appearAt={currentStart + lead}
                narrationFrames={Math.max(
                  1,
                  timing.pointFrames[current] - lead - 15,
                )}
                top={1360}
                width={960}
                paddingRight={48}
              />
            </>
          );
        }
        return (
          <Telop
            text={props.reason}
            appearAt={timing.narrationStartFrame}
            narrationFrames={timing.narrationFrames}
            top={1360}
            width={960}
            paddingRight={48}
          />
        );
      })()}
    </AbsoluteFill>
  );
};

/**
 * Daily reel (up to 4 acts) with pro motion graphics, BGM silence drop,
 * camera shake, impact flash, cut-in wipes, and synced SE:
 *   1. Hook (optional): 問いかけズーム + キネティック強調 + ぼかし→ピント + 数字ドン出し
 *   2. Conclusion & Reason: 一瞬無音→ドン + 3D product showcase + ScoreMeterRing + Confetti
 *   3. Honest Caveat (optional): 画面割り込み「ちょっと待って！」+ hazard caveat card
 *   4. Specific CTA: symmetrical centered closing + TapRipple directing to site comparison
 */
export const DailyReel: React.FC<DailyReelProps> = (props) => {
  useLoadFonts();
  const resolved = resolveDailyAudio(props);
  const timing =
    props._timing ??
    dailyTiming(
      resolved.hasHook,
      resolved.hasCaution,
      resolved.slots,
      resolved.hasQuestion,
    );
  const frame = useCurrentFrame();

  const hookFrom = 0;
  const mainFrom = timing.hookFrames;
  const cautionFrom = mainFrom + timing.mainFrames;
  const closingFrom = cautionFrom + timing.cautionFrames;

  const steps: string[] = [];
  if (resolved.hasHook) steps.push('悩み');
  steps.push('結論');
  if (resolved.hasCaution) steps.push('注意点');
  steps.push('詳細');

  let activeStep = 0;
  if (frame >= closingFrom) {
    activeStep = steps.length - 1;
  } else if (resolved.hasCaution && frame >= cautionFrom) {
    activeStep = steps.length - 2;
  } else if (frame >= mainFrom) {
    activeStep = resolved.hasHook ? 1 : 0;
  }

  const wipes: {at: number; label?: string; color?: string}[] = [];
  if (resolved.hasHook) {
    wipes.push({at: mainFrom, label: '結論！', color: GOLD});
  }
  if (resolved.hasCaution) {
    wipes.push({at: cautionFrom, label: 'ちょっと待って！', color: RED});
  }
  wipes.push({at: closingFrom});

  const shakeTriggers = [
    ...(resolved.hasHook ? [hookFrom + 8] : []),
    mainFrom + 6,
    ...(resolved.hasCaution ? [cautionFrom + 4] : []),
  ];
  const flashTriggers = resolved.hasHook ? [mainFrom] : [];

  return (
    <AnimatedStripeBackground>
      <CameraShake triggers={shakeTriggers}>
        {resolved.hasHook && timing.hookFrames > 0 ? (
          <Sequence from={hookFrom} durationInFrames={timing.hookFrames}>
            <HookScene
              category={props.category}
              hook={props.hook!}
              illustration={props.illustration}
              hookVideo={props.hookVideo}
              score={props.score}
              frames={timing.hookFrames}
            />
          </Sequence>
        ) : null}

        <Sequence from={mainFrom} durationInFrames={timing.mainFrames}>
          <MainSegment props={props} timing={timing} />
        </Sequence>

        {resolved.hasCaution && timing.cautionFrames > 0 ? (
          <Sequence from={cautionFrom} durationInFrames={timing.cautionFrames}>
            <CautionScene
              product={props}
              caution={props.caution!}
              appearAt={timing.cautionNarrationOffset}
              narrationFrames={timing.cautionNarrationFrames}
            />
          </Sequence>
        ) : null}

        <Sequence from={closingFrom} durationInFrames={timing.closingFrames}>
          <Closing
            text={props.ctaText ?? DEFAULT_DAILY_CTA}
            question={resolved.hasQuestion ? props.question : undefined}
            questionFrames={timing.questionFrames}
          />
        </Sequence>
      </CameraShake>

      {wipes.map((w, i) => (
        <Sequence key={`wipe-${i}`} from={Math.max(0, w.at - 5)} durationInFrames={10}>
          <CutInWipe label={w.label} accentColor={w.color} durationFrames={10} />
        </Sequence>
      ))}
      <ImpactFlash triggers={flashTriggers} />

      {/* Synced procedural sound effects (constant BGM preserved, 0.27s drop break before Conclusion) */}
      {resolved.hasHook ? (
        <>
          <Sequence from={hookFrom + 8} durationInFrames={15}>
            <Audio src={SE_IMPACT} volume={SE_VOLUME} />
          </Sequence>
          <Sequence from={hookFrom + 14} durationInFrames={10}>
            <Audio src={SE_POP} volume={SE_VOLUME * 0.8} />
          </Sequence>
        </>
      ) : null}
      <Sequence from={mainFrom + 6} durationInFrames={15}>
        <Audio src={SE_IMPACT} volume={SE_VOLUME} />
      </Sequence>
      <Sequence from={mainFrom + 16} durationInFrames={15}>
        <Audio src={SE_SPARKLE} volume={SE_VOLUME * 0.9} />
      </Sequence>
      {wipes.map((w, i) => (
        <Sequence key={`se-wipe-${i}`} from={Math.max(0, w.at - 4)} durationInFrames={12}>
          <Audio src={SE_WHOOSH} volume={SE_VOLUME} />
        </Sequence>
      ))}
      <Sequence from={closingFrom + 10} durationInFrames={15}>
        <Audio src={SE_SPARKLE} volume={SE_VOLUME * 0.85} />
      </Sequence>

      {resolved.hookAudio ? (
        <Sequence from={hookFrom + timing.hookNarrationOffset}>
          <Audio src={staticFile(resolved.hookAudio)} volume={NARRATION_VOLUME} />
        </Sequence>
      ) : null}
      {timing.pointFrames.length > 1
        ? resolved.pointAudios.map((audio, i) => {
            if (!audio) return null;
            const start =
              timing.pointFrames.slice(0, i).reduce((a, b) => a + b, 0) +
              (i === 0 ? timing.narrationStartFrame : 6);
            return (
              <Sequence key={i} from={mainFrom + start}>
                <Audio src={staticFile(audio)} volume={NARRATION_VOLUME} />
              </Sequence>
            );
          })
        : resolved.reasonAudio ? (
            <Sequence from={mainFrom + timing.narrationStartFrame}>
              <Audio
                src={staticFile(resolved.reasonAudio)}
                volume={NARRATION_VOLUME}
              />
            </Sequence>
          ) : null}
      {resolved.cautionAudio ? (
        <Sequence from={cautionFrom + timing.cautionNarrationOffset}>
          <Audio src={staticFile(resolved.cautionAudio)} volume={NARRATION_VOLUME} />
        </Sequence>
      ) : null}
      {resolved.questionAudio ? (
        <Sequence from={closingFrom + timing.questionNarrationOffset}>
          <Audio src={staticFile(resolved.questionAudio)} volume={NARRATION_VOLUME} />
        </Sequence>
      ) : null}
      {resolved.closingAudio ? (
        <Sequence from={closingFrom + timing.closingNarrationOffset}>
          <Audio src={staticFile(resolved.closingAudio)} volume={NARRATION_VOLUME} />
        </Sequence>
      ) : null}

      <Bgm src={props.bgm} />
      <ShineSweep />
      <ProgressSteps steps={steps} active={activeStep} />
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

/** QA Still: Daily main card + reason telop with IG/Threads overlay. */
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
      <SavePill top={1294} isStill />
      <DisclaimerNote top={1330} />
      <Telop
        text={props.reason}
        appearAt={0}
        narrationFrames={120}
        top={1360}
        width={960}
        paddingRight={48}
        isStill
      />
      <ProgressSteps steps={['悩み', '結論', '注意点', '詳細']} active={1} />
      <SafeZoneOverlay />
    </AnimatedStripeBackground>
  );
};

/** QA Still: Daily Act 1 hook with IG/Threads overlay. */
export const SafeZoneDailyHook: React.FC<DailyReelProps> = (props) => {
  useLoadFonts();
  return (
    <AnimatedStripeBackground>
      <HookScene
        category={props.category}
        hook={props.hook ?? `${props.category}選びで迷ったら？`}
        illustration={props.illustration}
        hookVideo={props.hookVideo}
        score={props.score}
        frames={72}
        isStill
      />
      <ProgressSteps steps={['悩み', '結論', '注意点', '詳細']} active={0} />
      <SafeZoneOverlay />
    </AnimatedStripeBackground>
  );
};

/** QA Still: Daily Act 3 honest caveat with IG/Threads overlay. */
export const SafeZoneDailyCaution: React.FC<DailyReelProps> = (props) => {
  useLoadFonts();
  return (
    <AnimatedStripeBackground>
      <CautionScene
        product={props}
        caution={props.caution ?? 'ただしバッテリー持ちは標準的。長時間の撮影は予備があると安心'}
        appearAt={0}
        narrationFrames={90}
        isStill
      />
      <ProgressSteps steps={['悩み', '結論', '注意点', '詳細']} active={2} />
      <SafeZoneOverlay />
    </AnimatedStripeBackground>
  );
};
