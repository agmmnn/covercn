import { renderLlmsTxt } from "../docs";
import { parseGenerateOptions, renderGenerateSvg } from "../generate";
import { bodyFor, CORS_HEADERS, jsonResponse, type RouteContext, svgResponse } from "../http";
import { parseKineticOptions, renderKineticSvg } from "../kinetic";
import { renderLandingPage } from "../landing";
import { VERSION } from "../version";

const FAVICON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#000"/><rect x="10" y="29" width="30" height="23" rx="6" fill="#fff" opacity=".3"/><rect x="17" y="22" width="30" height="23" rx="6" fill="#fff" opacity=".6"/><rect x="24" y="14" width="30" height="23" rx="6" fill="#3a4dff"/></svg>`;

const PROCEDURAL_CACHE = "public, max-age=300";

function landing(rc: RouteContext): Response {
  return new Response(bodyFor(rc.request, renderLandingPage(rc.url.origin)), {
    status: 200,
    headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "public, max-age=300" },
  });
}

function docsText(rc: RouteContext, contentType: string, vary: boolean): Response {
  return new Response(bodyFor(rc.request, renderLlmsTxt(rc.url.origin)), {
    status: 200,
    headers: {
      "Content-Type": contentType,
      "Cache-Control": "public, max-age=300",
      ...(vary ? { Vary: "Accept" } : {}),
      ...CORS_HEADERS,
    },
  });
}

/** Serves the Studio SPA shell (client-side routes like /docs and /showcase). */
function spaShell(rc: RouteContext, assets: Fetcher): Promise<Response> {
  return assets.fetch(
    new Request(new URL("/index.html", rc.url), {
      method: rc.request.method,
      headers: rc.request.headers,
    }),
  );
}

/**
 * Site pages, docs and procedural (asset-free) engines. Returns null for anything else.
 */
export async function handleSiteRoute(rc: RouteContext): Promise<Response | null> {
  const { request, url, env } = rc;
  const pathname = url.pathname;

  switch (pathname) {
    case "/":
    case "":
      return env.ASSETS ? env.ASSETS.fetch(request) : landing(rc);

    case "/favicon.ico":
      return new Response(bodyFor(request, FAVICON_SVG), {
        status: 200,
        headers: { "Content-Type": "image/svg+xml", "Cache-Control": "public, max-age=86400" },
      });

    case "/llms.txt":
      return docsText(rc, "text/plain; charset=utf-8", false);
    case "/docs.md":
      return docsText(rc, "text/markdown; charset=utf-8", false);

    case "/showcase":
    case "/showcase/":
      return env.ASSETS ? spaShell(rc, env.ASSETS) : landing(rc);

    case "/docs":
    case "/docs/": {
      const accept = request.headers.get("accept") ?? "";
      const wantsText = accept.includes("text/markdown") || accept.includes("text/plain");
      if (!wantsText && env.ASSETS) return spaShell(rc, env.ASSETS);
      return docsText(rc, "text/markdown; charset=utf-8", true);
    }

    case "/health":
      return jsonResponse({ ok: true, app: "covercn", runtime: "cloudflare-workers", version: VERSION });

    // Zero-asset Procedural Cover Engine
    case "/generate":
    case "/gen": {
      const opts = parseGenerateOptions(url.searchParams);
      return svgResponse(
        request,
        renderGenerateSvg(opts),
        { "X-Cache": "PROCEDURAL", "X-Source": "generate", "X-Slideshow-Effect": opts.pattern },
        PROCEDURAL_CACHE,
      );
    }

    // Kinetic Typography & Animated CLI Terminal Engine
    case "/kinetic": {
      const opts = parseKineticOptions(url.searchParams);
      return svgResponse(
        request,
        renderKineticSvg(opts),
        { "X-Cache": "PROCEDURAL", "X-Source": "kinetic", "X-Slideshow-Effect": opts.style },
        PROCEDURAL_CACHE,
      );
    }

    default:
      return null;
  }
}
