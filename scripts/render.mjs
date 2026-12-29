#!/usr/bin/env node
/**
 * Render helper for cron workers.
 *
 *   node scripts/render.mjs --comp DailyReel            --props props.json  --out out.mp4
 *   node scripts/render.mjs --comp WeeklyReel           --props weekly.json --out out.mp4
 *   node scripts/render.mjs --comp DailyCover           --props props.json  --out cover.png
 *   node scripts/render.mjs --comp WeeklyCover          --props weekly.json --out cover.png
 *   node scripts/render.mjs --comp SafeZoneDaily        --props props.json  --out qa-daily.png
 *   node scripts/render.mjs --comp SafeZoneDailyHook    --props props.json  --out qa-daily-hook.png
 *   node scripts/render.mjs --comp SafeZoneDailyCaution --props props.json  --out qa-daily-caution.png
 *   node scripts/render.mjs --comp SafeZoneWeekly       --props weekly.json --out qa-weekly.png
 *   node scripts/render.mjs --comp SafeZoneWeeklyHook   --props weekly.json --out qa-hook.png
 *   node scripts/render.mjs --comp SafeZoneClosing      --out qa-closing.png
 *
 * Options:
 *   --max-seconds <num>   WeeklyReel runaway guard in seconds (default: 60)
 *   --warn-seconds <num>  WeeklyReel advisory warning threshold (default: 40)
 *   --allow-over-budget   Warn instead of failing when WeeklyReel exceeds --max-seconds
 *   --preview             Fast half-resolution preview render (540x960, --scale=0.5)
 */
import {execFileSync, spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {prepareSanitizedSitePage} from './sanitize-site.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const publicDir = path.join(root, 'public');
const stagedDir = path.join(publicDir, 'staged');
const STILL_COMPS = new Set([
  'DailyCover',
  'WeeklyCover',
  'SafeZoneDaily',
  'SafeZoneDailyHook',
  'SafeZoneDailyCaution',
  'SafeZoneWeekly',
  'SafeZoneWeeklyHook',
  'SafeZoneClosing',
  'DailyTalkCover',
  'SafeZoneDailyTalkHook',
  'SafeZoneDailyTalkDialogue',
  'SafeZoneDailyTalkScore',
  'CompareTalkCover',
  'SafeZoneCompareTalk',
]);
const DAILY_TALK_COMPS = new Set([
  'DailyTalkReel',
  'DailyTalkCover',
  'SafeZoneDailyTalkHook',
  'SafeZoneDailyTalkDialogue',
  'SafeZoneDailyTalkScore',
]);
const COMPARE_TALK_COMPS = new Set([
  'CompareTalkReel',
  'CompareTalkCover',
  'SafeZoneCompareTalk',
]);
const DAILY_COMPS = new Set([
  'DailyReel',
  'DailyCover',
  'SafeZoneDaily',
  'SafeZoneDailyHook',
  'SafeZoneDailyCaution',
]);
const WEEKLY_COMPS = new Set([
  'WeeklyReel',
  'WeeklyCover',
  'SafeZoneWeekly',
  'SafeZoneWeeklyHook',
]);
const PRICE_RE = /^(?:\d{1,3}(?:,\d{3})+|\d+)$/;

const args = process.argv.slice(2);
const getArg = (name) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : undefined;
};
const hasFlag = (name) => args.includes(`--${name}`);

const comp = getArg('comp');
const propsPath = getArg('props');
const outPath = getArg('out');
const maxWeeklySeconds = Number(getArg('max-seconds') ?? 60);
const warnWeeklySeconds = Number(getArg('warn-seconds') ?? 40);
const allowOverBudget = hasFlag('allow-over-budget');
const previewMode = hasFlag('preview');

if (!comp || !outPath || (!propsPath && comp !== 'SafeZoneClosing')) {
  console.error(
    'Usage: node scripts/render.mjs --comp DailyTalkReel|CompareTalkReel|CompareTalkCover|DailyReel|WeeklyReel|DailyCover|WeeklyCover|SafeZoneDaily|SafeZoneDailyHook|SafeZoneDailyCaution|SafeZoneWeekly|SafeZoneWeeklyHook|SafeZoneClosing --props <props.json> --out <out.mp4|out.png> [--max-seconds 60] [--warn-seconds 40] [--allow-over-budget] [--preview]',
  );
  process.exit(1);
}

const propsAbs = propsPath ? path.resolve(propsPath) : null;
const props = propsAbs ? JSON.parse(fs.readFileSync(propsAbs, 'utf8')) : {};

const resolveAssetFile = (value) => {
  if (typeof value !== 'string' || value.trim().length === 0) return null;
  const candidates = [
    value,
    ...(propsAbs ? [path.resolve(path.dirname(propsAbs), value)] : []),
    path.resolve(process.cwd(), value),
    path.join(publicDir, value),
  ];
  return (
    candidates.find(
      (c) => path.isAbsolute(c) && fs.existsSync(c) && fs.statSync(c).isFile(),
    ) ?? null
  );
};

/** Fail fast on invalid props or missing assets before spawning Remotion. */
const validateProduct = (p, label) => {
  const errors = [];
  if (!p || typeof p !== 'object') return [`${label}: must be an object`];
  for (const key of ['category', 'name1', 'price', 'illustration', 'reason']) {
    if (typeof p[key] !== 'string' || p[key].trim().length === 0) {
      errors.push(`${label}.${key}: required non-empty string`);
    }
  }
  if (
    typeof p.score !== 'number' ||
    !Number.isFinite(p.score) ||
    p.score < 0 ||
    p.score > 100
  ) {
    errors.push(`${label}.score: must be a number in 0..100 (got ${p.score})`);
  }
  if (typeof p.price === 'string' && !PRICE_RE.test(p.price.trim())) {
    errors.push(
      `${label}.price: must be comma-formatted digits only, e.g. "28,709" (got "${p.price}")`,
    );
  }
  if (typeof p.illustration === 'string' && !resolveAssetFile(p.illustration)) {
    errors.push(`${label}.illustration: asset file not found ("${p.illustration}")`);
  }
  return errors;
};

const validateProps = () => {
  const errors = [];
  if (comp === 'SafeZoneClosing') {
    return;
  }
  if (DAILY_COMPS.has(comp)) {
    errors.push(...validateProduct(props, 'props'));
    if (props.narration && !resolveAssetFile(props.narration)) {
      errors.push(`props.narration: audio file not found ("${props.narration}")`);
    }
    if (props.hookVideo && !resolveAssetFile(props.hookVideo)) {
      errors.push(`props.hookVideo: video file not found ("${props.hookVideo}")`);
    }
    if (Array.isArray(props.narrationSegments)) {
      const hasHook = Boolean(props.hook && props.hook.trim().length > 0);
      const hasCaution = Boolean(props.caution && props.caution.trim().length > 0);
      const hasQuestion = Boolean(props.question && props.question.trim().length > 0);
      const pointCount = Math.max(1, Array.isArray(props.points) ? props.points.length : 1);
      const maxSegs =
        (hasHook ? 1 : 0) + pointCount + (hasCaution ? 1 : 0) + (hasQuestion ? 1 : 0) + 1;
      if (props.narrationSegments.length < 1 || props.narrationSegments.length > maxSegs) {
        errors.push(
          `props.narrationSegments: expected 1..${maxSegs} entries matching active acts (got ${props.narrationSegments.length})`,
        );
      }
      props.narrationSegments.forEach((seg, i) => {
        if (seg && !resolveAssetFile(seg)) {
          errors.push(`props.narrationSegments[${i}]: audio file not found ("${seg}")`);
        }
      });
    }
  } else if (WEEKLY_COMPS.has(comp)) {
    if (
      typeof props.periodLabel !== 'string' ||
      props.periodLabel.trim().length === 0
    ) {
      errors.push('props.periodLabel: required non-empty string');
    }
    if (
      !Array.isArray(props.products) ||
      props.products.length === 0 ||
      props.products.length > 5
    ) {
      errors.push('props.products: required array of 1..5 products');
    } else {
      const seenRanks = new Set();
      props.products.forEach((p, i) => {
        errors.push(...validateProduct(p, `props.products[${i}]`));
        const rank = p?.rank ?? i + 1;
        if (!Number.isInteger(rank) || rank < 1) {
          errors.push(`props.products[${i}].rank: must be a positive integer (got ${rank})`);
        } else if (seenRanks.has(rank)) {
          errors.push(`props.products[${i}].rank: duplicate rank ${rank}`);
        } else {
          seenRanks.add(rank);
        }
      });
      if (Array.isArray(props.narrationSegments)) {
        const expected = props.products.length + 2;
        if (props.narrationSegments.length !== expected) {
          errors.push(
            `props.narrationSegments: expected ${expected} entries [hook, product1..${props.products.length}, closing] (got ${props.narrationSegments.length})`,
          );
        }
        props.narrationSegments.forEach((seg, i) => {
          if (seg && !resolveAssetFile(seg)) {
            errors.push(`props.narrationSegments[${i}]: audio file not found ("${seg}")`);
          }
        });
      }
    }
  } else if (DAILY_TALK_COMPS.has(comp)) {
    for (const key of ['category', 'name1', 'price']) {
      if (typeof props[key] !== 'string' || props[key].trim().length === 0) {
        errors.push(`props.${key}: required non-empty string`);
      }
    }
    if (typeof props.score !== 'number' || !Number.isFinite(props.score) || props.score < 0 || props.score > 100) {
      errors.push(`props.score: must be a number in 0..100 (got ${props.score})`);
    }
    if (typeof props.price === 'string' && !PRICE_RE.test(props.price.trim())) {
      errors.push(`props.price: must be comma-formatted digits only, e.g. "2,980" (got "${props.price}")`);
    }
    if (!Array.isArray(props.dialogue) || props.dialogue.length === 0) {
      errors.push('props.dialogue: required non-empty array of TalkTurn objects');
    } else {
      props.dialogue.forEach((t, i) => {
        if (!t || (t.speaker !== 'pochi' && t.speaker !== 'listener')) {
          errors.push(`props.dialogue[${i}].speaker: must be "pochi" or "listener"`);
        }
        if (!t || typeof t.text !== 'string' || t.text.trim().length === 0) {
          errors.push(`props.dialogue[${i}].text: required non-empty string`);
        }
        if (t?.audio && !resolveAssetFile(t.audio)) {
          errors.push(`props.dialogue[${i}].audio: audio file not found ("${t.audio}")`);
        }
      });
    }
    if (props.ctaAudio && !resolveAssetFile(props.ctaAudio)) {
      errors.push(`props.ctaAudio: audio file not found ("${props.ctaAudio}")`);
    }
  } else if (COMPARE_TALK_COMPS.has(comp)) {
    for (const key of ['category', 'headline']) {
      if (typeof props[key] !== 'string' || props[key].trim().length === 0) {
        errors.push(`props.${key}: required non-empty string`);
      }
    }
    if (!Array.isArray(props.items) || props.items.length < 2 || props.items.length > 3) {
      errors.push('props.items: required array of 2 or 3 CompareItem objects');
    } else {
      const seenIds = new Set();
      props.items.forEach((it, i) => {
        if (!it || typeof it.id !== 'string' || it.id.trim().length === 0) {
          errors.push(`props.items[${i}].id: required non-empty string`);
        } else if (seenIds.has(it.id)) {
          errors.push(`props.items[${i}].id: duplicate id "${it.id}"`);
        } else {
          seenIds.add(it.id);
        }
        for (const k of ['name1', 'price', 'point']) {
          if (!it || typeof it[k] !== 'string' || it[k].trim().length === 0) {
            errors.push(`props.items[${i}].${k}: required non-empty string`);
          }
        }
        if (typeof it?.score !== 'number' || !Number.isFinite(it.score) || it.score < 0 || it.score > 100) {
          errors.push(`props.items[${i}].score: must be a number in 0..100 (got ${it?.score})`);
        }
        if (typeof it?.price === 'string' && !PRICE_RE.test(it.price.trim())) {
          errors.push(`props.items[${i}].price: must be comma-formatted digits only (got "${it.price}")`);
        }
      });
    }
    if (!Array.isArray(props.dialogue) || props.dialogue.length === 0) {
      errors.push('props.dialogue: required non-empty array of CompareTalkTurn objects');
    } else {
      props.dialogue.forEach((t, i) => {
        if (!t || (t.speaker !== 'pochi' && t.speaker !== 'listener')) {
          errors.push(`props.dialogue[${i}].speaker: must be "pochi" or "listener"`);
        }
        if (!t || typeof t.text !== 'string' || t.text.trim().length === 0) {
          errors.push(`props.dialogue[${i}].text: required non-empty string`);
        }
        if (t?.audio && !resolveAssetFile(t.audio)) {
          errors.push(`props.dialogue[${i}].audio: audio file not found ("${t.audio}")`);
        }
      });
    }
    if (props.ctaAudio && !resolveAssetFile(props.ctaAudio)) {
      errors.push(`props.ctaAudio: audio file not found ("${props.ctaAudio}")`);
    }
  } else {
    errors.push(`Unknown composition: ${comp}`);
  }
  if (props.bgm && !resolveAssetFile(props.bgm)) {
    errors.push(`props.bgm: audio file not found ("${props.bgm}")`);
  }
  if (errors.length > 0) {
    console.error(
      'Props validation failed:\n' + errors.map((e) => `  - ${e}`).join('\n'),
    );
    process.exit(1);
  }
};

validateProps();

fs.mkdirSync(stagedDir, {recursive: true});

const stage = (value) => {
  if (typeof value !== 'string' || value.length === 0) return value;
  const candidates = [
    value,
    ...(propsAbs ? [path.resolve(path.dirname(propsAbs), value)] : []),
    path.resolve(process.cwd(), value),
  ];
  const found = candidates.find(
    (c) => path.isAbsolute(c) && fs.existsSync(c) && fs.statSync(c).isFile(),
  );
  if (!found) return value; // already in public/
  const hash = createHash('sha1').update(found).digest('hex').slice(0, 8);
  const name = `${hash}-${path.basename(found)}`;
  fs.copyFileSync(found, path.join(stagedDir, name));
  return `staged/${name}`;
};

const probeSeconds = (stagedName) => {
  try {
    const file = path.join(publicDir, stagedName);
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

/** Measure integrated loudness (LUFS) via ffmpeg ebur128 after video render. */
const measureLufs = (videoFile) => {
  try {
    const res = spawnSync(
      'ffmpeg',
      ['-i', videoFile, '-af', 'ebur128=framelog=quiet', '-f', 'null', '-'],
      {encoding: 'utf8'},
    );
    const stderr = res.stderr ?? '';
    const match = stderr.match(/Integrated loudness:[\s\S]*?I:\s*(-?\d+(?:\.\d+)?)\s*LUFS/);
    return match ? parseFloat(match[1]) : null;
  } catch {
    return null;
  }
};

/** Mirror weeklyTiming() in src/timing.ts to enforce runaway guard. */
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
    fit(productCount + 1, Math.round(2.8 * FPS), Math.round(2.0 * FPS), 0.45),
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
if (props.hookVideo) props.hookVideo = stage(props.hookVideo);
// BGM: a bare filename that exists under public/ must resolve to the
// public asset, never to a same-named file next to the props JSON
// (2026-12-29: props dir held the archived old theme as bgm-theme.mp3,
// so stage() silently staged the old song over the new public asset).
if (props.bgm) {
  const publicBgm = path.join(publicDir, props.bgm);
  if (!(path.isAbsolute(props.bgm) === false && fs.existsSync(publicBgm))) {
    props.bgm = stage(props.bgm);
  }
}

if (!isStill && DAILY_COMPS.has(comp)) {
  if (Array.isArray(props.narrationSegments)) {
    props.narrationSegments = props.narrationSegments.map(stage);
    props.segmentDurations = props.narrationSegments.map((name, i) =>
      name ? probeSeconds(name) : (props.segmentDurations?.[i] ?? null),
    );
  }
  if (props.narration) {
    props.narration = stage(props.narration);
    const seconds = probeSeconds(props.narration);
    if (seconds && seconds > 0) {
      props.narrationSeconds = seconds;
    }
  }
  const hasHook = Boolean(props.hook && props.hook.trim().length > 0);
  const hasCaution = Boolean(props.caution && props.caution.trim().length > 0);
  const hasQuestion = Boolean(props.question && props.question.trim().length > 0);
  const durs = props.segmentDurations ?? [];
  let idx = 0;
  const hookSec = hasHook ? (durs[idx++] ?? null) : null;
  const pointCount = Math.max(1, Array.isArray(props.points) ? props.points.length : 1);
  const pointSecs = [];
  for (let i = 0; i < pointCount; i++) pointSecs.push(durs[idx++] ?? null);
  const reasonSec = pointSecs[0] ?? props.narrationSeconds ?? null;
  const cautionSec = hasCaution ? (durs[idx++] ?? null) : null;
  const questionSec = hasQuestion ? (durs[idx++] ?? null) : null;
  const closingSec = durs[idx] ?? null;

  const hookFrames = !hasHook
    ? 0
    : hookSec && hookSec > 0
      ? Math.max(Math.round(1.8 * 30), 4 + Math.ceil(hookSec * 30) + Math.round(0.4 * 30))
      : Math.round(2.4 * 30);
  const mainFrames =
    pointCount > 1
      ? pointSecs.reduce(
          (sum, sec, i) =>
            sum + (i === 0 ? 10 : 6) + (sec && sec > 0 ? Math.ceil(sec * 30) : Math.round(4 * 30)) + 15,
          0,
        )
      : reasonSec && reasonSec > 0
        ? Math.max(Math.round(4.0 * 30), 10 + Math.ceil(reasonSec * 30) + Math.round(0.7 * 30))
        : Math.round(6.5 * 30);
  const cautionFrames = !hasCaution
    ? 0
    : cautionSec && cautionSec > 0
      ? Math.max(Math.round(2.6 * 30), 8 + Math.ceil(cautionSec * 30) + Math.round(0.6 * 30))
      : Math.round(3.6 * 30);
  const questionFrames = hasQuestion
    ? 6 +
      (questionSec && questionSec > 0
        ? Math.ceil(questionSec * 30)
        : Math.round(2.2 * 30)) +
      Math.round(0.4 * 30)
    : 0;
  const closingFrames =
    closingSec && closingSec > 0
      ? Math.max(
          Math.round(2.5 * 30) + questionFrames,
          questionFrames + 6 + Math.ceil(closingSec * 30) + Math.round(0.5 * 30),
        )
      : Math.round(2.8 * 30) + questionFrames;

  props.durationInFrames = hookFrames + mainFrames + cautionFrames + closingFrames;
}

if (DAILY_TALK_COMPS.has(comp) && props.siteUrl && !props.siteHtmlPath) {
  const siteOutDir = path.join(stagedDir, 'site');
  await prepareSanitizedSitePage({siteUrl: props.siteUrl, outDir: siteOutDir});
  props.siteHtmlPath = path
    .relative(publicDir, path.join(siteOutDir, 'index.html'))
    .replace(/\\/g, '/');
  console.log(`Sanitized site page staged (zero Amazon images): ${props.siteHtmlPath}`);
}

if ((DAILY_TALK_COMPS.has(comp) || COMPARE_TALK_COMPS.has(comp)) && Array.isArray(props.dialogue)) {
  const FPS = 30;
  let totalFrames = 0;
  for (let i = 0; i < props.dialogue.length; i++) {
    const t = props.dialogue[i];
    if (t.audio) {
      t.audio = stage(t.audio);
      if (!isStill) {
        const dur = probeSeconds(t.audio);
        if (dur && dur > 0) t.durationSec = dur;
      }
    }
    const estSec = Math.max(1.8, Math.min(6.5, (t.text || '').trim().length / 6.5));
    const sec = t.durationSec && t.durationSec > 0 ? t.durationSec : estSec;
    const tail = t.tone === 'score' ? Math.round(0.6 * FPS) : 8;
    totalFrames += Math.max(Math.round(1.5 * FPS), 4 + Math.ceil(sec * FPS) + tail);
  }
  if (props.ctaAudio) {
    props.ctaAudio = stage(props.ctaAudio);
    if (!isStill) {
      const dur = probeSeconds(props.ctaAudio);
      if (dur && dur > 0) props.ctaDurationSec = dur;
    }
    const ctaSec = props.ctaDurationSec && props.ctaDurationSec > 0 ? props.ctaDurationSec : 2.2;
    totalFrames += Math.max(Math.round(2.2 * FPS), 4 + Math.ceil(ctaSec * FPS) + 12);
  }
  if (!isStill && !props.durationInFrames) {
    props.durationInFrames = totalFrames;
  }
}

if (Array.isArray(props.products)) {
  for (const p of props.products) {
    if (p.illustration) p.illustration = stage(p.illustration);
  }
}
if (!isStill && WEEKLY_COMPS.has(comp) && Array.isArray(props.narrationSegments)) {
  props.narrationSegments = props.narrationSegments.map(stage);
  props.segmentDurations = props.narrationSegments.map((name, i) =>
    name ? probeSeconds(name) : (props.segmentDurations?.[i] ?? null),
  );
}

if (comp === 'WeeklyReel') {
  const maxFrames = Math.round(maxWeeklySeconds * 30);
  const warnFrames = Math.round(warnWeeklySeconds * 30);
  const totalFrames = estimateWeeklyFrames(
    props.products.length,
    props.segmentDurations ?? [],
    maxFrames,
  );
  const actualSec = (totalFrames / 30).toFixed(1);
  if (totalFrames > maxFrames) {
    const overSec = ((totalFrames - maxFrames) / 30).toFixed(1);
    const detail = (props.segmentDurations ?? [])
      .map((s, i) => {
        const label =
          i === 0 ? 'hook' : i === props.products.length + 1 ? 'closing' : `p${i}`;
        return `${label}=${s != null ? s.toFixed(1) + 's' : 'default'}`;
      })
      .join(', ');
    const msg = `WeeklyReel duration ${actualSec}s exceeds ${maxWeeklySeconds}s runaway limit by +${overSec}s (${detail}).`;
    if (allowOverBudget) {
      console.warn(`[warn] ${msg}`);
    } else {
      console.error(`[error] ${msg}\nPass --allow-over-budget to override.`);
      process.exit(1);
    }
  } else if (totalFrames > warnFrames) {
    console.warn(
      `[warn] WeeklyReel duration is ${actualSec}s (exceeds ${warnWeeklySeconds}s advisory threshold, under ${maxWeeklySeconds}s limit).`,
    );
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
      ...(previewMode ? ['--scale=0.5'] : []),
    ];

const result = spawnSync('npx', remotionArgs, {cwd: root, stdio: 'inherit'});
fs.rmSync(tmpProps, {force: true});
if (result.status !== 0) {
  console.error(`Render failed (exit ${result.status})`);
  process.exit(result.status ?? 1);
}

if (!isStill) {
  const lufs = measureLufs(outAbs);
  if (lufs != null && lufs < -18.0) {
    console.warn(
      `[warn] Rendered audio loudness is ${lufs.toFixed(1)} LUFS (< -18.0 LUFS target).`,
    );
  }
}

console.log(outAbs);
