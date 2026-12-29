import React from 'react';
import {
  Img,
  OffthreadVideo,
  interpolate,
  interpolateColors,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import {FONT_FAMILY, GOLD, NAVY, RED, WHITE} from '../theme';
import {
  DisclaimerNote,
  KineticWatermark,
  RadialSunburst,
  SparkleCluster,
} from './Motion';
import {FollowPill} from './Engagement';
import {PochiBadge} from './PochiBadge';
import {Starburst} from './Starburst';

/**
 * Tokenize hook headline: **emphasis** in GOLD, '?' in RED, rest plain.
 * Emphasis is opt-in via props hook markup, e.g. "**2人協力**の3Dアクションは？".
 */
const tokenizeHook = (text: string) => {
  const regex = /(\*\*[^*]+\*\*|[？?])/g;
  const tokens: {text: string; kind: 'em' | 'q' | 'plain'}[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null = regex.exec(text);
  while (match !== null) {
    if (match.index > lastIndex) {
      tokens.push({text: text.slice(lastIndex, match.index), kind: 'plain'});
    }
    const val = match[0];
    if (val.startsWith('**')) {
      tokens.push({text: val.slice(2, -2), kind: 'em'});
    } else {
      tokens.push({text: val, kind: 'q'});
    }
    lastIndex = match.index + val.length;
    match = regex.exec(text);
  }
  if (lastIndex < text.length) {
    tokens.push({text: text.slice(lastIndex), kind: 'plain'});
  }
  return tokens;
};

/**
 * Act 1 (Hook): High-impact scroll-stopper combining:
 *  - Kinetic typography: auto-highlights numbers/units in GOLD & '？' in RED
 *  - 問いかけズーム + 3D perspective entrance on the question card
 *  - ぼかし→ピント + 一瞬ズームイン + 3D product tilt with AF focus corners
 *  - 数字ドン出し: oversized real score starburst with sunburst, impact ring & sparkles
 */
export const HookScene: React.FC<{
  category: string;
  hook: string;
  illustration: string;
  /** Generated hook clip; replaces the illustration in the teaser frame. */
  hookVideo?: string;
  score: number;
  frames: number;
  isStill?: boolean;
}> = ({category, hook, illustration, hookVideo, score, frames, isStill = false}) => {
  const rawFrame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const frame = isStill ? 24 : rawFrame;
  const clamp = {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  } as const;

  const pop = isStill
    ? 1
    : spring({
        frame,
        fps,
        config: {damping: 12, stiffness: 220, mass: 0.72},
        durationInFrames: 16,
      });

  // 問いかけズーム + 3D perspective tilt entrance
  const cardEntranceZoom = isStill
    ? 1
    : interpolate(frame, [0, 8, 16], [1.24, 0.98, 1.0], clamp);
  const cardTiltX = isStill
    ? 0
    : interpolate(pop, [0, 1], [16, 0]);
  const continuousZoom = isStill
    ? 1
    : interpolate(frame, [16, Math.max(17, frames)], [1.0, 1.05], clamp);

  // ぼかし→ピント + 一瞬ズームイン + gentle 3D showcase tilt
  const illBlur = isStill ? 0 : interpolate(frame, [0, 14], [11, 0], clamp);
  const illScale = isStill
    ? 1.02
    : interpolate(frame, [0, 10, 18], [1.36, 0.98, 1.02], clamp);
  const illRotateY = isStill ? 0 : Math.sin(frame / 16) * 5;
  const cornerSpread = isStill ? 0 : interpolate(frame, [0, 14], [24, 0], clamp);
  const cornerColor = isStill
    ? NAVY
    : interpolateColors(frame, [11, 15, 22], [NAVY, GOLD, NAVY]);

  // 数字ドン出し (score starburst pops at 1.65x -> 1.0x with impact ring)
  const starPop = isStill
    ? 1
    : spring({
        frame: frame - 4,
        fps,
        config: {damping: 11, stiffness: 210, mass: 0.7},
        durationInFrames: 18,
      });
  const starScale = isStill
    ? 1
    : interpolate(starPop, [0, 1], [1.65, 1]);
  const starWobble = isStill ? 0 : Math.sin(frame / 9) * 3;
  const ringProgress = isStill ? 1 : interpolate(frame, [10, 24], [0, 1], clamp);
  const ringOpacity = isStill
    ? 0
    : interpolate(frame, [10, 14, 24], [0, 0.85, 0], clamp);

  // Bottom bar slides in swiftly from left
  const barX = isStill ? 0 : interpolate(pop, [0, 1], [-180, 0]);
  const qBounce = isStill ? 0 : Math.sin(frame / 6) * 6;

  const em = [...hook].reduce(
    (acc, ch) => acc + (ch.charCodeAt(0) > 0xff ? 1 : 0.55),
    0,
  );
  const hookFontSize = em > 28 ? 46 : em > 20 ? 52 : 60;
  const tokens = tokenizeHook(hook);

  return (
    <div style={{position: 'absolute', inset: 0, fontFamily: FONT_FAMILY}}>
      {!isStill ? <KineticWatermark label={`${score}PT`} opacity={0.075} /> : null}
      {/* Rotating sunburst behind the teaser product & score */}
      <RadialSunburst cx={540} cy={980} radius={580} color={WHITE} opacity={0.32} rays={18} speed={0.7} />

      {/* Category & investigation badge (centered) */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 248,
          width: 1080,
          display: 'flex',
          justifyContent: 'center',
          transform: `translateY(${interpolate(pop, [0, 1], [-20, 0])}px)`,
        }}
      >
        <div
          style={{
            backgroundColor: NAVY,
            color: GOLD,
            fontWeight: 800,
            fontSize: 34,
            padding: '13px 36px',
            borderRadius: 999,
            border: `4px solid ${GOLD}`,
            boxShadow: '0 8px 20px rgba(23,43,74,0.28)',
            whiteSpace: 'nowrap',
          }}
        >
          {category}選びで迷ったら
        </div>
      </div>

      {/* Main Hook Headline Card (問いかけズーム + Kinetic Typography) */}
      <div
        style={{
          position: 'absolute',
          left: 60,
          top: 354,
          width: 960,
          backgroundColor: NAVY,
          borderRadius: 36,
          border: `6px solid ${WHITE}`,
          padding: '40px 52px',
          boxSizing: 'border-box',
          boxShadow: '0 16px 38px rgba(23,43,74,0.36)',
          textAlign: 'center',
          transform: `perspective(1200px) rotateX(${cardTiltX}deg) scale(${cardEntranceZoom * continuousZoom})`,
        }}
      >
        <div
          style={{
            color: WHITE,
            fontWeight: 800,
            fontSize: hookFontSize,
            lineHeight: 1.36,
          }}
        >
          {tokens.map((tok, i) => {
            if (tok.kind === 'em') {
              // fontSize (not transform scale) so the enlarged glyphs reserve
              // layout width and never overlap following text (2026-12-21).
              // Plain inline (not inline-block) so a long phrase can wrap.
              return (
                <span
                  key={i}
                  style={{
                    color: GOLD,
                    fontSize: '1.08em',
                    fontWeight: 900,
                    padding: '0 3px',
                    textShadow: '0 4px 12px rgba(255,211,77,0.35)',
                  }}
                >
                  {tok.text}
                </span>
              );
            }
            if (tok.kind === 'q') {
              return (
                <span
                  key={i}
                  style={{
                    color: RED,
                    display: 'inline-block',
                    fontSize: '1.16em',
                    marginLeft: 2,
                    marginRight: 2,
                    textShadow: `0 0 10px ${WHITE}`,
                    transform: `rotate(${qBounce}deg)`,
                  }}
                >
                  {tok.text}
                </span>
              );
            }
            return <React.Fragment key={i}>{tok.text}</React.Fragment>;
          })}
        </div>
      </div>

      {/* Teaser product frame (ぼかし→ピント + 3D tilt + AF corners) */}
      <div
        style={{
          position: 'absolute',
          left: 150,
          top: 752,
          width: 780,
          height: 446,
          borderRadius: 32,
          backgroundColor: WHITE,
          border: `5px solid ${NAVY}`,
          boxShadow: '0 16px 34px rgba(23,43,74,0.26)',
          overflow: 'hidden',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {hookVideo && !isStill ? (
          <OffthreadVideo
            src={staticFile(hookVideo)}
            muted
            startFrom={18}
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              objectFit: 'cover',
            }}
          />
        ) : (
          <Img
            src={staticFile(illustration)}
            style={{
              maxWidth: 670,
              maxHeight: 396,
              objectFit: 'contain',
              filter: `blur(${illBlur}px) drop-shadow(${-illRotateY * 2}px 14px 18px rgba(23,43,74,0.22))`,
              transform: `perspective(900px) rotateY(${illRotateY}deg) scale(${illScale})`,
            }}
          />
        )}
        {/* AF Focus Corner Marks */}
        {[
          {left: 22 - cornerSpread, top: 22 - cornerSpread, bt: true, bl: true},
          {right: 22 - cornerSpread, top: 22 - cornerSpread, bt: true, br: true},
          {left: 22 - cornerSpread, bottom: 22 - cornerSpread, bb: true, bl: true},
          {right: 22 - cornerSpread, bottom: 22 - cornerSpread, bb: true, br: true},
        ].map((c, idx) => (
          <div
            key={idx}
            style={{
              position: 'absolute',
              width: 30,
              height: 30,
              ...('left' in c ? {left: c.left} : {right: c.right}),
              ...('top' in c ? {top: c.top} : {bottom: c.bottom}),
              borderTop: c.bt ? `5px solid ${cornerColor}` : 'none',
              borderBottom: c.bb ? `5px solid ${cornerColor}` : 'none',
              borderLeft: c.bl ? `5px solid ${cornerColor}` : 'none',
              borderRight: c.br ? `5px solid ${cornerColor}` : 'none',
            }}
          />
        ))}
      </div>

      {/* Impact ring & sparkles around the big score starburst */}
      {ringOpacity > 0 ? (
        <div
          style={{
            position: 'absolute',
            left: 880 - 125,
            top: 775 - 125,
            width: 250,
            height: 250,
            borderRadius: '50%',
            border: `8px solid ${RED}`,
            boxSizing: 'border-box',
            opacity: ringOpacity,
            transform: `scale(${interpolate(ringProgress, [0, 1], [0.85, 1.65])})`,
            pointerEvents: 'none',
          }}
        />
      ) : null}
      <SparkleCluster cx={880} cy={775} spread={170} startFrame={8} color={GOLD} />

      {/* 数字ドン出し: Oversized real score starburst */}
      <Starburst
        score={score}
        rOut={124}
        style={{
          left: 880 - 124,
          top: 775 - 124,
          transform: `scale(${starScale}) rotate(${starWobble}deg)`,
          transformOrigin: '50% 50%',
          zIndex: 6,
        }}
      />

      {/* Series identity + follow prompt (opening seconds, 2026-12-13) */}
      <div
        style={{
          position: 'absolute',
          left: 230,
          top: 1246,
          width: 790,
          transform: `translateX(${barX}px)`,
        }}
      >
        <div
          style={{
            backgroundColor: GOLD,
            color: NAVY,
            fontWeight: 800,
            fontSize: 32,
            padding: '14px 24px',
            borderRadius: 999,
            border: `4px solid ${NAVY}`,
            boxShadow: '0 8px 18px rgba(23,43,74,0.22)',
            boxSizing: 'border-box',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 14,
            whiteSpace: 'nowrap',
          }}
        >
          <span>平日18時 Amazon商品を採点中</span>
          <FollowPill />
        </div>
      </div>

      <PochiBadge cx={154} cy={1278} d={124} tag="ポち" />
      <DisclaimerNote top={1424} />
    </div>
  );
};
