import React from 'react';
import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import {
  FONT_FAMILY,
  GOLD,
  NAVY,
  RED,
  WHITE,
  stripeBackground,
} from '../theme';

// 59px perpendicular stripe period -> 59 * sqrt(2) ~= 83.4386px horizontal period
const STRIPE_HORIZONTAL_PERIOD = 59 * Math.SQRT2;

/**
 * Continuously scrolling diagonal yellow stripe background so no frame
 * ever feels frozen.
 */
export const AnimatedStripeBackground: React.FC<{
  children?: React.ReactNode;
}> = ({children}) => {
  const frame = useCurrentFrame();
  const offset = (frame * 1.5) % STRIPE_HORIZONTAL_PERIOD;
  return (
    <AbsoluteFill
      style={{
        backgroundImage: stripeBackground,
        backgroundPosition: `${offset}px 0px`,
      }}
    >
      {children}
    </AbsoluteFill>
  );
};

/**
 * Diagonal twin-beam shine sweep across the frame every ~3.2s.
 */
export const ShineSweep: React.FC = () => {
  const frame = useCurrentFrame();
  const cycle = 96; // 3.2s
  const p = (frame % cycle) / cycle;
  const x = interpolate(p, [0, 1], [-560, 1580]);
  const opacity = interpolate(p, [0, 0.15, 0.85, 1], [0, 0.55, 0.55, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        overflow: 'hidden',
        pointerEvents: 'none',
      }}
    >
      <div
        style={{
          position: 'absolute',
          top: -280,
          bottom: -280,
          left: 0,
          width: 240,
          opacity,
          transform: `translateX(${x}px) rotate(18deg)`,
          background:
            'linear-gradient(90deg, rgba(255,255,255,0), rgba(255,255,255,0.36), rgba(255,255,255,0))',
        }}
      />
      <div
        style={{
          position: 'absolute',
          top: -280,
          bottom: -280,
          left: 0,
          width: 70,
          opacity: opacity * 0.8,
          transform: `translateX(${x - 160}px) rotate(18deg)`,
          background:
            'linear-gradient(90deg, rgba(255,255,255,0), rgba(255,255,255,0.45), rgba(255,255,255,0))',
        }}
      />
    </div>
  );
};

/**
 * Narrative progress for muted viewing: 結論 → 理由 → 詳細.
 * Positioned below the top Reels safe zone with subtle active pulse.
 */
export const ProgressSteps: React.FC<{
  steps: string[];
  active: number;
  top?: number;
}> = ({steps, active, top = 110}) => {
  const frame = useCurrentFrame();
  const pulse = 1 + Math.sin(frame / 7) * 0.025;
  return (
    <div
      style={{
        position: 'absolute',
        left: 60,
        top,
        width: 960,
        height: 64,
        borderRadius: 32,
        backgroundColor: 'rgba(23,43,74,0.94)',
        boxShadow: '0 6px 18px rgba(23,43,74,0.28)',
        display: 'flex',
        alignItems: 'stretch',
        gap: 8,
        padding: 8,
        boxSizing: 'border-box',
        fontFamily: FONT_FAMILY,
      }}
    >
      {steps.map((label, i) => {
        const isActive = i === active;
        return (
          <div
            key={label}
            style={{
              flex: 1,
              borderRadius: 24,
              backgroundColor: isActive ? GOLD : 'transparent',
              color: isActive ? NAVY : WHITE,
              fontWeight: 800,
              fontSize: 30,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 10,
              opacity: isActive ? 1 : 0.72,
              transform: isActive ? `scale(${pulse})` : 'scale(1)',
            }}
          >
            <span>{i + 1}</span>
            <span>{label}</span>
            {i < steps.length - 1 ? <span style={{opacity: 0.7}}>→</span> : null}
          </div>
        );
      })}
    </div>
  );
};

/** Red stamp label (e.g. 第1位) with pop-in + gentle lively wobble. */
export const HookLabel: React.FC<{text: string; top?: number}> = ({
  text,
  top = 104,
}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const progress = spring({
    frame,
    fps,
    config: {damping: 11, stiffness: 210, mass: 0.7},
    durationInFrames: 20,
  });
  const scale = interpolate(progress, [0, 1], [0.45, 1]);
  const translateY = interpolate(progress, [0, 1], [-32, 0]);
  const wobble = Math.sin(frame / 8) * 1.8;
  return (
    <div
      style={{
        position: 'absolute',
        left: '50%',
        top,
        transform: `translateX(-50%) translateY(${translateY}px) scale(${scale}) rotate(${-2.5 + wobble}deg)`,
        backgroundColor: RED,
        color: WHITE,
        fontFamily: FONT_FAMILY,
        fontWeight: 800,
        fontSize: 40,
        lineHeight: 1,
        padding: '16px 38px',
        borderRadius: 999,
        border: `4px solid ${WHITE}`,
        boxShadow: '0 10px 24px rgba(23,43,74,0.38)',
        whiteSpace: 'nowrap',
      }}
    >
      {text}
    </div>
  );
};

/**
 * Quick diagonal cut-in transition band (~0.4s) inspired by 画面割り込み.
 * Sweeps across the screen at segment boundaries to eliminate hard-cut flatness.
 */
export const CutInWipe: React.FC<{
  label?: string;
  durationFrames?: number;
}> = ({label, durationFrames = 14}) => {
  const frame = useCurrentFrame();
  if (frame < 0 || frame >= durationFrames) return null;
  const p = frame / durationFrames;
  const x = interpolate(p, [0, 0.45, 0.55, 1], [-1280, -80, 80, 1280], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const badgeOpacity = interpolate(p, [0.15, 0.35, 0.65, 0.85], [0, 1, 1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill style={{pointerEvents: 'none', overflow: 'hidden'}}>
      {/* Navy & gold slanted wipe */}
      <div
        style={{
          position: 'absolute',
          top: -120,
          bottom: -120,
          left: 0,
          width: 1180,
          transform: `translateX(${x}px) skewX(-10deg)`,
          backgroundColor: NAVY,
          borderLeft: `28px solid ${GOLD}`,
          borderRight: `28px solid ${RED}`,
          boxShadow: '0 0 40px rgba(23,43,74,0.45)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {label ? (
          <div
            style={{
              transform: 'skewX(10deg)',
              backgroundColor: GOLD,
              color: NAVY,
              fontFamily: FONT_FAMILY,
              fontWeight: 800,
              fontSize: 64,
              padding: '22px 54px',
              borderRadius: 999,
              border: `6px solid ${WHITE}`,
              boxShadow: '0 10px 28px rgba(0,0,0,0.28)',
              opacity: badgeOpacity,
              whiteSpace: 'nowrap',
            }}
          >
            {label}
          </div>
        ) : null}
      </div>
    </AbsoluteFill>
  );
};
