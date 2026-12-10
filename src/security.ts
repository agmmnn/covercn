import { getCamoVerifyMode, isGitHubIp, logCamoIpCheck } from "./github-ips";
import { validatePublicImageUrl } from "./sources";
import type { Env } from "./types";

/**
 * Locks down every SVG we serve from our own origin. Rendered covers only use inline
 * styles, SMIL/CSS animations and `data:` images, so nothing else needs to load.
 * `sandbox` additionally blocks scripts if a proxied third-party SVG is opened directly.
 */
export const SVG_SECURITY_HEADERS: Record<string, string> = {
  "Content-Security-Policy":
    "default-src 'none'; img-src data:; style-src 'unsafe-inline'; font-src data:; sandbox",
  "X-Content-Type-Options": "nosniff",
};

export function isSvgResponse(res: Response): boolean {
  return (res.headers.get("content-type") ?? "").toLowerCase().includes("image/svg+xml");
}

/** Adds nosniff to every response and the strict CSP to every SVG response. */
export function applySecurityHeaders(res: Response): Response {
  // Redirects and opaque responses can have immutable headers; rebuild to be safe.
  const headers = new Headers(res.headers);
  headers.set("X-Content-Type-Options", "nosniff");
  if (isSvgResponse(res)) {
    for (const [k, v] of Object.entries(SVG_SECURITY_HEADERS)) headers.set(k, v);
  }
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers });
}

const MAX_REDIRECTS = 4;

/**
 * Wraps fetch for user-controlled image URLs: every hop (including redirect targets)
 * must be a public HTTPS URL, so a redirect can't be used to bypass the SSRF checks.
 */
export function createSafeImageFetch(fetchImpl: typeof fetch): typeof fetch {
  return (async (input: RequestInfo | URL, init?: RequestInit) => {
    let current =
      typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;

    for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
      const valid = validatePublicImageUrl(current);
      if (!valid) {
        return new Response(null, { status: 400, statusText: "Blocked image URL" });
      }
      const res = await fetchImpl(valid.toString(), { ...init, redirect: "manual" });
      const location = res.headers.get("location");
      if (res.status >= 300 && res.status < 400 && location) {
        await res.body?.cancel();
        current = new URL(location, valid).toString();
        continue;
      }
      return res;
    }
    return new Response(null, { status: 508, statusText: "Too many redirects" });
  }) as typeof fetch;
}

/** Paths that never hit GitHub or third-party hosts, so they don't need rate limiting. */
const LOCAL_ONLY_PATHS = new Set([
  "/",
  "/favicon.ico",
  "/llms.txt",
  "/docs.md",
  "/docs",
  "/docs/",
  "/showcase",
  "/showcase/",
  "/health",
  "/generate",
  "/gen",
  "/kinetic",
]);

export function isUpstreamRoute(pathname: string): boolean {
  return !LOCAL_ONLY_PATHS.has(pathname);
}

/**
 * GitHub's Camo image proxy fetches every README image from a small shared IP pool, so a
 * per-IP limit would break popular READMEs. Camo-looking requests get a higher per-IP limit
 * instead. The User-Agent is spoofable, so this is never an exemption: spoofed requests are
 * still limited per source IP and can't bypass the render cache.
 */
export function isGitHubCamo(request: Request): boolean {
  return (request.headers.get("user-agent") ?? "").toLowerCase().startsWith("github-camo");
}

function rateLimitedResponse(): Response {
  return new Response(JSON.stringify({ error: "Rate limit exceeded. Try again in a minute." }), {
    status: 429,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Retry-After": "60",
      "Cache-Control": "no-store",
      "Access-Control-Allow-Origin": "*",
    },
  });
}

/**
 * Decides whether to treat a request as GitHub Camo, according to CAMO_IP_VERIFY:
 *  - "off":     trust the User-Agent alone.
 *  - "observe": trust the User-Agent, but check the source IP against GitHub's published
 *               ranges in the background and log the result (default).
 *  - "enforce": only Camo User-Agents from GitHub IPs count as Camo. If the ranges can't be
 *               loaded, fail open so a GitHub API outage doesn't break README covers.
 */
export async function resolveCamo(
  request: Request,
  env: Env,
  fetchImpl: typeof fetch = fetch,
  ctx?: ExecutionContext,
): Promise<boolean> {
  if (!isGitHubCamo(request)) return false;
  const mode = getCamoVerifyMode(env);
  if (mode === "off") return true;

  const ip = request.headers.get("cf-connecting-ip") ?? "";
  const check = isGitHubIp(ip, env, fetchImpl).then((verified) => {
    logCamoIpCheck(ip, verified, mode);
    return verified;
  });

  if (mode === "observe") {
    if (ctx) ctx.waitUntil(check.then(() => {}, () => {}));
    else await check.catch(() => null);
    return true;
  }

  const verified = await check.catch(() => null);
  return verified !== false;
}

/** Returns a 429 response when the caller is over the limit, or null to continue. */
export async function checkRateLimit(
  request: Request,
  env: Env,
  camo = isGitHubCamo(request),
): Promise<Response | null> {
  const limiter = camo ? (env.CAMO_RATE_LIMITER ?? env.RATE_LIMITER) : env.RATE_LIMITER;
  if (!limiter) return null;
  // Still keyed per source IP: a spoofer only drains their own bucket and can't starve
  // real Camo traffic, which arrives from GitHub's own (several) IPs.
  const ip = request.headers.get("cf-connecting-ip") ?? "unknown";
  const key = camo ? `camo:${ip}` : ip;
  try {
    const { success } = await limiter.limit({ key });
    if (success) return null;
  } catch {
    // Fail open: a limiter outage must not take the service down.
    return null;
  }
  return rateLimitedResponse();
}
