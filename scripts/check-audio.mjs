#!/usr/bin/env node
// 音声検品: ナレーション区間ファイルと最終MP4にナレーションが含まれているか検証する。
// 2026-12-27導入。TTS失敗時にBGMのみで投稿してしまった事故の再発防止。
// 使い方:
//   node scripts/check-audio.mjs --props <props.json> [--video <out.mp4>]
//   node scripts/check-audio.mjs --segments <a.mp3> <b.mp3> ... [--video <out.mp4>]
// props からは narrationSegments（週次）または dialogue[].audio（日次）を読む。
// 検品NGが1つでもあれば exit 1。NGの場合は投稿せず、TTS再試行→再描画→再検品。
import { execFileSync, spawnSync as spawnSyncImpl } from "node:child_process";
import { existsSync, readFileSync, statSync } from "node:fs";

const args = process.argv.slice(2);
let propsPath = null;
let videoPath = null;
const segments = [];
for (let i = 0; i < args.length; i++) {
  if (args[i] === "--props") propsPath = args[++i];
  else if (args[i] === "--video") videoPath = args[++i];
  else if (args[i] === "--segments") {
    while (i + 1 < args.length && !args[i + 1].startsWith("--")) segments.push(args[++i]);
  } else {
    console.error(`unknown arg: ${args[i]}`);
    process.exit(2);
  }
}

if (propsPath) {
  const props = JSON.parse(readFileSync(propsPath, "utf8"));
  if (Array.isArray(props.narrationSegments)) segments.push(...props.narrationSegments);
  else if (Array.isArray(props.dialogue)) {
    for (const turn of props.dialogue) if (turn.audio) segments.push(turn.audio);
  }
}

const problems = [];
const notes = [];

function probeDuration(path) {
  const out = execFileSync(
    "ffprobe",
    ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", path],
    { encoding: "utf8" },
  );
  return parseFloat(out.trim());
}

function volumeStats(path) {
  const r = spawnSyncImpl("ffmpeg", ["-i", path, "-af", "volumedetect", "-f", "null", "-"], {
    encoding: "utf8",
  });
  const stderr = r.stderr ?? "";
  const mean = /mean_volume:\s*(-?[\d.]+) dB/.exec(stderr);
  const max = /max_volume:\s*(-?[\d.]+) dB/.exec(stderr);
  return {
    mean: mean ? parseFloat(mean[1]) : null,
    max: max ? parseFloat(max[1]) : null,
  };
}

function silenceRatio(path, duration) {
  const r = spawnSyncImpl(
    "ffmpeg",
    ["-i", path, "-af", "silencedetect=noise=-45dB:d=1.0", "-f", "null", "-"],
    { encoding: "utf8" },
  );
  const stderr = r.stderr ?? "";
  let total = 0;
  for (const m of stderr.matchAll(/silence_duration:\s*([\d.]+)/g)) total += parseFloat(m[1]);
  return duration > 0 ? total / duration : 1;
}

if (segments.length === 0) {
  problems.push("ナレーション区間が1つも指定されていない（propsに narrationSegments / dialogue[].audio がない）");
}

let segmentTotal = 0;
for (const seg of segments) {
  if (!existsSync(seg)) {
    problems.push(`区間ファイルが存在しない: ${seg}`);
    continue;
  }
  const size = statSync(seg).size;
  if (size < 10_000) problems.push(`区間ファイルが小さすぎる (${size} bytes): ${seg}`);
  let dur = NaN;
  try {
    dur = probeDuration(seg);
  } catch {
    problems.push(`区間ファイルの長さを取得できない: ${seg}`);
    continue;
  }
  if (!(dur >= 1.2)) problems.push(`区間が短すぎる (${dur.toFixed(2)}s < 1.2s): ${seg}`);
  const vol = volumeStats(seg);
  if (vol.mean === null || vol.mean < -45) {
    problems.push(`区間が無音に近い (mean_volume ${vol.mean} dB): ${seg}`);
  }
  segmentTotal += dur;
  notes.push(`segment ok: ${seg} ${dur.toFixed(2)}s mean ${vol.mean} dB max ${vol.max} dB`);
}

if (videoPath) {
  if (!existsSync(videoPath)) {
    problems.push(`動画ファイルが存在しない: ${videoPath}`);
  } else {
    const probe = spawnSyncImpl(
      "ffprobe",
      ["-v", "error", "-select_streams", "a", "-show_entries", "stream=codec_type", "-of", "csv=p=0", videoPath],
      { encoding: "utf8" },
    );
    if (!/audio/.test(probe.stdout ?? "")) problems.push(`動画に音声ストリームがない: ${videoPath}`);
    const vdur = probeDuration(videoPath);
    // ナレーション区間は直列に再生されるため、動画尺は区間合計の85%以上あるはず。
    // BGMのみ描画では区間分だけ尺が短くなり、ここで検出できる。
    if (segmentTotal > 0 && vdur < segmentTotal * 0.85) {
      problems.push(
        `動画尺 ${vdur.toFixed(1)}s がナレーション区間合計 ${segmentTotal.toFixed(1)}s の85%未満（ナレーション欠落の疑い）`,
      );
    }
    const vol = volumeStats(videoPath);
    if (vol.mean === null || vol.mean < -40) {
      problems.push(`動画音声が無音に近い (mean_volume ${vol.mean} dB)`);
    }
    const sr = silenceRatio(videoPath, vdur);
    if (sr > 0.35) problems.push(`動画の無音区間比率が高すぎる (${(sr * 100).toFixed(0)}% > 35%)`);
    notes.push(
      `video: ${videoPath} ${vdur.toFixed(1)}s mean ${vol.mean} dB max ${vol.max} dB silence ${(sr * 100).toFixed(0)}% segmentsTotal ${segmentTotal.toFixed(1)}s`,
    );
  }
}

for (const n of notes) console.log(n);
if (problems.length > 0) {
  console.error("AUDIO CHECK NG:");
  for (const p of problems) console.error(`- ${p}`);
  process.exit(1);
}
console.log("AUDIO CHECK OK");
