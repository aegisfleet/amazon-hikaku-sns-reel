import React from 'react';
import {
  Img,
  interpolate,
  interpolateColors,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import {ProductProps} from '../types';
import {FONT_FAMILY, GOLD, NAVY, RED, WHITE} from '../theme';
import {AudioWaveBars, DisclaimerNote, KineticWatermark} from './Motion';

const splitChunks = (text: string): string[] => {
  const parts = text.match(/[^、・。]+[、・。]?/g) ?? [text];
  if (parts.length > 1) return parts;
  const chars = [...text];
  const n = Math.min(4, Math.max(2, Math.ceil(chars.length / 8)));
  const size = Math.ceil(chars.length / n);
  return Array.from({length: n}, (_, i) =>
    chars.slice(i * size, (i + 1) * size).join(''),
  ).filter(Boolean);
};

/**
 * Act 3 (Honest Caveat / Comparison Perspective):
 * Builds credibility by surfacing a real limitation or trade-off, creating a
 * natural information gap that motivates viewers to check the full comparison
 * table on amazon-hikaku.com.
 */
export const CautionScene: React.FC<{
  product: ProductProps;
  caution: string;
  appearAt?: number;
  narrationFrames?: number;
  isStill?: boolean;
}> = ({
  product,
  caution,
  appearAt = 8,
  narrationFrames = 90,
  isStill = false,
}) => {
  const rawFrame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const frame = isStill ? appearAt + 24 : rawFrame;
  const clamp = {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  } as const;

  const pop = isStill
    ? 1
    : spring({
        frame,
        fps,
        config: {damping: 14, stiffness: 200, mass: 0.72},
        durationInFrames: 16,
      });

  const badgeShake =
    !isStill && frame >= 4 && frame < 16
      ? Math.sin((frame - 4) * 2.6) * 4 * (1 - (frame - 4) / 12)
      : 0;
  const cardTiltX = isStill ? 0 : interpolate(pop, [0, 1], [14, 0]);

  const chunks = splitChunks(caution);
  const safeSpan = Math.max(chunks.length * 14, narrationFrames);
  const perChunk = safeSpan / chunks.length;
  const narrationProgress = interpolate(
    frame,
    [appearAt, appearAt + safeSpan],
    [0, 1],
    clamp,
  );
  const isSpeaking = !isStill && narrationProgress > 0 && narrationProgress < 1;

  const em = [...caution].reduce(
    (acc, ch) => acc + (ch.charCodeAt(0) > 0xff ? 1 : 0.55),
    0,
  );
  const fontSize = em > 42 ? 36 : em > 28 ? 42 : 46;

  return (
    <div style={{position: 'absolute', inset: 0, fontFamily: FONT_FAMILY}}>
      {!isStill ? <KineticWatermark label="CHECK POINT" opacity={0.075} /> : null}

      {/* Compact product context header (keeps context without clutter) */}
      <div
        style={{
          position: 'absolute',
          left: 60,
          top: 234,
          width: 960,
          height: 112,
          borderRadius: 28,
          backgroundColor: WHITE,
          border: `4px solid ${NAVY}`,
          boxShadow: '0 8px 20px rgba(23,43,74,0.18)',
          padding: '0 28px',
          boxSizing: 'border-box',
          display: 'flex',
          alignItems: 'center',
          gap: 20,
        }}
      >
        <Img
          src={staticFile(product.illustration)}
          style={{width: 80, height: 80, objectFit: 'contain', flexShrink: 0}}
        />
        <div
          style={{
            flex: 1,
            color: NAVY,
            fontWeight: 800,
            fontSize: 32,
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
        >
          {product.name1}
        </div>
        <div
          style={{
            backgroundColor: RED,
            color: WHITE,
            fontWeight: 800,
            fontSize: 30,
            padding: '10px 22px',
            borderRadius: 999,
            flexShrink: 0,
          }}
        >
          {product.score}点
        </div>
      </div>

      {/* Section pill: ただし注意点 (with entrance micro-shake) */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 382,
          width: 1080,
          display: 'flex',
          justifyContent: 'center',
          transform: `translateX(${badgeShake}px) scale(${interpolate(pop, [0, 1], [0.85, 1])})`,
        }}
      >
        <div
          style={{
            backgroundColor: RED,
            color: WHITE,
            fontWeight: 800,
            fontSize: 40,
            padding: '14px 44px',
            borderRadius: 999,
            border: `4px solid ${WHITE}`,
            boxShadow: '0 10px 24px rgba(232,49,60,0.34)',
            display: 'flex',
            alignItems: 'center',
            gap: 14,
          }}
        >
          <span>⚠ ただし注意点も</span>
          <AudioWaveBars active={isSpeaking} color={GOLD} height={24} />
        </div>
      </div>

      {/* Pochi check pose (centered) */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 486,
          width: 1080,
          display: 'flex',
          justifyContent: 'center',
        }}
      >
        <Img
          src={staticFile('pochi-check.webp')}
          style={{
            width: 440,
            height: 490,
            objectFit: 'contain',
            borderRadius: 32,
            border: `5px solid ${NAVY}`,
            boxShadow: '0 12px 26px rgba(23,43,74,0.22)',
            transform: `translateY(${interpolate(pop, [0, 1], [28, 0])}px)`,
          }}
        />
      </div>

      <DisclaimerNote top={1004} />

      {/* Honest caveat card (symmetrical, hazard top accent bar, 3D perspective entrance) */}
      <div
        style={{
          position: 'absolute',
          left: 60,
          top: 1038,
          width: 960,
          backgroundColor: NAVY,
          borderRadius: 32,
          border: `5px solid ${RED}`,
          padding: '40px 64px 40px',
          boxSizing: 'border-box',
          boxShadow: '0 14px 32px rgba(23,43,74,0.32)',
          overflow: 'hidden',
          textAlign: 'center',
          transform: `perspective(1200px) rotateX(${cardTiltX}deg) translateY(${interpolate(pop, [0, 1], [32, 0])}px)`,
        }}
      >
        {/* Red/Gold hazard accent stripe along top edge */}
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: 0,
            height: 12,
            backgroundImage: `repeating-linear-gradient(-45deg, ${RED}, ${RED} 14px, ${GOLD} 14px, ${GOLD} 28px)`,
          }}
        />

        <div
          style={{
            color: WHITE,
            fontWeight: 700,
            fontSize,
            lineHeight: 1.42,
          }}
        >
          {chunks.map((chunk, i) => {
            const start = appearAt + i * perChunk;
            const end = start + perChunk;
            const isActive = frame >= start && frame < end;
            const color = isActive
              ? GOLD
              : frame >= end
                ? interpolateColors(frame, [end, end + 8], [GOLD, WHITE])
                : WHITE;
            return (
              <span
                key={i}
                style={{
                  display: 'inline-block',
                  color,
                  textDecoration: isActive ? 'underline' : 'none',
                  textDecorationColor: GOLD,
                  textDecorationThickness: 4,
                  textUnderlineOffset: 6,
                }}
              >
                {chunk}
              </span>
            );
          })}
        </div>

        {/* Slim narration timeline progress bar */}
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 0,
            height: 8,
            backgroundColor: 'rgba(255,255,255,0.14)',
          }}
        >
          <div
            style={{
              height: '100%',
              width: `${narrationProgress * 100}%`,
              backgroundColor: RED,
              borderRadius: '0 4px 4px 0',
            }}
          />
        </div>
      </div>

      {/* Bridge to site comparison */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 1372,
          width: 1080,
          textAlign: 'center',
          color: NAVY,
          fontWeight: 800,
          fontSize: 32,
        }}
      >
        他の候補との比較もチェックしておこう ↓
      </div>
    </div>
  );
};
