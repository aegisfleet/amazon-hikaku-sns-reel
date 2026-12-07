# amazon-hikaku reel-studio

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
node scripts/render.mjs --comp DailyReel          --props props-daily.json  --out out/daily.mp4
node scripts/render.mjs --comp WeeklyReel         --props props-weekly.json --out out/weekly.mp4
node scripts/render.mjs --comp DailyCover         --props props-daily.json  --out out/daily-cover.png
node scripts/render.mjs --comp WeeklyCover        --props props-weekly.json --out out/weekly-cover.png
node scripts/render.mjs --comp SafeZoneDaily      --props props-daily.json  --out out/qa-daily.png
node scripts/render.mjs --comp SafeZoneWeekly     --props props-weekly.json --out out/qa-weekly.png
node scripts/render.mjs --comp SafeZoneWeeklyHook --props props-weekly.json --out out/qa-hook.png
node scripts/render.mjs --comp SafeZoneClosing    --out out/qa-closing.png
```

Options:
- `--preview`: half-resolution (`540x960`) fast preview render.
- `--max-seconds <num>`: WeeklyReel runaway guard (default `60`s).
- `--warn-seconds <num>`: WeeklyReel advisory warning threshold (default `40`s).
- `--allow-over-budget`: warn instead of failing when exceeding `--max-seconds`.

`scripts/render.mjs` validates props before rendering (required fields,
`score` in `0..100`, strict comma-formatted digits for `price`, asset file
existence, unique positive `rank`, and narration segment counts), stages asset
files into `public/staged/`, always re-probes real audio files with ffprobe,
and checks post-render integrated loudness (warns if `< -18.0 LUFS`).

### Asset staging rules

Asset fields (`illustration`, `narration`, `bgm`,
`products[].illustration`, `narrationSegments[]`) accept:

- an absolute path, or a path relative to the props file / cwd
  → copied to `public/staged/<hash>-<basename>`, prop rewritten;
- a plain filename already in `public/` (e.g. `"bgm-theme.mp3"`)
  → passed through untouched.

## DailyReel props (narration-synced, 1080x1920, 30fps)

Conclusion-first cover card readable from frame 0, narration-synced main &
closing segments, crisp 8-frame diagonal slash transition, Pochi closing.
Narration explains *why* the product scored high — never reads name/score/price.

```json
{
  "category": "アクションカメラ",
  "name1": "DJI Osmo Action 4",
  "name2": "スタンダードコンボ",
  "score": 89,
  "price": "28,709",
  "illustration": "/abs/path/product-ill/b0c783ynw7.webp",
  "reason": "1/1.3型センサーで夕暮れでもノイズ少なめ",
  "narrationSegments": ["/abs/path/reason.mp3", "/abs/path/closing.mp3"],
  "bgm": "bgm-theme.mp3"
}
```

- `narrationSegments`: `[reason, closing]` (preferred, matches `WeeklyReel`).
  Main segment fits `max(4.0s, 10f + reason + 0.7s)`; closing segment fits
  `max(2.5s, 6f + closing + 0.5s)`.
- Legacy single `narration` (reason-only, silent 2.5s closing) remains supported.
- `name2` optional; long single-line names auto-shrink (56→30px), 3-digit
  scores (100) and 7-digit+ prices auto-shrink cleanly.
- `price` is a comma-formatted number string only (e.g. `"28,709"`, no 円/¥).
- `bgm` optional, defaults to `bgm-theme.mp3`. Plays from its start,
  ~1s fade-in, ~3s fade-out, constant volume, no ducking.

## WeeklyReel props (narration-synced, 1080x1920, 30fps)

Best-N lineup hook readable from frame 0 (Rank 1 accented), per-product B
cover + reason telop + Pochi PiP, closing with follow invitation.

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

- `products`: 1–5 items (typically 5), same fields as DailyReel plus `rank`.
- `narrationSegments`: `[hook, product1..N, closing]`. Each segment adapts
  to its actual narration length so informative scripts are never rushed.
- **Runaway guard**: `scripts/render.mjs` warns above `40s` and fails fast
  above `60s` (`--allow-over-budget` to override).

## Motion design, disclosure & QA

- **Frame 0 readable (conclusion first)**: both `DailyReel` and `WeeklyReel`
  render all key text, real scores, and prices at full opacity from frame 0.
- **Balanced framing + safe zones**: cards, telops, lineup tiles, and closing
  boxes align cleanly to `x=60..1020`, while right-side padding keeps all text
  left of the IG/Threads action column (`x<900`) and above bottom captions (`y<1560`).
- **Reason telop**: full text becomes 100% crisp white within ~0.6s; only
  the gold highlight, underline, and slim bottom progress bar track narration.
- **In-video disclosure**: compact `※PR・画像はイメージイラストです・価格は調査時点`
  note placed inside the safe zone on all scenes (main, lineup hook, closing).
- **Safe-zone & edge-case QA**:
  - Run `SafeZoneDaily`, `SafeZoneWeekly`, `SafeZoneWeeklyHook`, and
    `SafeZoneClosing` via `scripts/render.mjs` to inspect IG/Threads UI overlays.
  - Test edge cases (100 score, 7-digit price, long name & reason) with
    `sample/props-edge.json`.
