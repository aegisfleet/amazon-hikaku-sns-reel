#!/usr/bin/env node
/**
 * Render helper for cron workers.
 *
 *   node scripts/render.mjs --comp DailyReel --props props.json --out out.mp4
 *   node scripts/render.mjs --comp WeeklyReel --props weekly.json --out out.mp4
 *
 * Asset fields in the props JSON (illustration / narration / bgm /
 * products[].illustration / narrationSegments[]) may be absolute paths or
 * paths relative to the props file / cwd. Existing files are staged into
 * public/staged/ and the prop is rewritten to the staged filename.
 * Plain filenames (already in public/) pass through untouched.
 * Narration durations are probed with ffprobe (when available) so the
 * composition length and telop pacing adapt to the narration.
 */
import {execFileSync, spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const stagedDir = path.join(root, 'public', 'staged');

const args = process.argv.slice(2);
const getArg = (name) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : undefined;
};
const comp = getArg('comp');
const propsPath = getArg('props');
const outPath = getArg('out');
if (!comp || !propsPath || !outPath) {
  console.error(
    'Usage: node scripts/render.mjs --comp DailyReel|WeeklyReel --props <props.json> --out <out.mp4>',
  );
  process.exit(1);
}

const propsAbs = path.resolve(propsPath);
const props = JSON.parse(fs.readFileSync(propsAbs, 'utf8'));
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

if (props.illustration) props.illustration = stage(props.illustration);
if (props.bgm) props.bgm = stage(props.bgm);
if (props.narration) {
  props.narration = stage(props.narration);
  const seconds = probeSeconds(props.narration);
  if (seconds && seconds > 0) {
    props.narrationSeconds = seconds;
    if (!props.durationInFrames) {
      // Matches dailyTiming() in src/timing.ts:
      // 10f start offset + narration + 0.7s pad (min 4.0s), + 2.5s closing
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
if (Array.isArray(props.narrationSegments)) {
  props.narrationSegments = props.narrationSegments.map(stage);
  if (!props.segmentDurations) {
    props.segmentDurations = props.narrationSegments.map((name) =>
      name ? probeSeconds(name) : null,
    );
  }
}

const tmpProps = path.join(stagedDir, `props-${Date.now()}.json`);
fs.writeFileSync(tmpProps, JSON.stringify(props));
const outAbs = path.resolve(outPath);
fs.mkdirSync(path.dirname(outAbs), {recursive: true});

const result = spawnSync(
  'npx',
  [
    'remotion', 'render', 'src/index.ts', comp, outAbs,
    `--props=${tmpProps}`,
    '--codec=h264',
    '--crf=18',
  ],
  {cwd: root, stdio: 'inherit'},
);
fs.rmSync(tmpProps, {force: true});
if (result.status !== 0) {
  console.error(`Render failed (exit ${result.status})`);
  process.exit(result.status ?? 1);
}
console.log(outAbs);
