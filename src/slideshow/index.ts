import { type EmbeddedScene, type EmbeddedSlide, type RepoImage, type SlideshowOptions } from "../types";
import { USER_AGENT } from "../version";
import { renderFilmstripSvg, renderGridSvg } from "./effects/collage";
import { renderBentoSvg, renderCompareSvg, renderMarqueeSvg } from "./effects/layouts";
import { renderMultiSceneParallaxSvg, renderParallaxSvg } from "./effects/parallax";
import { renderStandardSlideshowSvg } from "./effects/standard";
import { MAX_SINGLE_SLIDE_BYTES, MAX_SLIDESHOW_RAW_BYTES, isParallaxEffect } from "./options";
import { arrayBufferToBase64, selectSlides, sortLayersBackToFront } from "./selection";
import { applyFxAndFrameOverlay, escapeXml } from "./svg-utils";

export { renderMultiSceneParallaxSvg } from "./effects/parallax";
export { DEFAULT_SLIDESHOW_OPTIONS, MAX_SLIDESHOW_RAW_BYTES, isParallaxEffect, normalizeEffect, parseSlideshowOptions } from "./options";
export { arrayBufferToBase64, selectSlides, shuffleArray, sortLayersBackToFront } from "./selection";
export { escapeXml } from "./svg-utils";

/**
 * Downloads images in parallel and Base64-embeds them. Failed, empty or oversized
 * downloads are skipped; the upstream image/* content type wins over the extension guess.
 */
async function fetchEmbeddedSlides(
  images: readonly RepoImage[],
  fetchImpl: typeof fetch,
): Promise<EmbeddedSlide[]> {
  const fetched = await Promise.all(
    images.map(async (img): Promise<EmbeddedSlide | null> => {
      try {
        const res = await fetchImpl(img.downloadUrl, { headers: { "User-Agent": USER_AGENT } });
        if (!res.ok) return null;
        const buf = await res.arrayBuffer();
        if (buf.byteLength === 0 || buf.byteLength > MAX_SINGLE_SLIDE_BYTES) return null;
        const contentType = res.headers.get("content-type")?.split(";")[0].trim();
        const mimeType = contentType?.startsWith("image/") ? contentType : img.mimeType;
        return { name: img.name, mimeType, base64: arrayBufferToBase64(buf) };
      } catch {
        return null;
      }
    }),
  );
  return fetched.filter((s): s is EmbeddedSlide => s !== null);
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
    const valid = await fetchEmbeddedSlides(chosen, fetchImpl);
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

  const slides = await fetchEmbeddedSlides(chosen, fetchImpl);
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
