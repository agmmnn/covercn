import type { Env } from "./types";

/**
 * Short-lived cache for rendered SVG covers (slideshows, parallax, data-art), which are the
 * expensive responses: each one downloads up to ~3 MB of images and base64-encodes them.
 *
 * Two layers:
 *  1. A per-isolate in-memory LRU (works everywhere, including *.workers.dev).
 *  2. The Workers Cache API (`caches.default`), which is only functional on custom domains;
 *     on *.workers.dev its operations are silent no-ops.
 *
 * Clients still receive `no-cache` headers so GitHub Camo keeps re-requesting; random
 * covers therefore change at most once per TTL instead of on every view.
 */

const DEFAULT_TTL_SECONDS = 60;
const MAX_MEMORY_BYTES = 24 * 1024 * 1024;
const BYPASS_PARAMS = ["nocache", "refresh"];

interface MemoryEntry {
  body: string;
  headers: [string, string][];
  expires: number;
  bytes: number;
}

const memory = new Map<string, MemoryEntry>();
let memoryBytes = 0;

export function clearRenderCache(): void {
  memory.clear();
  memoryBytes = 0;
}

export function getRenderCacheTtl(env: Env): number {
  const raw = Number.parseInt(env.RENDER_CACHE_TTL_SECONDS ?? "", 10);
  if (!Number.isFinite(raw) || raw < 0) return DEFAULT_TTL_SECONDS;
  return Math.min(raw, 86_400);
}

export function isCacheBypassed(url: URL): boolean {
  return BYPASS_PARAMS.some((p) => {
    const v = url.searchParams.get(p)?.toLowerCase();
    return v === "1" || v === "true" || v === "yes";
  });
}

/** Normalized cache key: sorted query params, bypass flags removed. */
export function renderCacheKey(url: URL): string {
  const key = new URL(url.toString());
  for (const p of BYPASS_PARAMS) key.searchParams.delete(p);
  key.searchParams.sort();
  key.hash = "";
  return key.toString();
}

/** Only fully rendered SVGs are cached; random single-image proxies stay per-request. */
export function isCacheableRender(res: Response): boolean {
  if (res.status !== 200) return false;
  if (res.headers.has("X-Random-Image")) return false;
  return (res.headers.get("content-type") ?? "").includes("image/svg+xml");
}

export function defaultEdgeCache(): Cache | undefined {
  return typeof caches !== "undefined" ? (caches as unknown as { default?: Cache }).default : undefined;
}

export async function getCachedRender(key: string, edge: Cache | undefined = defaultEdgeCache()): Promise<Response | null> {
  const now = Date.now();
  const entry = memory.get(key);
  if (entry) {
    if (entry.expires > now) {
      // Refresh LRU position
      memory.delete(key);
      memory.set(key, entry);
      const headers = new Headers(entry.headers);
      headers.set("X-Render-Cache", "HIT-MEMORY");
      return new Response(entry.body, { status: 200, headers });
    }
    memory.delete(key);
    memoryBytes -= entry.bytes;
  }

  if (edge) {
    try {
      const hit = await edge.match(new Request(key));
      if (hit) {
        const headers = new Headers(hit.headers);
        headers.set("X-Render-Cache", "HIT-EDGE");
        // Never leak the internal max-age to clients/Camo.
        headers.set("Cache-Control", "no-cache, no-store, must-revalidate, max-age=0");
        return new Response(hit.body, { status: 200, headers });
      }
    } catch {
      // ignore cache errors
    }
  }
  return null;
}

/**
 * Stores a rendered SVG and returns a fresh response for the caller (the original body
 * has been consumed).
 */
export async function storeRender(
  key: string,
  res: Response,
  ttlSeconds: number,
  ctx?: ExecutionContext,
  edge: Cache | undefined = defaultEdgeCache(),
): Promise<Response> {
  const body = await res.text();
  const headerList = [...res.headers.entries()];
  const bytes = body.length * 2;

  if (bytes <= MAX_MEMORY_BYTES / 4) {
    const old = memory.get(key);
    if (old) {
      memory.delete(key);
      memoryBytes -= old.bytes;
    }
    while (memoryBytes + bytes > MAX_MEMORY_BYTES && memory.size > 0) {
      const oldestKey = memory.keys().next().value as string;
      memoryBytes -= memory.get(oldestKey)!.bytes;
      memory.delete(oldestKey);
    }
    memory.set(key, { body, headers: headerList, expires: Date.now() + ttlSeconds * 1000, bytes });
    memoryBytes += bytes;
  }

  if (edge) {
    const edgeHeaders = new Headers(headerList);
    edgeHeaders.set("Cache-Control", `public, max-age=${ttlSeconds}`);
    edgeHeaders.delete("Pragma");
    edgeHeaders.delete("Expires");
    const put = edge.put(new Request(key), new Response(body, { status: 200, headers: edgeHeaders })).catch(() => {});
    if (ctx) ctx.waitUntil(put);
    else await put;
  }

  const headers = new Headers(headerList);
  headers.set("X-Render-Cache", "MISS");
  return new Response(body, { status: res.status, headers });
}
