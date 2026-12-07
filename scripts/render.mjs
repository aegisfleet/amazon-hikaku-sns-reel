#!/usr/bin/env node
/**
 * Render helper for cron workers.
 *
 *   node scripts/render.mjs --comp DailyReel      --props props.json  --out out.mp4
 *   node scripts/render.mjs --comp WeeklyReel     --props weekly.json --out out.mp4
 *   node scripts/render.mjs --comp DailyCover     --props props.json  --out cover.png
 *   node scripts/render.mjs --comp WeeklyCover    --props weekly.json --out cover.png
 *   node scripts/render.mjs --comp SafeZoneDaily  --props props.json  --out qa-daily.png
 *   node scripts/render.mjs --comp SafeZoneWeekly --props weekly.json --out qa-weekly.png
 *
 * Options:
 *   --max-seconds <num>   WeeklyReel duration ceiling in seconds (default: 30)
 *   --allow-over-budget   Warn instead of failing when WeeklyReel exceeds --max-seconds
 */
import {execFileSync, spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const stagedDir = path.join(root, 'public', 'staged');
const STILL_COMPS = new Set([
  'DailyCover',
  'WeeklyCover',
  'SafeZoneDaily',
  'SafeZoneWeekly',
]);
const DAILY_COMPS = new Set(['DailyReel', 'DailyCover', 'SafeZoneDaily']);
const WEEKLY_COMPS = new Set(['WeeklyReel', 'WeeklyCover', 'SafeZoneWeekly']);

const args = process.argv.slice(2);
const getArg = (name) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : undefined;
};
const hasFlag = (name) => args.includes(`--${name}`);

const comp = getArg('comp');
const propsPath = getArg('props');
const outPath = getArg('out');
const maxWeeklySeconds = Number(getArg('max-seconds') ?? 30);
const allowOverBudget = hasFlag('allow-over-budget');

if (!comp || !propsPath || !outPath) {
  console.error(
    'Usage: node scripts/render.mjs --comp DailyReel|WeeklyReel|DailyCover|WeeklyCover|SafeZoneDaily|SafeZoneWeekly --props <props.json> --out <out.mp4|out.png> [--max-seconds 30] [--allow-over-budget]',
  );
  process.exit(1);
}

const propsAbs = path.resolve(propsPath);
const props = JSON.parse(fs.readFileSync(propsAbs, 'utf8'));

/** Fail fast on invalid props before spawning Chromium/Remotion. */
const validateProduct = (p, label) => {
  const errors = [];
  if (!p || typeof p !== 'object') return [`${label}: must be an object`];
  for (const key of ['category', 'name1', 'price', 'illustration', 'reason']) {
    if (typeof p[key] !== 'string' || p[key].trim().length === 0) {
      errors.push(`${label}.${key}: required non-empty string`);
    }
  }
  if (typeof p.score !== 'number' || !Number.isFinite(p.score) || p.score < 0 || p.score > 100) {
    errors.push(`${label}.score: must be a number in 0..100 (got ${p.score})`);
  }
  if (typeof p.price === 'string' && /[円¥]/.test(p.price)) {
    errors.push(`${label}.price: pass comma-formatted digits only without 円/¥ (got "${p.price}")`);
  }
  return errors;
};

const validateProps = () => {
  const errors = [];
  if (DAILY_COMPS.has(comp)) {
    errors.push(...validateProduct(props, 'props'));
  } else if (WEEKLY_COMPS.has(comp)) {
    if (typeof props.periodLabel !== 'string' || props.periodLabel.trim().length === 0) {
      errors.push('props.periodLabel: required non-empty string');
    }
    if (!Array.isArray(props.products) || props.products.length === 0 || props.products.length > 5) {
      errors.push('props.products: required array of 1..5 products');
    } else {
      props.products.forEach((p, i) => {
        errors.push(...validateProduct(p, `props.products[${i}]`));
      });
    }
  } else {
    errors.push(`Unknown composition: ${comp}`);
  }
  if (errors.length > 0) {
    console.error('Props validation failed:\n' + errors.map((e) => `  - ${e}`).join('\n'));
    process.exit(1);
  }
};

validateProps();

fs.mkdirSync(stagedDir, {recursive: true});

const stage = (value) => {
  if (typeof value !== 'string' || value.length === 0) return value;
  const candidates = [
    value,
    path.resolve(path.dirname(propsAbs), value),
    path.resolve(process.cwd(), value),
  ];
  const found = candidates.find(
    (c) => path.isAbsolute(c) && fs.existsSync(c) && fs.statSync(c).isFile(),
  );
  if (!found) return value; // assume it already lives in public/
  const hash = createHash('sha1').update(found).digest('hex').slice(0, 8);
  const name = `${hash}-${path.basename(found)}`;
  fs.copyFileSync(found, path.join(stagedDir, name));
  return `staged/${name}`;
};

const probeSeconds = (stagedName) => {
  try {
    const file = path.join(root, 'public', stagedName);
    const out = execFileSync(
      'ffprobe',
      [
        '-v', 'error',
        '-show_entries', 'format=duration',
        '-of', 'csv=p=0',
        file,
      ],
      {encoding: 'utf8'},
    );
    const seconds = parseFloat(out.trim());
    return Number.isFinite(seconds) ? seconds : null;
  } catch {
    return null;
  }
};

/** Mirror weeklyTiming() in src/timing.ts to enforce the 30s duration budget. */
const estimateWeeklyFrames = (productCount, segmentSeconds, maxFrames) => {
  const FPS = 30;
  const OFFSET = 8;
  const fit = (i, fallback, minFrames, padSec) => {
    const s = segmentSeconds[i];
    if (s && s > 0) {
      const nFrames = Math.ceil(s * FPS);
      return {
        frames: Math.max(minFrames, OFFSET + nFrames + Math.round(padSec * FPS)),
        minNeeded: OFFSET + nFrames + 4,
      };
    }
    return {frames: fallback, minNeeded: minFrames};
  };
  const all = [
    fit(0, 3 * FPS, Math.round(2.0 * FPS), 0.45),
    ...Array.from({length: productCount}, (_, i) =>
      fit(i + 1, Math.round(4.5 * FPS), Math.round(2.8 * FPS), 0.6),
    ),
    fit(productCount + 1, Math.round(2.5 * FPS), Math.round(2.0 * FPS), 0.45),
  ];
  const total = all.reduce((sum, seg) => sum + seg.frames, 0);
  if (total > maxFrames) {
    const excess = total - maxFrames;
    const trimmable = all.reduce((sum, seg) => sum + Math.max(0, seg.frames - seg.minNeeded), 0);
    if (trimmable > 0) {
      const ratio = Math.min(1, excess / trimmable);
      for (const seg of all) {
        seg.frames -= Math.round(Math.max(0, seg.frames - seg.minNeeded) * ratio);
      }
    }
  }
  return all.reduce((sum, seg) => sum + seg.frames, 0);
};

const isStill = STILL_COMPS.has(comp);

if (props.illustration) props.illustration = stage(props.illustration);
if (props.bgm) props.bgm = stage(props.bgm);
if (!isStill && props.narration) {
  props.narration = stage(props.narration);
  const seconds = probeSeconds(props.narration);
  if (seconds && seconds > 0) {
    props.narrationSeconds = seconds;
    if (!props.durationInFrames) {
      const mainFrames = Math.max(
        Math.round(4.0 * 30),
        10 + Math.ceil(seconds * 30) + Math.round(0.7 * 30),
      );
      props.durationInFrames = mainFrames + Math.round(2.5 * 30);
    }
  }
}
if (Array.isArray(props.products)) {
  for (const p of props.products) {
    if (p.illustration) p.illustration = stage(p.illustration);
  }
}
if (!isStill && Array.isArray(props.narrationSegments)) {
  props.narrationSegments = props.narrationSegments.map(stage);
  if (!props.segmentDurations) {
    props.segmentDurations = props.narrationSegments.map((name) =>
      name ? probeSeconds(name) : null,
    );
  }
}

if (comp === 'WeeklyReel') {
  const maxFrames = Math.round(maxWeeklySeconds * 30);
  const totalFrames = estimateWeeklyFrames(
    props.products.length,
    props.segmentDurations ?? [],
    maxFrames,
  );
  if (totalFrames > maxFrames) {
    const actualSec = (totalFrames / 30).toFixed(1);
    const overSec = ((totalFrames - maxFrames) / 30).toFixed(1);
    const detail = (props.segmentDurations ?? [])
      .map((s, i) => {
        const label =
          i === 0 ? 'hook' : i === props.products.length + 1 ? 'closing' : `p${i}`;
        return `${label}=${s != null ? s.toFixed(1) + 's' : 'default'}`;
      })
      .join(', ');
    const msg = `WeeklyReel duration ${actualSec}s exceeds ${maxWeeklySeconds}s budget by +${overSec}s (${detail}). Shorten narration script or increase TTS speed.`;
    if (allowOverBudget) {
      console.warn(`[warn] ${msg}`);
    } else {
      console.error(`[error] ${msg}\nPass --allow-over-budget to override.`);
      process.exit(1);
    }
  }
}

const tmpProps = path.join(stagedDir, `props-${Date.now()}.json`);
fs.writeFileSync(tmpProps, JSON.stringify(props));
const outAbs = path.resolve(outPath);
fs.mkdirSync(path.dirname(outAbs), {recursive: true});

const remotionArgs = isStill
  ? ['remotion', 'still', 'src/index.ts', comp, outAbs, `--props=${tmpProps}`]
  : [
      'remotion', 'render', 'src/index.ts', comp, outAbs,
      `--props=${tmpProps}`,
      '--codec=h264',
      '--crf=18',
    ];

const result = spawnSync('npx', remotionArgs, {cwd: root, stdio: 'inherit'});
fs.rmSync(tmpProps, {force: true});
if (result.status !== 0) {
  console.error(`Render failed (exit ${result.status})`);
  process.exit(result.status ?? 1);
}
console.log(outAbs);
