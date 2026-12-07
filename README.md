# amazon-hikaku reel-studio

Remotion templates for the @amazon_hikaku SNS reels (B design).
Swap the illustration + text in a props JSON, render an MP4 — no ffmpeg
filter graph editing. Design constants are ported 1:1 from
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
node scripts/render.mjs --comp DailyReel  --props props-daily.json  --out out/daily.mp4
node scripts/render.mjs --comp WeeklyReel --props props-weekly.json --out out/weekly.mp4
```

The script stages asset files into `public/staged/` (gitignored), probes
narration durations with ffprobe, runs the render, and prints the MP4 path.

### Asset staging rules

Asset fields (`illustration`, `narration`, `bgm`,
`products[].illustration`, `narrationSegments[]`) accept:

- an absolute path, or a path relative to the props file / cwd
  → copied to `public/staged/<hash>-<basename>`, prop rewritten;
- a plain filename already in `public/` (e.g. `"bgm-theme.mp3"`)
  → passed through untouched.

## DailyReel props (~15s, 1080x1920, 30fps)

Cover frame full-screen from frame 0 (hook), slow illustration zoom,
reason telop, Pochi closing (2.5s). Narration must explain *why* the
product scored high — never read name/score/price (reel-format.md).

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

- `name2` optional; long single-line names auto-shrink (56→36px).
- `price` is a comma-formatted number string only (no 円).
- `narration` optional (BGM-only when omitted). When present, total
  duration adapts: main segment = max(12.5s, narration + 1.4s), + 2.5s
  closing. Duration is resolved by ffprobe in the render script and by
  `calculateMetadata` (in-browser audio decode) as a fallback.
- `bgm` optional, defaults to `bgm-theme.mp3`. Plays from its start,
  ~1s fade-in, ~3s fade-out, constant volume, no ducking.

## WeeklyReel props (~30s, 1080x1920, 30fps)

0–3s best-N lineup hook (doubles as cover image), per-product B cover +
reason telop + Pochi PiP (~4.5s each), closing with follow invitation.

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
  Segment lengths adapt to narration durations (defaults: hook 3s,
  product 4.5s, closing 3s; each segment is at least the default).

## Design notes

- Colors: navy `#172B4A`, gold `#FFD34D`, yellow stripes
  `#FFD81A`/`#F4C50A`, red starburst `#E8313C` (12 points).
- Cover card lives in its native 1080x1350 coordinate space
  (`src/components/CoverCard.tsx`), placed at y=90 in the 1080x1920
  frame; the reason telop sits below the price band.
- Pochi badge: search pose cropped at x=15%, y=4.5%, side=60% of width,
  navy ring + 「ポち」 tag, overlapping the panel bottom-left.
- Illustration zoom is a CSS transform scale (subpixel-smooth), so the
  ffmpeg zoompan judder workaround (3x supersample) is not needed.
- Fonts load from `public/fonts/` via FontFace + `delayRender`, so
  renders never fall back to a system font.

## Motion design (muted-first, 2026-12-07)

The video must read as a story with the sound off — never a still card.
Techniques adapted from hook-study references, kept factual (no fake
NG/OK, no countdown delaying the conclusion):

- **Conclusion first**: cover card readable from frame 0; the score
  starburst lands oversized and settles (数字ドン出し).
- **Blur → focus + punch zoom** on the illustration in the first 0.7s,
  then the slow zoom/pan takes over.
- **Staggered entrances**: top pill, category chip, product name lines,
  Pochi badge, price band slide/pop in sequence; price pulses once.
- **Reason telop**: 「✓ 高得点の理由」 label plus phrase-by-phrase reveal
  with a gold highlight sweeping to white, synced to narration start.
- **Story progress** (DailyReel): 結論 → 理由 → 詳細 steps pinned at the
  top, active step highlighted.
- **Weekly lineup**: tiles settle in rank order within 1s (all present
  from frame 0 for the cover), rank/score badges pop, bottom caption
  「このあと順位順に理由を紹介」; product segments carry a red 第N位
  stamp and a bobbing Pochi PiP.
- **Background shine sweep** every 5s so no frame is fully static.
- **Closing**: Pochi slides in, guidance lines stagger, gold underline
  sweeps under the text.
