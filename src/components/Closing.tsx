import React from 'react';
import {
  Img,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import {FONT_FAMILY, GOLD, NAVY, SITE_NAME, WHITE} from '../theme';
import {BookmarkIcon} from './Engagement';
import {
  ConfettiBurst,
  DisclaimerNote,
  KineticWatermark,
  RadialSunburst,
  SparkleCluster,
  TapRipple,
} from './Motion';

/**
 * Closing: Energetic Pochi point pose + rotating sunburst + confetti +
 * symmetrically centered CTA card with TapRipple and bouncing arrow
 * to drive profile link clicks.
 */
export const Closing: React.FC<{text: string; isStill?: boolean}> = ({
  text,
  isStill = false,
}) => {
  const rawFrame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const frame = isStill ? 45 : rawFrame;
  const clamp = {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  } as const;

  const pop = isStill
    ? 1
    : spring({
        frame,
        fps,
        config: {damping: 13, stiffness: 200, mass: 0.78},
        durationInFrames: 18,
      });
  const opacity = isStill ? 1 : interpolate(frame, [0, 8], [0, 1], clamp);
  const scale = isStill ? 1 : interpolate(pop, [0, 1], [0.9, 1.02]);
  const pochiY = interpolate(pop, [0, 1], [64, 0]);
  const pochiHop = isStill ? 0 : -Math.abs(Math.sin(frame / 7)) * 12;
  const arrowBounce = isStill ? 0 : Math.abs(Math.sin(frame / 5)) * 10;
  const cardTiltX = isStill ? 0 : interpolate(frame, [4, 18], [16, 0], clamp);

  // Fit cleanly inside symmetrical 832px text area (960 - 64*2).
  const lines = text.match(/[^。]+。?/g)?.filter(Boolean) ?? [text];
  const emWidth = (s: string) =>
    [...s].reduce((acc, ch) => acc + (ch.charCodeAt(0) > 0xff ? 1 : 0.55), 0);
  const fontSize = Math.min(
    40,
    Math.floor(800 / Math.max(...lines.map(emWidth))),
  );

  return (
    <div style={{position: 'absolute', inset: 0, opacity}}>
      {!isStill ? (
        <>
          <KineticWatermark label="DETAIL" opacity={0.075} />
          <RadialSunburst cx={540} cy={670} radius={620} color={WHITE} opacity={0.32} rays={18} speed={0.7} />
          <ConfettiBurst cx={540} cy={620} startFrame={6} count={28} spread={480} zIndex={0} />
        </>
      ) : null}

      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 224,
          width: 1080,
          display: 'flex',
          justifyContent: 'center',
        }}
      >
        <Img
          src={staticFile('pochi-point.webp')}
          style={{
            width: 740,
            height: 890,
            objectFit: 'contain',
            borderRadius: 34,
            border: `5px solid ${NAVY}`,
            boxShadow: '0 14px 32px rgba(23,43,74,0.24)',
            boxSizing: 'border-box',
            transform: `translateY(${pochiY + pochiHop}px) scale(${scale})`,
          }}
        />
      </div>

      <DisclaimerNote top={1142} />

      <div
        style={{
          position: 'absolute',
          left: 60,
          top: 1176,
          width: 960,
          backgroundColor: NAVY,
          borderRadius: 30,
          border: `4px solid ${GOLD}`,
          padding: '32px 64px',
          boxShadow: '0 14px 32px rgba(23,43,74,0.32)',
          boxSizing: 'border-box',
          textAlign: 'center',
          transform: `perspective(1200px) rotateX(${cardTiltX}deg) translateY(${isStill ? 0 : interpolate(frame, [4, 16], [36, 0], clamp)}px)`,
          opacity: isStill ? 1 : interpolate(frame, [4, 14], [0, 1], clamp),
        }}
      >
        <div
          style={{
            color: WHITE,
            fontFamily: FONT_FAMILY,
            fontWeight: 700,
            fontSize,
            lineHeight: 1.45,
          }}
        >
          {lines.map((line, i) => (
            <div
              key={i}
              style={{
                transform: `translateY(${isStill ? 0 : interpolate(frame, [10 + i * 6, 20 + i * 6], [14, 0], clamp)}px)`,
                opacity: isStill
                  ? 1
                  : interpolate(frame, [10 + i * 6, 18 + i * 6], [0, 1], clamp),
              }}
            >
              {line}
            </div>
          ))}
        </div>
        {/* Gold underline sweep (perfectly centered) */}
        <div
          style={{
            height: 6,
            borderRadius: 3,
            backgroundColor: GOLD,
            margin: '16px auto 0',
            width: `${isStill ? 66 : interpolate(frame, [18, 36], [0, 66], clamp)}%`,
          }}
        />
        {/* Save prompt (2026-12-13): display-only, narration unchanged */}
        <div
          style={{
            marginTop: 18,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 10,
            color: GOLD,
            fontFamily: FONT_FAMILY,
            fontWeight: 800,
            fontSize: 32,
            opacity: isStill
              ? 1
              : interpolate(frame, [22, 32], [0, 1], clamp),
            transform: `translateY(${isStill ? 0 : interpolate(frame, [22, 34], [14, 0], clamp)}px)`,
          }}
        >
          <BookmarkIcon size={30} />
          <span>買う前に保存して、比較してね</span>
        </div>
        {/* Centered CTA pill with TapRipple cue */}
        <div
          style={{
            marginTop: 16,
            display: 'flex',
            justifyContent: 'center',
          }}
        >
          <div
            style={{
              position: 'relative',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 12,
              backgroundColor: 'rgba(255,211,77,0.14)',
              border: `3px solid ${GOLD}`,
              borderRadius: 999,
              padding: '12px 34px',
              color: GOLD,
              fontFamily: FONT_FAMILY,
              fontWeight: 800,
              fontSize: 34,
            }}
          >
            {!isStill ? <TapRipple color={GOLD} /> : null}
            <span>{SITE_NAME}</span>
            <span
              style={{
                display: 'inline-block',
                transform: `translateX(${arrowBounce}px)`,
              }}
            >
              ▶
            </span>
          </div>
        </div>
      </div>

      {!isStill ? (
        <SparkleCluster cx={540} cy={1260} spread={220} startFrame={12} color={GOLD} />
      ) : null}
    </div>
  );
};
