import { useSyncExternalStore } from "react"

import type { SourceKind } from "@/lib/studio-state"

/** Sources that loaded at least one image, newest first, kept in localStorage. */
export interface RecentSource {
  kind: SourceKind
  /** The input exactly as the user had it (repo path, gist link, links text…). */
  value: string
  ref: string
  label: string
  /** Avatar or first image, for the list. */
  thumb: string
  count: number
}

const KEY = "covercn-recent-sources"
const MAX = 8
const listeners = new Set<() => void>()
let cache: RecentSource[] | null = null

function read(): RecentSource[] {
  if (cache) return cache
  try {
    const parsed = JSON.parse(localStorage.getItem(KEY) ?? "[]") as unknown
    cache = Array.isArray(parsed) ? (parsed as RecentSource[]).filter((r) => r && r.kind && r.value) : []
  } catch {
    cache = []
  }
  return cache
}

export function rememberSource(entry: RecentSource): void {
  const current = read()
  const same = (r: RecentSource) => r.kind === entry.kind && r.value === entry.value && r.ref === entry.ref
  const top = current[0]
  if (top && same(top) && top.count === entry.count && top.thumb === entry.thumb) return
  cache = [entry, ...current.filter((r) => !same(r))].slice(0, MAX)
  try {
    localStorage.setItem(KEY, JSON.stringify(cache))
  } catch {
    // storage full or blocked; the list just won't persist
  }
  listeners.forEach((l) => l())
}

export function forgetSource(entry: RecentSource): void {
  cache = read().filter((r) => !(r.kind === entry.kind && r.value === entry.value && r.ref === entry.ref))
  try {
    localStorage.setItem(KEY, JSON.stringify(cache))
  } catch {
    // ignore
  }
  listeners.forEach((l) => l())
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

const EMPTY: RecentSource[] = []

export function useRecentSources(): RecentSource[] {
  return useSyncExternalStore(subscribe, read, () => EMPTY)
}
