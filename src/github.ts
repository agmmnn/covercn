import { colorForLanguage } from "./data-art";
import { createPrng, hashString } from "./fx";
import {
  extractImageUrlsFromManifest,
  getMimeTypeFromFilename,
  isManifestFilename,
} from "./sources";
import type { Env, RepoImage, RepoImagesResult, RepoStatsData, RepoSubdir } from "./types";
import { USER_AGENT } from "./version";

const VALID_GH_SEGMENT = /^[A-Za-z0-9_.-]+$/;
const VALID_GIST_ID = /^[a-fA-F0-9]{6,64}$/;
const DEFAULT_CACHE_TTL_SECONDS = 600;
const MAX_MEMORY_ENTRIES = 500;
const DEFAULT_COOLDOWN_MS = 5 * 60 * 1000;

interface MemoryCacheEntry {
  images: RepoImage[];
  subdirs?: RepoSubdir[];
  source: RepoImagesResult["source"];
  expiresAt: number;
}

const memoryCache = new Map<string, MemoryCacheEntry>();
const statsMemoryCache = new Map<string, { data: RepoStatsData; expiresAt: number }>();
const tokenCooldowns = new Map<string, number>();
let roundRobinCursor = Math.floor(Math.random() * 1024);

export function clearMemoryCache(): void {
  memoryCache.clear();
  statsMemoryCache.clear();
  tokenCooldowns.clear();
}

export function parseGitHubTokens(env: Env): string[] {
  const combined = [env.GH_API_KEYS ?? "", env.GH_API_KEY ?? ""].join(",");
  const seen = new Set<string>();
  const tokens: string[] = [];
  for (const part of combined.split(/[\s,;]+/)) {
    const trimmed = part.trim();
    if (trimmed.length > 0 && !seen.has(trimmed)) {
      seen.add(trimmed);
      tokens.push(trimmed);
    }
  }
  return tokens;
}

function orderTokensForRequest(tokens: readonly string[], now: number): string[] {
  if (tokens.length <= 1) return [...tokens];

  const start = roundRobinCursor % tokens.length;
  roundRobinCursor = (roundRobinCursor + 1) % 1_000_000;

  const rotated: string[] = [];
  for (let i = 0; i < tokens.length; i++) {
    rotated.push(tokens[(start + i) % tokens.length]);
  }

  const healthy: string[] = [];
  const cooledDown: string[] = [];
  for (const t of rotated) {
    const until = tokenCooldowns.get(t) ?? 0;
    if (until > now) {
      cooledDown.push(t);
    } else {
      if (until > 0) tokenCooldowns.delete(t);
      healthy.push(t);
    }
  }
  return [...healthy, ...cooledDown];
}

function markTokenCooldown(token: string, res: Response, now: number): void {
  const resetHeader = res.headers.get("x-ratelimit-reset");
  if (resetHeader) {
    const resetSec = Number.parseInt(resetHeader, 10);
    if (Number.isFinite(resetSec) && resetSec * 1000 > now) {
      const until = Math.min(resetSec * 1000, now + 60 * 60 * 1000);
      tokenCooldowns.set(token, until);
      return;
    }
  }
  tokenCooldowns.set(token, now + DEFAULT_COOLDOWN_MS);
}

export function validateRepoParams(
  owner: string,
  repo: string,
  path: string,
): { ok: true; cleanPath: string } | { ok: false; error: string } {
  if (!owner || !VALID_GH_SEGMENT.test(owner) || owner === "." || owner === "..") {
    return { ok: false, error: "Invalid GitHub owner" };
  }
  if (!repo || !VALID_GH_SEGMENT.test(repo) || repo === "." || repo === "..") {
    return { ok: false, error: "Invalid GitHub repository" };
  }

  const trimmed = path.replace(/^\/+|\/+$/g, "");
  if (trimmed) {
    const segments = trimmed.split("/");
    for (const seg of segments) {
      if (!seg || seg === "." || seg === "..") {
        return { ok: false, error: "Invalid folder path" };
      }
    }
  }

  return { ok: true, cleanPath: trimmed };
}

export function validateGistId(gistId: string): boolean {
  return VALID_GIST_ID.test(gistId);
}

export class GitHubFetchError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = "GitHubFetchError";
  }
}

interface GitHubContentItem {
  type?: string;
  name?: string;
  path?: string;
  size?: number;
  sha?: string;
  download_url?: string | null;
  content?: string;
  encoding?: string;
}

interface GitHubGistFile {
  filename?: string;
  size?: number;
  raw_url?: string;
  content?: string;
  truncated?: boolean;
}

interface GitHubGistResponse {
  files?: Record<string, GitHubGistFile>;
}

interface GitHubReleaseAsset {
  name?: string;
  size?: number;
  browser_download_url?: string;
  node_id?: string;
}

interface GitHubRelease {
  tag_name?: string;
  assets?: GitHubReleaseAsset[];
}

export function getCacheTtl(env: Env): number {
  const parsed = Number.parseInt(env.CACHE_TTL_SECONDS ?? "", 10);
  if (Number.isFinite(parsed) && parsed >= 30 && parsed <= 86400) {
    return parsed;
  }
  return DEFAULT_CACHE_TTL_SECONDS;
}

function setMemoryEntry(
  key: string,
  images: RepoImage[],
  source: RepoImagesResult["source"],
  ttlSeconds: number,
  subdirs?: RepoSubdir[],
): void {
  if (memoryCache.size >= MAX_MEMORY_ENTRIES) {
    const oldestKey = memoryCache.keys().next().value;
    if (oldestKey !== undefined) {
      memoryCache.delete(oldestKey);
    }
  }
  memoryCache.set(key, {
    images,
    subdirs,
    source,
    expiresAt: Date.now() + ttlSeconds * 1000,
  });
}

function getEdgeCache(): Cache | null {
  try {
    const g = globalThis as unknown as { caches?: { default?: Cache } };
    return g.caches?.default ?? null;
  } catch {
    return null;
  }
}

interface CachedPayload {
  images: RepoImage[];
  subdirs?: RepoSubdir[];
  source: RepoImagesResult["source"];
}

async function readFromCaches(
  cacheKey: string,
  env: Env,
  ttlSeconds: number,
  fallbackSource: RepoImagesResult["source"],
): Promise<RepoImagesResult | null> {
  const edgeCacheUrl = `https://cache.random-repo-img.internal/${encodeURIComponent(cacheKey)}`;

  // 1. In-memory isolate cache
  const mem = memoryCache.get(cacheKey);
  if (mem && mem.expiresAt > Date.now()) {
    return {
      images: mem.images,
      subdirs: mem.subdirs,
      cacheStatus: "HIT-MEMORY",
      source: mem.source,
    };
  }
  if (mem) {
    memoryCache.delete(cacheKey);
  }

  // 2. Global Cloudflare KV
  if (env.CACHE) {
    try {
      const kvVal = await env.CACHE.get<CachedPayload | RepoImage[]>(cacheKey, "json");
      if (kvVal) {
        const payload: CachedPayload = Array.isArray(kvVal)
          ? { images: kvVal, source: fallbackSource }
          : kvVal;
        if (Array.isArray(payload.images)) {
          setMemoryEntry(cacheKey, payload.images, payload.source, ttlSeconds, payload.subdirs);
          return {
            images: payload.images,
            subdirs: payload.subdirs,
            cacheStatus: "HIT-KV",
            source: payload.source,
          };
        }
      }
    } catch {
      // Fall through on transient KV error
    }
  }

  // 3. Edge Cache API
  const edgeCache = getEdgeCache();
  if (edgeCache) {
    try {
      const cached = await edgeCache.match(edgeCacheUrl);
      if (cached) {
        const parsed = (await cached.json()) as CachedPayload | RepoImage[];
        const payload: CachedPayload = Array.isArray(parsed)
          ? { images: parsed, source: fallbackSource }
          : parsed;
        if (Array.isArray(payload.images)) {
          setMemoryEntry(cacheKey, payload.images, payload.source, ttlSeconds, payload.subdirs);
          return {
            images: payload.images,
            subdirs: payload.subdirs,
            cacheStatus: "HIT-EDGE",
            source: payload.source,
          };
        }
      }
    } catch {
      // Ignore Edge Cache errors
    }
  }

  return null;
}

async function writeToCaches(
  cacheKey: string,
  images: RepoImage[],
  source: RepoImagesResult["source"],
  env: Env,
  ttlSeconds: number,
  ctx?: ExecutionContext,
  subdirs?: RepoSubdir[],
): Promise<void> {
  const edgeCacheUrl = `https://cache.random-repo-img.internal/${encodeURIComponent(cacheKey)}`;
  const payload: CachedPayload = { images, subdirs, source };
  setMemoryEntry(cacheKey, images, source, ttlSeconds, subdirs);

  const serialized = JSON.stringify(payload);
  const bgWrites: Promise<unknown>[] = [];
  if (env.CACHE) {
    bgWrites.push(
      env.CACHE.put(cacheKey, serialized, {
        expirationTtl: ttlSeconds,
      }).catch(() => {}),
    );
  }

  const edgeCache = getEdgeCache();
  if (edgeCache) {
    const cacheResp = new Response(serialized, {
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": `public, max-age=${ttlSeconds}`,
      },
    });
    bgWrites.push(edgeCache.put(edgeCacheUrl, cacheResp).catch(() => {}));
  }

  if (bgWrites.length > 0) {
    const allWrites = Promise.all(bgWrites);
    if (ctx) {
      ctx.waitUntil(allWrites);
    } else {
      await allWrites;
    }
  }
}

export async function fetchGitHubWithPool(
  apiUrl: string,
  env: Env,
  doFetch: typeof fetch,
): Promise<Response> {
  const tokens = parseGitHubTokens(env);
  const baseHeaders: Record<string, string> = {
    Accept: "application/vnd.github.v3+json",
    "User-Agent": USER_AGENT,
  };

  if (tokens.length === 0) {
    return doFetch(apiUrl, { headers: baseHeaders });
  }

  const ordered = orderTokensForRequest(tokens, Date.now());
  let lastRes: Response | null = null;

  for (const token of ordered) {
    const res = await doFetch(apiUrl, {
      headers: {
        ...baseHeaders,
        Authorization: `Bearer ${token}`,
      },
    });

    if (res.ok || res.status === 404) {
      return res;
    }

    if (res.status === 401 || res.status === 403 || res.status === 429) {
      markTokenCooldown(token, res, Date.now());
      lastRes = res;
      continue;
    }

    return res;
  }

  return lastRes as Response;
}

export function handleGitHubErrorStatus(res: Response, notFoundMsg: string): never {
  if (res.status === 404) {
    throw new GitHubFetchError(notFoundMsg, 404);
  }
  if (res.status === 403 || res.status === 429) {
    const remaining = res.headers.get("x-ratelimit-remaining");
    const msg =
      remaining === "0"
        ? "GitHub API rate limit exceeded across all configured tokens."
        : "GitHub API access forbidden or rate limited";
    throw new GitHubFetchError(msg, 429);
  }
  throw new GitHubFetchError(`GitHub API error (${res.status})`, 502);
}

function decodeBase64Utf8(b64: string): string {
  const clean = b64.replace(/\s+/g, "");
  const bin = atob(clean);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

export interface FetchRepoImagesOptions {
  owner: string;
  repo: string;
  path: string;
  ref?: string;
  bypassCache?: boolean;
  env: Env;
  ctx?: ExecutionContext;
  fetchImpl?: typeof fetch;
}

/**
 * Fetches images from a GitHub repository folder OR a manifest file (.txt/.json/.md/.list).
 */
export async function getRepoImages(
  opts: FetchRepoImagesOptions,
): Promise<RepoImagesResult> {
  const { owner, repo, path, ref, bypassCache = false, env, ctx } = opts;
  const doFetch = opts.fetchImpl ?? fetch;
  const ttlSeconds = getCacheTtl(env);
  const cacheKey = `gh:v3:${owner}/${repo}/${path}@${ref ?? "default"}`;

  if (!bypassCache) {
    const hit = await readFromCaches(cacheKey, env, ttlSeconds, "github-folder");
    if (hit) return hit;
  }

  const encodedPath = path
    ? path
        .split("/")
        .map((s) => encodeURIComponent(s))
        .join("/")
    : "";
  const apiUrl = new URL(
    `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/${encodedPath}`,
  );
  if (ref) {
    apiUrl.searchParams.set("ref", ref);
  }

  const res = await fetchGitHubWithPool(apiUrl.toString(), env, doFetch);
  if (!res.ok) {
    handleGitHubErrorStatus(res, "Repository, folder, or manifest not found on GitHub");
  }

  const data = (await res.json()) as unknown;

  // Case A: Directory listing (also capture subdirectories for multi-scene parallax folders!)
  if (Array.isArray(data)) {
    const images: RepoImage[] = [];
    const subdirs: RepoSubdir[] = [];
    for (const raw of data as GitHubContentItem[]) {
      if (raw.type === "dir" && raw.name && raw.path) {
        subdirs.push({ name: raw.name, path: raw.path });
        continue;
      }
      if (raw.type !== "file" || !raw.name || !raw.download_url) continue;
      const mimeType = getMimeTypeFromFilename(raw.name);
      if (!mimeType) continue;
      images.push({
        name: raw.name,
        path: raw.path ?? raw.name,
        downloadUrl: raw.download_url,
        size: typeof raw.size === "number" ? raw.size : 0,
        sha: raw.sha ?? "",
        mimeType,
      });
    }
    const cleanSubdirs = subdirs.length > 0 ? subdirs : undefined;
    await writeToCaches(cacheKey, images, "github-folder", env, ttlSeconds, ctx, cleanSubdirs);
    return { images, subdirs: cleanSubdirs, cacheStatus: "MISS", source: "github-folder" };
  }

  // Case B: Single manifest file (.txt, .json, .md, .list)
  if (data && typeof data === "object") {
    const item = data as GitHubContentItem;
    if (item.type === "file" && item.name && isManifestFilename(item.name)) {
      let text = "";
      if (item.content && item.encoding === "base64") {
        text = decodeBase64Utf8(item.content);
      } else if (item.download_url) {
        const rawRes = await doFetch(item.download_url, {
          headers: { "User-Agent": USER_AGENT },
        });
        if (!rawRes.ok) {
          throw new GitHubFetchError(`Failed to fetch manifest file (${rawRes.status})`, 502);
        }
        text = await rawRes.text();
      }
      const images = extractImageUrlsFromManifest(text);
      await writeToCaches(cacheKey, images, "github-manifest", env, ttlSeconds, ctx);
      return { images, cacheStatus: "MISS", source: "github-manifest" };
    }
  }

  throw new GitHubFetchError(
    "Target path is neither a directory nor a supported manifest (.txt, .json, .md, .list)",
    400,
  );
}

export interface FetchGistImagesOptions {
  gistId: string;
  bypassCache?: boolean;
  env: Env;
  ctx?: ExecutionContext;
  fetchImpl?: typeof fetch;
}

/**
 * Fetches images from a GitHub Gist (either attached image files or URLs inside .txt/.json/.md files).
 */
export async function getGistImages(
  opts: FetchGistImagesOptions,
): Promise<RepoImagesResult> {
  const { gistId, bypassCache = false, env, ctx } = opts;
  const doFetch = opts.fetchImpl ?? fetch;
  const ttlSeconds = getCacheTtl(env);
  const cacheKey = `gh:gist:v1:${gistId}`;

  if (!bypassCache) {
    const hit = await readFromCaches(cacheKey, env, ttlSeconds, "github-gist");
    if (hit) return hit;
  }

  const apiUrl = `https://api.github.com/gists/${encodeURIComponent(gistId)}`;
  const res = await fetchGitHubWithPool(apiUrl, env, doFetch);
  if (!res.ok) {
    handleGitHubErrorStatus(res, "GitHub Gist not found");
  }

  const gist = (await res.json()) as GitHubGistResponse;
  const files = gist.files ? Object.values(gist.files) : [];
  const images: RepoImage[] = [];
  const seen = new Set<string>();

  for (const file of files) {
    const name = file.filename ?? "";
    if (!name) continue;

    const mime = getMimeTypeFromFilename(name);
    if (mime && file.raw_url && !seen.has(file.raw_url)) {
      seen.add(file.raw_url);
      images.push({
        name,
        path: name,
        downloadUrl: file.raw_url,
        size: typeof file.size === "number" ? file.size : 0,
        sha: "",
        mimeType: mime,
      });
      continue;
    }

    if (isManifestFilename(name)) {
      let text = file.content ?? "";
      if ((file.truncated || !text) && file.raw_url) {
        const rawRes = await doFetch(file.raw_url, {
          headers: { "User-Agent": USER_AGENT },
        });
        if (rawRes.ok) text = await rawRes.text();
      }
      for (const extracted of extractImageUrlsFromManifest(text)) {
        if (!seen.has(extracted.downloadUrl)) {
          seen.add(extracted.downloadUrl);
          images.push(extracted);
        }
      }
    }
  }

  await writeToCaches(cacheKey, images, "github-gist", env, ttlSeconds, ctx);
  return { images, cacheStatus: "MISS", source: "github-gist" };
}

export interface FetchReleaseImagesOptions {
  owner: string;
  repo: string;
  tag?: string;
  bypassCache?: boolean;
  env: Env;
  ctx?: ExecutionContext;
  fetchImpl?: typeof fetch;
}

/**
 * Fetches image assets from GitHub Releases (all recent releases, `latest`, or a specific tag).
 */
export async function getReleaseImages(
  opts: FetchReleaseImagesOptions,
): Promise<RepoImagesResult> {
  const { owner, repo, tag, bypassCache = false, env, ctx } = opts;
  const doFetch = opts.fetchImpl ?? fetch;
  const ttlSeconds = getCacheTtl(env);
  const tagKey = tag ? tag.trim() : "all";
  const cacheKey = `gh:rel:v1:${owner}/${repo}@${tagKey}`;

  if (!bypassCache) {
    const hit = await readFromCaches(cacheKey, env, ttlSeconds, "github-releases");
    if (hit) return hit;
  }

  const base = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/releases`;
  const apiUrl =
    tagKey === "all"
      ? `${base}?per_page=15`
      : tagKey === "latest"
        ? `${base}/latest`
        : `${base}/tags/${encodeURIComponent(tagKey)}`;

  const res = await fetchGitHubWithPool(apiUrl, env, doFetch);
  if (!res.ok) {
    handleGitHubErrorStatus(res, "Repository or release not found on GitHub");
  }

  const raw = (await res.json()) as GitHubRelease | GitHubRelease[];
  const releases = Array.isArray(raw) ? raw : [raw];
  const images: RepoImage[] = [];
  const seen = new Set<string>();

  for (const rel of releases) {
    const relTag = rel.tag_name ?? "";
    for (const asset of rel.assets ?? []) {
      if (!asset.name || !asset.browser_download_url) continue;
      const mimeType = getMimeTypeFromFilename(asset.name);
      if (!mimeType) continue;
      if (seen.has(asset.browser_download_url)) continue;
      seen.add(asset.browser_download_url);
      images.push({
        name: asset.name,
        path: relTag ? `${relTag}/${asset.name}` : asset.name,
        downloadUrl: asset.browser_download_url,
        size: typeof asset.size === "number" ? asset.size : 0,
        sha: asset.node_id ?? "",
        mimeType,
      });
    }
  }

  await writeToCaches(cacheKey, images, "github-releases", env, ttlSeconds, ctx);
  return { images, cacheStatus: "MISS", source: "github-releases" };
}

export interface FetchRepoStatsOptions {
  owner: string;
  repo: string;
  bypassCache?: boolean;
  env: Env;
  ctx?: ExecutionContext;
  fetchImpl?: typeof fetch;
}

interface GitHubRepoMeta {
  description?: string | null;
  stargazers_count?: number;
  forks_count?: number;
  open_issues_count?: number;
  language?: string | null;
}

interface GitHubCommitActivityWeek {
  total?: number;
}

export async function getRepoStats(opts: FetchRepoStatsOptions): Promise<RepoStatsData> {
  const { owner, repo, bypassCache = false, env, ctx } = opts;
  const doFetch = opts.fetchImpl ?? fetch;
  const ttlSeconds = getCacheTtl(env);
  const cacheKey = `gh:stats:v1:${owner.toLowerCase()}/${repo.toLowerCase()}`;

  if (!bypassCache) {
    const mem = statsMemoryCache.get(cacheKey);
    if (mem && mem.expiresAt > Date.now()) {
      return { ...mem.data, cacheStatus: "HIT-MEMORY" };
    }
    if (mem) statsMemoryCache.delete(cacheKey);

    if (env.CACHE) {
      try {
        const kvVal = await env.CACHE.get<RepoStatsData>(cacheKey, "json");
        if (kvVal && kvVal.owner && kvVal.repo) {
          statsMemoryCache.set(cacheKey, { data: kvVal, expiresAt: Date.now() + ttlSeconds * 1000 });
          return { ...kvVal, cacheStatus: "HIT-KV" };
        }
      } catch {
        // ignore transient KV error
      }
    }
  }

  const base = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`;
  const [metaRes, langRes, activityRes, releaseRes] = await Promise.all([
    fetchGitHubWithPool(base, env, doFetch),
    fetchGitHubWithPool(`${base}/languages`, env, doFetch).catch(() => null),
    fetchGitHubWithPool(`${base}/stats/commit_activity`, env, doFetch).catch(() => null),
    fetchGitHubWithPool(`${base}/releases/latest`, env, doFetch).catch(() => null),
  ]);

  if (!metaRes.ok) {
    handleGitHubErrorStatus(metaRes, "Repository not found on GitHub");
  }

  const meta = (await metaRes.json()) as GitHubRepoMeta;

  let languages: RepoStatsData["languages"] = [];
  if (langRes && langRes.ok) {
    try {
      const rawLangs = (await langRes.json()) as Record<string, number>;
      const entries = Object.entries(rawLangs).filter(([, b]) => typeof b === "number" && b > 0);
      const totalBytes = entries.reduce((sum, [, b]) => sum + b, 0);
      if (totalBytes > 0) {
        languages = entries
          .sort((a, b) => b[1] - a[1])
          .slice(0, 8)
          .map(([name, bytes], i) => ({
            name,
            bytes,
            share: bytes / totalBytes,
            color: colorForLanguage(name, i),
          }));
      }
    } catch {
      // ignore language parse failure
    }
  }

  let weeklyCommits: number[] = [];
  if (activityRes && activityRes.status === 200) {
    try {
      const rawWeeks = (await activityRes.json()) as GitHubCommitActivityWeek[];
      if (Array.isArray(rawWeeks) && rawWeeks.length > 0) {
        weeklyCommits = rawWeeks.map((w) => (typeof w.total === "number" ? w.total : 0));
      }
    } catch {
      // ignore activity parse failure
    }
  }

  // Fallback waveform when GitHub returns 202 Accepted (still computing stats) or repo is quiet
  if (weeklyCommits.length < 12) {
    const rng = createPrng(hashString(`${owner}/${repo}|commits`));
    const scale = Math.max(6, Math.min(40, Math.round(Math.log2((meta.stargazers_count ?? 10) + 4) * 5)));
    weeklyCommits = Array.from({ length: 52 }, (_, i) =>
      Math.max(1, Math.round(rng() * scale + Math.sin(i * 0.28) * (scale * 0.35) + (i > 40 ? scale * 0.25 : 0))),
    );
  }

  let latestRelease: string | null = null;
  if (releaseRes && releaseRes.ok) {
    try {
      const rel = (await releaseRes.json()) as { tag_name?: string };
      if (rel.tag_name) latestRelease = rel.tag_name;
    } catch {
      // ignore
    }
  }

  const data: RepoStatsData = {
    owner,
    repo,
    description: meta.description ?? "",
    stars: typeof meta.stargazers_count === "number" ? meta.stargazers_count : 0,
    forks: typeof meta.forks_count === "number" ? meta.forks_count : 0,
    openIssues: typeof meta.open_issues_count === "number" ? meta.open_issues_count : 0,
    primaryLanguage: meta.language ?? languages[0]?.name ?? "",
    languages,
    weeklyCommits,
    latestRelease,
    cacheStatus: "MISS",
  };

  statsMemoryCache.set(cacheKey, { data, expiresAt: Date.now() + ttlSeconds * 1000 });
  if (env.CACHE) {
    const writePromise = env.CACHE.put(cacheKey, JSON.stringify(data), {
      expirationTtl: ttlSeconds,
    }).catch(() => {});
    if (ctx) ctx.waitUntil(writePromise);
    else await writePromise;
  }

  return data;
}
