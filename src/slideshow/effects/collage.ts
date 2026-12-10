import { type EmbeddedSlide, type SlideshowOptions } from "../../types";
import { buildCaptionMarkup, fmtNum } from "../svg-utils";

export function renderFilmstripSvg(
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

export function renderGridSvg(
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
