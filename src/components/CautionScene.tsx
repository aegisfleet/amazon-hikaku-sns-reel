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
import {DisclaimerNote} from './Motion';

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
        config: {damping: 16, stiffness: 190, mass: 0.75},
        durationInFrames: 16,
      });

  const chunks = splitChunks(caution);
  const safeSpan = Math.max(chunks.length * 14, narrationFrames);
  const perChunk = safeSpan / chunks.length;
  const narrationProgress = interpolate(
    frame,
    [appearAt, appearAt + safeSpan],
    [0, 1],
    clamp,
  );

  const em = [...caution].reduce(
    (acc, ch) => acc + (ch.charCodeAt(0) > 0xff ? 1 : 0.55),
    0,
  );
  const fontSize = em > 42 ? 36 : em > 28 ? 42 : 46;

  return (
    <div style={{position: 'absolute', inset: 0, fontFamily: FONT_FAMILY}}>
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

      {/* Section pill: ただし注意点 */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 382,
          width: 1080,
          display: 'flex',
          justifyContent: 'center',
          transform: `scale(${interpolate(pop, [0, 1], [0.85, 1])})`,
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
          }}
        >
          ⚠ ただし注意点も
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

      {/* Honest caveat card (symmetrical, centered text, narration-synced highlight) */}
      <div
        style={{
          position: 'absolute',
          left: 60,
          top: 1038,
          width: 960,
          backgroundColor: NAVY,
          borderRadius: 32,
          border: `5px solid ${RED}`,
          padding: '32px 64px 40px',
          boxSizing: 'border-box',
          boxShadow: '0 14px 32px rgba(23,43,74,0.32)',
          overflow: 'hidden',
          textAlign: 'center',
          transform: `translateY(${interpolate(pop, [0, 1], [32, 0])}px)`,
        }}
      >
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
          top: 1364,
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
