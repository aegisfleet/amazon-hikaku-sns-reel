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
 * Gently scrolling diagonal yellow stripe background (0.5px/frame)
 * so the canvas stays subtly alive without competing with foreground text.
 */
export const AnimatedStripeBackground: React.FC<{
  children?: React.ReactNode;
}> = ({children}) => {
  const frame = useCurrentFrame();
  const offset = (frame * 0.5) % STRIPE_HORIZONTAL_PERIOD;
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
 * Subtle single diagonal shine sweep every 5s.
 */
export const ShineSweep: React.FC = () => {
  const frame = useCurrentFrame();
  const cycle = 150; // 5s
  const p = (frame % cycle) / cycle;
  const x = interpolate(p, [0, 1], [-520, 1520]);
  const opacity = interpolate(p, [0, 0.18, 0.82, 1], [0, 0.35, 0.35, 0], {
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
          top: -240,
          bottom: -240,
          left: 0,
          width: 240,
          opacity,
          transform: `translateX(${x}px) rotate(18deg)`,
          background:
            'linear-gradient(90deg, rgba(255,255,255,0), rgba(255,255,255,0.3), rgba(255,255,255,0))',
        }}
      />
    </div>
  );
};

/**
 * Narrative progress for muted viewing: 結論 → 理由 → 詳細.
 * Positioned below top IG/Threads header (y >= 150).
 */
export const ProgressSteps: React.FC<{
  steps: string[];
  active: number;
  top?: number;
}> = ({steps, active, top = 152}) => (
  <div
    style={{
      position: 'absolute',
      left: 60,
      top,
      width: 960,
      height: 58,
      borderRadius: 29,
      backgroundColor: 'rgba(23,43,74,0.94)',
      boxShadow: '0 6px 18px rgba(23,43,74,0.24)',
      display: 'flex',
      alignItems: 'stretch',
      gap: 8,
      padding: 7,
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
            borderRadius: 22,
            backgroundColor: isActive ? GOLD : 'transparent',
            color: isActive ? NAVY : WHITE,
            fontWeight: 800,
            fontSize: 28,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 10,
            opacity: isActive ? 1 : 0.72,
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

/** Red stamp label (e.g. 第1位) that pops in crisply and settles. */
export const HookLabel: React.FC<{text: string; top?: number; isStill?: boolean}> = ({
  text,
  top = 150,
  isStill = false,
}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const progress = isStill ? 1 : spring({
    frame,
    fps,
    config: {damping: 13, stiffness: 210, mass: 0.7},
    durationInFrames: 18,
  });
  const scale = interpolate(progress, [0, 1], [0.55, 1]);
  const translateY = interpolate(progress, [0, 1], [-20, 0]);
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
        padding: '14px 36px',
        borderRadius: 999,
        border: `4px solid ${WHITE}`,
        boxShadow: '0 10px 24px rgba(23,43,74,0.34)',
        whiteSpace: 'nowrap',
      }}
    >
      {text}
    </div>
  );
};

/** Compact disclosure note inside the safe zone (PR / illustration / price). */
export const DisclaimerNote: React.FC<{top?: number}> = ({top = 1326}) => (
  <div
    style={{
      position: 'absolute',
      left: 72,
      top,
      color: NAVY,
      fontFamily: FONT_FAMILY,
      fontWeight: 700,
      fontSize: 21,
      lineHeight: 1,
      opacity: 0.85,
      whiteSpace: 'nowrap',
    }}
  >
    ※PR・画像はイメージイラストです・価格は調査時点
  </div>
);

/**
 * Crisp 8-frame (~0.27s) diagonal slash accent at segment boundaries.
 */
export const CutInWipe: React.FC<{
  durationFrames?: number;
}> = ({durationFrames = 8}) => {
  const frame = useCurrentFrame();
  if (frame < 0 || frame >= durationFrames) return null;
  const p = frame / durationFrames;
  const x = interpolate(p, [0, 1], [-420, 1320], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const opacity = interpolate(p, [0, 0.2, 0.8, 1], [0, 0.95, 0.95, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill style={{pointerEvents: 'none', overflow: 'hidden'}}>
      <div
        style={{
          position: 'absolute',
          top: -120,
          bottom: -120,
          left: 0,
          width: 240,
          opacity,
          transform: `translateX(${x}px) skewX(-12deg)`,
          backgroundColor: NAVY,
          borderLeft: `20px solid ${GOLD}`,
          borderRight: `14px solid ${RED}`,
          boxShadow: '0 0 28px rgba(23,43,74,0.35)',
        }}
      />
    </AbsoluteFill>
  );
};
