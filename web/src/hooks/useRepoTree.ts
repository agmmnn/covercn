import { useEffect, useState } from "react"

export interface RepoFolder {
  path: string
  images: number
  bytes: number
  previews: string[]
  scenes: number
}

export interface RepoTree {
  owner: string
  repo: string
  ref: string
  defaultBranch: string
  branches: string[]
  avatarUrl: string
  description: string
  folders: RepoFolder[]
  truncated: boolean
}

type Result = { tree: RepoTree; error: null } | { tree: null; error: string }

/** Loads the repo folder map from /tree/:owner/:repo, only while `enabled`. Results are kept per repo@ref. */
export function useRepoTree(
  origin: string,
  owner: string,
  repo: string,
  ref: string,
  enabled: boolean,
): { tree: RepoTree | null; loading: boolean; error: string | null } {
  const key = owner && repo ? `${owner}/${repo}@${ref}` : ""
  const [results, setResults] = useState<Record<string, Result>>({})
  const result = key ? results[key] : undefined

  useEffect(() => {
    if (!enabled || !key || result) return
    const controller = new AbortController()
    const url = new URL(`${origin.replace(/\/+$/, "")}/tree/${owner}/${repo}`)
    if (ref) url.searchParams.set("ref", ref)
    fetch(url, { signal: controller.signal })
      .then(async (res) => {
        const body = (await res.json()) as RepoTree & { error?: string }
        const next: Result = res.ok ? { tree: body, error: null } : { tree: null, error: body.error ?? "Couldn't read the repository" }
        setResults((prev) => ({ ...prev, [key]: next }))
      })
      .catch((err: unknown) => {
        if ((err as Error).name === "AbortError") return
        setResults((prev) => ({ ...prev, [key]: { tree: null, error: "Couldn't reach the server" } }))
      })
    return () => controller.abort()
  }, [enabled, key, result, origin, owner, repo, ref])

  return {
    tree: result?.tree ?? null,
    loading: enabled && Boolean(key) && !result,
    error: result?.error ?? null,
  }
}
