import { parseDataArtOptions, renderDataArtSvg } from "./data-art";
import { buildDemoSceneImages, DEMO_SCENES } from "./demo";
import { renderLlmsTxt } from "./docs";
import { parseGenerateOptions, renderGenerateSvg } from "./generate";
import {
  getGistImages,
  getReleaseImages,
  getRepoImages,
  getRepoStats,
  GitHubFetchError,
  validateGistId,
  validateRepoParams,
} from "./github";
import { parseKineticOptions, renderKineticSvg } from "./kinetic";
import { renderLandingPage } from "./landing";
import {
  arrayBufferToBase64,
  buildMultiSceneParallaxSvg,
  buildSlideshowSvg,
  isParallaxEffect,
  parseSlideshowOptions,
  renderSingleImageSvg,
  shuffleArray,
} from "./slideshow";
import {
  defaultEdgeCache,
  getCachedRender,
  getRenderCacheTtl,
  isCacheableRender,
  isCacheBypassed,
  renderCacheKey,
  storeRender,
} from "./render-cache";
import {
  applySecurityHeaders,
  checkRateLimit,
  createSafeImageFetch,
  resolveCamo,
  isUpstreamRoute,
} from "./security";
import { parseDirectUrlsFromParams } from "./sources";
import type { Env, RepoImage, RepoImagesResult } from "./types";

const NO_CACHE_HEADERS: Record<string, string> = {
  "Cache-Control": "no-cache, no-store, must-revalidate, max-age=0",
  Pragma: "no-cache",
  Expires: "0",
};

const CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
  "Access-Control-Expose-Headers":
    "X-Cache, X-Source, X-Random-Image, X-Slideshow-Count, X-Slideshow-Effect, X-Slideshow-Images, X-Parallax-Scene, X-Available-Scenes",
};

const FAVICON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#0e7c66"/><path d="M32 16L14 25l18 9 18-9-18-9zm-18 17l18 9 18-9m-36 8l18 9 18-9" fill="none" stroke="#f8fefb" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

function jsonResponse(body: unknown, status = 200, extraHeaders?: Record<string, string>): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      ...NO_CACHE_HEADERS,
      ...CORS_HEADERS,
      ...extraHeaders,
    },
  });
}

function safeDecodeSegment(seg: string): string | null {
  try {
    return decodeURIComponent(seg);
  } catch {
    return null;
  }
}

function isTruthyParam(val: string | null): boolean {
  if (!val) return false;
  const v = val.toLowerCase();
  return v === "1" || v === "true" || v === "yes";
}

export interface HandleRequestDeps {
  fetchImpl?: typeof fetch;
  rng?: () => number;
  /** Edge cache override (defaults to caches.default when available; pass null to disable). */
  edgeCache?: Cache | null;
}

/**
 * Entry point: render cache → rate limit → router → security headers.
 */
export async function handleRequest(
  request: Request,
  env: Env,
  ctx?: ExecutionContext,
  deps: HandleRequestDeps = {},
): Promise<Response> {
  const url = new URL(request.url);
  const edge = deps.edgeCache === undefined ? defaultEdgeCache() : (deps.edgeCache ?? undefined);
  const ttl = getRenderCacheTtl(env);
  const cacheable = request.method === "GET" && ttl > 0 && isUpstreamRoute(url.pathname);
  const cacheKey = cacheable ? renderCacheKey(url) : "";

  // Camo-identified requests can't force a fresh render: the User-Agent is spoofable, so
  // honoring ?nocache would let anyone combine it with Camo's bucket for uncached renders.
  const camo = await resolveCamo(request, env, deps.fetchImpl ?? fetch, ctx);
  const bypassCache = isCacheBypassed(url) && !camo;
  if (cacheable && !bypassCache) {
    const hit = await getCachedRender(cacheKey, edge);
    if (hit) return applySecurityHeaders(hit);
  }

  if (request.method !== "OPTIONS" && isUpstreamRoute(url.pathname)) {
    const limited = await checkRateLimit(request, env, camo);
    if (limited) return limited;
  }

  let res = await routeRequest(request, env, ctx, deps);
  if (cacheable && isCacheableRender(res)) {
    res = await storeRender(
      cacheKey,
      res,
      ttl,
      ctx,
      edge,
    );
  }
  return applySecurityHeaders(res);
}

async function routeRequest(
  request: Request,
  env: Env,
  ctx: ExecutionContext | undefined,
  deps: HandleRequestDeps,
): Promise<Response> {
  const doFetch = deps.fetchImpl ?? fetch;
  // User-controlled image URLs (direct URLs, manifests, gists, releases, repo files) go
  // through a fetch that re-validates every redirect hop against the SSRF rules.
  const imageFetch = createSafeImageFetch(doFetch);
  const rng = deps.rng ?? Math.random;

  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }

  if (request.method !== "GET" && request.method !== "HEAD") {
    return jsonResponse({ error: "Method not allowed" }, 405);
  }

  const url = new URL(request.url);
  const pathname = url.pathname;

  if (pathname === "/" || pathname === "") {
    if (env.ASSETS) {
      return env.ASSETS.fetch(request);
    }
    return new Response(request.method === "HEAD" ? null : renderLandingPage(url.origin), {
      status: 200,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "public, max-age=300",
      },
    });
  }

  if (pathname === "/favicon.ico") {
    return new Response(request.method === "HEAD" ? null : FAVICON_SVG, {
      status: 200,
      headers: {
        "Content-Type": "image/svg+xml",
        "Cache-Control": "public, max-age=86400",
      },
    });
  }

  if (pathname === "/llms.txt" || pathname === "/docs.md") {
    return new Response(request.method === "HEAD" ? null : renderLlmsTxt(url.origin), {
      status: 200,
      headers: {
        "Content-Type":
          pathname === "/docs.md"
            ? "text/markdown; charset=utf-8"
            : "text/plain; charset=utf-8",
        "Cache-Control": "public, max-age=300",
        ...CORS_HEADERS,
      },
    });
  }

  if (pathname === "/showcase" || pathname === "/showcase/") {
    if (env.ASSETS) {
      return env.ASSETS.fetch(
        new Request(new URL("/index.html", url), {
          method: request.method,
          headers: request.headers,
        }),
      );
    }
    return new Response(request.method === "HEAD" ? null : renderLandingPage(url.origin), {
      status: 200,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "public, max-age=300",
      },
    });
  }

  if (pathname === "/docs" || pathname === "/docs/") {
    const accept = request.headers.get("accept") ?? "";
    if (accept.includes("text/markdown") || accept.includes("text/plain")) {
      return new Response(request.method === "HEAD" ? null : renderLlmsTxt(url.origin), {
        status: 200,
        headers: {
          "Content-Type": "text/markdown; charset=utf-8",
          "Cache-Control": "public, max-age=300",
          Vary: "Accept",
          ...CORS_HEADERS,
        },
      });
    }
    if (env.ASSETS) {
      return env.ASSETS.fetch(
        new Request(new URL("/index.html", url), {
          method: request.method,
          headers: request.headers,
        }),
      );
    }
    return new Response(request.method === "HEAD" ? null : renderLlmsTxt(url.origin), {
      status: 200,
      headers: {
        "Content-Type": "text/markdown; charset=utf-8",
        "Cache-Control": "public, max-age=300",
        Vary: "Accept",
        ...CORS_HEADERS,
      },
    });
  }

  if (pathname === "/health") {
    return jsonResponse({ ok: true, app: "covercn", runtime: "cloudflare-workers", version: "2.0.0" });
  }

  // Zero-asset Procedural Cover Engine (/generate or /gen)
  if (pathname === "/generate" || pathname === "/gen") {
    const genOpts = parseGenerateOptions(url.searchParams);
    const svg = renderGenerateSvg(genOpts);
    return new Response(request.method === "HEAD" ? null : svg, {
      status: 200,
      headers: {
        "Content-Type": "image/svg+xml; charset=utf-8",
        "X-Cache": "PROCEDURAL",
        "X-Source": "generate",
        "X-Slideshow-Effect": genOpts.pattern,
        "Cache-Control": "public, max-age=300",
        ...CORS_HEADERS,
      },
    });
  }

  // Kinetic Typography & Animated CLI Terminal Engine (/kinetic)
  if (pathname === "/kinetic") {
    const kinOpts = parseKineticOptions(url.searchParams);
    const svg = renderKineticSvg(kinOpts);
    return new Response(request.method === "HEAD" ? null : svg, {
      status: 200,
      headers: {
        "Content-Type": "image/svg+xml; charset=utf-8",
        "X-Cache": "PROCEDURAL",
        "X-Source": "kinetic",
        "X-Slideshow-Effect": kinOpts.style,
        "Cache-Control": "public, max-age=300",
        ...CORS_HEADERS,
      },
    });
  }

  const rawSegments = pathname.split("/").filter(Boolean);
  const segments: string[] = [];
  for (const s of rawSegments) {
    const decoded = safeDecodeSegment(s);
    if (decoded === null) {
      return jsonResponse({ error: "Malformed URL path" }, 400);
    }
    segments.push(decoded);
  }

  // Live GitHub Repo Data-Art Engine (/data/:owner/:repo)
  if (segments[0] === "data" && segments.length >= 3) {
    const owner = segments[1];
    const repo = segments[2];
    const validation = validateRepoParams(owner, repo, "");
    if (!validation.ok) {
      return jsonResponse({ error: validation.error }, 400);
    }
    const bypass =
      isTruthyParam(url.searchParams.get("nocache")) ||
      isTruthyParam(url.searchParams.get("refresh"));
    try {
      const stats = await getRepoStats({
        owner,
        repo,
        bypassCache: bypass,
        env,
        ctx,
        fetchImpl: doFetch,
      });
      if (segments[3] === "stats") {
        return jsonResponse(stats, 200, {
          "X-Cache": stats.cacheStatus,
          "X-Source": "github-data",
        });
      }
      const dataOpts = parseDataArtOptions(url.searchParams);
      const svg = renderDataArtSvg(stats, dataOpts);
      return new Response(request.method === "HEAD" ? null : svg, {
        status: 200,
        headers: {
          "Content-Type": "image/svg+xml; charset=utf-8",
          "X-Cache": stats.cacheStatus,
          "X-Source": "github-data",
          "X-Slideshow-Effect": dataOpts.style,
          ...NO_CACHE_HEADERS,
          ...CORS_HEADERS,
        },
      });
    } catch (err) {
      if (err instanceof GitHubFetchError) {
        return jsonResponse({ error: err.message }, err.status);
      }
      return jsonResponse({ error: "Failed to build repository data cover" }, 502);
    }
  }

  // Built-in /demo/scenes source served straight from Cloudflare Static Assets (zero GitHub API calls!)
  if (segments[0] === "demo" && segments[1] === "scenes") {
    const isDemoList = segments.length === 3 && segments[2] === "list";
    const availableScenesHeader = DEMO_SCENES.map((s) => s.name).join(", ");
    const requestedScene = url.searchParams.get("scene")?.trim().toLowerCase() ?? "";

    // Fetch helper that reads bundled /samples/scenes/* directly from env.ASSETS without self-fetch loops
    const assetFetch: typeof fetch = (async (input, init) => {
      const targetUrl =
        typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;
      if (env.ASSETS && targetUrl.startsWith(url.origin + "/samples/")) {
        return env.ASSETS.fetch(new Request(targetUrl, { method: "GET" }));
      }
      return imageFetch(input, init);
    }) as typeof fetch;

    if (isDemoList) {
      const targetScenes = requestedScene
        ? DEMO_SCENES.filter((s) => s.name.toLowerCase() === requestedScene)
        : DEMO_SCENES;
      const singleRequested = Boolean(requestedScene) && targetScenes.length === 1;
      const combined: RepoImage[] = [];
      for (const sc of targetScenes) {
        for (const img of buildDemoSceneImages(sc, url.origin)) {
          combined.push(singleRequested ? img : { ...img, name: `${sc.name}/${img.name}` });
        }
      }
      const details = isTruthyParam(url.searchParams.get("details"));
      return jsonResponse(details ? combined : combined.map((i) => i.downloadUrl), 200, {
        "X-Cache": "STATIC",
        "X-Source": "demo-scenes",
        "X-Available-Scenes": availableScenesHeader,
      });
    }

    const options = parseSlideshowOptions(url.searchParams);
    const excludeRaw = url.searchParams.get("exclude");
    const excludedSet = new Set(
      (excludeRaw ?? "")
        .split(",")
        .map((s) => s.trim().toLowerCase())
        .filter(Boolean),
    );
    const filterExcluded = (list: RepoImage[], sceneName: string): RepoImage[] => {
      if (excludedSet.size === 0) return list;
      const filtered = list.filter((img) => {
        const plain = img.name.toLowerCase();
        const prefixed = `${sceneName.toLowerCase()}/${plain}`;
        return !excludedSet.has(plain) && !excludedSet.has(prefixed);
      });
      return filtered.length > 0 ? filtered : list;
    };

    if (isParallaxEffect(options.effect) && options.scenes > 1 && !requestedScene) {
      const want = Math.min(options.scenes, DEMO_SCENES.length);
      const picked = options.shuffle
        ? shuffleArray(DEMO_SCENES, rng).slice(0, want)
        : DEMO_SCENES.slice(0, want);
      const sceneInputs = picked.map((sc) => ({
        name: sc.name,
        images: filterExcluded(buildDemoSceneImages(sc, url.origin), sc.name),
      }));
      try {
        const { svg, sceneNames, layerCount, layerNames } = await buildMultiSceneParallaxSvg(
          sceneInputs,
          options,
          assetFetch,
        );
        return new Response(request.method === "HEAD" ? null : svg, {
          status: 200,
          headers: {
            "Content-Type": "image/svg+xml; charset=utf-8",
            "X-Cache": "STATIC",
            "X-Source": "demo-scenes",
            "X-Parallax-Scene": sceneNames.join(", "),
            "X-Available-Scenes": availableScenesHeader,
            "X-Slideshow-Count": String(layerCount),
            "X-Slideshow-Effect": options.effect,
            "X-Slideshow-Images": layerNames.join(", "),
            ...NO_CACHE_HEADERS,
            ...CORS_HEADERS,
          },
        });
      } catch {
        return jsonResponse({ error: "Failed to build demo parallax scenes" }, 502);
      }
    }

    let chosenScene = DEMO_SCENES.find((s) => s.name.toLowerCase() === requestedScene);
    if (!chosenScene) {
      chosenScene = DEMO_SCENES[Math.floor(rng() * DEMO_SCENES.length)];
    }
    const sceneImgs = filterExcluded(buildDemoSceneImages(chosenScene, url.origin), chosenScene.name);
    const effectiveOpts = isParallaxEffect(options.effect)
      ? options
      : { ...options, effect: "parallax" as const, shuffle: false };
    try {
      const { svg, slideCount, names } = await buildSlideshowSvg(
        sceneImgs,
        effectiveOpts,
        assetFetch,
      );
      return new Response(request.method === "HEAD" ? null : svg, {
        status: 200,
        headers: {
          "Content-Type": "image/svg+xml; charset=utf-8",
          "X-Cache": "STATIC",
          "X-Source": "demo-scenes",
          "X-Parallax-Scene": chosenScene.name,
          "X-Available-Scenes": availableScenesHeader,
          "X-Slideshow-Count": String(slideCount),
          "X-Slideshow-Effect": effectiveOpts.effect,
          "X-Slideshow-Images": names.map((n) => `${chosenScene!.name}/${n}`).join(", "),
          ...NO_CACHE_HEADERS,
          ...CORS_HEADERS,
        },
      });
    } catch {
      return jsonResponse({ error: "Failed to build demo parallax scene" }, 502);
    }
  }

  const bypassCache =
    isTruthyParam(url.searchParams.get("nocache")) ||
    isTruthyParam(url.searchParams.get("refresh"));

  let isListEndpoint = false;
  let imagesResult: RepoImagesResult;
  let githubRepoCtx: { owner: string; repo: string; ref?: string } | null = null;

  try {
    // Source 1: Direct URLs (/urls or /urls/list)
    if (segments[0] === "urls" && (segments.length === 1 || (segments.length === 2 && segments[1] === "list"))) {
      isListEndpoint = segments.length === 2 && segments[1] === "list";
      const directImages = parseDirectUrlsFromParams(url.searchParams);
      if (directImages.length === 0) {
        return jsonResponse(
          {
            error: "Provide at least one valid public HTTPS image URL via ?url=... or ?u=url1,url2",
          },
          400,
        );
      }
      imagesResult = {
        images: directImages,
        cacheStatus: "DIRECT",
        source: "direct-urls",
      };
    }
    // Source 2: GitHub Gist (/gist/:id | /gist/:owner/:id | .../list)
    else if (segments[0] === "gist" && segments.length >= 2) {
      const rest = segments.slice(1);
      if (rest.length >= 2 && rest[rest.length - 1] === "list") {
        isListEndpoint = true;
        rest.pop();
      }
      const gistId = rest.length === 1 ? rest[0] : rest[1];
      if (!gistId || !validateGistId(gistId)) {
        return jsonResponse({ error: "Invalid GitHub Gist ID" }, 400);
      }
      imagesResult = await getGistImages({
        gistId,
        bypassCache,
        env,
        ctx,
        fetchImpl: doFetch,
      });
    }
    // Source 3: GitHub Releases Assets (/releases/:owner/:repo[/:tag][/list])
    else if (segments[0] === "releases" && segments.length >= 3) {
      const rest = segments.slice(1);
      if (rest.length >= 3 && rest[rest.length - 1] === "list") {
        isListEndpoint = true;
        rest.pop();
      }
      const owner = rest[0];
      const repo = rest[1];
      const tag = rest[2] ?? url.searchParams.get("tag") ?? undefined;
      const validation = validateRepoParams(owner, repo, "");
      if (!validation.ok) {
        return jsonResponse({ error: validation.error }, 400);
      }
      imagesResult = await getReleaseImages({
        owner,
        repo,
        tag,
        bypassCache,
        env,
        ctx,
        fetchImpl: doFetch,
      });
    }
    // Source 4 & 5: GitHub Folder or Manifest File (/:owner/:repo[/*path][/list])
    else {
      if (segments.length < 2) {
        return jsonResponse(
          {
            error: "Expected /:owner/:repo/:folder, /gist/:id, /releases/:owner/:repo, or /urls?u=...",
            docs: `${url.origin}/docs`,
          },
          404,
        );
      }

      isListEndpoint = segments.length >= 3 && segments[segments.length - 1] === "list";
      const owner = segments[0];
      const repo = segments[1];
      const folderSegments = isListEndpoint ? segments.slice(2, -1) : segments.slice(2);
      const rawFolder = folderSegments.join("/");

      const validation = validateRepoParams(owner, repo, rawFolder);
      if (!validation.ok) {
        return jsonResponse({ error: validation.error }, 400);
      }

      const ref = url.searchParams.get("ref") ?? url.searchParams.get("branch") ?? undefined;
      githubRepoCtx = { owner, repo, ref };
      imagesResult = await getRepoImages({
        owner,
        repo,
        path: validation.cleanPath,
        ref,
        bypassCache,
        env,
        ctx,
        fetchImpl: doFetch,
      });
    }
  } catch (err) {
    if (err instanceof GitHubFetchError) {
      return jsonResponse({ error: err.message }, err.status);
    }
    return jsonResponse({ error: "Unexpected error fetching image source" }, 502);
  }

  let { images, cacheStatus, source } = imagesResult;
  const subdirs = imagesResult.subdirs ?? [];
  let availableScenesHeader = "";
  let activeSceneHeader = "";

  // Multi-scene folder auto-detection: if target GitHub directory has no direct images
  // but contains scene subdirectories (e.g. sample_scenes/blender-adventure, sample_scenes/blender-space)
  if (images.length === 0 && subdirs.length > 0 && githubRepoCtx) {
    const sortedDirs = [...subdirs].sort((a, b) =>
      a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: "base" }),
    );
    availableScenesHeader = sortedDirs.map((d) => d.name).join(", ");
    const requestedScene = url.searchParams.get("scene")?.trim().toLowerCase() ?? "";
    const mode = (url.searchParams.get("mode") ?? "").toLowerCase();
    const isSlideshowOrParallax =
      mode === "slideshow" ||
      mode === "parallax" ||
      mode === "svg" ||
      isTruthyParam(url.searchParams.get("slideshow")) ||
      isTruthyParam(url.searchParams.get("animated"));

    if (isListEndpoint) {
      const targetDirs = requestedScene
        ? sortedDirs.filter((d) => d.name.toLowerCase() === requestedScene)
        : sortedDirs.slice(0, 8);

      const loaded = await Promise.all(
        targetDirs.map(async (dir) => {
          try {
            const res = await getRepoImages({
              owner: githubRepoCtx!.owner,
              repo: githubRepoCtx!.repo,
              path: dir.path,
              ref: githubRepoCtx!.ref,
              bypassCache,
              env,
              ctx,
              fetchImpl: doFetch,
            });
            return { dir, imgs: res.images };
          } catch {
            return { dir, imgs: [] as RepoImage[] };
          }
        }),
      );

      const singleSceneRequested = Boolean(requestedScene) && loaded.length === 1;
      const combined: RepoImage[] = [];
      for (const entry of loaded) {
        for (const img of entry.imgs) {
          combined.push(
            singleSceneRequested
              ? img
              : { ...img, name: `${entry.dir.name}/${img.name}` },
          );
        }
      }
      const details = isTruthyParam(url.searchParams.get("details"));
      const payload = details ? combined : combined.map((i) => i.downloadUrl);
      return jsonResponse(payload, 200, {
        "X-Cache": cacheStatus,
        "X-Source": source,
        "X-Available-Scenes": availableScenesHeader,
      });
    }

    const options = parseSlideshowOptions(url.searchParams);
    const excludeRaw = url.searchParams.get("exclude");
    const excludedSet = new Set(
      (excludeRaw ?? "")
        .split(",")
        .map((s) => s.trim().toLowerCase())
        .filter(Boolean),
    );

    const filterExcluded = (list: RepoImage[], sceneName?: string): RepoImage[] => {
      if (excludedSet.size === 0) return list;
      const filtered = list.filter((img) => {
        const plain = img.name.toLowerCase();
        const prefixed = sceneName ? `${sceneName.toLowerCase()}/${plain}` : plain;
        return !excludedSet.has(plain) && !excludedSet.has(prefixed);
      });
      return filtered.length > 0 ? filtered : list;
    };

    // Case 1: Multi-scene parallax slideshow (?scenes=2..4)
    if (isSlideshowOrParallax && isParallaxEffect(options.effect) && options.scenes > 1 && !requestedScene) {
      const wantCount = Math.min(options.scenes, sortedDirs.length);
      const chosenDirs = options.shuffle
        ? shuffleArray(sortedDirs, rng).slice(0, wantCount)
        : sortedDirs.slice(0, wantCount);

      const loadedScenes = (
        await Promise.all(
          chosenDirs.map(async (dir) => {
            try {
              const res = await getRepoImages({
                owner: githubRepoCtx!.owner,
                repo: githubRepoCtx!.repo,
                path: dir.path,
                ref: githubRepoCtx!.ref,
                bypassCache,
                env,
                ctx,
                fetchImpl: doFetch,
              });
              const filtered = filterExcluded(res.images, dir.name);
              return filtered.length > 0 ? { name: dir.name, images: filtered } : null;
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
          imageFetch,
        );
        return new Response(request.method === "HEAD" ? null : svg, {
          status: 200,
          headers: {
            "Content-Type": "image/svg+xml; charset=utf-8",
            "X-Cache": cacheStatus,
            "X-Source": source,
            "X-Parallax-Scene": sceneNames.join(", "),
            "X-Available-Scenes": availableScenesHeader,
            "X-Slideshow-Count": String(layerCount),
            "X-Slideshow-Effect": options.effect,
            "X-Slideshow-Images": layerNames.join(", "),
            ...NO_CACHE_HEADERS,
            ...CORS_HEADERS,
          },
        });
      } catch {
        return jsonResponse({ error: "Failed to build multi-scene parallax SVG" }, 502);
      }
    }

    // Case 2: Single scene selected (explicit ?scene=name, ?index=N, or random!)
    let chosenDir = sortedDirs.find((d) => d.name.toLowerCase() === requestedScene);
    if (!chosenDir) {
      const idxParam = url.searchParams.get("index");
      if (idxParam !== null) {
        const parsed = Number.parseInt(idxParam, 10);
        if (Number.isFinite(parsed) && parsed >= 0) {
          chosenDir = sortedDirs[parsed % sortedDirs.length];
        }
      }
    }
    if (!chosenDir) {
      chosenDir = sortedDirs[Math.floor(rng() * sortedDirs.length)];
    }

    activeSceneHeader = chosenDir.name;
    const subRes = await getRepoImages({
      owner: githubRepoCtx.owner,
      repo: githubRepoCtx.repo,
      path: chosenDir.path,
      ref: githubRepoCtx.ref,
      bypassCache,
      env,
      ctx,
      fetchImpl: doFetch,
    });
    images = subRes.images;
    cacheStatus = subRes.cacheStatus;
  }

  if (images.length === 0) {
    return jsonResponse(
      { error: "No supported images found in this source" },
      404,
      { "X-Cache": cacheStatus, "X-Source": source },
    );
  }

  // 1) JSON listing endpoint (always returns full source pool so Studio can toggle exclusions)
  if (isListEndpoint) {
    const details = isTruthyParam(url.searchParams.get("details"));
    const payload = details ? images : images.map((img) => img.downloadUrl);
    return jsonResponse(payload, 200, { "X-Cache": cacheStatus, "X-Source": source });
  }

  // Apply optional ?exclude=file1.png,file2.webp filter for rendered outputs
  const excludeRaw = url.searchParams.get("exclude");
  let activeImages = images;
  if (excludeRaw) {
    const excluded = new Set(
      excludeRaw
        .split(",")
        .map((s) => s.trim().toLowerCase())
        .filter(Boolean),
    );
    if (excluded.size > 0) {
      const filtered = images.filter((img) => {
        const plain = img.name.toLowerCase();
        const prefixed = activeSceneHeader ? `${activeSceneHeader.toLowerCase()}/${plain}` : plain;
        return !excluded.has(plain) && !excluded.has(prefixed);
      });
      if (filtered.length > 0) {
        activeImages = filtered;
      }
    }
  }

  // 2) Animated SVG slideshow / parallax mode
  const mode = (url.searchParams.get("mode") ?? "").toLowerCase();
  const isSlideshow =
    mode === "slideshow" ||
    mode === "parallax" ||
    mode === "svg" ||
    isTruthyParam(url.searchParams.get("slideshow")) ||
    isTruthyParam(url.searchParams.get("animated"));

  if (isSlideshow) {
    const options = parseSlideshowOptions(url.searchParams);
    try {
      const { svg, slideCount, names } = await buildSlideshowSvg(activeImages, options, imageFetch);
      const displayNames = activeSceneHeader
        ? names.map((n) => `${activeSceneHeader}/${n}`)
        : names;
      const extraHeaders: Record<string, string> = {
        "Content-Type": "image/svg+xml; charset=utf-8",
        "X-Cache": cacheStatus,
        "X-Source": source,
        "X-Slideshow-Count": String(slideCount),
        "X-Slideshow-Effect": options.effect,
        "X-Slideshow-Images": displayNames.join(", "),
        ...NO_CACHE_HEADERS,
        ...CORS_HEADERS,
      };
      if (activeSceneHeader) extraHeaders["X-Parallax-Scene"] = activeSceneHeader;
      if (availableScenesHeader) extraHeaders["X-Available-Scenes"] = availableScenesHeader;

      return new Response(request.method === "HEAD" ? null : svg, {
        status: 200,
        headers: extraHeaders,
      });
    } catch {
      return jsonResponse({ error: "Failed to build slideshow from source images" }, 502);
    }
  }

  // 3) Single random image mode (zero-copy stream proxy or 302 redirect)
  const indexParam = url.searchParams.get("index");
  let chosenIndex = Math.floor(rng() * activeImages.length);
  if (indexParam !== null) {
    const parsedIdx = Number.parseInt(indexParam, 10);
    if (Number.isFinite(parsedIdx) && parsedIdx >= 0) {
      chosenIndex = parsedIdx % activeImages.length;
    }
  }
  const chosen = activeImages[chosenIndex];

  if (isTruthyParam(url.searchParams.get("redirect"))) {
    return new Response(null, {
      status: 302,
      headers: {
        Location: chosen.downloadUrl,
        "X-Cache": cacheStatus,
        "X-Source": source,
        "X-Random-Image": chosen.name,
        ...NO_CACHE_HEADERS,
        ...CORS_HEADERS,
      },
    });
  }

  const upstream = await imageFetch(chosen.downloadUrl, {
    method: request.method,
    headers: {
      "User-Agent": "covercn-worker/2.0",
    },
  });

  if (!upstream.ok) {
    return jsonResponse(
      { error: `Failed to fetch image from upstream (${upstream.status})` },
      502,
    );
  }

  // Guard against proxying non-image HTML/JSON for direct external URLs
  const upstreamType = upstream.headers.get("content-type")?.split(";")[0].trim().toLowerCase() ?? "";
  if (
    (source === "direct-urls" || source === "github-manifest") &&
    upstreamType &&
    !upstreamType.startsWith("image/") &&
    upstreamType !== "application/octet-stream"
  ) {
    return jsonResponse({ error: `Upstream URL did not return an image (${upstreamType})` }, 415);
  }

  const singleOpts = parseSlideshowOptions(url.searchParams);
  if (singleOpts.fx.length > 0 || singleOpts.frame !== "none") {
    const buf = await upstream.arrayBuffer();
    if (buf.byteLength > 0 && buf.byteLength <= 3_200_000) {
      const mimeType = upstreamType.startsWith("image/") ? upstreamType : chosen.mimeType;
      const svg = renderSingleImageSvg(
        { name: chosen.name, mimeType, base64: arrayBufferToBase64(buf) },
        singleOpts,
      );
      return new Response(request.method === "HEAD" ? null : svg, {
        status: 200,
        headers: {
          "Content-Type": "image/svg+xml; charset=utf-8",
          "X-Cache": cacheStatus,
          "X-Source": source,
          "X-Random-Image": chosen.name,
          ...NO_CACHE_HEADERS,
          ...CORS_HEADERS,
        },
      });
    }
  }

  const headers = new Headers({
    "Content-Type": upstreamType.startsWith("image/") ? upstreamType : chosen.mimeType,
    "X-Cache": cacheStatus,
    "X-Source": source,
    "X-Random-Image": chosen.name,
    ...NO_CACHE_HEADERS,
    ...CORS_HEADERS,
  });

  const contentLength = upstream.headers.get("content-length");
  if (contentLength) {
    headers.set("Content-Length", contentLength);
  }

  return new Response(request.method === "HEAD" ? null : upstream.body, {
    status: 200,
    headers,
  });
}

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    return handleRequest(request, env, ctx);
  },
} satisfies ExportedHandler<Env>;
