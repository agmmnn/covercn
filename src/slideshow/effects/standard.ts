import { type EmbeddedSlide, type SlideshowOptions } from "../../types";
import { buildCaptionMarkup, fmtNum } from "../svg-utils";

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

export function renderStandardSlideshowSvg(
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
