import {
  getGistImages,
  getReleaseImages,
  getRepoImages,
  GitHubFetchError,
  validateGistId,
  validateRepoParams,
} from "../github";
import {
  CORS_HEADERS,
  isCacheBypassParam,
  isTruthyParam,
  jsonResponse,
  NO_CACHE_HEADERS,
  type RouteContext,
  svgResponse,
} from "../http";
import { filterExcluded, isAnimatedMode, namespaceImages, parseExcludeSet } from "../image-filters";
import {
  arrayBufferToBase64,
  buildMultiSceneParallaxSvg,
  buildSlideshowSvg,
  isParallaxEffect,
  parseSlideshowOptions,
  renderSingleImageSvg,
  shuffleArray,
} from "../slideshow";
import { parseDirectUrlsFromParams } from "../sources";
import type { RepoImage, RepoImagesResult, RepoSubdir } from "../types";
import { USER_AGENT } from "../version";

interface RepoRef {
  owner: string;
  repo: string;
  ref?: string;
}

interface ResolvedSource {
  result: RepoImagesResult;
  isList: boolean;
  /** Set for GitHub folder/manifest sources, which may contain scene subfolders. */
  repo: RepoRef | null;
}

interface SelectedImages {
  images: RepoImage[];
  cacheStatus: RepoImagesResult["cacheStatus"];
  activeScene: string;
  availableScenes: string;
}

const MAX_LISTED_SCENES = 8;
const MAX_SINGLE_RENDER_BYTES = 3_200_000;

function errorResponse(err: unknown, fallback: string): Response {
  if (err instanceof GitHubFetchError) {
    return jsonResponse({ error: err.message }, err.status);
  }
  return jsonResponse({ error: fallback }, 502);
}

/** Strips a trailing `/list` segment (JSON listing endpoint) when at least `minLength` remain. */
function popListSuffix(rest: string[], minLength: number): boolean {
  if (rest.length >= minLength && rest[rest.length - 1] === "list") {
    rest.pop();
    return true;
  }
  return false;
}

/**
 * Resolves one of the five image sources:
 *   /urls[/list]?u=...                          direct HTTPS URLs
 *   /gist/:id | /gist/:owner/:id [/list]        GitHub Gist
 *   /releases/:owner/:repo[/:tag][/list]        GitHub release assets
 *   /:owner/:repo[/*path][/list]                GitHub folder or manifest file
 */
async function resolveSource(rc: RouteContext): Promise<ResolvedSource | Response> {
  const { segments, url } = rc;
  const bypassCache = isCacheBypassParam(url.searchParams);
  const common = { bypassCache, env: rc.env, ctx: rc.ctx, fetchImpl: rc.doFetch };

  if (segments[0] === "urls" && (segments.length === 1 || (segments.length === 2 && segments[1] === "list"))) {
    const images = parseDirectUrlsFromParams(url.searchParams);
    if (images.length === 0) {
      return jsonResponse(
        { error: "Provide at least one valid public HTTPS image URL via ?url=... or ?u=url1,url2" },
        400,
      );
    }
    return {
      result: { images, cacheStatus: "DIRECT", source: "direct-urls" },
      isList: segments.length === 2,
      repo: null,
    };
  }

  if (segments[0] === "gist" && segments.length >= 2) {
    const rest = segments.slice(1);
    const isList = popListSuffix(rest, 2);
    const gistId = rest.length === 1 ? rest[0] : rest[1];
    if (!gistId || !validateGistId(gistId)) {
      return jsonResponse({ error: "Invalid GitHub Gist ID" }, 400);
    }
    return { result: await getGistImages({ gistId, ...common }), isList, repo: null };
  }

  if (segments[0] === "releases" && segments.length >= 3) {
    const rest = segments.slice(1);
    const isList = popListSuffix(rest, 3);
    const [owner, repo] = rest;
    const tag = rest[2] ?? url.searchParams.get("tag") ?? undefined;
    const validation = validateRepoParams(owner, repo, "");
    if (!validation.ok) {
      return jsonResponse({ error: validation.error }, 400);
    }
    return { result: await getReleaseImages({ owner, repo, tag, ...common }), isList, repo: null };
  }

  if (segments.length < 2) {
    return jsonResponse(
      {
        error: "Expected /:owner/:repo/:folder, /gist/:id, /releases/:owner/:repo, or /urls?u=...",
        docs: `${url.origin}/docs`,
      },
      404,
    );
  }

  const isList = segments.length >= 3 && segments[segments.length - 1] === "list";
  const [owner, repo] = segments;
  const rawFolder = (isList ? segments.slice(2, -1) : segments.slice(2)).join("/");
  const validation = validateRepoParams(owner, repo, rawFolder);
  if (!validation.ok) {
    return jsonResponse({ error: validation.error }, 400);
  }
  const ref = url.searchParams.get("ref") ?? url.searchParams.get("branch") ?? undefined;
  return {
    result: await getRepoImages({ owner, repo, path: validation.cleanPath, ref, ...common }),
    isList,
    repo: { owner, repo, ref },
  };
}

function loadSceneDir(rc: RouteContext, repo: RepoRef, dir: RepoSubdir): Promise<RepoImagesResult> {
  return getRepoImages({
    owner: repo.owner,
    repo: repo.repo,
    path: dir.path,
    ref: repo.ref,
    bypassCache: isCacheBypassParam(rc.url.searchParams),
    env: rc.env,
    ctx: rc.ctx,
    fetchImpl: rc.doFetch,
  });
}

/**
 * Multi-scene folders: the target directory has no images of its own but contains scene
 * subdirectories (e.g. sample_scenes/blender-adventure, sample_scenes/blender-space).
 * Returns a finished response (listing / multi-scene render) or the chosen scene's images.
 */
async function handleSceneFolders(
  rc: RouteContext,
  resolved: ResolvedSource,
  repo: RepoRef,
  subdirs: RepoSubdir[],
): Promise<Response | SelectedImages> {
  const { url, request } = rc;
  const { cacheStatus, source } = resolved.result;
  const sortedDirs = [...subdirs].sort((a, b) =>
    a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: "base" }),
  );
  const availableScenes = sortedDirs.map((d) => d.name).join(", ");
  const requestedScene = url.searchParams.get("scene")?.trim().toLowerCase() ?? "";

  // JSON listing across scenes
  if (resolved.isList) {
    const targetDirs = requestedScene
      ? sortedDirs.filter((d) => d.name.toLowerCase() === requestedScene)
      : sortedDirs.slice(0, MAX_LISTED_SCENES);
    const loaded = await Promise.all(
      targetDirs.map(async (dir) => ({
        name: dir.name,
        images: await loadSceneDir(rc, repo, dir).then(
          (r) => r.images,
          () => [] as RepoImage[],
        ),
      })),
    );
    const combined = namespaceImages(loaded, Boolean(requestedScene) && loaded.length === 1);
    const details = isTruthyParam(url.searchParams.get("details"));
    return jsonResponse(details ? combined : combined.map((i) => i.downloadUrl), 200, {
      "X-Cache": cacheStatus,
      "X-Source": source,
      "X-Available-Scenes": availableScenes,
    });
  }

  const options = parseSlideshowOptions(url.searchParams);
  const excluded = parseExcludeSet(url.searchParams);

  // Multi-scene parallax (?scenes=2..4)
  if (
    isAnimatedMode(url.searchParams) &&
    isParallaxEffect(options.effect) &&
    options.scenes > 1 &&
    !requestedScene
  ) {
    const wantCount = Math.min(options.scenes, sortedDirs.length);
    const chosenDirs = options.shuffle
      ? shuffleArray(sortedDirs, rc.rng).slice(0, wantCount)
      : sortedDirs.slice(0, wantCount);

    const loadedScenes = (
      await Promise.all(
        chosenDirs.map(async (dir) => {
          try {
            const res = await loadSceneDir(rc, repo, dir);
            const images = filterExcluded(res.images, excluded, dir.name);
            return images.length > 0 ? { name: dir.name, images } : null;
          } catch {
            return null;
          }
        }),
      )
    ).filter((s): s is { name: string; images: RepoImage[] } => s !== null);

    if (loadedScenes.length === 0) {
      return jsonResponse({ error: "No supported scene images found in subdirectories" }, 404);
    }

    try {
      const { svg, sceneNames, layerCount, layerNames } = await buildMultiSceneParallaxSvg(
        loadedScenes,
        options,
        rc.imageFetch,
      );
      return svgResponse(request, svg, {
        "X-Cache": cacheStatus,
        "X-Source": source,
        "X-Parallax-Scene": sceneNames.join(", "),
        "X-Available-Scenes": availableScenes,
        "X-Slideshow-Count": String(layerCount),
        "X-Slideshow-Effect": options.effect,
        "X-Slideshow-Images": layerNames.join(", "),
      });
    } catch {
      return jsonResponse({ error: "Failed to build multi-scene parallax SVG" }, 502);
    }
  }

  // Single scene: explicit ?scene=name, ?index=N, or random
  let chosenDir = sortedDirs.find((d) => d.name.toLowerCase() === requestedScene);
  if (!chosenDir) {
    const parsed = Number.parseInt(url.searchParams.get("index") ?? "", 10);
    if (Number.isFinite(parsed) && parsed >= 0) {
      chosenDir = sortedDirs[parsed % sortedDirs.length];
    }
  }
  chosenDir ??= sortedDirs[Math.floor(rc.rng() * sortedDirs.length)];

  try {
    const sub = await loadSceneDir(rc, repo, chosenDir);
    return {
      images: sub.images,
      cacheStatus: sub.cacheStatus,
      activeScene: chosenDir.name,
      availableScenes,
    };
  } catch (err) {
    return errorResponse(err, "Unexpected error fetching image source");
  }
}

/** Single image: zero-copy stream proxy, 302 redirect, or an SVG wrapper when fx/frame is set. */
async function serveSingleImage(
  rc: RouteContext,
  images: RepoImage[],
  meta: { cacheStatus: string; source: RepoImagesResult["source"] },
): Promise<Response> {
  const { request, url } = rc;
  let chosenIndex = Math.floor(rc.rng() * images.length);
  const parsedIdx = Number.parseInt(url.searchParams.get("index") ?? "", 10);
  if (Number.isFinite(parsedIdx) && parsedIdx >= 0) {
    chosenIndex = parsedIdx % images.length;
  }
  const chosen = images[chosenIndex];
  const baseHeaders = {
    "X-Cache": meta.cacheStatus,
    "X-Source": meta.source,
    "X-Random-Image": chosen.name,
  };

  if (isTruthyParam(url.searchParams.get("redirect"))) {
    return new Response(null, {
      status: 302,
      headers: { Location: chosen.downloadUrl, ...baseHeaders, ...NO_CACHE_HEADERS, ...CORS_HEADERS },
    });
  }

  const upstream = await rc.imageFetch(chosen.downloadUrl, {
    method: request.method,
    headers: { "User-Agent": USER_AGENT },
  });
  if (!upstream.ok) {
    return jsonResponse({ error: `Failed to fetch image from upstream (${upstream.status})` }, 502);
  }

  // Guard against proxying non-image HTML/JSON for direct external URLs
  const upstreamType =
    upstream.headers.get("content-type")?.split(";")[0].trim().toLowerCase() ?? "";
  if (
    (meta.source === "direct-urls" || meta.source === "github-manifest") &&
    upstreamType &&
    !upstreamType.startsWith("image/") &&
    upstreamType !== "application/octet-stream"
  ) {
    return jsonResponse({ error: `Upstream URL did not return an image (${upstreamType})` }, 415);
  }
  const mimeType = upstreamType.startsWith("image/") ? upstreamType : chosen.mimeType;

  const singleOpts = parseSlideshowOptions(url.searchParams);
  if (singleOpts.fx.length > 0 || singleOpts.frame !== "none") {
    const buf = await upstream.arrayBuffer();
    if (buf.byteLength > 0 && buf.byteLength <= MAX_SINGLE_RENDER_BYTES) {
      const svg = renderSingleImageSvg(
        { name: chosen.name, mimeType, base64: arrayBufferToBase64(buf) },
        singleOpts,
      );
      return svgResponse(request, svg, baseHeaders);
    }
  }

  const headers = new Headers({
    "Content-Type": mimeType,
    ...baseHeaders,
    ...NO_CACHE_HEADERS,
    ...CORS_HEADERS,
  });
  const contentLength = upstream.headers.get("content-length");
  if (contentLength) headers.set("Content-Length", contentLength);

  return new Response(request.method === "HEAD" ? null : upstream.body, { status: 200, headers });
}

/** Image sources → JSON listing, animated SVG, or single image. */
export async function handleImageRoute(rc: RouteContext): Promise<Response> {
  let resolved: ResolvedSource | Response;
  try {
    resolved = await resolveSource(rc);
  } catch (err) {
    return errorResponse(err, "Unexpected error fetching image source");
  }
  if (resolved instanceof Response) return resolved;

  const { source } = resolved.result;
  let { images, cacheStatus } = resolved.result;
  let activeScene = "";
  let availableScenes = "";

  const subdirs = resolved.result.subdirs ?? [];
  if (images.length === 0 && subdirs.length > 0 && resolved.repo) {
    const selected = await handleSceneFolders(rc, resolved, resolved.repo, subdirs);
    if (selected instanceof Response) return selected;
    ({ images, cacheStatus, activeScene, availableScenes } = selected);
  }

  if (images.length === 0) {
    return jsonResponse({ error: "No supported images found in this source" }, 404, {
      "X-Cache": cacheStatus,
      "X-Source": source,
    });
  }

  // JSON listing always returns the full pool so the Studio can toggle exclusions
  if (resolved.isList) {
    const details = isTruthyParam(rc.url.searchParams.get("details"));
    return jsonResponse(details ? images : images.map((img) => img.downloadUrl), 200, {
      "X-Cache": cacheStatus,
      "X-Source": source,
    });
  }

  const activeImages = filterExcluded(
    images,
    parseExcludeSet(rc.url.searchParams),
    activeScene || undefined,
  );

  if (isAnimatedMode(rc.url.searchParams)) {
    const options = parseSlideshowOptions(rc.url.searchParams);
    try {
      const { svg, slideCount, names } = await buildSlideshowSvg(activeImages, options, rc.imageFetch);
      const headers: Record<string, string> = {
        "X-Cache": cacheStatus,
        "X-Source": source,
        "X-Slideshow-Count": String(slideCount),
        "X-Slideshow-Effect": options.effect,
        "X-Slideshow-Images": (activeScene ? names.map((n) => `${activeScene}/${n}`) : names).join(", "),
      };
      if (activeScene) headers["X-Parallax-Scene"] = activeScene;
      if (availableScenes) headers["X-Available-Scenes"] = availableScenes;
      return svgResponse(rc.request, svg, headers);
    } catch {
      return jsonResponse({ error: "Failed to build slideshow from source images" }, 502);
    }
  }

  return serveSingleImage(rc, activeImages, { cacheStatus, source });
}
