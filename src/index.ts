import { CORS_HEADERS, jsonResponse, type RouteContext, safeDecodeSegment } from "./http";
import {
  defaultEdgeCache,
  getCachedRender,
  getRenderCacheTtl,
  isCacheableRender,
  isCacheBypassed,
  renderCacheKey,
  storeRender,
} from "./render-cache";
import { handleDataRoute } from "./routes/data";
import { handleDemoRoute } from "./routes/demo";
import { handleImageRoute } from "./routes/images";
import { handleSiteRoute } from "./routes/site";
import {
  applySecurityHeaders,
  checkRateLimit,
  createSafeImageFetch,
  isUpstreamRoute,
  resolveCamo,
} from "./security";
import type { Env } from "./types";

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

  let res = await routeRequest(request, url, env, ctx, deps);
  if (cacheable && isCacheableRender(res)) {
    res = await storeRender(cacheKey, res, ttl, ctx, edge);
  }
  return applySecurityHeaders(res);
}

async function routeRequest(
  request: Request,
  url: URL,
  env: Env,
  ctx: ExecutionContext | undefined,
  deps: HandleRequestDeps,
): Promise<Response> {
  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }
  if (request.method !== "GET" && request.method !== "HEAD") {
    return jsonResponse({ error: "Method not allowed" }, 405);
  }

  const segments: string[] = [];
  for (const raw of url.pathname.split("/").filter(Boolean)) {
    const decoded = safeDecodeSegment(raw);
    if (decoded === null) {
      return jsonResponse({ error: "Malformed URL path" }, 400);
    }
    segments.push(decoded);
  }

  const doFetch = deps.fetchImpl ?? fetch;
  const rc: RouteContext = {
    request,
    url,
    env,
    ctx,
    doFetch,
    // User-controlled image URLs go through a fetch that re-validates every redirect hop.
    imageFetch: createSafeImageFetch(doFetch),
    rng: deps.rng ?? Math.random,
    segments,
  };

  return (
    (await handleSiteRoute(rc)) ??
    (await handleDataRoute(rc)) ??
    (await handleDemoRoute(rc)) ??
    handleImageRoute(rc)
  );
}

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    return handleRequest(request, env, ctx);
  },
} satisfies ExportedHandler<Env>;
