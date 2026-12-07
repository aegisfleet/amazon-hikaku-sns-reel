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
node scripts/render.mjs --comp DailyReel   --props props-daily.json  --out out/daily.mp4
node scripts/render.mjs --comp WeeklyReel  --props props-weekly.json --out out/weekly.mp4
node scripts/render.mjs --comp DailyCover  --props props-daily.json  --out out/daily-cover.png
node scripts/render.mjs --comp WeeklyCover --props props-weekly.json --out out/weekly-cover.png
```

The script stages asset files into `public/staged/` (gitignored), probes
narration durations with ffprobe, runs the render (`remotion render` or
`remotion still`), and prints the output path.

### Asset staging rules

Asset fields (`illustration`, `narration`, `bgm`,
`products[].illustration`, `narrationSegments[]`) accept:

- an absolute path, or a path relative to the props file / cwd
  → copied to `public/staged/<hash>-<basename>`, prop rewritten;
- a plain filename already in `public/` (e.g. `"bgm-theme.mp3"`)
  → passed through untouched.

## DailyReel props (narration-synced, 1080x1920, 30fps)

Conclusion-first cover card readable from frame 0, narration-synced duration
and telop highlight, crisp 8-frame diagonal slash transition, Pochi closing (2.5s).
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
  "narration": "/abs/path/narration.mp3",
  "bgm": "bgm-theme.mp3"
}
```

- `name2` optional; long single-line names auto-shrink (56→34px).
- `price` is a comma-formatted number string only (no 円).
- `narration` optional (BGM-only defaults to 10.0s main + 2.5s closing).
  When present, main segment fits narration directly:
  `max(4.0s, 10f + narration + 0.7s)` + 2.5s closing.
  Duration is resolved by ffprobe in `scripts/render.mjs` (`narrationSeconds`)
  and by `calculateMetadata` (in-browser audio decode) as a fallback.
- `bgm` optional, defaults to `bgm-theme.mp3`. Plays from its start,
  ~1s fade-in, ~3s fade-out, constant volume, no ducking.

## WeeklyReel props (<=30s soft target, 1080x1920, 30fps)

Best-N lineup hook (with spotlight cycle), per-product B cover + reason telop +
Pochi PiP, closing with follow invitation.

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

- `products`: 3–5 items, same fields as DailyReel plus `rank`.
- `narrationSegments` align as `[hook, product1..N, closing]`, optional.
  Each segment fits its narration + breathing room (minimums: hook 2.0s,
  product 2.8s, closing 2.0s). If total exceeds 30s (`WEEKLY_TARGET_MAX_FRAMES`),
  excess tail padding is automatically trimmed without cutting audio, and
  `scripts/render.mjs` warns when total narration exceeds 26s.

## Motion design & visual hierarchy

Designed for muted-first readability with a strict **motion budget**
(one focal movement at a time):

- **Frame 0 readable (conclusion first)**: real score, product illustration,
  name, and price are all visible from frame 0 (no 0-point count-up or heavy blur).
  The score starburst lands oversized (1.45×→1×) with a single impact ring,
  and the illustration locks focus (`blur(4px→0px)` + `1.18×→1×`).
- **Reason telop (instant full readability + synced highlight)**: full text
  becomes 100% readable in white within ~0.6s; only the gold highlight,
  underline, and slim bottom progress bar track the narration span.
- **Motion budget**: gentle background stripe scroll (`0.5px/frame`) and 5s
  soft shine sweep; mid-segment keeps focus on the slow illustration zoom and
  telop highlight; the price band shimmers once late in the segment.
- **Lightweight transitions**: 8-frame (~0.27s) diagonal slash accent between
  segments without redundant rank text.
- **Reels safe zones**: top progress/rank labels sit below `y=104`, telops and
  Pochi PiP avoid bottom captions and the right-side action column.
  Static thumbnails can be rendered directly via `DailyCover` / `WeeklyCover`.
