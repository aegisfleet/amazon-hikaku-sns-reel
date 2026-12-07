import React from 'react';
import {
  Img,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import {FONT_FAMILY, GOLD, NAVY, RED, WHITE} from '../theme';
import {DisclaimerNote} from './Motion';
import {PochiBadge} from './PochiBadge';

/**
 * Act 1 (Hook): Single high-impact question/angle to stop scrolling.
 * - Keeps the screen clean (1 message + teaser product visual + score tease).
 * - Uses gentle 問いかけズーム (1.0 -> 1.07) so the hook feels alive from frame 0.
 * - Strictly centered and symmetrical.
 */
export const HookScene: React.FC<{
  category: string;
  hook: string;
  illustration: string;
  score: number;
  frames: number;
  isStill?: boolean;
}> = ({category, hook, illustration, score, frames, isStill = false}) => {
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
        config: {damping: 14, stiffness: 200, mass: 0.75},
        durationInFrames: 16,
      });

  // 問いかけズーム: slow zoom-in on the hook headline
  const zoom = isStill
    ? 1
    : interpolate(frame, [0, Math.max(1, frames)], [1.0, 1.06], clamp);
  const illScale = isStill
    ? 1.04
    : interpolate(frame, [0, Math.max(1, frames)], [1.12, 1.0], clamp);

  const em = [...hook].reduce(
    (acc, ch) => acc + (ch.charCodeAt(0) > 0xff ? 1 : 0.55),
    0,
  );
  const hookFontSize = em > 28 ? 46 : em > 20 ? 52 : 60;

  return (
    <div style={{position: 'absolute', inset: 0, fontFamily: FONT_FAMILY}}>
      {/* Category & investigation badge (centered) */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 256,
          width: 1080,
          display: 'flex',
          justifyContent: 'center',
          transform: `translateY(${interpolate(pop, [0, 1], [-18, 0])}px)`,
        }}
      >
        <div
          style={{
            backgroundColor: NAVY,
            color: GOLD,
            fontWeight: 800,
            fontSize: 34,
            padding: '14px 36px',
            borderRadius: 999,
            border: `4px solid ${GOLD}`,
            boxShadow: '0 8px 20px rgba(23,43,74,0.28)',
            whiteSpace: 'nowrap',
          }}
        >
          {category}選びで迷ったら
        </div>
      </div>

      {/* Main Hook Headline Card (1 message, centered, 問いかけズーム) */}
      <div
        style={{
          position: 'absolute',
          left: 60,
          top: 368,
          width: 960,
          backgroundColor: NAVY,
          borderRadius: 36,
          border: `6px solid ${WHITE}`,
          padding: '44px 56px',
          boxSizing: 'border-box',
          boxShadow: '0 16px 36px rgba(23,43,74,0.34)',
          textAlign: 'center',
          transform: `scale(${interpolate(pop, [0, 1], [0.92, 1]) * zoom})`,
        }}
      >
        <div
          style={{
            color: WHITE,
            fontWeight: 800,
            fontSize: hookFontSize,
            lineHeight: 1.38,
          }}
        >
          {hook}
        </div>
      </div>

      {/* Teaser product frame (slightly soft focus -> reveals in Act 2) */}
      <div
        style={{
          position: 'absolute',
          left: 160,
          top: 760,
          width: 760,
          height: 440,
          borderRadius: 32,
          backgroundColor: WHITE,
          border: `5px solid ${NAVY}`,
          boxShadow: '0 14px 30px rgba(23,43,74,0.22)',
          overflow: 'hidden',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Img
          src={staticFile(illustration)}
          style={{
            maxWidth: 660,
            maxHeight: 390,
            objectFit: 'contain',
            filter: 'blur(4px)',
            opacity: 0.92,
            transform: `scale(${illScale})`,
          }}
        />
        {/* Score teaser pill */}
        <div
          style={{
            position: 'absolute',
            right: 24,
            top: 24,
            backgroundColor: RED,
            color: WHITE,
            fontWeight: 800,
            fontSize: 38,
            padding: '14px 28px',
            borderRadius: 999,
            border: `4px solid ${WHITE}`,
            boxShadow: '0 8px 18px rgba(232,49,60,0.36)',
            transform: `scale(${interpolate(pop, [0, 1], [1.2, 1])})`,
          }}
        >
          独自評価 {score}点
        </div>
      </div>

      {/* Bottom expectation bar (centered, balanced) */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 1246,
          width: 1080,
          display: 'flex',
          justifyContent: 'center',
        }}
      >
        <div
          style={{
            backgroundColor: GOLD,
            color: NAVY,
            fontWeight: 800,
            fontSize: 34,
            padding: '16px 40px',
            borderRadius: 999,
            border: `4px solid ${NAVY}`,
            boxShadow: '0 8px 18px rgba(23,43,74,0.22)',
          }}
        >
          徹底比較で見つけた1台を紹介 ▶
        </div>
      </div>

      <PochiBadge cx={154} cy={1278} d={124} tag="ポち" />
      <DisclaimerNote top={1424} />
    </div>
  );
};
