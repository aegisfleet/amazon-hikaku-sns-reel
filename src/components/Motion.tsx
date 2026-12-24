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
 * Energetic scrolling diagonal yellow stripe background (0.9px/frame).
 */
export const AnimatedStripeBackground: React.FC<{
  children?: React.ReactNode;
}> = ({children}) => {
  const frame = useCurrentFrame();
  const offset = (frame * 0.9) % STRIPE_HORIZONTAL_PERIOD;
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
 * Subtle diagonal scrolling typographic watermark layered behind cards
 * to add motion-graphics depth without hurting foreground legibility.
 */
export const KineticWatermark: React.FC<{
  label?: string;
  opacity?: number;
}> = ({label = 'BEST PICK', opacity = 0.085}) => {
  const frame = useCurrentFrame();
  const text = `CHECK!  ★  ${label}  ★  AMAZON HIKAKU  ★  `;
  const repeated = `${text}${text}${text}`;
  const rows = [
    {top: 260, dir: 1, speed: 1.35},
    {top: 690, dir: -1, speed: 1.15},
    {top: 1120, dir: 1, speed: 1.45},
    {top: 1510, dir: -1, speed: 1.2},
  ];
  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        overflow: 'hidden',
        pointerEvents: 'none',
        zIndex: 0,
      }}
    >
      {rows.map((r, i) => {
        const shift = ((frame * r.speed) % 680) * r.dir;
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: -520,
              top: r.top,
              width: 2400,
              color: NAVY,
              opacity,
              fontFamily: FONT_FAMILY,
              fontWeight: 900,
              fontSize: 82,
              letterSpacing: 6,
              whiteSpace: 'nowrap',
              transform: `rotate(-11deg) translateX(${shift}px)`,
            }}
          >
            {repeated}
          </div>
        );
      })}
    </div>
  );
};

/**
 * Damped micro-camera shake triggered at specific impact frames
 * (e.g., score landing, conclusion drop, Rank 1 reveal).
 */
export const CameraShake: React.FC<{
  triggers: number[];
  intensity?: number;
  children: React.ReactNode;
}> = ({triggers, intensity = 1, children}) => {
  const frame = useCurrentFrame();
  let dx = 0;
  let dy = 0;
  let rot = 0;
  for (const t of triggers) {
    const rel = frame - t;
    if (rel >= 0 && rel < 10) {
      const decay = Math.pow(1 - rel / 10, 1.8) * intensity;
      dx += Math.sin(rel * 2.9) * 8 * decay;
      dy += Math.cos(rel * 3.7) * 6 * decay;
      rot += Math.sin(rel * 2.3) * 0.45 * decay;
    }
  }
  return (
    <AbsoluteFill
      style={{
        transform:
          dx !== 0 || dy !== 0 || rot !== 0
            ? `translate(${dx.toFixed(2)}px, ${dy.toFixed(2)}px) rotate(${rot.toFixed(2)}deg)`
            : undefined,
      }}
    >
      {children}
    </AbsoluteFill>
  );
};

/**
 * Crisp 5-frame white strobe impact flash at major transitions / drops.
 */
export const ImpactFlash: React.FC<{triggers: number[]}> = ({triggers}) => {
  const frame = useCurrentFrame();
  let opacity = 0;
  for (const t of triggers) {
    const rel = frame - t;
    if (rel >= 0 && rel < 6) {
      opacity = Math.max(
        opacity,
        interpolate(rel, [0, 1, 5], [0.52, 0.42, 0], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        }),
      );
    }
  }
  if (opacity <= 0.01) return null;
  return (
    <AbsoluteFill
      style={{
        backgroundColor: WHITE,
        opacity,
        pointerEvents: 'none',
        zIndex: 25,
      }}
    />
  );
};

const CONFETTI_COLORS = [GOLD, RED, WHITE, '#38BDF8', '#34D399'];

/**
 * Deterministic parabolic + 3D-spinning confetti burst around focal reveals.
 */
export const ConfettiBurst: React.FC<{
  cx: number;
  cy: number;
  startFrame?: number;
  count?: number;
  spread?: number;
  zIndex?: number;
}> = ({cx, cy, startFrame = 6, count = 24, spread = 240, zIndex = 9}) => {
  const frame = useCurrentFrame();
  const rel = frame - startFrame;
  if (rel < 0 || rel > 44) return null;

  const t = rel / 44;
  return (
    <div style={{position: 'absolute', inset: 0, pointerEvents: 'none', zIndex}}>
      {Array.from({length: count}, (_, i) => {
        const angle = (i / count) * Math.PI * 2 + (i % 3) * 0.14;
        const speed = spread * (0.65 + ((i * 37) % 10) * 0.06);
        const vx = Math.cos(angle) * speed;
        const vy = Math.sin(angle) * speed - 75;
        const x = cx + vx * t;
        const y = cy + vy * t + 210 * t * t;
        const rx = rel * (11 + (i % 4) * 5);
        const ry = rel * (14 + (i % 3) * 6);
        const rz = (i * 41 + rel * (i % 2 === 0 ? 8 : -8)) % 360;
        const opacity = interpolate(t, [0, 0.12, 0.72, 1], [0, 1, 1, 0], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        });
        const w = i % 3 === 0 ? 18 : 14;
        const h = i % 2 === 0 ? 10 : 14;
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: x - w / 2,
              top: y - h / 2,
              width: w,
              height: h,
              borderRadius: i % 4 === 0 ? '50%' : 3,
              backgroundColor: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
              opacity,
              boxShadow: '0 2px 5px rgba(23,43,74,0.22)',
              transform: `perspective(400px) rotateX(${rx}deg) rotateY(${ry}deg) rotateZ(${rz}deg)`,
            }}
          />
        );
      })}
    </div>
  );
};

/**
 * 5-bar mini audio visualizer synced to active narration segments.
 */
export const AudioWaveBars: React.FC<{
  active?: boolean;
  color?: string;
  height?: number;
}> = ({active = true, color = GOLD, height = 24}) => {
  const frame = useCurrentFrame();
  const phases = [0, 1.3, 2.5, 0.7, 1.9];
  return (
    <div
      style={{
        display: 'inline-flex',
        alignItems: 'flex-end',
        gap: 4,
        height,
      }}
    >
      {phases.map((phase, i) => {
        const level = active
          ? 0.25 + 0.75 * Math.abs(Math.sin(frame * 0.34 + phase))
          : 0.25;
        return (
          <div
            key={i}
            style={{
              width: 5,
              height: Math.max(5, Math.round(height * level)),
              borderRadius: 3,
              backgroundColor: color,
            }}
          />
        );
      })}
    </div>
  );
};

/**
 * Expanding concentric ripple ring cueing viewers to tap/click the CTA.
 */
export const TapRipple: React.FC<{
  color?: string;
  cycle?: number;
}> = ({color = GOLD, cycle = 46}) => {
  const frame = useCurrentFrame();
  const rings = [0, Math.floor(cycle / 2)];
  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        pointerEvents: 'none',
      }}
    >
      {rings.map((offset, i) => {
        const p = ((frame + offset) % cycle) / cycle;
        const scaleX = interpolate(p, [0, 1], [0.92, 1.22]);
        const scaleY = interpolate(p, [0, 1], [0.92, 1.55]);
        const opacity = interpolate(p, [0, 0.15, 1], [0, 0.65, 0], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        });
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              inset: 0,
              borderRadius: 999,
              border: `4px solid ${color}`,
              opacity,
              transform: `scale(${scaleX}, ${scaleY})`,
            }}
          />
        );
      })}
    </div>
  );
};

/**
 * Dynamic twin-beam diagonal shine sweep every 3.4s.
 */
export const ShineSweep: React.FC = () => {
  const frame = useCurrentFrame();
  const cycle = 102; // 3.4s
  const p = (frame % cycle) / cycle;
  const x = interpolate(p, [0, 1], [-560, 1580]);
  const opacity = interpolate(p, [0, 0.16, 0.84, 1], [0, 0.48, 0.48, 0], {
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
            'linear-gradient(90deg, rgba(255,255,255,0), rgba(255,255,255,0.34), rgba(255,255,255,0))',
        }}
      />
      <div
        style={{
          position: 'absolute',
          top: -280,
          bottom: -280,
          left: 0,
          width: 68,
          opacity: opacity * 0.85,
          transform: `translateX(${x - 150}px) rotate(18deg)`,
          background:
            'linear-gradient(90deg, rgba(255,255,255,0), rgba(255,255,255,0.45), rgba(255,255,255,0))',
        }}
      />
    </div>
  );
};

/**
 * Rotating radial sunburst / concentration rays behind featured products or CTAs
 * to evoke high-energy showcase / shopping excitement.
 */
export const RadialSunburst: React.FC<{
  cx?: number;
  cy?: number;
  radius?: number;
  color?: string;
  opacity?: number;
  rays?: number;
  speed?: number;
}> = ({
  cx = 540,
  cy = 600,
  radius = 650,
  color = GOLD,
  opacity = 0.28,
  rays = 16,
  speed = 0.55,
}) => {
  const frame = useCurrentFrame();
  const angle = (frame * speed) % 360;
  const step = 360 / rays;
  const slice = step * 0.42;

  return (
    <div
      style={{
        position: 'absolute',
        left: cx - radius,
        top: cy - radius,
        width: radius * 2,
        height: radius * 2,
        opacity,
        transform: `rotate(${angle}deg)`,
        pointerEvents: 'none',
      }}
    >
      <svg width={radius * 2} height={radius * 2} viewBox={`0 0 ${radius * 2} ${radius * 2}`}>
        {Array.from({length: rays}, (_, i) => {
          const a1 = ((i * step - slice / 2) * Math.PI) / 180;
          const a2 = ((i * step + slice / 2) * Math.PI) / 180;
          const x1 = radius + radius * Math.cos(a1);
          const y1 = radius + radius * Math.sin(a1);
          const x2 = radius + radius * Math.cos(a2);
          const y2 = radius + radius * Math.sin(a2);
          return (
            <polygon
              key={i}
              points={`${radius},${radius} ${x1},${y1} ${x2},${y2}`}
              fill={color}
            />
          );
        })}
      </svg>
    </div>
  );
};

/**
 * Sparkle star burst particles around focal numbers/prices/badges.
 */
export const SparkleCluster: React.FC<{
  cx: number;
  cy: number;
  spread?: number;
  startFrame?: number;
  color?: string;
}> = ({cx, cy, spread = 140, startFrame = 6, color = GOLD}) => {
  const frame = useCurrentFrame();
  const rel = frame - startFrame;
  if (rel < 0 || rel > 32) return null;

  const p = rel / 32;
  const angles = [0.2, 1.1, 2.0, 2.9, 3.8, 4.7, 5.5];

  return (
    <div style={{position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 8}}>
      {angles.map((a, i) => {
        const dist = interpolate(p, [0, 1], [20, spread * (0.75 + (i % 3) * 0.2)]);
        const x = cx + Math.cos(a) * dist;
        const y = cy + Math.sin(a) * dist;
        const scale = interpolate(p, [0, 0.25, 1], [0.2, 1.15, 0], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        });
        const rot = rel * (i % 2 === 0 ? 6 : -6);
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: x - 14,
              top: y - 14,
              width: 28,
              height: 28,
              color: i % 2 === 0 ? color : WHITE,
              fontSize: 28,
              lineHeight: 1,
              fontWeight: 800,
              textAlign: 'center',
              textShadow: '0 2px 6px rgba(23,43,74,0.35)',
              transform: `scale(${scale}) rotate(${rot}deg)`,
            }}
          >
            ✦
          </div>
        );
      })}
    </div>
  );
};

/**
 * Narrative progress for muted viewing: 悩み → 結論 → 注意点 → 詳細.
 * Positioned below top IG/Threads header (y >= 150).
 */
export const ProgressSteps: React.FC<{
  steps: string[];
  active: number;
  top?: number;
}> = ({steps, active, top = 152}) => {
  const frame = useCurrentFrame();
  const pulse = 1 + Math.sin(frame / 7) * 0.03;
  return (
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
              fontSize: steps.length > 4 ? 20 : 28,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: steps.length > 4 ? 4 : 10,
              whiteSpace: 'nowrap',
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

/** Red stamp label (e.g. 第1位) with punchy pop-in and gentle wobble. */
export const HookLabel: React.FC<{
  text: string;
  top?: number;
  isStill?: boolean;
}> = ({text, top = 150, isStill = false}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const progress = isStill
    ? 1
    : spring({
        frame,
        fps,
        config: {damping: 11, stiffness: 220, mass: 0.7},
        durationInFrames: 18,
      });
  const scale = interpolate(progress, [0, 1], [0.45, 1]);
  const translateY = interpolate(progress, [0, 1], [-24, 0]);
  const wobble = isStill ? 0 : Math.sin(frame / 9) * 1.8;
  return (
    <div
      style={{
        position: 'absolute',
        left: '50%',
        top,
        transform: `translateX(-50%) translateY(${translateY}px) scale(${scale}) rotate(${-2 + wobble}deg)`,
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
 * Punchy 10-frame (~0.33s) diagonal cut-in transition (画面割り込み).
 * Optional short label (e.g. "ちょっと待って！") pops across the wipe.
 */
export const CutInWipe: React.FC<{
  label?: string;
  accentColor?: string;
  durationFrames?: number;
}> = ({label, accentColor = GOLD, durationFrames = 10}) => {
  const frame = useCurrentFrame();
  if (frame < 0 || frame >= durationFrames) return null;
  const p = frame / durationFrames;
  const width = label ? 1140 : 340;
  const x = interpolate(
    p,
    [0, 1],
    label ? [-1240, 1240] : [-480, 1360],
    {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    },
  );
  const opacity = interpolate(p, [0, 0.18, 0.82, 1], [0, 0.98, 0.98, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill style={{pointerEvents: 'none', overflow: 'hidden', zIndex: 20}}>
      <div
        style={{
          position: 'absolute',
          top: -120,
          bottom: -120,
          left: 0,
          width,
          opacity,
          transform: `translateX(${x}px) skewX(-12deg)`,
          backgroundColor: NAVY,
          borderLeft: `24px solid ${accentColor}`,
          borderRight: `18px solid ${RED}`,
          boxShadow: '0 0 36px rgba(23,43,74,0.45)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {label ? (
          <div
            style={{
              transform: 'skewX(12deg)',
              backgroundColor: accentColor,
              color: accentColor === RED ? WHITE : NAVY,
              fontFamily: FONT_FAMILY,
              fontWeight: 800,
              fontSize: 58,
              padding: '20px 48px',
              borderRadius: 999,
              border: `6px solid ${WHITE}`,
              boxShadow: '0 10px 26px rgba(0,0,0,0.3)',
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
