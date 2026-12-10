import { parseDataArtOptions, renderDataArtSvg } from "../data-art";
import { getRepoStats, GitHubFetchError, validateRepoParams } from "../github";
import { isCacheBypassParam, jsonResponse, type RouteContext, svgResponse } from "../http";

/** Live GitHub repo data-art: /data/:owner/:repo[/stats] */
export async function handleDataRoute(rc: RouteContext): Promise<Response | null> {
  const { segments } = rc;
  if (segments[0] !== "data" || segments.length < 3) return null;

  const [, owner, repo] = segments;
  const validation = validateRepoParams(owner, repo, "");
  if (!validation.ok) {
    return jsonResponse({ error: validation.error }, 400);
  }

  try {
    const stats = await getRepoStats({
      owner,
      repo,
      bypassCache: isCacheBypassParam(rc.url.searchParams),
      env: rc.env,
      ctx: rc.ctx,
      fetchImpl: rc.doFetch,
    });
    if (segments[3] === "stats") {
      return jsonResponse(stats, 200, { "X-Cache": stats.cacheStatus, "X-Source": "github-data" });
    }
    const opts = parseDataArtOptions(rc.url.searchParams);
    return svgResponse(rc.request, renderDataArtSvg(stats, opts), {
      "X-Cache": stats.cacheStatus,
      "X-Source": "github-data",
      "X-Slideshow-Effect": opts.style,
    });
  } catch (err) {
    if (err instanceof GitHubFetchError) {
      return jsonResponse({ error: err.message }, err.status);
    }
    return jsonResponse({ error: "Failed to build repository data cover" }, 502);
  }
}
