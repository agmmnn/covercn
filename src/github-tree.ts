import { fetchGitHubWithPool, getCacheTtl, GitHubFetchError, handleGitHubErrorStatus } from "./github";
import { getMimeTypeFromFilename } from "./sources";
import type { Env } from "./types";

/**
 * Folder map of a repository for the Studio's folder browser: which folders hold images,
 * how many, a few previews, and which folders look like multi-scene parallax roots.
 * One recursive git-trees call answers the whole repo, plus repo meta and branch names.
 */

export interface RepoFolder {
  /** Folder path relative to the repo root ("" = root). */
  path: string;
  /** Images directly inside this folder. */
  images: number;
  bytes: number;
  /** Up to 3 raw URLs, in name order, for thumbnails. */
  previews: string[];
  /** Child folders that hold images, when there are at least two (a multi-scene parallax root). */
  scenes: number;
}

export interface RepoTree {
  owner: string;
  repo: string;
  ref: string;
  defaultBranch: string;
  branches: string[];
  avatarUrl: string;
  description: string;
  folders: RepoFolder[];
  /** GitHub cut the listing short (very large repos). */
  truncated: boolean;
  cacheStatus: "HIT-MEMORY" | "HIT-KV" | "MISS";
}

interface GitTreeEntry {
  path?: string;
  type?: string;
  size?: number;
}

const MAX_FOLDERS = 300;
const memory = new Map<string, { data: RepoTree; expiresAt: number }>();

export function clearRepoTreeCache(): void {
  memory.clear();
}

function rawUrl(owner: string, repo: string, ref: string, path: string): string {
  const encoded = path
    .split("/")
    .map((s) => encodeURIComponent(s))
    .join("/");
  return `https://raw.githubusercontent.com/${owner}/${repo}/${encodeURIComponent(ref)}/${encoded}`;
}

/** Pure: turns a flat git tree into the folders that matter for covers. */
export function summarizeTree(
  entries: readonly GitTreeEntry[],
  urlFor: (path: string) => string,
): RepoFolder[] {
  const byFolder = new Map<string, { names: string[]; bytes: number }>();
  for (const e of entries) {
    if (e.type !== "blob" || !e.path) continue;
    const slash = e.path.lastIndexOf("/");
    const name = e.path.slice(slash + 1);
    if (!getMimeTypeFromFilename(name)) continue;
    const folder = slash === -1 ? "" : e.path.slice(0, slash);
    const f = byFolder.get(folder) ?? { names: [], bytes: 0 };
    f.names.push(e.path);
    f.bytes += typeof e.size === "number" ? e.size : 0;
    byFolder.set(folder, f);
  }

  // Count image-holding children per parent, to spot scene roots.
  const childCount = new Map<string, number>();
  for (const folder of byFolder.keys()) {
    if (folder === "") continue;
    const slash = folder.lastIndexOf("/");
    const parent = slash === -1 ? "" : folder.slice(0, slash);
    childCount.set(parent, (childCount.get(parent) ?? 0) + 1);
  }

  const paths = new Set<string>([...byFolder.keys()]);
  for (const [parent, n] of childCount) if (n >= 2) paths.add(parent);

  const folders: RepoFolder[] = [...paths].map((path) => {
    const f = byFolder.get(path);
    const names = f ? [...f.names].sort((a, b) => a.localeCompare(b, undefined, { numeric: true })) : [];
    const kids = childCount.get(path) ?? 0;
    return {
      path,
      images: names.length,
      bytes: f?.bytes ?? 0,
      previews: names.slice(0, 3).map(urlFor),
      scenes: kids >= 2 ? kids : 0,
    };
  });

  folders.sort((a, b) => a.path.localeCompare(b.path, undefined, { numeric: true }));
  return folders.slice(0, MAX_FOLDERS);
}

export async function getRepoTree(opts: {
  owner: string;
  repo: string;
  ref?: string;
  bypassCache?: boolean;
  env: Env;
  ctx?: ExecutionContext;
  fetchImpl?: typeof fetch;
}): Promise<RepoTree> {
  const { owner, repo, env, ctx } = opts;
  const doFetch = opts.fetchImpl ?? fetch;
  const ttl = getCacheTtl(env);
  const key = `gh:tree:v1:${owner.toLowerCase()}/${repo.toLowerCase()}@${opts.ref || "default"}`;

  if (!opts.bypassCache) {
    const mem = memory.get(key);
    if (mem && mem.expiresAt > Date.now()) return { ...mem.data, cacheStatus: "HIT-MEMORY" };
    if (env.CACHE) {
      try {
        const kv = await env.CACHE.get<RepoTree>(key, "json");
        if (kv && Array.isArray(kv.folders)) {
          memory.set(key, { data: kv, expiresAt: Date.now() + ttl * 1000 });
          return { ...kv, cacheStatus: "HIT-KV" };
        }
      } catch {
        // fall through on transient KV error
      }
    }
  }

  const base = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`;
  const [metaRes, branchesRes] = await Promise.all([
    fetchGitHubWithPool(base, env, doFetch),
    fetchGitHubWithPool(`${base}/branches?per_page=50`, env, doFetch).catch(() => null),
  ]);
  if (!metaRes.ok) handleGitHubErrorStatus(metaRes, "Repository not found on GitHub");
  const meta = (await metaRes.json()) as {
    default_branch?: string;
    description?: string | null;
    owner?: { avatar_url?: string };
  };
  const defaultBranch = meta.default_branch || "main";
  const ref = opts.ref || defaultBranch;

  const treeRes = await fetchGitHubWithPool(
    `${base}/git/trees/${encodeURIComponent(ref)}?recursive=1`,
    env,
    doFetch,
  );
  if (!treeRes.ok) handleGitHubErrorStatus(treeRes, `Branch or tag "${ref}" not found`);
  const tree = (await treeRes.json()) as { tree?: GitTreeEntry[]; truncated?: boolean };
  if (!Array.isArray(tree.tree)) throw new GitHubFetchError("Unexpected tree response from GitHub", 502);

  let branches: string[] = [];
  if (branchesRes?.ok) {
    try {
      const list = (await branchesRes.json()) as { name?: string }[];
      branches = list.map((b) => b.name ?? "").filter(Boolean);
    } catch {
      // branch list is optional
    }
  }
  if (!branches.includes(defaultBranch)) branches.unshift(defaultBranch);

  const data: RepoTree = {
    owner,
    repo,
    ref,
    defaultBranch,
    branches,
    avatarUrl: meta.owner?.avatar_url ?? `https://github.com/${owner}.png`,
    description: (meta.description ?? "").slice(0, 200),
    folders: summarizeTree(tree.tree, (p) => rawUrl(owner, repo, ref, p)),
    truncated: Boolean(tree.truncated),
    cacheStatus: "MISS",
  };

  memory.set(key, { data, expiresAt: Date.now() + ttl * 1000 });
  if (memory.size > 200) memory.delete(memory.keys().next().value as string);
  if (env.CACHE) {
    const write = env.CACHE.put(key, JSON.stringify(data), { expirationTtl: ttl }).catch(() => {});
    if (ctx) ctx.waitUntil(write);
    else await write;
  }
  return data;
}
