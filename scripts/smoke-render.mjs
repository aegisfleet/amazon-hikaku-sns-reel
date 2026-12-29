#!/usr/bin/env node
/**
 * Render smoke test for CI: proves the templates still render end to end
 * (covers + short preview reels + audio check) without network access.
 *
 *   node scripts/smoke-render.mjs
 *
 * Uses the sample props with dialogue trimmed to 2 turns, siteUrl removed
 * (no site fetch), and a generated tone as dummy narration so that
 * check-audio.mjs can verify narration presence in the rendered MP4.
 * Outputs go to .smoke/ (gitignored).
 */
import {execFileSync, spawnSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(root, '.smoke');
fs.mkdirSync(outDir, {recursive: true});

const run = (cmd, args) => {
  console.log(`$ ${cmd} ${args.join(' ')}`);
  const res = spawnSync(cmd, args, {cwd: root, stdio: 'inherit'});
  if (res.status !== 0) {
    console.error(`FAILED (exit ${res.status}): ${cmd} ${args.join(' ')}`);
    process.exit(res.status ?? 1);
  }
};

const probe = (file, entries) =>
  execFileSync(
    'ffprobe',
    ['-v', 'error', '-show_entries', entries, '-of', 'csv=p=0', file],
    {encoding: 'utf8'},
  ).trim();

// Dummy narration: 2s tone, loud enough and large enough for check-audio.
const tone = path.join(outDir, 'tone.mp3');
run('ffmpeg', [
  '-y', '-f', 'lavfi', '-i', 'sine=frequency=440:duration=2',
  '-codec:a', 'libmp3lame', '-b:a', '128k', tone,
]);

const makeProps = (sample, name) => {
  const props = JSON.parse(fs.readFileSync(path.join(root, 'sample', sample), 'utf8'));
  delete props.siteUrl; // smoke test must not depend on the network
  props.dialogue = props.dialogue.slice(0, 2).map((t) => ({...t, audio: tone}));
  const file = path.join(outDir, name);
  fs.writeFileSync(file, JSON.stringify(props, null, 2));
  return file;
};

const dailyProps = makeProps('props-daily-talk.json', 'props-daily-smoke.json');
const compareProps = makeProps('props-compare-talk.json', 'props-compare-smoke.json');

const cases = [
  {comp: 'DailyTalkCover', props: dailyProps, out: 'daily-cover.png', still: true},
  {comp: 'CompareTalkCover', props: compareProps, out: 'compare-cover.png', still: true},
  {comp: 'DailyTalkReel', props: dailyProps, out: 'daily-reel.mp4'},
  {comp: 'CompareTalkReel', props: compareProps, out: 'compare-reel.mp4'},
];

for (const c of cases) {
  const out = path.join(outDir, c.out);
  run('node', [
    'scripts/render.mjs', '--comp', c.comp, '--props', c.props, '--out', out,
    ...(c.still ? [] : ['--preview']),
  ]);
  const size = fs.existsSync(out) ? fs.statSync(out).size : 0;
  if (size < 10_000) {
    console.error(`FAILED: ${c.out} missing or too small (${size} bytes)`);
    process.exit(1);
  }
  if (!c.still) {
    const duration = parseFloat(probe(out, 'format=duration'));
    const streams = probe(out, 'stream=codec_type');
    if (!(duration > 2) || !streams.includes('audio') || !streams.includes('video')) {
      console.error(`FAILED: ${c.out} duration=${duration} streams=${streams}`);
      process.exit(1);
    }
    console.log(`${c.out}: ${size} bytes, ${duration.toFixed(1)}s, streams ok`);
  } else {
    console.log(`${c.out}: ${size} bytes`);
  }
}

// Narration presence check on a rendered reel (BGM-only regression guard).
run('node', [
  'scripts/check-audio.mjs', '--props', dailyProps,
  '--video', path.join(outDir, 'daily-reel.mp4'),
]);

console.log('SMOKE RENDER OK');
