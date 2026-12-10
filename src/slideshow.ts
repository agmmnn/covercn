import { buildFxAndFrame, hashString, parseFrame, parseFxList, parseHex } from "./fx";
import {
  SLIDESHOW_EFFECTS,
  type EmbeddedScene,
  type EmbeddedSlide,
  type RepoImage,
  type SceneTransition,
  type SlideshowEffect,
  type SlideshowFit,
  type SlideshowOptions,
} from "./types";

// GitHub Camo proxy caps images at ~5 MB; Base64 adds ~33% overhead,
// so capping raw image payloads at ~3.2 MB keeps the final SVG safely under 4.5 MB.
export const MAX_SLIDESHOW_RAW_BYTES = 3_200_000;
const MAX_SINGLE_SLIDE_BYTES = 2_000_000;

export const DEFAULT_SLIDESHOW_OPTIONS: SlideshowOptions = {
  count: 4,
  duration: 3,
  effect: "fade",
  width: 800,
  height: 450,
  radius: 12,
  fit: "cover",
  bar: false,
  dots: true,
  caption: false,
  bg: "#0d1117",
  shuffle: true,
  intensity: 1,
  hud: true,
  scenes: 1,
  sceneTransition: "fade",
  fx: [],
  frame: "none",
  accent: "#0e7c66",
  beforeLabel: "Before",
  afterLabel: "After",
};

const EFFECT_ALIASES: Record<string, SlideshowEffect> = {
  cut: "none",
  instant: "none",
  "before-after": "compare",
  split: "compare",
  diff: "compare",
  wall: "marquee",
  tilted: "marquee",
  collage: "grid",
  curtain: "wipe",
  circle: "iris",
  deck: "stack",
  card: "flip",
  layers: "parallax",
  depth: "parallax",
  "2.5d": "parallax",
  orbital: "parallax",
  dolly: "parallax-dolly",
  focus: "parallax-focus",
  "rack-focus": "parallax-focus",
  dof: "parallax-focus",
  float: "parallax-float",
  "zero-g": "parallax-float",
  tilt: "parallax-tilt",
  sway: "parallax-tilt",
  pendulum: "parallax-tilt",
  reveal: "parallax-reveal",
  build: "parallax-reveal",
  "parallax-pan": "parallax-scroll",
  vscroll: "parallax-vscroll",
  elevator: "parallax-vscroll",
};

const VALID_EFFECT_SET = new Set<string>(SLIDESHOW_EFFECTS);

export function normalizeEffect(raw: string | null): SlideshowEffect {
  const key = (raw ?? "").trim().toLowerCase();
  if (VALID_EFFECT_SET.has(key)) return key as SlideshowEffect;
  if (key in EFFECT_ALIASES) return EFFECT_ALIASES[key];
  return DEFAULT_SLIDESHOW_OPTIONS.effect;
}

function clampInt(val: string | null, fallback: number, min: number, max: number): number {
  if (val === null) return fallback;
  const n = Number.parseInt(val, 10);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function clampFloat(val: string | null, fallback: number, min: number, max: number): number {
  if (val === null) return fallback;
  const n = Number.parseFloat(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function parseBool(val: string | null, fallback: boolean): boolean {
  if (val === null) return fallback;
  const v = val.toLowerCase();
  if (v === "1" || v === "true" || v === "yes" || v === "on") return true;
  if (v === "0" || v === "false" || v === "no" || v === "off") return false;
  return fallback;
}

function parseHexColor(val: string | null, fallback: string): string {
  if (!val) return fallback;
  const cleaned = val.trim().replace(/^#/, "");
  if (/^[0-9a-fA-F]{3}$|^[0-9a-fA-F]{6}$/.test(cleaned)) {
    return `#${cleaned}`;
  }
  return fallback;
}

export function isParallaxEffect(effect: SlideshowEffect): boolean {
  return effect === "parallax" || effect.startsWith("parallax-");
}

function parseSceneTransition(raw: string | null): SceneTransition {
  const v = (raw ?? "").trim().toLowerCase();
  if (v === "wipe" || v === "iris" || v === "none" || v === "fade") return v;
  if (v === "cut") return "none";
  if (v === "curtain") return "wipe";
  if (v === "circle") return "iris";
  return "fade";
}

export function sortLayersBackToFront(images: readonly RepoImage[]): RepoImage[] {
  const rank = (name: string): number => {
    const lower = name.toLowerCase();
    // Explicit numeric prefix (01-..., 02-...) should keep its exact numeric order
    if (/^\d+/.test(lower)) return 1;
    // Unnumbered background/bg files always go to the very back
    if (/(^|[_\-\s])(bg|background|sky)([_\-\s.]|$)/.test(lower)) return 0;
    // Unnumbered hud/ui/overlay files always go to the very front
    if (/(^|[_\-\s])(hud|ui|overlay|fg|foreground)([_\-\s.]|$)/.test(lower)) return 2;
    return 1;
  };
  return [...images].sort((a, b) => {
    const ra = rank(a.name);
    const rb = rank(b.name);
    if (ra !== rb) return ra - rb;
    return a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: "base" });
  });
}

export function parseSlideshowOptions(params: URLSearchParams): SlideshowOptions {
  const modeParam = (params.get("mode") ?? "").toLowerCase();
  const effect =
    params.get("effect") !== null
      ? normalizeEffect(params.get("effect"))
      : modeParam === "parallax"
        ? "parallax"
        : DEFAULT_SLIDESHOW_OPTIONS.effect;

  const isParallax = isParallaxEffect(effect);

  const rawFit = (params.get("fit") ?? "").toLowerCase();
  const fit: SlideshowFit =
    rawFit === "contain" || rawFit === "cover"
      ? rawFit
      : DEFAULT_SLIDESHOW_OPTIONS.fit;

  return {
    count: clampInt(params.get("count"), isParallax ? 8 : DEFAULT_SLIDESHOW_OPTIONS.count, 1, 8),
    duration: clampFloat(params.get("duration"), DEFAULT_SLIDESHOW_OPTIONS.duration, 1, 15),
    effect,
    width: clampInt(params.get("width") ?? params.get("w"), DEFAULT_SLIDESHOW_OPTIONS.width, 160, 1920),
    height: clampInt(params.get("height") ?? params.get("h"), DEFAULT_SLIDESHOW_OPTIONS.height, 90, 1080),
    radius: clampInt(params.get("radius"), DEFAULT_SLIDESHOW_OPTIONS.radius, 0, 64),
    fit,
    bar: parseBool(params.get("bar"), DEFAULT_SLIDESHOW_OPTIONS.bar),
    dots: parseBool(params.get("dots"), isParallax ? false : DEFAULT_SLIDESHOW_OPTIONS.dots),
    caption: parseBool(params.get("caption"), DEFAULT_SLIDESHOW_OPTIONS.caption),
    bg: parseHexColor(params.get("bg"), DEFAULT_SLIDESHOW_OPTIONS.bg),
    shuffle: parseBool(params.get("shuffle"), isParallax ? false : DEFAULT_SLIDESHOW_OPTIONS.shuffle),
    intensity: clampFloat(params.get("intensity"), DEFAULT_SLIDESHOW_OPTIONS.intensity, 0.25, 2.5),
    hud: parseBool(params.get("hud"), DEFAULT_SLIDESHOW_OPTIONS.hud),
    scenes: clampInt(params.get("scenes"), DEFAULT_SLIDESHOW_OPTIONS.scenes, 1, 4),
    sceneTransition: parseSceneTransition(params.get("transition")),
    fx: parseFxList(params.get("fx")),
    frame: parseFrame(params.get("frame")),
    accent: parseHex(params.get("accent"), DEFAULT_SLIDESHOW_OPTIONS.accent),
    beforeLabel: (params.get("before") ?? DEFAULT_SLIDESHOW_OPTIONS.beforeLabel).slice(0, 28),
    afterLabel: (params.get("after") ?? DEFAULT_SLIDESHOW_OPTIONS.afterLabel).slice(0, 28),
  };
}

export function shuffleArray<T>(items: readonly T[], rng: () => number = Math.random): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

/**
 * Picks up to `count` images while keeping combined raw byte size within `maxRawBytes`
 * so the resulting Base64 SVG stays well below GitHub Camo's ~5 MB cap.
 */
export function selectSlides(
  images: readonly RepoImage[],
  count: number,
  shuffle = true,
  maxRawBytes = MAX_SLIDESHOW_RAW_BYTES,
  rng: () => number = Math.random,
): RepoImage[] {
  if (images.length === 0) return [];
  const target = Math.max(1, Math.min(count, images.length));
  const ordered = shuffle ? shuffleArray(images, rng) : [...images];

  const picked: RepoImage[] = [];
  let totalBytes = 0;

  for (const img of ordered) {
    if (picked.length >= target) break;
    const size = img.size > 0 ? img.size : 150_000;
    if (size > MAX_SINGLE_SLIDE_BYTES) continue;
    if (picked.length > 0 && totalBytes + size > maxRawBytes) continue;
    picked.push(img);
    totalBytes += size;
  }

  // Fallback: if all files were individually huge, pick the smallest one
  if (picked.length === 0) {
    const bySmallest = [...images].sort((a, b) => a.size - b.size);
    return [bySmallest[0]];
  }

  return picked;
}

export function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000; // 32KB chunks avoid call-stack overflow
  let binary = "";
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, Math.min(i + chunkSize, bytes.length));
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}

export function escapeXml(str: string): string {
  return str
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function fmtNum(n: number): string {
  return Number(n.toFixed(3)).toString();
}

function cleanCaptionName(filename: string): string {
  const noExt = filename.replace(/\.[^.]+$/, "");
  return noExt.length > 44 ? `${noExt.slice(0, 41)}...` : noExt;
}

function buildCaptionMarkup(name: string, width: number, height: number): string {
  const safeName = escapeXml(cleanCaptionName(name));
  const pillW = Math.min(width - 32, Math.max(120, safeName.length * 7.6 + 24));
  return `<g transform="translate(16, ${height - 46})">
            <rect x="0" y="0" width="${fmtNum(pillW)}" height="28" rx="14" fill="rgba(13,17,23,0.72)" stroke="rgba(255,255,255,0.16)" stroke-width="1" />
            <text x="12" y="18.5" fill="#f0f6fc" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,Helvetica,Arial,sans-serif" font-size="12" font-weight="500">${safeName}</text>
          </g>`;
}

function renderFilmstripSvg(
  slides: readonly EmbeddedSlide[],
  options: SlideshowOptions,
): string {
  const { width, height, radius, fit, bg, duration, caption } = options;
  const preserveAspectRatio = fit === "contain" ? "xMidYMid meet" : "xMidYMid slice";
  const pad = 12;
  const gap = 12;
  const cardH = Math.max(60, height - pad * 2);
  const cardW = Math.max(120, Math.round(width * 0.46));
  const step = cardW + gap;
  const loopDist = slides.length * step;
  const totalSec = Math.max(3, slides.length * duration);
  const cardRadius = Math.max(0, Math.min(radius, 16));

  const defsCards = slides
    .map((slide, i) => {
      const cap = caption ? buildCaptionMarkup(slide.name, cardW, cardH) : "";
      return `<g id="rri-card-${i}">
      <g clip-path="url(#rri-card-clip)">
        <rect x="0" y="0" width="${cardW}" height="${cardH}" fill="${bg}" />
        <image href="data:${slide.mimeType};base64,${slide.base64}" x="0" y="0" width="${cardW}" height="${cardH}" preserveAspectRatio="${preserveAspectRatio}" />
        ${cap}
      </g>
    </g>`;
    })
    .join("\n    ");

  // Clone enough leading cards via <use> (zero Base64 duplication!) to fill the viewport seamlessly
  const cloneCount = Math.min(slides.length, Math.ceil(width / step) + 1);
  const uses: string[] = [];
  for (let i = 0; i < slides.length; i++) {
    uses.push(`<use href="#rri-card-${i}" x="${i * step}" y="${pad}" />`);
  }
  for (let c = 0; c < cloneCount; c++) {
    const idx = c % slides.length;
    uses.push(`<use href="#rri-card-${idx}" x="${(slides.length + c) * step}" y="${pad}" />`);
  }

  const clipDef =
    radius > 0
      ? `<clipPath id="rri-clip"><rect x="0" y="0" width="${width}" height="${height}" rx="${radius}" ry="${radius}" /></clipPath>`
      : "";
  const clipAttr = radius > 0 ? ` clip-path="url(#rri-clip)"` : "";

  const css = `
@keyframes rri-filmstrip {
  0% { transform: translateX(0px); }
  100% { transform: translateX(-${loopDist}px); }
}
.strip {
  animation: rri-filmstrip ${fmtNum(totalSec)}s linear infinite;
}
@media (prefers-reduced-motion: reduce) {
  .strip { animation: none !important; }
}`;

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="Random repository image filmstrip">
  <defs>
    ${clipDef}
    <clipPath id="rri-card-clip"><rect x="0" y="0" width="${cardW}" height="${cardH}" rx="${cardRadius}" ry="${cardRadius}" /></clipPath>
    ${defsCards}
    <style>${css}</style>
  </defs>
  <g${clipAttr}>
    <rect x="0" y="0" width="${width}" height="${height}" fill="${bg}" />
    <g class="strip">
      ${uses.join("\n      ")}
    </g>
  </g>
</svg>`;
}

function renderGridSvg(
  slides: readonly EmbeddedSlide[],
  options: SlideshowOptions,
): string {
  const { width, height, radius, fit, bg, duration, bar } = options;
  const preserveAspectRatio = fit === "contain" ? "xMidYMid meet" : "xMidYMid slice";
  const pad = 10;
  const gap = 10;
  const cellW = Math.max(60, Math.floor((width - pad * 2 - gap) / 2));
  const cellH = Math.max(40, Math.floor((height - pad * 2 - gap) / 2));
  const cellRadius = Math.max(0, Math.min(radius, 14));

  const defsImages = slides
    .map(
      (slide, i) =>
        `<image id="rri-tile-${i}" href="data:${slide.mimeType};base64,${slide.base64}" x="0" y="0" width="${cellW}" height="${cellH}" preserveAspectRatio="${preserveAspectRatio}" />`,
    )
    .join("\n    ");

  const n = slides.length;
  const totalSec = Math.max(1, n * duration);
  const slotPct = 100 / Math.max(1, n);
  const transPct = Math.min(slotPct * 0.28, 10);
  const transSec = (transPct / 100) * totalSec;

  const cellPositions = [
    { x: pad, y: pad, startOffset: 0, phaseShift: 0 },
    { x: pad + cellW + gap, y: pad, startOffset: 1, phaseShift: duration * 0.25 },
    { x: pad, y: pad + cellH + gap, startOffset: 2, phaseShift: duration * 0.5 },
    { x: pad + cellW + gap, y: pad + cellH + gap, startOffset: 3, phaseShift: duration * 0.75 },
  ];

  const cellsMarkup = cellPositions
    .map((cell, cellIdx) => {
      if (n <= 1) {
        return `<g transform="translate(${cell.x}, ${cell.y})" clip-path="url(#rri-cell-clip)">
      <use href="#rri-tile-0" />
    </g>`;
      }

      const layers = slides
        .map((_, k) => {
          const imgIdx = (k + cell.startOffset) % n;
          let rawDelay = k * duration - transSec - cell.phaseShift;
          while (rawDelay > 0) rawDelay -= totalSec;
          return `<g class="cell-slide cell-slide-${k}" style="animation-delay:${fmtNum(rawDelay)}s"><use href="#rri-tile-${imgIdx}" /></g>`;
        })
        .join("\n      ");

      return `<g transform="translate(${cell.x}, ${cell.y})" clip-path="url(#rri-cell-clip)" data-cell="${cellIdx}">
      <rect x="0" y="0" width="${cellW}" height="${cellH}" fill="${bg}" />
      ${layers}
    </g>`;
    })
    .join("\n    ");

  const clipDef =
    radius > 0
      ? `<clipPath id="rri-clip"><rect x="0" y="0" width="${width}" height="${height}" rx="${radius}" ry="${radius}" /></clipPath>`
      : "";
  const clipAttr = radius > 0 ? ` clip-path="url(#rri-clip)"` : "";

  const css =
    n <= 1
      ? ""
      : `
@keyframes rri-grid {
  0% { opacity: 0; }
  ${fmtNum(transPct)}% { opacity: 1; }
  ${fmtNum(slotPct)}% { opacity: 1; }
  ${fmtNum(slotPct + transPct)}% { opacity: 0; }
  100% { opacity: 0; }
}
.cell-slide {
  opacity: 0;
  animation: rri-grid ${fmtNum(totalSec)}s ease-in-out infinite;
}
${
  bar
    ? `
@keyframes rri-bar {
  0% { transform: scaleX(0); }
  100% { transform: scaleX(1); }
}
.progress-fill {
  transform-box: fill-box;
  transform-origin: left center;
  animation: rri-bar ${fmtNum(duration)}s linear infinite;
}`
    : ""
}
@media (prefers-reduced-motion: reduce) {
  .cell-slide, .progress-fill { animation: none !important; }
  .cell-slide { opacity: 0 !important; }
  .cell-slide-0 { opacity: 1 !important; }
}`;

  const barMarkup =
    bar && n > 1
      ? `<g>
    <rect x="0" y="${height - 4}" width="${width}" height="4" fill="rgba(255,255,255,0.18)" />
    <rect class="progress-fill" x="0" y="${height - 4}" width="${width}" height="4" fill="rgba(255,255,255,0.9)" />
  </g>`
      : "";

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="Random repository image grid collage">
  <defs>
    ${clipDef}
    <clipPath id="rri-cell-clip"><rect x="0" y="0" width="${cellW}" height="${cellH}" rx="${cellRadius}" ry="${cellRadius}" /></clipPath>
    ${defsImages}
    <style>${css}</style>
  </defs>
  <g${clipAttr}>
    <rect x="0" y="0" width="${width}" height="${height}" fill="${bg}" />
    ${cellsMarkup}
    ${barMarkup}
  </g>
</svg>`;
}

function buildAnimationCss(
  slideCount: number,
  options: SlideshowOptions,
): { css: string; slideDelays: string[]; dotDelays: string[] } {
  const { duration, effect, width, height } = options;

  if (slideCount <= 1) {
    return {
      css: `.slide { opacity: 1; }`,
      slideDelays: ["0s"],
      dotDelays: ["0s"],
    };
  }

  const totalSec = slideCount * duration;
  const slotPct = 100 / slideCount;
  const isInstant = effect === "none";
  const transPct = isInstant
    ? 0
    : Math.min(
        slotPct * 0.24,
        effect === "slide" || effect === "slide-up" || effect === "slide-down" || effect === "wipe"
          ? 8
          : 10,
      );
  const transSec = (transPct / 100) * totalSec;

  const slideDelays: string[] = [];
  const dotDelays: string[] = [];
  for (let i = 0; i < slideCount; i++) {
    let rawDelay = isInstant ? -(((slideCount - i) % slideCount) * duration) : i * duration - transSec;
    while (rawDelay > 0) rawDelay -= totalSec;
    slideDelays.push(`${fmtNum(rawDelay)}s`);

    let dotDelay = i * duration;
    while (dotDelay > 0) dotDelay -= totalSec;
    dotDelays.push(`${fmtNum(dotDelay)}s`);
  }

  let keyframes = "";
  let slideRule = "";
  const offPct = Math.min(slotPct + transPct + 0.05, 99.9);

  switch (effect) {
    case "none": {
      keyframes = `
@keyframes rri-none {
  0% { opacity: 1; }
  ${fmtNum(slotPct)}% { opacity: 0; }
  100% { opacity: 0; }
}`;
      slideRule = `
.slide {
  opacity: 0;
  animation: rri-none ${fmtNum(totalSec)}s steps(1, end) infinite;
}`;
      break;
    }

    case "fade": {
      keyframes = `
@keyframes rri-fade {
  0% { opacity: 0; }
  ${fmtNum(transPct)}% { opacity: 1; }
  ${fmtNum(slotPct)}% { opacity: 1; }
  ${fmtNum(slotPct + transPct)}% { opacity: 0; }
  100% { opacity: 0; }
}`;
      slideRule = `
.slide {
  opacity: 0;
  animation: rri-fade ${fmtNum(totalSec)}s ease-in-out infinite;
}`;
      break;
    }

    case "kenburns": {
      keyframes = `
@keyframes rri-kenburns {
  0% { opacity: 0; transform: scale(1); }
  ${fmtNum(transPct)}% { opacity: 1; transform: scale(1.015); }
  ${fmtNum(slotPct)}% { opacity: 1; transform: scale(1.07); }
  ${fmtNum(slotPct + transPct)}% { opacity: 0; transform: scale(1.09); }
  100% { opacity: 0; transform: scale(1); }
}`;
      slideRule = `
.slide {
  opacity: 0;
  transform-box: fill-box;
  transform-origin: center center;
  animation: rri-kenburns ${fmtNum(totalSec)}s ease-in-out infinite;
}`;
      break;
    }

    case "slide": {
      keyframes = `
@keyframes rri-slide {
  0% { transform: translateX(${width}px); opacity: 1; }
  ${fmtNum(transPct)}% { transform: translateX(0px); opacity: 1; }
  ${fmtNum(slotPct)}% { transform: translateX(0px); opacity: 1; }
  ${fmtNum(slotPct + transPct)}% { transform: translateX(-${width}px); opacity: 1; }
  ${fmtNum(offPct)}% { transform: translateX(${width}px); opacity: 0; }
  100% { transform: translateX(${width}px); opacity: 0; }
}`;
      slideRule = `
.slide {
  opacity: 0;
  animation: rri-slide ${fmtNum(totalSec)}s cubic-bezier(0.65, 0, 0.35, 1) infinite;
}`;
      break;
    }

    case "slide-up": {
      keyframes = `
@keyframes rri-slide-up {
  0% { transform: translateY(${height}px); opacity: 1; }
  ${fmtNum(transPct)}% { transform: translateY(0px); opacity: 1; }
  ${fmtNum(slotPct)}% { transform: translateY(0px); opacity: 1; }
  ${fmtNum(slotPct + transPct)}% { transform: translateY(-${height}px); opacity: 1; }
  ${fmtNum(offPct)}% { transform: translateY(${height}px); opacity: 0; }
  100% { transform: translateY(${height}px); opacity: 0; }
}`;
      slideRule = `
.slide {
  opacity: 0;
  animation: rri-slide-up ${fmtNum(totalSec)}s cubic-bezier(0.65, 0, 0.35, 1) infinite;
}`;
      break;
    }

    case "slide-down": {
      keyframes = `
@keyframes rri-slide-down {
  0% { transform: translateY(-${height}px); opacity: 1; }
  ${fmtNum(transPct)}% { transform: translateY(0px); opacity: 1; }
  ${fmtNum(slotPct)}% { transform: translateY(0px); opacity: 1; }
  ${fmtNum(slotPct + transPct)}% { transform: translateY(${height}px); opacity: 1; }
  ${fmtNum(offPct)}% { transform: translateY(-${height}px); opacity: 0; }
  100% { transform: translateY(-${height}px); opacity: 0; }
}`;
      slideRule = `
.slide {
  opacity: 0;
  animation: rri-slide-down ${fmtNum(totalSec)}s cubic-bezier(0.65, 0, 0.35, 1) infinite;
}`;
      break;
    }

    case "wipe": {
      keyframes = `
@keyframes rri-wipe {
  0% { clip-path: inset(0 100% 0 0); opacity: 1; }
  ${fmtNum(transPct)}% { clip-path: inset(0 0% 0 0); opacity: 1; }
  ${fmtNum(slotPct)}% { clip-path: inset(0 0% 0 0); opacity: 1; }
  ${fmtNum(slotPct + transPct)}% { clip-path: inset(0 0% 0 100%); opacity: 1; }
  ${fmtNum(offPct)}% { clip-path: inset(0 100% 0 0); opacity: 0; }
  100% { clip-path: inset(0 100% 0 0); opacity: 0; }
}`;
      slideRule = `
.slide {
  opacity: 0;
  animation: rri-wipe ${fmtNum(totalSec)}s cubic-bezier(0.65, 0, 0.35, 1) infinite;
}`;
      break;
    }

    case "iris": {
      keyframes = `
@keyframes rri-iris {
  0% { clip-path: circle(0% at 50% 50%); opacity: 0; }
  ${fmtNum(transPct)}% { clip-path: circle(75% at 50% 50%); opacity: 1; }
  ${fmtNum(slotPct)}% { clip-path: circle(75% at 50% 50%); opacity: 1; }
  ${fmtNum(slotPct + transPct)}% { clip-path: circle(0% at 50% 50%); opacity: 0; }
  100% { clip-path: circle(0% at 50% 50%); opacity: 0; }
}`;
      slideRule = `
.slide {
  opacity: 0;
  animation: rri-iris ${fmtNum(totalSec)}s ease-in-out infinite;
}`;
      break;
    }

    case "blur": {
      keyframes = `
@keyframes rri-blur {
  0% { opacity: 0; filter: blur(10px); transform: scale(1.04); }
  ${fmtNum(transPct)}% { opacity: 1; filter: blur(0px); transform: scale(1); }
  ${fmtNum(slotPct)}% { opacity: 1; filter: blur(0px); transform: scale(1); }
  ${fmtNum(slotPct + transPct)}% { opacity: 0; filter: blur(10px); transform: scale(0.98); }
  100% { opacity: 0; filter: blur(10px); transform: scale(1.04); }
}`;
      slideRule = `
.slide {
  opacity: 0;
  transform-box: fill-box;
  transform-origin: center center;
  animation: rri-blur ${fmtNum(totalSec)}s ease-in-out infinite;
}`;
      break;
    }

    case "zoom": {
      keyframes = `
@keyframes rri-zoom {
  0% { opacity: 0; transform: scale(1.16); }
  ${fmtNum(transPct)}% { opacity: 1; transform: scale(1); }
  ${fmtNum(slotPct)}% { opacity: 1; transform: scale(1); }
  ${fmtNum(slotPct + transPct)}% { opacity: 0; transform: scale(0.9); }
  100% { opacity: 0; transform: scale(1.16); }
}`;
      slideRule = `
.slide {
  opacity: 0;
  transform-box: fill-box;
  transform-origin: center center;
  animation: rri-zoom ${fmtNum(totalSec)}s cubic-bezier(0.22, 1, 0.36, 1) infinite;
}`;
      break;
    }

    case "flip": {
      const halfTrans = transPct * 0.5;
      keyframes = `
@keyframes rri-flip {
  0% { opacity: 0; transform: scaleX(0); }
  ${fmtNum(halfTrans)}% { opacity: 0; transform: scaleX(0); }
  ${fmtNum(transPct)}% { opacity: 1; transform: scaleX(1); }
  ${fmtNum(slotPct)}% { opacity: 1; transform: scaleX(1); }
  ${fmtNum(slotPct + halfTrans)}% { opacity: 0; transform: scaleX(0); }
  100% { opacity: 0; transform: scaleX(0); }
}`;
      slideRule = `
.slide {
  opacity: 0;
  transform-box: fill-box;
  transform-origin: center center;
  animation: rri-flip ${fmtNum(totalSec)}s ease-in-out infinite;
}`;
      break;
    }

    case "stack": {
      const tossX = Math.round(width * 0.45);
      keyframes = `
@keyframes rri-stack {
  0% { opacity: 0; transform: scale(0.92) translateY(14px) rotate(0deg); }
  ${fmtNum(transPct)}% { opacity: 1; transform: scale(1) translateY(0px) rotate(0deg); }
  ${fmtNum(slotPct)}% { opacity: 1; transform: scale(1) translateY(0px) rotate(0deg); }
  ${fmtNum(slotPct + transPct)}% { opacity: 0; transform: translateX(-${tossX}px) translateY(-16px) rotate(-7deg) scale(0.94); }
  100% { opacity: 0; transform: scale(0.92) translateY(14px) rotate(0deg); }
}`;
      slideRule = `
.slide {
  opacity: 0;
  transform-box: fill-box;
  transform-origin: center center;
  animation: rri-stack ${fmtNum(totalSec)}s cubic-bezier(0.4, 0, 0.2, 1) infinite;
}`;
      break;
    }

    default:
      break;
  }

  const barCss = options.bar
    ? `
@keyframes rri-bar {
  0% { transform: scaleX(0); }
  100% { transform: scaleX(1); }
}
.progress-fill {
  transform-box: fill-box;
  transform-origin: left center;
  animation: rri-bar ${fmtNum(duration)}s linear infinite;
}`
    : "";

  const dotEndPct = Math.min(slotPct, 99.5);
  const dotsCss = options.dots
    ? `
@keyframes rri-dot {
  0%, ${fmtNum(Math.max(0.1, dotEndPct - 0.5))}% { opacity: 1; transform: scale(1.25); }
  ${fmtNum(dotEndPct)}%, 100% { opacity: 0.38; transform: scale(1); }
}
.dot {
  transform-box: fill-box;
  transform-origin: center center;
  opacity: 0.38;
  animation: rri-dot ${fmtNum(totalSec)}s linear infinite;
}`
    : "";

  const reducedMotionCss = `
@media (prefers-reduced-motion: reduce) {
  .slide, .progress-fill, .dot { animation: none !important; }
  .slide { opacity: 0 !important; transform: none !important; filter: none !important; clip-path: none !important; }
  .slide-0 { opacity: 1 !important; }
}`;

  return {
    css: `${keyframes}\n${slideRule}\n${barCss}\n${dotsCss}\n${reducedMotionCss}`,
    slideDelays,
    dotDelays,
  };
}

const FLOAT_PERIOD_FACTORS = [1.31, 1.07, 0.89, 1.19, 0.77, 1.43, 0.97, 1.13];

function isHudLayerName(name: string): boolean {
  return /(^|[_\-\s])(hud|ui|overlay)([_\-\s.]|$)/i.test(name);
}

/**
 * Generates defs, CSS rules, and <g> layers for a single parallax scene using any of the 8 parallax effects.
 * Namespaced by `prefix` so multiple parallax scenes can be embedded inside one multi-scene SVG.
 */
function buildParallaxSceneFragment(
  slides: readonly EmbeddedSlide[],
  options: SlideshowOptions,
  prefix: string,
): { defs: string; css: string; markup: string } {
  const { width, height, fit, duration, intensity, hud: hudFloat, effect } = options;
  const preserveAspectRatio = fit === "contain" ? "xMidYMid meet" : "xMidYMid slice";
  const n = slides.length;
  const cycleSec = Math.max(3, duration * 3);

  // Horizontal or vertical infinite scroll variants use <defs> + <use> (zero Base64 duplication)
  if (effect === "parallax-scroll" || effect === "parallax-vscroll") {
    const isVertical = effect === "parallax-vscroll";
    const defsImages = slides
      .map(
        (slide, i) =>
          `<image id="${prefix}-tile-${i}" href="data:${slide.mimeType};base64,${slide.base64}" x="0" y="0" width="${width}" height="${height}" preserveAspectRatio="${preserveAspectRatio}" />`,
      )
      .join("\n    ");

    const cssRules: string[] = [];
    const layerGroups: string[] = [];
    const kfGlobal = isVertical ? `${prefix}-vscroll` : `${prefix}-hscroll`;

    slides.forEach((_, i) => {
      const depth = n > 1 ? i / (n - 1) : 0.5;
      const layerSec = Math.max(2, (cycleSec * (2.6 - depth * 1.7)) / Math.max(0.5, intensity));
      cssRules.push(`
.${prefix}-l${i} {
  animation: ${kfGlobal} ${fmtNum(layerSec)}s linear infinite;
}`);
      layerGroups.push(`<g class="plx-layer ${prefix}-l${i}">
      <use href="#${prefix}-tile-${i}" x="0" y="0" />
      <use href="#${prefix}-tile-${i}" x="${isVertical ? 0 : width}" y="${isVertical ? height : 0}" />
    </g>`);
    });

    const kfCss = isVertical
      ? `@keyframes ${kfGlobal} { 0% { transform: translateY(0px); } 100% { transform: translateY(-${height}px); } }`
      : `@keyframes ${kfGlobal} { 0% { transform: translateX(0px); } 100% { transform: translateX(-${width}px); } }`;

    return {
      defs: defsImages,
      css: `${kfCss}\n${cssRules.join("\n")}`,
      markup: layerGroups.join("\n    "),
    };
  }

  // Separate scene layers from HUD overlays for natural depth scaling
  const sceneIndices: number[] = [];
  slides.forEach((s, i) => {
    if (!isHudLayerName(s.name)) sceneIndices.push(i);
  });
  const maxSceneRank = Math.max(1, sceneIndices.length - 1);

  const cssRules: string[] = [];
  const layerElements: string[] = [];

  slides.forEach((slide, i) => {
    const hud = isHudLayerName(slide.name);
    const sceneRank = Math.max(0, sceneIndices.indexOf(i));
    const depth = sceneIndices.length > 1 ? sceneRank / maxSceneRank : 0.5;
    const kfName = `${prefix}-k${i}`;
    const cls = `${prefix}-l${i}`;

    const baseDx = hud
      ? hudFloat
        ? Math.max(2, Math.round(width * 0.006 * intensity))
        : 0
      : Math.max(2, Math.round(width * (0.004 + depth * 0.028 * intensity)));
    const baseDy = hud
      ? hudFloat
        ? Math.max(1, Math.round(height * 0.008 * intensity))
        : 0
      : Math.max(1, Math.round(height * (0.003 + depth * 0.014 * intensity)));

    const overscan = (dx: number, dy: number, extra = 0.012): number => {
      if (hud) return 1;
      return Number((1 + Math.max((2 * dx) / width, (2 * dy) / height) + extra).toFixed(4));
    };

    if (hud && !hudFloat && effect !== "parallax-reveal") {
      cssRules.push(`.${cls} { transform: none; }`);
    } else if (effect === "parallax-dolly") {
      const sMin = hud ? 1 : 1.015;
      const sMax = hud
        ? Number((1 + 0.018 * intensity).toFixed(4))
        : Number((1.015 + (0.018 + depth * 0.13 * intensity)).toFixed(4));
      const liftY = hud ? 0 : Math.round(depth * 6 * intensity);
      cssRules.push(`
@keyframes ${kfName} {
  0%, 100% { transform: scale(${sMin}) translateY(0px); }
  50% { transform: scale(${sMax}) translateY(${-liftY}px); }
}
.${cls} {
  transform-box: fill-box;
  transform-origin: center center;
  animation: ${kfName} ${fmtNum(cycleSec)}s ease-in-out infinite;
}`);
    } else if (effect === "parallax-focus") {
      const dx = Math.round(baseDx * 0.75);
      const dy = Math.round(baseDy * 0.75);
      const s = overscan(dx, dy, 0.02);
      const blurStart = hud ? 0 : depth < 0.45 ? Number((3.2 * (1 - depth)).toFixed(2)) : 0;
      const blurMid = hud ? 0 : depth > 0.55 ? Number((2.8 * depth).toFixed(2)) : depth >= 0.45 ? 0.6 : 0;
      cssRules.push(`
@keyframes ${kfName} {
  0%, 100% { transform: translate(${-dx}px, ${-dy}px) scale(${s}); filter: blur(${blurStart}px); }
  50% { transform: translate(${dx}px, ${dy}px) scale(${s}); filter: blur(${blurMid}px); }
}
.${cls} {
  transform-box: fill-box;
  transform-origin: center center;
  animation: ${kfName} ${fmtNum(cycleSec)}s ease-in-out infinite;
}`);
    } else if (effect === "parallax-float") {
      const dir = i % 2 === 0 ? 1 : -1;
      const dx = Math.round(baseDx * 0.85) * dir;
      const dy = Math.round(baseDy * 1.15) * (i % 3 === 0 ? 1 : -1);
      const s = overscan(Math.abs(dx), Math.abs(dy), 0.015);
      const period = cycleSec * FLOAT_PERIOD_FACTORS[i % FLOAT_PERIOD_FACTORS.length];
      cssRules.push(`
@keyframes ${kfName} {
  0%, 100% { transform: translate(${-dx}px, ${-dy}px) scale(${s}); }
  33% { transform: translate(${Math.round(dx * 0.6)}px, ${dy}px) scale(${s}); }
  66% { transform: translate(${dx}px, ${Math.round(-dy * 0.5)}px) scale(${s}); }
}
.${cls} {
  transform-box: fill-box;
  transform-origin: center center;
  animation: ${kfName} ${fmtNum(period)}s ease-in-out infinite;
}`);
    } else if (effect === "parallax-tilt") {
      const dx = baseDx;
      const dy = Math.round(baseDy * 0.6);
      const rot = hud
        ? Number((0.4 * intensity).toFixed(2))
        : Number(((0.25 + depth * 1.65 * intensity) * (i % 2 === 0 ? 1 : -1)).toFixed(2));
      const s = overscan(dx, dy, 0.035);
      cssRules.push(`
@keyframes ${kfName} {
  0%, 100% { transform: translate(${-dx}px, ${-dy}px) rotate(${-rot}deg) scale(${s}); }
  50% { transform: translate(${dx}px, ${dy}px) rotate(${rot}deg) scale(${s}); }
}
.${cls} {
  transform-box: fill-box;
  transform-origin: center center;
  animation: ${kfName} ${fmtNum(cycleSec)}s ease-in-out infinite;
}`);
    } else if (effect === "parallax-reveal") {
      const dx = Math.round(baseDx * 0.7);
      const dy = Math.round(baseDy * 0.7);
      const s = overscan(dx, dy, 0.015);
      const totalRevSec = Math.max(5, cycleSec * 1.25);
      if (i === 0) {
        // Background stays visible from t=0 to prevent blank frame
        cssRules.push(`
@keyframes ${kfName} {
  0%, 100% { opacity: 1; transform: translate(${-dx}px, 0px) scale(${s}); }
  50% { opacity: 1; transform: translate(${dx}px, 0px) scale(${s}); }
}
.${cls} {
  transform-box: fill-box;
  transform-origin: center center;
  animation: ${kfName} ${fmtNum(totalRevSec)}s ease-in-out infinite;
}`);
      } else {
        const enterStart = Math.min(24, Math.round((i / Math.max(1, n)) * 22));
        const enterEnd = Math.min(36, enterStart + 10);
        const rise = Math.round(18 + depth * 18);
        cssRules.push(`
@keyframes ${kfName} {
  0%, ${enterStart}% { opacity: 0; transform: translate(${-dx}px, ${rise}px) scale(${s}); }
  ${enterEnd}% { opacity: 1; transform: translate(${-dx}px, 0px) scale(${s}); }
  62% { opacity: 1; transform: translate(${dx}px, ${-dy}px) scale(${s}); }
  88% { opacity: 1; transform: translate(${-dx}px, 0px) scale(${s}); }
  96%, 100% { opacity: 0; transform: translate(${-dx}px, ${Math.round(rise * 0.5)}px) scale(${s}); }
}
.${cls} {
  opacity: 0;
  transform-box: fill-box;
  transform-origin: center center;
  animation: ${kfName} ${fmtNum(totalRevSec)}s cubic-bezier(0.22, 1, 0.36, 1) infinite;
}`);
      }
    } else {
      // Default: 2.5D Orbital ("parallax")
      const s = overscan(baseDx, baseDy);
      if (hud) {
        cssRules.push(`
@keyframes ${kfName} {
  0%   { transform: translate(${baseDx}px, ${-baseDy}px); }
  50%  { transform: translate(${-baseDx}px, ${baseDy}px); }
  100% { transform: translate(${baseDx}px, ${-baseDy}px); }
}
.${cls} {
  transform-box: fill-box;
  transform-origin: center center;
  animation: ${kfName} ${fmtNum(cycleSec)}s ease-in-out infinite;
}`);
      } else {
        cssRules.push(`
@keyframes ${kfName} {
  0%   { transform: translate(${-baseDx}px, ${-baseDy}px) scale(${s}); }
  25%  { transform: translate(0px, ${baseDy}px) scale(${s}); }
  50%  { transform: translate(${baseDx}px, ${-baseDy}px) scale(${s}); }
  75%  { transform: translate(0px, ${baseDy}px) scale(${s}); }
  100% { transform: translate(${-baseDx}px, ${-baseDy}px) scale(${s}); }
}
.${cls} {
  transform-box: fill-box;
  transform-origin: center center;
  animation: ${kfName} ${fmtNum(cycleSec)}s ease-in-out infinite;
}`);
      }
    }

    layerElements.push(
      `<g class="plx-layer ${cls}">
      <image href="data:${slide.mimeType};base64,${slide.base64}" x="0" y="0" width="${width}" height="${height}" preserveAspectRatio="${preserveAspectRatio}" />
    </g>`,
    );
  });

  return {
    defs: "",
    css: cssRules.join("\n"),
    markup: layerElements.join("\n    "),
  };
}

function renderParallaxSvg(
  slides: readonly EmbeddedSlide[],
  options: SlideshowOptions,
): string {
  const { width, height, radius, bg, effect } = options;
  const frag = buildParallaxSceneFragment(slides, options, "rri-p0");

  const css = `
@keyframes rri-${effect} { 0% { opacity: 1; } 100% { opacity: 1; } }
${frag.css}
@media (prefers-reduced-motion: reduce) {
  .plx-layer { animation: none !important; transform: none !important; filter: none !important; opacity: 1 !important; }
}`;

  const clipDef =
    radius > 0
      ? `<clipPath id="rri-clip"><rect x="0" y="0" width="${width}" height="${height}" rx="${radius}" ry="${radius}" /></clipPath>`
      : "";
  const clipAttr = radius > 0 ? ` clip-path="url(#rri-clip)"` : "";

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="Layered 2.5D parallax scene (${slides.length} layers)">
  <defs>
    ${clipDef}
    ${frag.defs}
    <style>${css}</style>
  </defs>
  <g${clipAttr}>
    <rect x="0" y="0" width="${width}" height="${height}" fill="${bg}" />
    ${frag.markup}
  </g>
</svg>`;
}

/**
 * Renders 2–4 full 2.5D parallax scenes inside a single SVG that smoothly cycle between scenes!
 */
export function renderMultiSceneParallaxSvg(
  scenes: readonly EmbeddedScene[],
  options: SlideshowOptions,
): string {
  if (scenes.length === 1) {
    return renderParallaxSvg(scenes[0].slides, options);
  }

  const { width, height, radius, bg, duration, effect, sceneTransition, dots } = options;
  const scCount = scenes.length;
  const perSceneSec = Math.max(4, duration * 2);
  const totalSec = scCount * perSceneSec;
  const slotPct = 100 / scCount;
  const isInstant = sceneTransition === "none";
  const transPct = isInstant ? 0 : Math.min(slotPct * 0.22, 10);
  const transSec = (transPct / 100) * totalSec;
  const offPct = Math.min(slotPct + transPct + 0.05, 99.9);

  let sceneKf = "";
  let sceneRule = "";
  if (sceneTransition === "none") {
    sceneKf = `@keyframes rri-scene-switch { 0% { opacity: 1; } ${fmtNum(slotPct)}% { opacity: 0; } 100% { opacity: 0; } }`;
    sceneRule = `.rri-scene { opacity: 0; animation: rri-scene-switch ${fmtNum(totalSec)}s steps(1, end) infinite; }`;
  } else if (sceneTransition === "wipe") {
    sceneKf = `@keyframes rri-scene-switch {
  0% { clip-path: inset(0 100% 0 0); opacity: 1; }
  ${fmtNum(transPct)}% { clip-path: inset(0 0% 0 0); opacity: 1; }
  ${fmtNum(slotPct)}% { clip-path: inset(0 0% 0 0); opacity: 1; }
  ${fmtNum(slotPct + transPct)}% { clip-path: inset(0 0% 0 100%); opacity: 1; }
  ${fmtNum(offPct)}% { clip-path: inset(0 100% 0 0); opacity: 0; }
  100% { clip-path: inset(0 100% 0 0); opacity: 0; }
}`;
    sceneRule = `.rri-scene { opacity: 0; animation: rri-scene-switch ${fmtNum(totalSec)}s cubic-bezier(0.65, 0, 0.35, 1) infinite; }`;
  } else if (sceneTransition === "iris") {
    sceneKf = `@keyframes rri-scene-switch {
  0% { clip-path: circle(0% at 50% 50%); opacity: 0; }
  ${fmtNum(transPct)}% { clip-path: circle(75% at 50% 50%); opacity: 1; }
  ${fmtNum(slotPct)}% { clip-path: circle(75% at 50% 50%); opacity: 1; }
  ${fmtNum(slotPct + transPct)}% { clip-path: circle(0% at 50% 50%); opacity: 0; }
  100% { clip-path: circle(0% at 50% 50%); opacity: 0; }
}`;
    sceneRule = `.rri-scene { opacity: 0; animation: rri-scene-switch ${fmtNum(totalSec)}s ease-in-out infinite; }`;
  } else {
    sceneKf = `@keyframes rri-scene-switch {
  0% { opacity: 0; }
  ${fmtNum(transPct)}% { opacity: 1; }
  ${fmtNum(slotPct)}% { opacity: 1; }
  ${fmtNum(slotPct + transPct)}% { opacity: 0; }
  100% { opacity: 0; }
}`;
    sceneRule = `.rri-scene { opacity: 0; animation: rri-scene-switch ${fmtNum(totalSec)}s ease-in-out infinite; }`;
  }

  const allDefs: string[] = [];
  const allCss: string[] = [
    `@keyframes rri-${effect} { 0% { opacity: 1; } 100% { opacity: 1; } }`,
    sceneKf,
    sceneRule,
  ];
  const sceneGroups: string[] = [];
  const dotDelays: string[] = [];

  scenes.forEach((sc, s) => {
    const frag = buildParallaxSceneFragment(sc.slides, options, `rri-s${s}`);
    if (frag.defs) allDefs.push(frag.defs);
    allCss.push(frag.css);

    let rawDelay = isInstant
      ? -(((scCount - s) % scCount) * perSceneSec)
      : s * perSceneSec - transSec;
    while (rawDelay > 0) rawDelay -= totalSec;

    let dotDelay = s * perSceneSec;
    while (dotDelay > 0) dotDelay -= totalSec;
    dotDelays.push(`${fmtNum(dotDelay)}s`);

    sceneGroups.push(`<g class="rri-scene rri-scene-${s}" style="animation-delay:${fmtNum(rawDelay)}s">
      <rect x="0" y="0" width="${width}" height="${height}" fill="${bg}" />
      ${frag.markup}
    </g>`);
  });

  let dotsMarkup = "";
  if (dots) {
    const dotEndPct = Math.min(slotPct, 99.5);
    allCss.push(`
@keyframes rri-sdot {
  0%, ${fmtNum(Math.max(0.1, dotEndPct - 0.5))}% { opacity: 1; transform: scale(1.25); }
  ${fmtNum(dotEndPct)}%, 100% { opacity: 0.38; transform: scale(1); }
}
.sdot { transform-box: fill-box; transform-origin: center center; opacity: 0.38; animation: rri-sdot ${fmtNum(totalSec)}s linear infinite; }`);
    const gap = 14;
    const totalW = (scCount - 1) * gap;
    const startX = width - 22 - totalW;
    const cy = height - 16;
    const circles = scenes
      .map(
        (_, i) =>
          `<circle class="sdot" cx="${fmtNum(startX + i * gap)}" cy="${cy}" r="3" fill="#ffffff" style="animation-delay:${dotDelays[i]}" />`,
      )
      .join("");
    dotsMarkup = `<g>
    <rect x="${fmtNum(startX - 10)}" y="${cy - 8}" width="${fmtNum(totalW + 20)}" height="16" rx="8" fill="rgba(13,17,23,0.55)" />
    ${circles}
  </g>`;
  }

  allCss.push(`
@media (prefers-reduced-motion: reduce) {
  .rri-scene, .plx-layer, .sdot { animation: none !important; transform: none !important; filter: none !important; clip-path: none !important; }
  .rri-scene { opacity: 0 !important; }
  .rri-scene-0 { opacity: 1 !important; }
}`);

  const clipDef =
    radius > 0
      ? `<clipPath id="rri-clip"><rect x="0" y="0" width="${width}" height="${height}" rx="${radius}" ry="${radius}" /></clipPath>`
      : "";
  const clipAttr = radius > 0 ? ` clip-path="url(#rri-clip)"` : "";

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="Multi-scene 2.5D parallax slideshow (${scCount} scenes)">
  <defs>
    ${clipDef}
    ${allDefs.join("\n    ")}
    <style>${allCss.join("\n")}</style>
  </defs>
  <g${clipAttr}>
    <rect x="0" y="0" width="${width}" height="${height}" fill="${bg}" />
    ${sceneGroups.join("\n    ")}
    ${dotsMarkup}
  </g>
</svg>`;
}

export async function buildMultiSceneParallaxSvg(
  sceneInputs: readonly { name: string; images: readonly RepoImage[] }[],
  options: SlideshowOptions,
  fetchImpl: typeof fetch = fetch,
): Promise<{ svg: string; sceneNames: string[]; layerCount: number; layerNames: string[] }> {
  const perSceneBudget = Math.floor(MAX_SLIDESHOW_RAW_BYTES / Math.max(1, sceneInputs.length));
  const embeddedScenes: EmbeddedScene[] = [];

  for (const sc of sceneInputs) {
    const ordered = sortLayersBackToFront(sc.images);
    const chosen = selectSlides(ordered, options.count, false, perSceneBudget);
    const fetched = await Promise.all(
      chosen.map(async (img): Promise<EmbeddedSlide | null> => {
        try {
          const res = await fetchImpl(img.downloadUrl, {
            headers: { "User-Agent": "random-repo-img-worker/2.0" },
          });
          if (!res.ok) return null;
          const buf = await res.arrayBuffer();
          if (buf.byteLength === 0 || buf.byteLength > MAX_SINGLE_SLIDE_BYTES) return null;
          const contentType = res.headers.get("content-type")?.split(";")[0].trim();
          const mimeType =
            contentType && contentType.startsWith("image/") ? contentType : img.mimeType;
          return { name: img.name, mimeType, base64: arrayBufferToBase64(buf) };
        } catch {
          return null;
        }
      }),
    );
    const valid = fetched.filter((s): s is EmbeddedSlide => s !== null);
    if (valid.length > 0) {
      embeddedScenes.push({ name: sc.name, slides: valid });
    }
  }

  if (embeddedScenes.length === 0) {
    throw new Error("Failed to fetch any scene layers");
  }

  const svg = renderMultiSceneParallaxSvg(embeddedScenes, options);
  return {
    svg: applyFxAndFrameOverlay(svg, options, embeddedScenes.map((s) => s.name).join(" · ")),
    sceneNames: embeddedScenes.map((s) => s.name),
    layerCount: embeddedScenes.reduce((acc, s) => acc + s.slides.length, 0),
    layerNames: embeddedScenes.flatMap((s) => s.slides.map((l) => `${s.name}/${l.name}`)),
  };
}

function applyFxAndFrameOverlay(
  svg: string,
  options: Pick<SlideshowOptions, "fx" | "frame" | "width" | "height" | "radius" | "accent" | "bg">,
  title?: string,
): string {
  if (options.fx.length === 0 && options.frame === "none") {
    return svg;
  }

  const fxBundle = buildFxAndFrame({
    fx: options.fx,
    frame: options.frame,
    width: options.width,
    height: options.height,
    radius: options.radius,
    accent: options.accent,
    bg: options.bg,
    title,
    seed: hashString(title || `${options.width}x${options.height}`),
  });

  let out = svg;
  if (fxBundle.defs) {
    out = out.replace("</defs>", `    ${fxBundle.defs}\n  </defs>`);
  }
  if (fxBundle.styles) {
    out = out.replace("</style>", `\n${fxBundle.styles}\n    </style>`);
  }
  if (fxBundle.contentFilterAttr || fxBundle.contentClass) {
    const classAttr = fxBundle.contentClass ? ` class="${fxBundle.contentClass}"` : "";
    const openTag = `<g${fxBundle.contentFilterAttr}${classAttr}>`;
    const bodyMatch = out.match(/<\/defs>\s*<g[^>]*>/);
    if (bodyMatch && bodyMatch.index !== undefined) {
      const insertPos = bodyMatch.index + bodyMatch[0].length;
      out = `${out.slice(0, insertPos)}\n    ${openTag}${out.slice(insertPos)}`;
      const lastClose = out.lastIndexOf("</g>");
      if (lastClose !== -1) {
        out = `${out.slice(0, lastClose)}</g>\n    ${fxBundle.overlay}\n    ${fxBundle.frameOverlay}\n  ${out.slice(lastClose)}`;
      }
      return out;
    }
  }

  const lastClose = out.lastIndexOf("</g>");
  if (lastClose !== -1) {
    out = `${out.slice(0, lastClose)}\n    ${fxBundle.overlay}\n    ${fxBundle.frameOverlay}\n  ${out.slice(lastClose)}`;
  }
  return out;
}

function renderCompareSvg(slides: readonly EmbeddedSlide[], options: SlideshowOptions): string {
  const { width: w, height: h, radius, fit, bg, duration, beforeLabel, afterLabel, accent } = options;
  const preserveAspectRatio = fit === "contain" ? "xMidYMid meet" : "xMidYMid slice";
  const before = slides[0];
  const after = slides[1] ?? slides[0];
  const cycleSec = fmtNum(Math.max(3, duration * 2));
  const minX = Math.round(w * 0.14);
  const maxX = Math.round(w * 0.86);
  const midY = Math.round(h / 2);

  const clipDef =
    radius > 0
      ? `<clipPath id="rri-clip"><rect x="0" y="0" width="${w}" height="${h}" rx="${radius}" ry="${radius}" /></clipPath>`
      : "";
  const clipAttr = radius > 0 ? ` clip-path="url(#rri-clip)"` : "";

  const leftPill = beforeLabel
    ? `<g transform="translate(14, 14)">
        <rect x="0" y="0" width="${fmtNum(Math.max(66, beforeLabel.length * 7.5 + 22))}" height="24" rx="12" fill="rgba(13,17,23,0.74)" stroke="rgba(255,255,255,0.2)" stroke-width="1" />
        <text x="11" y="15.5" fill="#f0f6fc" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,Helvetica,Arial,sans-serif" font-size="11.5" font-weight="600">${escapeXml(beforeLabel)}</text>
      </g>`
    : "";

  const rightPillW = Math.max(66, afterLabel.length * 7.5 + 22);
  const rightPill = afterLabel
    ? `<g transform="translate(${fmtNum(w - rightPillW - 14)}, 14)">
        <rect x="0" y="0" width="${fmtNum(rightPillW)}" height="24" rx="12" fill="rgba(13,17,23,0.74)" stroke="rgba(255,255,255,0.2)" stroke-width="1" />
        <text x="11" y="15.5" fill="#f0f6fc" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,Helvetica,Arial,sans-serif" font-size="11.5" font-weight="600">${escapeXml(afterLabel)}</text>
      </g>`
    : "";

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="Before and after image comparison">
  <defs>
    ${clipDef}
    <style>
      .rri-cmp-top { animation: rri-compare ${cycleSec}s cubic-bezier(0.45, 0, 0.55, 1) infinite; }
      .rri-cmp-bar { animation: rri-cmp-line ${cycleSec}s cubic-bezier(0.45, 0, 0.55, 1) infinite; }
      @keyframes rri-compare {
        0%, 8% { clip-path: inset(0 86% 0 0); }
        42%, 58% { clip-path: inset(0 14% 0 0); }
        92%, 100% { clip-path: inset(0 86% 0 0); }
      }
      @keyframes rri-cmp-line {
        0%, 8% { transform: translateX(${minX}px); }
        42%, 58% { transform: translateX(${maxX}px); }
        92%, 100% { transform: translateX(${minX}px); }
      }
      @media (prefers-reduced-motion: reduce) {
        .rri-cmp-top { animation: none !important; clip-path: inset(0 50% 0 0) !important; }
        .rri-cmp-bar { animation: none !important; transform: translateX(${Math.round(w / 2)}px) !important; }
      }
    </style>
  </defs>
  <g${clipAttr}>
    <rect x="0" y="0" width="${w}" height="${h}" fill="${bg}" />
    <image href="data:${after.mimeType};base64,${after.base64}" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="${preserveAspectRatio}" />
    <g class="rri-cmp-top">
      <image href="data:${before.mimeType};base64,${before.base64}" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="${preserveAspectRatio}" />
    </g>
    <g class="rri-cmp-bar">
      <line x1="0" y1="0" x2="0" y2="${h}" stroke="#ffffff" stroke-width="2.2" />
      <circle cx="0" cy="${midY}" r="16" fill="${accent}" stroke="#ffffff" stroke-width="2" />
      <path d="M-5,${midY} L-2,${midY - 3.5} M-5,${midY} L-2,${midY + 3.5} M5,${midY} L2,${midY - 3.5} M5,${midY} L2,${midY + 3.5}" fill="none" stroke="#ffffff" stroke-width="1.8" stroke-linecap="round" />
    </g>
    ${leftPill}
    ${rightPill}
  </g>
</svg>`;
}

function renderMarqueeSvg(slides: readonly EmbeddedSlide[], options: SlideshowOptions): string {
  const { width: w, height: h, radius, fit, bg, duration } = options;
  const preserveAspectRatio = fit === "contain" ? "xMidYMid meet" : "xMidYMid slice";
  const cardW = Math.max(150, Math.round(w * 0.34));
  const cardH = Math.max(84, Math.round(h * 0.44));
  const gap = 14;
  const step = cardW + gap;
  const loopDist = slides.length * step;
  const durSec = fmtNum(Math.max(6, slides.length * duration * 1.4));
  const clones = Math.max(2, Math.ceil((w * 1.5) / step) + 1);

  const cardDefs = slides
    .map(
      (s, i) => `<g id="rri-mq-${i}">
      <g clip-path="url(#rri-mq-cclip)">
        <rect x="0" y="0" width="${cardW}" height="${cardH}" fill="${bg}" />
        <image href="data:${s.mimeType};base64,${s.base64}" x="0" y="0" width="${cardW}" height="${cardH}" preserveAspectRatio="${preserveAspectRatio}" />
      </g>
      <rect x="0.5" y="0.5" width="${cardW - 1}" height="${cardH - 1}" rx="10" fill="none" stroke="rgba(255,255,255,0.18)" stroke-width="1" />
    </g>`,
    )
    .join("\n    ");

  const makeRow = (offsetIdx: number): string => {
    const out: string[] = [];
    const total = slides.length + clones;
    for (let i = 0; i < total; i++) {
      const idx = (i + offsetIdx) % slides.length;
      out.push(`<use href="#rri-mq-${idx}" x="${i * step}" y="0" />`);
    }
    return out.join("");
  };

  const clipDef =
    radius > 0
      ? `<clipPath id="rri-clip"><rect x="0" y="0" width="${w}" height="${h}" rx="${radius}" ry="${radius}" /></clipPath>`
      : "";
  const clipAttr = radius > 0 ? ` clip-path="url(#rri-clip)"` : "";

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="Tilted infinite marquee gallery">
  <defs>
    ${clipDef}
    <clipPath id="rri-mq-cclip"><rect x="0" y="0" width="${cardW}" height="${cardH}" rx="10" ry="10" /></clipPath>
    ${cardDefs}
    <style>
      .rri-mq-r1 { animation: rri-marquee ${durSec}s linear infinite; }
      .rri-mq-r2 { animation: rri-mq-right ${durSec}s linear infinite; }
      @keyframes rri-marquee { from { transform: translateX(0px); } to { transform: translateX(-${loopDist}px); } }
      @keyframes rri-mq-right { from { transform: translateX(-${loopDist}px); } to { transform: translateX(0px); } }
      @media (prefers-reduced-motion: reduce) { .rri-mq-r1, .rri-mq-r2 { animation: none !important; } }
    </style>
  </defs>
  <g${clipAttr}>
    <rect x="0" y="0" width="${w}" height="${h}" fill="${bg}" />
    <g transform="translate(${Math.round(w / 2)}, ${Math.round(h / 2)}) rotate(-7) translate(${-Math.round(w * 0.62)}, ${-Math.round(cardH + gap / 2)})">
      <g class="rri-mq-r1">${makeRow(0)}</g>
      <g transform="translate(0, ${cardH + gap})">
        <g class="rri-mq-r2">${makeRow(Math.max(1, Math.floor(slides.length / 2)))}</g>
      </g>
    </g>
  </g>
</svg>`;
}

function renderBentoSvg(slides: readonly EmbeddedSlide[], options: SlideshowOptions): string {
  const { width: w, height: h, radius, fit, bg, duration } = options;
  const preserveAspectRatio = fit === "contain" ? "xMidYMid meet" : "xMidYMid slice";
  const pad = 12;
  const gap = 10;
  const leftW = Math.round((w - pad * 2 - gap) * 0.58);
  const rightW = w - pad * 2 - gap - leftW;
  const fullH = h - pad * 2;
  const halfH = Math.round((fullH - gap) / 2);
  const cr = Math.max(6, Math.min(12, radius));

  const cells = [
    { id: "b0", x: pad, y: pad, cw: leftW, ch: fullH, offset: 0 },
    { id: "b1", x: pad + leftW + gap, y: pad, cw: rightW, ch: halfH, offset: 1 },
    { id: "b2", x: pad + leftW + gap, y: pad + halfH + gap, cw: rightW, ch: fullH - halfH - gap, offset: 2 },
  ];

  const count = slides.length;
  const totalSec = Math.max(4, count * duration);
  const slotPct = 100 / count;
  const fadePct = Math.min(slotPct * 0.22, 9);

  const symbolDefs = slides
    .map(
      (s, i) => `<symbol id="rri-bsym-${i}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="${preserveAspectRatio}">
      <image href="data:${s.mimeType};base64,${s.base64}" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="${preserveAspectRatio}" />
    </symbol>`,
    )
    .join("\n    ");

  const cellClips = cells
    .map((c) => `<clipPath id="rri-${c.id}"><rect x="${c.x}" y="${c.y}" width="${c.cw}" height="${c.ch}" rx="${cr}" ry="${cr}" /></clipPath>`)
    .join("\n    ");

  const cellGroups = cells
    .map((c, ci) => {
      const imgs = slides
        .map((_, si) => {
          const idx = (si + c.offset) % count;
          const delay = -(((count - si) % count) * duration + ci * (duration * 0.35));
          return `<use class="rri-bslide" style="animation-delay:${fmtNum(delay)}s" href="#rri-bsym-${idx}" x="${c.x}" y="${c.y}" width="${c.cw}" height="${c.ch}" />`;
        })
        .join("\n      ");
      return `<g clip-path="url(#rri-${c.id})">
      <rect x="${c.x}" y="${c.y}" width="${c.cw}" height="${c.ch}" fill="${bg}" />
      ${imgs}
    </g>
    <rect x="${c.x + 0.5}" y="${c.y + 0.5}" width="${c.cw - 1}" height="${c.ch - 1}" rx="${cr}" fill="none" stroke="rgba(255,255,255,0.14)" stroke-width="1" />`;
    })
    .join("\n    ");

  const clipDef =
    radius > 0
      ? `<clipPath id="rri-clip"><rect x="0" y="0" width="${w}" height="${h}" rx="${radius}" ry="${radius}" /></clipPath>`
      : "";
  const clipAttr = radius > 0 ? ` clip-path="url(#rri-clip)"` : "";

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="Animated bento grid showcase">
  <defs>
    ${clipDef}
    ${cellClips}
    ${symbolDefs}
    <style>
      .rri-bslide { opacity: 0; animation: rri-bento ${fmtNum(totalSec)}s ease-in-out infinite; }
      @keyframes rri-bento {
        0% { opacity: 0; }
        ${fmtNum(fadePct)}% { opacity: 1; }
        ${fmtNum(slotPct)}% { opacity: 1; }
        ${fmtNum(Math.min(100, slotPct + fadePct))}% { opacity: 0; }
        100% { opacity: 0; }
      }
      @media (prefers-reduced-motion: reduce) {
        .rri-bslide { animation: none !important; opacity: 0 !important; }
        .rri-bslide:first-of-type { opacity: 1 !important; }
      }
    </style>
  </defs>
  <g${clipAttr}>
    <rect x="0" y="0" width="${w}" height="${h}" fill="${bg}" />
    ${cellGroups}
  </g>
</svg>`;
}

export function renderSingleImageSvg(
  slide: EmbeddedSlide,
  options: Pick<SlideshowOptions, "width" | "height" | "radius" | "fit" | "bg" | "fx" | "frame" | "accent">,
): string {
  const { width: w, height: h, radius, fit, bg } = options;
  const preserveAspectRatio = fit === "contain" ? "xMidYMid meet" : "xMidYMid slice";
  const clipDef =
    radius > 0
      ? `<clipPath id="rri-clip"><rect x="0" y="0" width="${w}" height="${h}" rx="${radius}" ry="${radius}" /></clipPath>`
      : "";
  const clipAttr = radius > 0 ? ` clip-path="url(#rri-clip)"` : "";
  const base = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${escapeXml(slide.name)}">
  <defs>
    ${clipDef}
    <style></style>
  </defs>
  <g${clipAttr}>
    <rect x="0" y="0" width="${w}" height="${h}" fill="${bg}" />
    <image href="data:${slide.mimeType};base64,${slide.base64}" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="${preserveAspectRatio}" />
  </g>
</svg>`;
  return applyFxAndFrameOverlay(base, options, slide.name);
}

export function renderSlideshowSvg(
  slides: readonly EmbeddedSlide[],
  options: SlideshowOptions,
): string {
  let rawSvg: string;
  if (options.effect === "filmstrip") {
    rawSvg = renderFilmstripSvg(slides, options);
  } else if (options.effect === "grid") {
    rawSvg = renderGridSvg(slides, options);
  } else if (options.effect === "compare") {
    rawSvg = renderCompareSvg(slides, options);
  } else if (options.effect === "marquee") {
    rawSvg = renderMarqueeSvg(slides, options);
  } else if (options.effect === "bento") {
    rawSvg = renderBentoSvg(slides, options);
  } else if (isParallaxEffect(options.effect)) {
    rawSvg = renderParallaxSvg(slides, options);
  } else {
    rawSvg = renderStandardSlideshowSvg(slides, options);
  }
  return applyFxAndFrameOverlay(rawSvg, options, slides[0]?.name);
}

function renderStandardSlideshowSvg(
  slides: readonly EmbeddedSlide[],
  options: SlideshowOptions,
): string {

  const { width, height, radius, fit, bg, bar, dots, caption } = options;
  const preserveAspectRatio = fit === "contain" ? "xMidYMid meet" : "xMidYMid slice";
  const { css, slideDelays, dotDelays } = buildAnimationCss(slides.length, options);

  const slideElements = slides
    .map((slide, i) => {
      const delay = slideDelays[i] ?? "0s";
      const captionEl = caption ? buildCaptionMarkup(slide.name, width, height) : "";
      return `<g class="slide slide-${i}" style="animation-delay:${delay}">
      <image href="data:${slide.mimeType};base64,${slide.base64}" x="0" y="0" width="${width}" height="${height}" preserveAspectRatio="${preserveAspectRatio}" />
      ${captionEl}
    </g>`;
    })
    .join("\n    ");

  let dotsMarkup = "";
  if (dots && slides.length > 1) {
    const gap = 14;
    const totalW = (slides.length - 1) * gap;
    const startX = width - 22 - totalW;
    const cy = height - (bar ? 18 : 14);
    const pillX = startX - 10;
    const pillW = totalW + 20;
    const circles = slides
      .map(
        (_, i) =>
          `<circle class="dot" cx="${fmtNum(startX + i * gap)}" cy="${cy}" r="3" fill="#ffffff" style="animation-delay:${dotDelays[i] ?? "0s"}" />`,
      )
      .join("");
    dotsMarkup = `<g>
    <rect x="${fmtNum(pillX)}" y="${cy - 8}" width="${fmtNum(pillW)}" height="16" rx="8" fill="rgba(13,17,23,0.55)" />
    ${circles}
  </g>`;
  }

  const barMarkup =
    bar && slides.length > 1
      ? `<g>
    <rect x="0" y="${height - 4}" width="${width}" height="4" fill="rgba(255,255,255,0.18)" />
    <rect class="progress-fill" x="0" y="${height - 4}" width="${width}" height="4" fill="rgba(255,255,255,0.9)" />
  </g>`
      : "";

  const clipDef =
    radius > 0
      ? `<clipPath id="rri-clip"><rect x="0" y="0" width="${width}" height="${height}" rx="${radius}" ry="${radius}" /></clipPath>`
      : "";
  const clipAttr = radius > 0 ? ` clip-path="url(#rri-clip)"` : "";

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="Random repository image slideshow">
  <defs>
    ${clipDef}
    <style>${css}</style>
  </defs>
  <g${clipAttr}>
    <rect x="0" y="0" width="${width}" height="${height}" fill="${bg}" />
    ${slideElements}
    ${dotsMarkup}
    ${barMarkup}
  </g>
</svg>`;
}

export async function buildSlideshowSvg(
  images: readonly RepoImage[],
  options: SlideshowOptions,
  fetchImpl: typeof fetch = fetch,
): Promise<{ svg: string; slideCount: number; names: string[] }> {
  const orderedInput =
    isParallaxEffect(options.effect) && !options.shuffle
      ? sortLayersBackToFront(images)
      : images;
  const chosen = selectSlides(orderedInput, options.count, options.shuffle);

  const fetched = await Promise.all(
    chosen.map(async (img): Promise<EmbeddedSlide | null> => {
      try {
        const res = await fetchImpl(img.downloadUrl, {
          headers: { "User-Agent": "random-repo-img-worker/2.0" },
        });
        if (!res.ok) return null;
        const buf = await res.arrayBuffer();
        if (buf.byteLength === 0 || buf.byteLength > MAX_SINGLE_SLIDE_BYTES) {
          return null;
        }
        const contentType = res.headers.get("content-type")?.split(";")[0].trim();
        const mimeType =
          contentType && contentType.startsWith("image/") ? contentType : img.mimeType;
        return {
          name: img.name,
          mimeType,
          base64: arrayBufferToBase64(buf),
        };
      } catch {
        return null;
      }
    }),
  );

  const slides = fetched.filter((s): s is EmbeddedSlide => s !== null);
  if (slides.length === 0) {
    throw new Error("Failed to fetch any images for slideshow");
  }

  const svg = renderSlideshowSvg(slides, options);
  return {
    svg,
    slideCount: slides.length,
    names: slides.map((s) => s.name),
  };
}
