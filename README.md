# amazon-hikaku reel-studio

運用ルール（選定・台本・投稿手順・環境移行）は [docs/OPERATIONS.md](docs/OPERATIONS.md) を参照。

Remotion templates for the @amazon_hikaku SNS reels (B design).
Swap the illustration + text in a props JSON, render an MP4 or cover PNG —
no ffmpeg filter graph editing. Design constants are ported 1:1 from
`make_cover_b.py` (colors, coordinates, starburst geometry, badge crop).

## Setup

```sh
npm install
npm run studio   # preview / tweak in Remotion Studio
```

Requires Node 24. Assets bundled in `public/`:
fonts (M PLUS Rounded 1c Regular/Bold/ExtraBold), `pochi-badge.png`
(pre-cropped face badge), `pochi-point.webp`, `pochi-check.webp`,
`bgm-theme.mp3` (theme BGM), `sample-illustration.webp` (studio default).

## Render

```sh
node scripts/render.mjs --comp DailyTalkReel        --props sample/props-daily-talk.json --out out/daily-talk.mp4
node scripts/render.mjs --comp DailyTalkCover       --props sample/props-daily-talk.json --out out/daily-talk-cover.png
node scripts/render.mjs --comp SafeZoneDailyTalkHook     --props sample/props-daily-talk.json --out out/qa-talk-hook.png
node scripts/render.mjs --comp SafeZoneDailyTalkDialogue --props sample/props-daily-talk.json --out out/qa-talk-dialogue.png
node scripts/render.mjs --comp SafeZoneDailyTalkScore    --props sample/props-daily-talk.json --out out/qa-talk-score.png
node scripts/render.mjs --comp DailyReel            --props props-daily.json  --out out/daily.mp4
node scripts/render.mjs --comp WeeklyReel           --props props-weekly.json --out out/weekly.mp4
node scripts/render.mjs --comp DailyCover           --props props-daily.json  --out out/daily-cover.png
node scripts/render.mjs --comp WeeklyCover          --props props-weekly.json --out out/weekly-cover.png
node scripts/render.mjs --comp SafeZoneDaily        --props props-daily.json  --out out/qa-daily.png
node scripts/render.mjs --comp SafeZoneDailyHook    --props props-daily.json  --out out/qa-daily-hook.png
node scripts/render.mjs --comp SafeZoneDailyCaution --props props-daily.json  --out out/qa-daily-caution.png
node scripts/render.mjs --comp SafeZoneWeekly       --props props-weekly.json --out out/qa-weekly.png
node scripts/render.mjs --comp SafeZoneWeeklyHook   --props props-weekly.json --out out/qa-hook.png
node scripts/render.mjs --comp SafeZoneClosing      --out out/qa-closing.png
```

Options:
- `--preview`: half-resolution (`540x960`) fast preview render.
- `--max-seconds <num>`: WeeklyReel runaway guard (default `60`s).
- `--warn-seconds <num>`: WeeklyReel advisory warning threshold (default `40`s).
- `--allow-over-budget`: warn instead of failing when exceeding `--max-seconds`.

## DailyTalkReel props (TV-shopping Q&A talk, 1080x1920, 30fps)

Script-agnostic TV-shopping format with **zero fake product illustrations**.
Pochi (`pochi`) and a female listener (`listener`) carry the reel through:
1. **0..3s Scroll-Stopping Hook Billboard (`dialogue[0]`)**: giant high-contrast headline (`hookHeadline`), pulsing teaser badge (`hookBadge`), rotating sunburst, and Pochi's opening line.
2. **Q&A Data Boards (`dialogue[1..N-1]`)**: auto-styled upper data panel (`boardTitle` / `boardValue` / `boardSub`, with red warning styling for `tone: "caution"`) + color-coded progressive-reveal speech bubbles (Yellow = Pochi, Pink = Listener) + Pochi pose switching (`point` / `check` / `search`).
3. **Score Climax & Spec Card (`tone: "score"` or final turn)**: 12-point red Starburst score reveal, pure-text product/price card (never speak prices in dialogue), optional two-choice comment `question` pill, and CTA.

```json
{
  "category": "ステンレスボトル",
  "name1": "タイガー魔法瓶 スクリューマグ",
  "name2": "500ml MMZ-W050",
  "score": 92,
  "price": "2,780",
  "hookHeadline": "毎日洗うの面倒じゃない？\nパッキン一体型の神ボトル",
  "hookBadge": "食洗機OK × 約190g",
  "listenerName": "聞き手",
  "question": "水筒は「食洗機対応」と「軽さ」どっち重視？",
  "dialogue": [
    {
      "speaker": "pochi",
      "text": "ねえ！水筒のパッキン、毎回外して洗ってない？これなら一体型でそのまま食洗機OK！",
      "audio": "/abs/path/turn-0.wav",
      "pose": "point",
      "tone": "hook"
    },
    {
      "speaker": "listener",
      "text": "えっ、本当にそのまま洗えるの？重くないの？",
      "audio": "/abs/path/turn-1.wav",
      "boardTitle": "よくある水筒の悩み",
      "boardValue": "洗いにくさ＆重さ"
    },
    {
      "speaker": "pochi",
      "text": "500mlなのに約190g！独自採点は堂々の92点！詳細はプロフィールのリンクから！",
      "audio": "/abs/path/turn-2.wav",
      "pose": "check",
      "tone": "score"
    }
  ],
  "bgm": "bgm-theme.mp3"
}
```

- `boardTitle`, `boardValue`, `boardSub`, `pose`, `tone`, `hookHeadline`, `hookBadge`, `question`, `ctaText`, and `ctaAudio` are all optional — even a minimal `{speaker, text, audio}` dialogue list renders cleanly.
- `scripts/render.mjs` automatically stages per-turn `audio` files (and optional `ctaAudio`), probes real durations with `ffprobe`, and sets `durationInFrames`.

## DailyReel props (4-act SNS funnel, 1080x1920, 30fps)

Structured for SNS discovery and site conversion:
1. **Hook (`hook`, optional)**: scroll-stopping question/angle + score teaser.
2. **Conclusion & Reason (`CoverCard` + `reason`)**: product reveal + synced highlight.
3. **Honest Caveat (`caution`, optional)**: trade-off / limitation to build trust and motivate checking the full comparison table.
4. **Specific CTA (`Closing`, `ctaText` optional)**: symmetrically centered CTA directing viewers to the scoring breakdown & comparison table on `amazon-hikaku.com`.

```json
{
  "category": "アクションカメラ",
  "hook": "3万円以下で夜でもキレイに撮れるアクションカメラは？",
  "name1": "DJI Osmo Action 4",
  "name2": "スタンダードコンボ",
  "score": 89,
  "price": "28,709",
  "illustration": "/abs/path/product-ill/b0c783ynw7.webp",
  "reason": "1/1.3型センサーで夕暮れでもノイズ少なめ",
  "caution": "ただし本体バッテリーは標準的。長時間の撮影は予備があると安心",
  "narrationSegments": ["hook.mp3", "reason.mp3", "caution.mp3", "closing.mp3"],
  "bgm": "bgm-theme.mp3"
}
```

- `hook` and `caution` are optional (omitting both falls back cleanly to the 2-act `[reason, closing]` layout).
- `narrationSegments` aligns to the active acts in order (`[hook?, reason, caution?, closing]`). Legacy single `narration` remains supported.
- `ctaText` optional; defaults to `採点内訳とライバル比較表はプロフィールのリンクから。毎日調査結果を投稿中、フォローしてね` (profile-link CTA + follow prompt).

## WeeklyReel props (narration-synced, 1080x1920, 30fps)

Best-N lineup hook readable from frame 0 (Rank 1 accented), then a
countdown presentation from the lowest rank up to Rank 1 (per-product B
cover + reason telop + Pochi PiP), symmetrically centered closing CTA.
`products` and `narrationSegments` stay in rank order (1..N); only the
on-screen introduction order is reversed.

```json
{
  "periodLabel": "11/30〜12/5",
  "products": [
    {"rank": 1, "category": "…", "name1": "…", "score": 91,
     "price": "4,200", "illustration": "/abs/path/ill.webp",
     "reason": "高得点の理由（30字前後）"}
  ],
  "narrationSegments": ["hook.mp3", "p1.mp3", "p2.mp3", "closing.mp3"]
}
```

- `products`: 1–5 items, same fields as DailyReel plus `rank`.
- **Runaway guard**: warns above `40s`, fails fast above `60s` (`--allow-over-budget` to override).

## QA & Validation

- `scripts/render.mjs` validates required fields, `score` (`0..100`), strict comma-formatted `price`, asset file existence, unique `rank`, and narration segment counts; re-probes real audio via `ffprobe`; and warns if rendered audio loudness is `< -18.0 LUFS`.
- Inspect every scene's layout with `SafeZoneDailyHook`, `SafeZoneDaily`, `SafeZoneDailyCaution`, `SafeZoneWeeklyHook`, `SafeZoneWeekly`, and `SafeZoneClosing`.
- Test edge cases (100 score, 7-digit price, long name & reason) with `sample/props-edge.json`.
