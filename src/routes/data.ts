import { parseDataArtOptions, renderDataArtSvg } from "../data-art";
import { getRepoStats, GitHubFetchError, validateRepoParams } from "../github";
import { getRepoTree } from "../github-tree";
import { isCacheBypassParam, jsonResponse, type RouteContext, svgResponse } from "../http";

/** Folder map for the Studio's folder browser: /tree/:owner/:repo?ref= */
async function handleTreeRoute(rc: RouteContext): Promise<Response> {
  const [, owner, repo] = rc.segments;
  const ref = (rc.url.searchParams.get("ref") ?? "").trim();
  const validation = validateRepoParams(owner, repo, "");
  if (!validation.ok) {
    return jsonResponse({ error: validation.error }, 400);
  }
  if (ref && (!/^[A-Za-z0-9._/-]{1,100}$/.test(ref) || ref.includes(".."))) {
    return jsonResponse({ error: "Invalid branch or tag" }, 400);
  }
  try {
    const tree = await getRepoTree({
      owner,
      repo,
      ref: ref || undefined,
      bypassCache: isCacheBypassParam(rc.url.searchParams),
      env: rc.env,
      ctx: rc.ctx,
      fetchImpl: rc.doFetch,
    });
    return jsonResponse(tree, 200, { "X-Cache": tree.cacheStatus, "X-Source": "github-tree" });
  } catch (err) {
    if (err instanceof GitHubFetchError) {
      return jsonResponse({ error: err.message }, err.status);
    }
    return jsonResponse({ error: "Failed to read the repository" }, 502);
  }
}

/** Live GitHub repo data-art: /data/:owner/:repo[/stats] */
export async function handleDataRoute(rc: RouteContext): Promise<Response | null> {
  const { segments } = rc;
  if (segments[0] === "tree" && segments.length === 3) return handleTreeRoute(rc);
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
