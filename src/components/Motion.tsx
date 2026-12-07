import React from 'react';
import {interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {FONT_FAMILY, GOLD, NAVY, RED, WHITE} from '../theme';

/**
 * Slow diagonal shine sweep across the striped background so the frame
 * never looks like a still image, even with the sound off.
 */
export const ShineSweep: React.FC = () => {
  const frame = useCurrentFrame();
  const cycle = 150; // 5s
  const p = (frame % cycle) / cycle;
  const x = interpolate(p, [0, 1], [-520, 1520]);
  const opacity = interpolate(p, [0, 0.18, 0.82, 1], [0, 0.5, 0.5, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  return (
    <div
      style={{
        position: 'absolute',
        top: -240,
        bottom: -240,
        left: 0,
        width: 280,
        opacity,
        transform: `translateX(${x}px) rotate(18deg)`,
        background:
          'linear-gradient(90deg, rgba(255,255,255,0), rgba(255,255,255,0.35), rgba(255,255,255,0))',
        pointerEvents: 'none',
      }}
    />
  );
};

/**
 * Narrative progress for muted viewing: 結論 → 理由 → 詳細.
 * The active step is highlighted so the story position is always clear.
 */
export const ProgressSteps: React.FC<{
  steps: string[];
  active: number;
  top?: number;
}> = ({steps, active, top = 34}) => (
  <div
    style={{
      position: 'absolute',
      left: 60,
      top,
      width: 960,
      height: 64,
      borderRadius: 32,
      backgroundColor: 'rgba(23,43,74,0.94)',
      display: 'flex',
      alignItems: 'stretch',
      gap: 8,
      padding: 8,
      boxSizing: 'border-box',
      fontFamily: FONT_FAMILY,
    }}
  >
    {steps.map((label, i) => (
      <div
        key={label}
        style={{
          flex: 1,
          borderRadius: 24,
          backgroundColor: i === active ? GOLD : 'transparent',
          color: i === active ? NAVY : WHITE,
          fontWeight: 800,
          fontSize: 30,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 10,
          opacity: i === active ? 1 : 0.75,
        }}
      >
        <span>{i + 1}</span>
        <span>{label}</span>
        {i < steps.length - 1 ? <span style={{opacity: 0.7}}>→</span> : null}
      </div>
    ))}
  </div>
);

/** Small red stamp label (e.g. 第1位) that pops in above the card. */
export const HookLabel: React.FC<{text: string; top?: number}> = ({
  text,
  top = 36,
}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const progress = spring({
    frame,
    fps,
    config: {damping: 13, stiffness: 190, mass: 0.7},
    durationInFrames: 22,
  });
  const scale = interpolate(progress, [0, 1], [0.6, 1]);
  const translateY = interpolate(progress, [0, 1], [-28, 0]);
  return (
    <div
      style={{
        position: 'absolute',
        left: '50%',
        top,
        transform: `translateX(-50%) translateY(${translateY}px) scale(${scale}) rotate(-2deg)`,
        backgroundColor: RED,
        color: WHITE,
        fontFamily: FONT_FAMILY,
        fontWeight: 800,
        fontSize: 38,
        lineHeight: 1,
        padding: '16px 34px',
        borderRadius: 999,
        border: `4px solid ${WHITE}`,
        boxShadow: '0 8px 20px rgba(23,43,74,0.35)',
        whiteSpace: 'nowrap',
      }}
    >
      {text}
    </div>
  );
};
