/**
 * Lightweight procedural sound effects encoded as WAV Data URIs.
 * Avoids external network fetches or binary assets while adding crisp
 * audio punch (whoosh, impact, pop, sparkle) synced to visual hooks.
 */

const SAMPLE_RATE = 22050;

const encodeWavDataUri = (samples: Float32Array): string => {
  const numSamples = samples.length;
  const dataSize = numSamples * 2;
  const buf = new Uint8Array(44 + dataSize);
  const view = new DataView(buf.buffer);

  const writeStr = (offset: number, s: string) => {
    for (let i = 0; i < s.length; i++) {
      buf[offset + i] = s.charCodeAt(i);
    }
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true); // PCM
  view.setUint16(20, 1, true); // linear PCM
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, SAMPLE_RATE, true);
  view.setUint32(28, SAMPLE_RATE * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, dataSize, true);

  for (let i = 0; i < numSamples; i++) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(44 + i * 2, Math.round(clamped * 32767), true);
  }

  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < buf.length; i += chunk) {
    binary += String.fromCharCode(...buf.subarray(i, i + chunk));
  }
  const base64 =
    typeof btoa === 'function'
      ? btoa(binary)
      : Buffer.from(buf).toString('base64');
  return `data:audio/wav;base64,${base64}`;
};

const synth = (durationSec: number, fn: (t: number, p: number) => number): string => {
  const n = Math.floor(SAMPLE_RATE * durationSec);
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / SAMPLE_RATE;
    const p = i / n;
    out[i] = fn(t, p);
  }
  return encodeWavDataUri(out);
};

/** Punchy bass drop + bright chime for score landings ("ドン！"). */
export const SE_IMPACT = synth(0.38, (t, p) => {
  const bassFreq = 135 * Math.exp(-t * 9) + 48;
  const bass = Math.sin(2 * Math.PI * bassFreq * t) * Math.exp(-t * 10);
  const chime =
    (Math.sin(2 * Math.PI * 880 * t) * 0.35 +
      Math.sin(2 * Math.PI * 1320 * t) * 0.25) *
    Math.exp(-t * 14);
  const env = Math.min(1, p * 40);
  return (bass * 0.72 + chime * 0.4) * env;
});

/** Crisp upward pop for badges, tiles, and focus locks ("ピコン！"). */
export const SE_POP = synth(0.14, (t, p) => {
  const freq = 520 + p * 620;
  const env = Math.min(1, p * 25) * Math.exp(-t * 22);
  return Math.sin(2 * Math.PI * freq * t) * env * 0.55;
});

/** Airy swoosh for cut-in wipes and transitions ("シュッ！"). */
export const SE_WHOOSH = synth(0.24, (t, p) => {
  const noise = Math.sin(t * 12345.67) * Math.cos(t * 5432.1);
  const tone = Math.sin(2 * Math.PI * (260 + p * 340) * t) * 0.25;
  const env = Math.sin(Math.PI * p) ** 1.4;
  return (noise * 0.4 + tone) * env * 0.65;
});

/** High sparkle shimmer for price reveals and Rank 1 highlights ("キラッ！"). */
export const SE_SPARKLE = synth(0.32, (t, p) => {
  const env = Math.min(1, p * 20) * Math.exp(-t * 9);
  const s1 = Math.sin(2 * Math.PI * 1567.98 * t);
  const s2 = Math.sin(2 * Math.PI * 2093.0 * Math.max(0, t - 0.04));
  const s3 = Math.sin(2 * Math.PI * 2637.02 * Math.max(0, t - 0.08));
  return (s1 * 0.3 + s2 * 0.35 + s3 * 0.35) * env * 0.45;
});
