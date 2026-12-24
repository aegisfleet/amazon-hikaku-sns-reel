/**
 * Fetch and sanitize an amazon-hikaku.com product detail page for safe,
 * offline Remotion rendering with ZERO Amazon product images.
 *
 * Compliance guarantee:
 * - Strips every <img> tag and every external image/script/ad URL at the HTML/CSS level.
 * - Never downloads, caches, or embeds Amazon product photos (media-amazon.com / images-amazon.com).
 * - Preserves only amazon-hikaku.com's original comparison UI (score bar, scoring rationale,
 *   features, pros/cons, user review summary, competitor comparison cards).
 */
import fs from 'node:fs';
import path from 'node:path';

const USER_AGENT =
  'Mozilla/5.0 (compatible; Google-Agent; +https://developers.google.com/crawling/docs/crawlers-fetchers/google-agent)';

const CSS_FILES = [
  '/css/variables.css',
  '/css/style.css',
  '/css/search.css',
];

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Fetch with spaced retries (2026-12-23 operator decision: on site-fetch
 * failure, wait and retry rather than falling back to the data-board form).
 * Up to 4 attempts total, waiting 2s / 5s / 10s between them, so a transient
 * outage costs at most ~17s of waiting plus per-attempt timeouts and does
 * not stall the cron run. Client errors other than 429 are not retried.
 */
async function fetchText(url) {
  const retryDelaysMs = [2000, 5000, 10000];
  let lastError;
  for (let attempt = 0; attempt <= retryDelaysMs.length; attempt++) {
    try {
      const res = await fetch(url, {
        headers: {'User-Agent': USER_AGENT},
        redirect: 'follow',
        signal: AbortSignal.timeout(15000),
      });
      if (res.ok) {
        return await res.text();
      }
      const err = new Error(`Failed to fetch ${url}: HTTP ${res.status}`);
      if (res.status !== 429 && res.status < 500) {
        throw err; // non-retryable client error
      }
      lastError = err;
    } catch (err) {
      if (/HTTP 4\d\d/.test(err.message) && !/HTTP 429/.test(err.message)) {
        throw err;
      }
      lastError = err;
    }
    if (attempt < retryDelaysMs.length) {
      console.warn(
        `[sanitize-site] fetch failed (${lastError.message}); retrying in ${retryDelaysMs[attempt] / 1000}s (attempt ${attempt + 2}/${retryDelaysMs.length + 1})`,
      );
      await sleep(retryDelaysMs[attempt]);
    }
  }
  throw lastError;
}

function sanitizeCss(css) {
  return css
    .replace(/@import\s+url\([^)]+\)\s*;/gi, '')
    .replace(/url\(['"]?[^'")]+['"]?\)/gi, 'none');
}

function buildCaptureOverrideCss() {
  return `
<style id="reel-capture-sanitize">
@font-face {
  font-family: 'M PLUS Rounded 1c';
  src: url('../fonts/MPLUSRounded1c-Regular.ttf') format('truetype');
  font-weight: 400;
}
@font-face {
  font-family: 'M PLUS Rounded 1c';
  src: url('../fonts/MPLUSRounded1c-Bold.ttf') format('truetype');
  font-weight: 700;
}
@font-face {
  font-family: 'M PLUS Rounded 1c';
  src: url('../fonts/MPLUSRounded1c-ExtraBold.ttf') format('truetype');
  font-weight: 800;
}
html, body {
  font-family: 'M PLUS Rounded 1c', 'Noto Sans CJK JP', sans-serif !important;
  background: #F1F5F9 !important;
  margin: 0 !important;
  padding: 0 !important;
  overflow-x: hidden !important;
  -webkit-font-smoothing: antialiased;
}
/* Strictly hide all image containers, external widgets, chrome, ads, and shop CTAs */
img, picture, figure,
header, .site-header, nav, .breadcrumb, .breadcrumbs, footer, .site-footer,
aside, .sidebar, .sidebar-quick-buy-card,
.product-hero-image, .product-image-carousel, .carousel-container,
.hero-actions, .hero-actions-main, .product-shop-buttons,
.btn-shop, [class*="btn-amazon"], .sticky-cta-btn,
.pickup-card-image, .card-image, .card-image-noimage,
.competitor-image, .competitor-thumb, .competitor-preview-image,
.keepa-section, .keepa-card, .price-history-section, [class*="keepa"],
.ad-container, .ad-slot, ins.adsbygoogle, .share-buttons, .toc, .table-of-contents,
.ai-disclaimer, .article-top-bar, .font-size-switcher, [class*="nav-drawer"], [class*="menu-trigger"], [class*="menu-tab"], [id*="nav-menu"], button[aria-label*="メニュー"],
.material-symbols-outlined, .material-icons {
  display: none !important;
}
html::-webkit-scrollbar, body::-webkit-scrollbar {
  display: none !important;
}
main, .container, .article-container, .product-detail-container, .page-wrapper {
  max-width: 100% !important;
  width: 100% !important;
  padding: 10px 14px 40px !important;
  margin: 0 !important;
  box-sizing: border-box !important;
}
.product-hero-card {
  display: block !important;
  margin: 4px 0 16px !important;
  padding: 16px !important;
  border-radius: 18px !important;
  background: #FFFFFF !important;
  box-shadow: 0 6px 20px rgba(15, 23, 42, 0.08) !important;
}
.product-hero-info {
  width: 100% !important;
  max-width: 100% !important;
}
h1 {
  font-size: 20px !important;
  line-height: 1.35 !important;
  margin: 0 0 12px 0 !important;
}
h2 {
  font-size: 18px !important;
  margin-top: 18px !important;
  margin-bottom: 10px !important;
}
.feature-grid, .pros-cons-grid, .competitor-cards {
  display: flex !important;
  flex-direction: column !important;
  gap: 12px !important;
}
</style>`;
}

export function sanitizeHtml(rawHtml) {
  let html = rawHtml;
  // 1. Remove all scripts & noscript blocks
  html = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '');
  html = html.replace(/<noscript\b[^>]*>[\s\S]*?<\/noscript>/gi, '');
  // 2. Remove ALL <img> tags (zero Amazon/Keepa/third-party images can survive)
  html = html.replace(/<img\b[^>]*>/gi, '');
  // 2b. Remove other media-bearing elements that could carry product images
  html = html.replace(/<picture\b[^>]*>[\s\S]*?<\/picture>/gi, '');
  html = html.replace(/<video\b[^>]*>[\s\S]*?<\/video>/gi, '');
  html = html.replace(/<(?:source|iframe|object|embed)\b[^>]*>/gi, '');
  html = html.replace(/<image\b[^>]*>/gi, ''); // SVG <image>
  html = html.replace(/\ssrcset="[^"]*"/gi, '');
  // 3. Remove external stylesheets/preconnects/fonts, rewrite local CSS to ./css/
  html = html.replace(/<link[^>]+href="https?:\/\/[^"]+"[^>]*>/gi, '');
  html = html.replace(/href="\/css\//g, 'href="./css/');
  // 4. Remove inline url(...) references (external and relative alike)
  html = html.replace(/url\(['"]?[^'")]+['"]?\)/gi, 'none');
  // 5. Inject clean mobile reel stylesheet right before </head>
  html = html.replace(/<\/head>/i, `${buildCaptureOverrideCss()}\n</head>`);
  return html;
}

/**
 * Prepare a sanitized local copy of an amazon-hikaku.com product page inside `outDir`.
 * Returns `{ indexPath, url }` where `indexPath` is relative to `public/`.
 */
export async function prepareSanitizedSitePage({
  siteUrl,
  outDir,
  localHtmlPath,
  localCssDir,
}) {
  fs.mkdirSync(path.join(outDir, 'css'), {recursive: true});

  let rawHtml;
  if (localHtmlPath && fs.existsSync(localHtmlPath)) {
    rawHtml = fs.readFileSync(localHtmlPath, 'utf8');
  } else {
    rawHtml = await fetchText(siteUrl);
  }

  const origin = siteUrl ? new URL(siteUrl).origin : 'https://www.amazon-hikaku.com';
  for (const cssRel of CSS_FILES) {
    const fileName = path.basename(cssRel);
    const dest = path.join(outDir, 'css', fileName);
    const localSrc = localCssDir ? path.join(localCssDir, fileName) : null;
    let cssText;
    if (localSrc && fs.existsSync(localSrc)) {
      cssText = fs.readFileSync(localSrc, 'utf8');
    } else {
      cssText = await fetchText(`${origin}${cssRel}`);
    }
    fs.writeFileSync(dest, sanitizeCss(cssText), 'utf8');
  }

  const cleanHtml = sanitizeHtml(rawHtml);
  // Hard safety assertion: zero media-amazon or images-amazon img tags may remain
  if (/<(?:img|picture|video|source|iframe|object|embed|image)\b/i.test(cleanHtml)) {
    throw new Error('Sanitization assertion failed: media tag still present');
  }
  fs.writeFileSync(path.join(outDir, 'index.html'), cleanHtml, 'utf8');
  return {htmlFile: path.join(outDir, 'index.html')};
}
