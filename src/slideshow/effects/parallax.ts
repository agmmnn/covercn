import { type EmbeddedScene, type EmbeddedSlide, type SlideshowOptions } from "../../types";
import { fmtNum } from "../svg-utils";
import { buildLayeredSceneTransitions, isLayeredTransition, type TransitionLayer } from "./scene-transitions";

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
): { defs: string; css: string; markup: string; layers: TransitionLayer[] } {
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
      layers: layerGroups.map((markup, i) => ({
        markup,
        role: i === 0 ? "bg" : "obj",
        depth: n > 1 ? i / (n - 1) : 0,
      })),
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
  const layers: TransitionLayer[] = [];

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

    const markup = `<g class="plx-layer ${cls}">
      <image href="data:${slide.mimeType};base64,${slide.base64}" x="0" y="0" width="${width}" height="${height}" preserveAspectRatio="${preserveAspectRatio}" />
    </g>`;
    layerElements.push(markup);
    layers.push({
      markup,
      role: hud ? "hud" : sceneRank === 0 ? "bg" : "obj",
      depth: hud || sceneRank === 0 ? 0 : sceneRank / maxSceneRank,
    });
  });

  return {
    defs: "",
    css: cssRules.join("\n"),
    markup: layerElements.join("\n    "),
    layers,
  };
}

export function renderParallaxSvg(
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

  const layered = isLayeredTransition(sceneTransition);
  const allDefs: string[] = [];
  const allCss: string[] = [
    `@keyframes rri-${effect} { 0% { opacity: 1; } 100% { opacity: 1; } }`,
    ...(layered ? [] : [sceneKf, sceneRule]),
  ];
  const sceneGroups: string[] = [];
  const dotDelays: string[] = [];
  const sceneLayers: TransitionLayer[][] = [];

  scenes.forEach((sc, s) => {
    const frag = buildParallaxSceneFragment(sc.slides, options, `rri-s${s}`);
    if (frag.defs) allDefs.push(frag.defs);
    allCss.push(frag.css);
    sceneLayers.push(frag.layers);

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

  if (layered) {
    // Long enough to read as choreography, short enough to leave each scene on stage.
    const windowSec = Math.min(perSceneSec * 0.4, 2.2);
    const t = buildLayeredSceneTransitions(sceneLayers, {
      width,
      height,
      totalSec,
      windowSec,
      transition: sceneTransition,
    });
    allCss.push(t.css);
    sceneGroups.length = 0;
    sceneGroups.push(t.markup);
  }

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
