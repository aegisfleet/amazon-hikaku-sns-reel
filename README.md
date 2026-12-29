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

## DailyTalkReel props (Site Walkthrough + TV-shopping Q&A, 1080x1920, 30fps)

Script-agnostic talk format with **zero Amazon product images** and **zero fake product illustrations**.
When `siteUrl` (an `amazon-hikaku.com` product review URL) is provided, `scripts/render.mjs` automatically fetches and sanitizes the live page via `scripts/sanitize-site.mjs` (stripping all `<img>` tags, `<script>` tags, ads, shop buttons, and floating menu buttons) and renders it inside a **full-width upper smartphone browser frame (`x=36..1044`, width `1008px`)** while keeping the lower talk stage left-aligned (`x=36..892`, width `856px`) clear of Instagram's lower-right action icons and bottom caption bar.

Pochi (`pochi`) and a female listener (`listener`) walk through the real page in sync with the conversation:
1. **Intro (`siteSection: "hero"`)**: simple product introduction banner (`hookHeadline`) + top of the product detail card.
2. **Plus Points (`siteSection: "plus"`)**: auto-scrolls to `.hero-score-plus` (評価のプラス要因).
3. **Minus Points (`siteSection: "minus"`)**: auto-scrolls to `.hero-score-minus` (注意点・マイナス要因).
4. **User Reviews & Score Climax (`siteSection: "reviews"`, `tone: "score"`)**: auto-scrolls to `🗣️ 購入者の声` with the 12-point red Starburst score badge, and CTA.

If `siteUrl` is omitted, `DailyTalkReel` automatically falls back to the pure TV-shopping data-board mode (`boardTitle` / `boardValue` / `boardSub`).

```json
{
  "category": "ステンレスボトル",
  "name1": "タイガー魔法瓶 スクリューマグ",
  "name2": "500ml MMZ-W050",
  "score": 92,
  "price": "2,680",
  "siteUrl": "https://www.amazon-hikaku.com/b0cfwvp9c4/",
  "hookHeadline": "水筒選びで失敗したくない人へ！",
  "hookBadge": "食洗機OK × 約190g",
  "listenerName": "聞き手",
  "dialogue": [
    {
      "speaker": "pochi",
      "text": "水筒選びで失敗したくない人、買う前にこの注意点だけチェックして！独自採点はなんと92点です！",
      "audio": "/abs/path/turn-0.wav",
      "pose": "point",
      "tone": "hook",
      "siteSection": "hero"
    },
    {
      "speaker": "pochi",
      "text": "プラス評価の一番人気はパッキン一体型！外さずそのまま食洗機OK、本体も約190gと超軽量です！",
      "audio": "/abs/path/turn-1.wav",
      "pose": "check",
      "siteSection": "plus"
    },
    {
      "speaker": "pochi",
      "text": "マイナス点は保温力が標準的なところと、底面が少し傷つきやすい点。ここだけ知っておくと安心です！",
      "audio": "/abs/path/turn-2.wav",
      "pose": "search",
      "tone": "caution",
      "siteSection": "minus"
    },
    {
      "speaker": "pochi",
      "text": "実際に使った人からも「洗うのが劇的にラク」と大好評！独自採点は92点、詳しくはプロフィールのリンクから！",
      "audio": "/abs/path/turn-3.wav",
      "pose": "check",
      "tone": "score",
      "siteSection": "reviews"
    }
  ],
  "bgm": "bgm-theme.mp3"
}
```

- Supported `siteSection` values: `"hero"` | `"plus"` | `"minus"` | `"reviews"` | `"features"` | `"compare"` | `"summary"`. Exact scroll Y-offsets are measured automatically from the live sanitized DOM at render time (fallback to `siteScrollY` percentage `0..100` if omitted).
- `siteUrl`, `siteSection`, `boardTitle`, `boardValue`, `boardSub`, `pose`, `tone`, `hookHeadline`, `hookBadge`, `ctaText`, and `ctaAudio` are all optional — even a minimal `{speaker, text, audio}` dialogue list renders cleanly.
- `scripts/render.mjs` automatically stages per-turn `audio` files (and optional `ctaAudio`), fetches & sanitizes `siteUrl` with zero `<img>` verification, probes real durations with `ffprobe`, and sets `durationInFrames`.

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

## License

Source code and documentation are licensed under the MIT License
(see [LICENSE](LICENSE)). Bundled assets are excluded from the MIT
License: the background music (`public/bgm-theme.mp3`), character
artwork (`public/pochi-*.webp`, `public/pochi-badge.png`), sample
illustration, and files under `sample/` are provided for use with
this project only and may not be reused or redistributed separately.
The character artwork includes third-party logo depictions.

Fonts (`public/fonts/`, M PLUS Rounded 1c) are licensed under the
SIL Open Font License 1.1; see `public/fonts/OFL.txt`.

This project is built with [Remotion](https://www.remotion.dev/),
which has its own license: free for individuals, companies of up to
3 people, and non-profits; companies of 4 or more people need a
Remotion Company License. Check Remotion's license terms before
using this project.
