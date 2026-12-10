import type { Env } from "./types";

export const NO_CACHE_HEADERS: Record<string, string> = {
  "Cache-Control": "no-cache, no-store, must-revalidate, max-age=0",
  Pragma: "no-cache",
  Expires: "0",
};

export const CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
  "Access-Control-Expose-Headers":
    "X-Cache, X-Source, X-Random-Image, X-Slideshow-Count, X-Slideshow-Effect, X-Slideshow-Images, X-Parallax-Scene, X-Available-Scenes",
};

/** Everything a route handler needs about the current request. */
export interface RouteContext {
  request: Request;
  url: URL;
  env: Env;
  ctx?: ExecutionContext;
  /** Plain fetch, for GitHub API calls. */
  doFetch: typeof fetch;
  /** SSRF-safe fetch for user-controlled image URLs (re-validates every redirect hop). */
  imageFetch: typeof fetch;
  rng: () => number;
  /** Decoded, non-empty path segments. */
  segments: string[];
}

export function jsonResponse(
  body: unknown,
  status = 200,
  extraHeaders?: Record<string, string>,
): Response {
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

/** Body helper: HEAD responses carry headers only. */
export function bodyFor<T extends BodyInit>(request: Request, body: T): T | null {
  return request.method === "HEAD" ? null : body;
}

/**
 * SVG image response. Image renders default to no-cache (so README proxies refetch);
 * pass `cacheControl` for deterministic, cacheable output.
 */
export function svgResponse(
  request: Request,
  svg: string,
  headers: Record<string, string>,
  cacheControl?: string,
): Response {
  return new Response(bodyFor(request, svg), {
    status: 200,
    headers: {
      "Content-Type": "image/svg+xml; charset=utf-8",
      ...headers,
      ...(cacheControl ? { "Cache-Control": cacheControl } : NO_CACHE_HEADERS),
      ...CORS_HEADERS,
    },
  });
}

export function safeDecodeSegment(seg: string): string | null {
  try {
    return decodeURIComponent(seg);
  } catch {
    return null;
  }
}

export function isTruthyParam(val: string | null): boolean {
  if (!val) return false;
  const v = val.toLowerCase();
  return v === "1" || v === "true" || v === "yes";
}

export function isCacheBypassParam(params: URLSearchParams): boolean {
  return isTruthyParam(params.get("nocache")) || isTruthyParam(params.get("refresh"));
}
