import { buildDemoSceneImages, DEMO_SCENES } from "../demo";
import { isTruthyParam, jsonResponse, type RouteContext, svgResponse } from "../http";
import { filterExcluded, namespaceImages, parseExcludeSet } from "../image-filters";
import {
  buildMultiSceneParallaxSvg,
  buildSlideshowSvg,
  isParallaxEffect,
  parseSlideshowOptions,
  shuffleArray,
} from "../slideshow";

/** Built-in /demo/scenes source, served from Static Assets (zero GitHub API calls). */
export async function handleDemoRoute(rc: RouteContext): Promise<Response | null> {
  const { request, url, env, segments, rng } = rc;
  if (segments[0] !== "demo" || segments[1] !== "scenes") return null;

  const availableScenesHeader = DEMO_SCENES.map((s) => s.name).join(", ");
  const requestedScene = url.searchParams.get("scene")?.trim().toLowerCase() ?? "";

  // Reads bundled /samples/scenes/* straight from env.ASSETS (no self-fetch loop)
  const assetFetch: typeof fetch = (async (input, init) => {
    const targetUrl =
      typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;
    if (env.ASSETS && targetUrl.startsWith(url.origin + "/samples/")) {
      return env.ASSETS.fetch(new Request(targetUrl, { method: "GET" }));
    }
    return rc.imageFetch(input, init);
  }) as typeof fetch;

  // JSON listing: /demo/scenes/list
  if (segments.length === 3 && segments[2] === "list") {
    const targetScenes = requestedScene
      ? DEMO_SCENES.filter((s) => s.name.toLowerCase() === requestedScene)
      : DEMO_SCENES;
    const singleRequested = Boolean(requestedScene) && targetScenes.length === 1;
    const combined = namespaceImages(
      targetScenes.map((sc) => ({ name: sc.name, images: buildDemoSceneImages(sc, url.origin) })),
      singleRequested,
    );
    const details = isTruthyParam(url.searchParams.get("details"));
    return jsonResponse(details ? combined : combined.map((i) => i.downloadUrl), 200, {
      "X-Cache": "STATIC",
      "X-Source": "demo-scenes",
      "X-Available-Scenes": availableScenesHeader,
    });
  }

  const options = parseSlideshowOptions(url.searchParams);
  const excluded = parseExcludeSet(url.searchParams);

  // Multi-scene parallax (?scenes=2..4)
  if (isParallaxEffect(options.effect) && options.scenes > 1 && !requestedScene) {
    const want = Math.min(options.scenes, DEMO_SCENES.length);
    const picked = options.shuffle
      ? shuffleArray(DEMO_SCENES, rng).slice(0, want)
      : DEMO_SCENES.slice(0, want);
    const sceneInputs = picked.map((sc) => ({
      name: sc.name,
      images: filterExcluded(buildDemoSceneImages(sc, url.origin), excluded, sc.name),
    }));
    try {
      const { svg, sceneNames, layerCount, layerNames } = await buildMultiSceneParallaxSvg(
        sceneInputs,
        options,
        assetFetch,
      );
      return svgResponse(request, svg, {
        "X-Cache": "STATIC",
        "X-Source": "demo-scenes",
        "X-Parallax-Scene": sceneNames.join(", "),
        "X-Available-Scenes": availableScenesHeader,
        "X-Slideshow-Count": String(layerCount),
        "X-Slideshow-Effect": options.effect,
        "X-Slideshow-Images": layerNames.join(", "),
      });
    } catch {
      return jsonResponse({ error: "Failed to build demo parallax scenes" }, 502);
    }
  }

  // Single scene (explicit ?scene= or random); non-parallax effects fall back to parallax
  const chosenScene =
    DEMO_SCENES.find((s) => s.name.toLowerCase() === requestedScene) ??
    DEMO_SCENES[Math.floor(rng() * DEMO_SCENES.length)];
  const sceneImgs = filterExcluded(
    buildDemoSceneImages(chosenScene, url.origin),
    excluded,
    chosenScene.name,
  );
  const effectiveOpts = isParallaxEffect(options.effect)
    ? options
    : { ...options, effect: "parallax" as const, shuffle: false };
  try {
    const { svg, slideCount, names } = await buildSlideshowSvg(sceneImgs, effectiveOpts, assetFetch);
    return svgResponse(request, svg, {
      "X-Cache": "STATIC",
      "X-Source": "demo-scenes",
      "X-Parallax-Scene": chosenScene.name,
      "X-Available-Scenes": availableScenesHeader,
      "X-Slideshow-Count": String(slideCount),
      "X-Slideshow-Effect": effectiveOpts.effect,
      "X-Slideshow-Images": names.map((n) => `${chosenScene.name}/${n}`).join(", "),
    });
  } catch {
    return jsonResponse({ error: "Failed to build demo parallax scene" }, 502);
  }
}
