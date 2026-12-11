import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react"
import {
  ChevronDown,
  ChevronRight,
  Clock,
  FileCode2,
  FolderOpen,
  GitBranch,
  GripVertical,
  Layers,
  Link2,
  Loader2,
  Pencil,
  Search,
  Tag,
  X,
} from "lucide-react"

import { inputClass, Segmented } from "@/components/studio/primitives"
import { useRepoTree, type RepoFolder } from "@/hooks/useRepoTree"
import { forgetSource, rememberSource, useRecentSources, type RecentSource } from "@/lib/recent-sources"
import {
  formatBytes,
  parseDirectUrlsInput,
  parseGistInput,
  parseGitHubInput,
  parseReleasesInput,
  SAMPLE_DIRECT_URLS,
  SAMPLE_LAYER_DIRECT_URLS,
  type SourceAsset,
  type SourceConfig,
  type SourceKind,
  type StudioMode,
} from "@/lib/studio-state"
import { cn } from "@/lib/utils"

const DEMO_INPUT = "demo/scenes"

function GithubMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M12 .3a12 12 0 0 0-3.8 23.38c.6.12.83-.26.83-.57L9 21.07c-3.34.72-4.04-1.61-4.04-1.61-.55-1.39-1.34-1.76-1.34-1.76-1.08-.74.09-.73.09-.73 1.2.09 1.84 1.24 1.84 1.24 1.07 1.83 2.8 1.3 3.49 1 .1-.78.42-1.31.76-1.61-2.67-.3-5.47-1.33-5.47-5.93 0-1.31.47-2.38 1.24-3.22-.14-.3-.54-1.52.1-3.18 0 0 1-.32 3.3 1.23a11.5 11.5 0 0 1 6 0c2.28-1.55 3.29-1.23 3.29-1.23.64 1.66.24 2.88.12 3.18a4.65 4.65 0 0 1 1.23 3.22c0 4.61-2.8 5.63-5.48 5.92.42.36.81 1.1.81 2.22l-.01 3.29c0 .31.2.69.82.57A12 12 0 0 0 12 .3" />
    </svg>
  )
}

interface SourcePanelProps {
  mode: StudioMode
  source: SourceConfig
  origin: string
  assets: SourceAsset[]
  poolLoading: boolean
  poolError: string | null
  onChange: (patch: Partial<SourceConfig>) => void
}

/* ───────────────────────────── Panel ───────────────────────────── */

export function SourcePanel(props: SourcePanelProps) {
  const { mode, source, assets, poolLoading, poolError, onChange } = props
  const [samplesOpen, setSamplesOpen] = useState(false)
  const empty = currentValue(source).trim() === ""
  const showSamples = empty || samplesOpen

  useRememberSource(source, assets, poolLoading, poolError)

  return (
    <section className="space-y-2.5">
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="text-[13px] font-medium">Images from</h3>
        {!empty && (
          <button
            type="button"
            onClick={() => setSamplesOpen((o) => !o)}
            aria-expanded={samplesOpen}
            className="text-xs text-muted-foreground transition-colors hover:text-foreground"
          >
            {samplesOpen ? "Hide samples" : "Samples"}
          </button>
        )}
      </div>

      <Segmented<SourceKind>
        className="w-full"
        size="sm"
        value={source.kind}
        onChange={(kind) => onChange({ kind })}
        options={[
          { value: "github", label: <><GithubMark className="size-3" />Repo</>, title: "A folder in a GitHub repository" },
          { value: "gist", label: <><FileCode2 className="size-3" />Gist</>, title: "A GitHub gist" },
          { value: "releases", label: <><Tag className="size-3" />Releases</>, title: "Files attached to GitHub releases" },
          { value: "urls", label: <><Link2 className="size-3" />Links</>, title: "Direct image links" },
        ]}
      />

      {source.kind === "github" && <RepoSource {...props} />}
      {source.kind === "gist" && <GistSource {...props} />}
      {source.kind === "releases" && <ReleasesSource {...props} />}
      {source.kind === "urls" && <LinkList {...props} />}

      {poolError && !empty && (
        <p className="text-xs leading-relaxed text-destructive">{poolError}. Check the address and that it's public.</p>
      )}

      {showSamples && (
        <SampleCards
          mode={mode}
          onPick={(patch) => {
            onChange(patch)
            setSamplesOpen(false)
          }}
        />
      )}
    </section>
  )
}

function currentValue(source: SourceConfig): string {
  switch (source.kind) {
    case "github":
      return source.repoInput
    case "gist":
      return source.gistInput
    case "releases":
      return source.releasesInput
    case "urls":
      return source.directUrlsInput
  }
}

/** Saves a source to "recent" once it has produced images. */
function useRememberSource(source: SourceConfig, assets: SourceAsset[], loading: boolean, error: string | null) {
  const value = currentValue(source).trim()
  const first = assets[0]?.downloadUrl ?? ""
  useEffect(() => {
    if (loading || error || !value || assets.length === 0 || value === DEMO_INPUT) return
    if (source.kind === "urls" && value === SAMPLE_DIRECT_URLS) return
    let label: string
    let thumb = first
    let ref = ""
    if (source.kind === "github") {
      const t = parseGitHubInput(value)
      if (!t) return
      label = `${t.owner}/${t.repo}${t.path ? `/${t.path}` : ""}`
      thumb = `https://github.com/${t.owner}.png?size=48`
      ref = source.ref.trim()
    } else if (source.kind === "releases") {
      const t = parseReleasesInput(value)
      if (!t) return
      label = `${t.owner}/${t.repo}`
      thumb = `https://github.com/${t.owner}.png?size=48`
      ref = source.releaseTag.trim()
    } else if (source.kind === "gist") {
      const id = parseGistInput(value)
      if (!id) return
      label = `Gist ${id.slice(0, 7)}`
    } else {
      label = `${assets.length} links`
    }
    rememberSource({ kind: source.kind, value, ref, label, thumb, count: assets.length })
  }, [source.kind, value, source.ref, source.releaseTag, assets.length, first, loading, error])
}

/* ─────────────────────────── Shared pieces ─────────────────────────── */

function Hint({ children }: { children: ReactNode }) {
  return <p className="text-[11px] leading-relaxed text-muted-foreground">{children}</p>
}

function Example({ children }: { children: ReactNode }) {
  return <code className="rounded bg-muted px-1 py-px font-mono text-[10.5px] text-foreground">{children}</code>
}

/** Overlapping thumbnails plus a count, so a resolved source shows what it found. */
function PoolSummary({ assets, loading, noun = "image" }: { assets: SourceAsset[]; loading: boolean; noun?: string }) {
  if (loading && assets.length === 0) {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
        <Loader2 className="size-3 animate-spin" />
        Looking for images
      </span>
    )
  }
  if (assets.length === 0) return <span className="text-xs text-muted-foreground">No images found yet</span>
  const bytes = assets.reduce((s, a) => s + (a.size || 0), 0)
  return (
    <span className="flex min-w-0 items-center gap-2">
      <span className="flex shrink-0 -space-x-2">
        {assets.slice(0, 3).map((a) => (
          <img
            key={a.name}
            src={a.downloadUrl}
            alt=""
            loading="lazy"
            className="checkerboard-bg size-6 rounded-md object-cover ring-2 ring-card"
          />
        ))}
      </span>
      <span className="truncate text-xs text-muted-foreground tabular-nums">
        <span className="font-medium text-foreground">
          {assets.length} {noun}
          {assets.length === 1 ? "" : "s"}
        </span>
        {bytes > 0 && `, ${formatBytes(bytes)}`}
      </span>
    </span>
  )
}

function SourceCard({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("rounded-xl border bg-card p-2.5 shadow-[0_1px_2px_rgb(0_0_0/0.04)]", className)}>{children}</div>
}

function Avatar({ owner, className }: { owner: string; className?: string }) {
  return (
    <img
      src={`https://github.com/${owner}.png?size=64`}
      alt=""
      className={cn("size-8 shrink-0 rounded-lg bg-muted object-cover", className)}
    />
  )
}

function IconButton({
  title,
  onClick,
  children,
  active,
}: {
  title: string
  onClick: () => void
  children: ReactNode
  active?: boolean
}) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "inline-flex size-7 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground",
        active && "bg-muted text-foreground",
      )}
    >
      {children}
    </button>
  )
}

/**
 * Text input that shows recent sources of the same kind while focused. Picking one
 * fills it in without losing focus first (mousedown, not click).
 */
function SourceInput({
  kind,
  value,
  placeholder,
  invalid,
  autoFocus,
  onChange,
  onPickRecent,
  onDone,
  className,
}: {
  kind: SourceKind
  value: string
  placeholder: string
  invalid: boolean
  autoFocus?: boolean
  onChange: (v: string) => void
  onPickRecent: (r: RecentSource) => void
  onDone?: () => void
  className?: string
}) {
  const [focused, setFocused] = useState(Boolean(autoFocus))
  const recent = useRecentSources().filter((r) => r.kind === kind && r.value !== value)
  return (
    <div className={cn("relative", className)}>
      <input
        autoFocus={autoFocus}
        value={value}
        placeholder={placeholder}
        aria-invalid={invalid}
        spellCheck={false}
        onChange={(e) => onChange(e.target.value)}
        onFocus={() => setFocused(true)}
        onBlur={() => {
          setFocused(false)
          onDone?.()
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === "Escape") (e.target as HTMLInputElement).blur()
        }}
        className={cn(inputClass, "font-mono")}
      />
      {focused && recent.length > 0 && (
        <div className="absolute inset-x-0 top-[calc(100%+4px)] z-20 overflow-hidden rounded-xl border bg-popover p-1 shadow-lg">
          <p className="flex items-center gap-1.5 px-2 pt-1 pb-1.5 text-[11px] text-muted-foreground">
            <Clock className="size-3" />
            Recent
          </p>
          {recent.slice(0, 5).map((r) => (
            <div key={`${r.value}@${r.ref}`} className="group flex items-center gap-1 rounded-lg hover:bg-muted">
              <button
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault()
                  onPickRecent(r)
                  ;(document.activeElement as HTMLElement | null)?.blur()
                }}
                className="flex min-w-0 flex-1 items-center gap-2 px-2 py-1.5 text-left"
              >
                {r.thumb ? (
                  <img src={r.thumb} alt="" className="size-5 shrink-0 rounded-md bg-muted object-cover" />
                ) : (
                  <span className="size-5 shrink-0 rounded-md bg-muted" />
                )}
                <span className="truncate font-mono text-[11px]">{r.label}</span>
                {r.ref && <span className="shrink-0 text-[11px] text-muted-foreground">{r.ref}</span>}
                <span className="ml-auto shrink-0 text-[11px] text-muted-foreground tabular-nums">{r.count}</span>
              </button>
              <button
                type="button"
                title="Remove from recent"
                aria-label="Remove from recent"
                onMouseDown={(e) => {
                  e.preventDefault()
                  forgetSource(r)
                }}
                className="mr-1 hidden size-5 items-center justify-center rounded text-muted-foreground group-hover:inline-flex hover:text-foreground"
              >
                <X className="size-3" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

/* ───────────────────────────── Repo ───────────────────────────── */

function RepoSource({ mode, source, origin, assets, poolLoading, onChange }: SourcePanelProps) {
  const target = parseGitHubInput(source.repoInput)
  const isDemo = source.repoInput.trim() === DEMO_INPUT
  const [editing, setEditing] = useState(false)
  const [browsing, setBrowsing] = useState(false)
  const showInput = editing || !target
  const ref = source.ref.trim() || target?.refFromUrl || ""

  const pick = (r: RecentSource) => onChange({ repoInput: r.value, ref: r.ref })

  if (showInput || !target) {
    return (
      <div className="space-y-1.5">
        <SourceInput
          kind="github"
          value={source.repoInput}
          placeholder="owner/repo/folder"
          invalid={source.repoInput.trim() !== "" && !target}
          autoFocus={editing}
          onChange={(repoInput) => onChange({ repoInput })}
          onPickRecent={pick}
          onDone={() => setEditing(false)}
        />
        <Hint>
          {mode === "parallax" ? (
            <>
              A folder of layer images, or a folder of scene folders. Like <Example>you/repo/art/scene</Example>
            </>
          ) : (
            <>
              A folder of images, or a .txt / .json list of links. Like <Example>github.com/you/repo/tree/main/shots</Example>
            </>
          )}
        </Hint>
      </div>
    )
  }

  if (isDemo) {
    return (
      <SourceCard>
        <div className="flex items-center gap-2.5">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-cobalt-soft text-cobalt">
            <Layers className="size-4" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-medium">Sample scenes</p>
            <p className="truncate text-[11px] text-muted-foreground">Bundled with covercn</p>
          </div>
          <IconButton title="Use your own repo" onClick={() => onChange({ repoInput: "" })}>
            <Pencil className="size-3.5" />
          </IconButton>
        </div>
        <div className="mt-2.5 border-t pt-2.5">
          <PoolSummary assets={assets} loading={poolLoading} noun={mode === "parallax" ? "layer" : "image"} />
        </div>
      </SourceCard>
    )
  }

  const segments = target.path ? target.path.split("/") : []
  const goTo = (path: string) =>
    onChange({
      repoInput: `${target.owner}/${target.repo}${path ? `/${path}` : ""}`,
      ref,
    })

  return (
    <div className="space-y-1.5">
      <SourceCard>
        <div className="flex items-start gap-2.5">
          <Avatar owner={target.owner} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] leading-tight">
              <span className="text-muted-foreground">{target.owner} / </span>
              <span className="font-medium">{target.repo}</span>
            </p>
            <div className="mt-1 flex min-w-0 items-center justify-between gap-1.5">
            <nav aria-label="Folder" className="flex min-w-0 items-center gap-0.5 overflow-hidden text-[11px] text-muted-foreground">
              <button type="button" onClick={() => goTo("")} className="shrink-0 rounded px-0.5 hover:bg-muted hover:text-foreground">
                root
              </button>
              {segments.map((seg, i) => {
                const last = i === segments.length - 1
                return (
                  <span key={i} className={cn("flex items-center gap-0.5", last ? "min-w-0" : "shrink-0")}>
                    <ChevronRight className="size-3 shrink-0 opacity-50" />
                    <button
                      type="button"
                      disabled={last}
                      onClick={() => goTo(segments.slice(0, i + 1).join("/"))}
                      className={cn(
                        "truncate rounded px-0.5",
                        last ? "font-medium text-foreground" : "hover:bg-muted hover:text-foreground",
                      )}
                    >
                      {seg}
                    </button>
                  </span>
                )
              })}
            </nav>
            <BranchPill origin={origin} owner={target.owner} repo={target.repo} refName={ref} onChange={(r) => onChange({ ref: r })} />
            </div>
          </div>
          <IconButton title="Edit the address" onClick={() => setEditing(true)}>
            <Pencil className="size-3.5" />
          </IconButton>
        </div>

        <div className="mt-2.5 flex items-center justify-between gap-2 border-t pt-2.5">
          <PoolSummary assets={assets} loading={poolLoading} noun={mode === "parallax" ? "layer" : "image"} />
          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              aria-expanded={browsing}
              onClick={() => setBrowsing((b) => !b)}
              className={cn(
                "inline-flex h-6 items-center gap-1 rounded-md px-1.5 text-[11px] font-medium transition-colors",
                browsing ? "bg-foreground text-background" : "bg-muted text-foreground hover:bg-accent",
              )}
            >
              <FolderOpen className="size-3" />
              Browse
            </button>
          </div>
        </div>
      </SourceCard>

      {browsing && (
        <FolderBrowser
          mode={mode}
          origin={origin}
          owner={target.owner}
          repo={target.repo}
          refName={ref}
          current={target.path}
          onPick={(path) => {
            goTo(path)
            setBrowsing(false)
          }}
        />
      )}
    </div>
  )
}

function BranchPill({
  origin,
  owner,
  repo,
  refName,
  onChange,
}: {
  origin: string
  owner: string
  repo: string
  refName: string
  onChange: (ref: string) => void
}) {
  const [open, setOpen] = useState(false)
  const { tree, loading, error } = useRepoTree(origin, owner, repo, refName, open)
  const wrap = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const close = (e: MouseEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener("mousedown", close)
    return () => document.removeEventListener("mousedown", close)
  }, [open])

  const current = refName || tree?.defaultBranch || "default"
  return (
    <div ref={wrap} className="relative">
      <button
        type="button"
        aria-expanded={open}
        title="Branch or tag"
        onClick={() => setOpen((o) => !o)}
        className="inline-flex h-5 max-w-[88px] shrink-0 items-center gap-1 rounded-md bg-muted px-1.5 text-[11px] text-foreground transition-colors hover:bg-accent"
      >
        <GitBranch className="size-3 shrink-0" />
        <span className="truncate font-mono">{current}</span>
        <ChevronDown className="size-3 shrink-0 opacity-60" />
      </button>
      {open && (
        <div className="absolute right-0 top-[calc(100%+4px)] z-20 w-52 overflow-hidden rounded-xl border bg-popover p-1 shadow-lg">
          {loading && (
            <p className="flex items-center gap-1.5 px-2 py-1.5 text-xs text-muted-foreground">
              <Loader2 className="size-3 animate-spin" />
              Loading branches
            </p>
          )}
          {error && <p className="px-2 py-1.5 text-xs text-destructive">{error}</p>}
          <div className="max-h-52 overflow-y-auto">
            {tree?.branches.map((b) => (
              <button
                key={b}
                type="button"
                onClick={() => {
                  onChange(b === tree.defaultBranch ? "" : b)
                  setOpen(false)
                }}
                className={cn(
                  "flex w-full items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-left font-mono text-[11px] hover:bg-muted",
                  b === current && "bg-cobalt-soft",
                )}
              >
                <span className="truncate">{b}</span>
                {b === tree.defaultBranch && <span className="shrink-0 font-sans text-muted-foreground">default</span>}
              </button>
            ))}
          </div>
          <form
            className="border-t p-1 pt-1.5"
            onSubmit={(e) => {
              e.preventDefault()
              const v = new FormData(e.currentTarget).get("ref")
              if (typeof v === "string") {
                onChange(v.trim())
                setOpen(false)
              }
            }}
          >
            <input name="ref" placeholder="Other branch or tag" className={cn(inputClass, "h-7 font-mono text-[11px]")} />
          </form>
        </div>
      )}
    </div>
  )
}

function FolderBrowser({
  mode,
  origin,
  owner,
  repo,
  refName,
  current,
  onPick,
}: {
  mode: StudioMode
  origin: string
  owner: string
  repo: string
  refName: string
  current: string
  onPick: (path: string) => void
}) {
  const { tree, loading, error } = useRepoTree(origin, owner, repo, refName, true)
  const [query, setQuery] = useState("")

  const folders = useMemo(() => {
    const list = tree?.folders ?? []
    const q = query.trim().toLowerCase()
    const filtered = q ? list.filter((f) => f.path.toLowerCase().includes(q)) : list
    // In parallax, scene roots are the best answer, so they go first.
    return mode === "parallax" ? [...filtered].sort((a, b) => Number(b.scenes > 0) - Number(a.scenes > 0)) : filtered
  }, [tree, query, mode])

  return (
    <SourceCard className="p-1.5">
      <label className="flex items-center gap-2 rounded-lg bg-muted px-2">
        <Search className="size-3.5 text-muted-foreground" />
        <input
          autoFocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Find a folder"
          className="h-7 w-full bg-transparent text-xs outline-none placeholder:text-muted-foreground"
        />
      </label>

      {loading && (
        <p className="flex items-center gap-1.5 px-2 py-3 text-xs text-muted-foreground">
          <Loader2 className="size-3 animate-spin" />
          Reading {owner}/{repo}
        </p>
      )}
      {error && <p className="px-2 py-3 text-xs text-destructive">{error}</p>}
      {tree && folders.length === 0 && (
        <p className="px-2 py-3 text-xs text-muted-foreground">
          {query ? "No folder matches that." : "This branch has no folders with images."}
        </p>
      )}

      <div className="mt-1 max-h-[280px] space-y-px overflow-y-auto">
        {folders.map((f) => (
          <FolderRow key={f.path} folder={f} repo={repo} active={f.path === current} parallax={mode === "parallax"} onPick={() => onPick(f.path)} />
        ))}
      </div>
      {tree?.truncated && (
        <p className="px-2 pt-1.5 text-[11px] text-muted-foreground">This repo is large, so some folders may be missing.</p>
      )}
    </SourceCard>
  )
}

function FolderRow({
  folder,
  repo,
  active,
  parallax,
  onPick,
}: {
  folder: RepoFolder
  repo: string
  active: boolean
  parallax: boolean
  onPick: () => void
}) {
  const slash = folder.path.lastIndexOf("/")
  const name = folder.path ? folder.path.slice(slash + 1) : repo
  const parent = slash > 0 ? folder.path.slice(0, slash) : ""
  return (
    <button
      type="button"
      onClick={onPick}
      className={cn(
        "flex w-full items-center gap-2 rounded-lg px-1.5 py-1.5 text-left transition-colors",
        active ? "bg-cobalt-soft" : "hover:bg-muted",
      )}
    >
      <span className="grid size-8 shrink-0 grid-cols-2 grid-rows-2 gap-px overflow-hidden rounded-md bg-muted">
        {folder.previews.length > 0 ? (
          folder.previews.slice(0, 3).map((src, i) => (
            <img key={src} src={src} alt="" loading="lazy" className={cn("size-full object-cover", i === 0 && "row-span-2")} />
          ))
        ) : (
          <span className="col-span-2 row-span-2 flex items-center justify-center text-muted-foreground">
            <Layers className="size-3.5" />
          </span>
        )}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-xs font-medium">{name}</span>
        {parent && <span className="block truncate text-[11px] text-muted-foreground">{parent}</span>}
      </span>
      <span className="shrink-0 text-right text-[11px] tabular-nums">
        {folder.scenes > 0 ? (
          <span className={cn("rounded-md px-1.5 py-0.5", parallax ? "bg-cobalt text-white" : "bg-muted text-foreground")}>
            {folder.scenes} scenes
          </span>
        ) : (
          <span className="text-muted-foreground">{folder.images}</span>
        )}
      </span>
    </button>
  )
}

/* ───────────────────────────── Gist ───────────────────────────── */

function GistSource({ assets, poolLoading, source, onChange }: SourcePanelProps) {
  const id = parseGistInput(source.gistInput)
  const [editing, setEditing] = useState(false)
  const pick = (r: RecentSource) => onChange({ gistInput: r.value })

  if (editing || !id) {
    return (
      <div className="space-y-1.5">
        <SourceInput
          kind="gist"
          value={source.gistInput}
          placeholder="gist.github.com/you/abc123"
          invalid={source.gistInput.trim() !== "" && !id}
          autoFocus={editing}
          onChange={(gistInput) => onChange({ gistInput })}
          onPickRecent={pick}
          onDone={() => setEditing(false)}
        />
        <Hint>
          A gist with image files, or a .txt / .json / .md file listing image links. Like{" "}
          <Example>gist.github.com/you/1a2b3c</Example>
        </Hint>
      </div>
    )
  }

  return (
    <SourceCard>
      <div className="flex items-center gap-2.5">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted">
          <FileCode2 className="size-4" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[13px] font-medium">Gist</p>
          <a
            href={`https://gist.github.com/${id}`}
            target="_blank"
            rel="noreferrer"
            className="block truncate font-mono text-[11px] text-muted-foreground hover:text-foreground"
          >
            {id}
          </a>
        </div>
        <IconButton title="Edit the address" onClick={() => setEditing(true)}>
          <Pencil className="size-3.5" />
        </IconButton>
      </div>
      <div className="mt-2.5 border-t pt-2.5">
        <PoolSummary assets={assets} loading={poolLoading} />
      </div>
    </SourceCard>
  )
}

/* ───────────────────────────── Releases ───────────────────────────── */

function ReleasesSource({ assets, poolLoading, source, onChange }: SourcePanelProps) {
  const target = parseReleasesInput(source.releasesInput)
  const [editing, setEditing] = useState(false)
  const pick = (r: RecentSource) => onChange({ releasesInput: r.value, releaseTag: r.ref })

  if (editing || !target) {
    return (
      <div className="space-y-1.5">
        <SourceInput
          kind="releases"
          value={source.releasesInput}
          placeholder="owner/repo"
          invalid={source.releasesInput.trim() !== "" && !target}
          autoFocus={editing}
          onChange={(releasesInput) => onChange({ releasesInput })}
          onPickRecent={pick}
          onDone={() => setEditing(false)}
        />
        <Hint>
          Images attached to a repo's releases, all recent ones or one tag. Like <Example>you/repo</Example>
        </Hint>
      </div>
    )
  }

  const tag = source.releaseTag || target.tagFromUrl || ""
  return (
    <SourceCard>
      <div className="flex items-center gap-2.5">
        <Avatar owner={target.owner} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13px] leading-tight">
            <span className="text-muted-foreground">{target.owner} / </span>
            <span className="font-medium">{target.repo}</span>
          </p>
          <p className="text-[11px] text-muted-foreground">Release files</p>
        </div>
        <IconButton title="Edit the address" onClick={() => setEditing(true)}>
          <Pencil className="size-3.5" />
        </IconButton>
      </div>
      <div className="mt-2.5 flex items-center justify-between gap-2 border-t pt-2.5">
        <PoolSummary assets={assets} loading={poolLoading} />
        <label className="inline-flex h-6 shrink-0 items-center gap-1 rounded-md bg-muted px-1.5 text-[11px]" title="Release tag">
          <Tag className="size-3 shrink-0" />
          <input
            value={tag}
            onChange={(e) => onChange({ releaseTag: e.target.value })}
            placeholder="all recent"
            spellCheck={false}
            className="w-[72px] bg-transparent font-mono outline-none placeholder:text-muted-foreground"
          />
        </label>
      </div>
    </SourceCard>
  )
}

/* ───────────────────────────── Links ───────────────────────────── */

function linkName(url: string): { file: string; host: string } {
  try {
    const u = new URL(url)
    const file = decodeURIComponent(u.pathname.split("/").filter(Boolean).pop() ?? u.hostname)
    return { file, host: u.hostname.replace(/^www\./, "") }
  } catch {
    return { file: url, host: "" }
  }
}

function LinkList({ source, onChange }: SourcePanelProps) {
  const urls = useMemo(() => parseDirectUrlsInput(source.directUrlsInput), [source.directUrlsInput])
  const [draft, setDraft] = useState("")
  const [rejected, setRejected] = useState(false)
  const [asText, setAsText] = useState(false)
  const [broken, setBroken] = useState<Set<string>>(() => new Set())
  const [dragFrom, setDragFrom] = useState<number | null>(null)
  const [dragOver, setDragOver] = useState<number | null>(null)

  const commit = (next: string[]) => onChange({ directUrlsInput: next.join("\n") })

  const add = (text: string) => {
    const found = parseDirectUrlsInput(text)
    setRejected(found.length === 0 && text.trim() !== "")
    if (found.length === 0) return false
    commit([...urls, ...found.filter((u) => !urls.includes(u))])
    setDraft("")
    return true
  }

  const move = (from: number, to: number) => {
    if (from === to) return
    const next = [...urls]
    const [item] = next.splice(from, 1)
    next.splice(to, 0, item)
    commit(next)
  }

  if (asText) {
    return (
      <div className="space-y-1.5">
        <textarea
          autoFocus
          rows={6}
          value={source.directUrlsInput}
          onChange={(e) => onChange({ directUrlsInput: e.target.value })}
          placeholder="https://example.com/one.webp"
          spellCheck={false}
          className={cn(inputClass, "h-auto py-2 font-mono text-[11px] leading-relaxed")}
        />
        <button type="button" onClick={() => setAsText(false)} className="text-xs text-cobalt hover:underline">
          Back to list
        </button>
      </div>
    )
  }

  return (
    <div className="space-y-1.5">
      {urls.length > 0 && (
        <ol className="space-y-1" onDragLeave={() => setDragOver(null)}>
          {urls.map((url, i) => {
            const { file, host } = linkName(url)
            const bad = broken.has(url)
            return (
              <li
                key={url}
                draggable
                onDragStart={(e) => {
                  setDragFrom(i)
                  e.dataTransfer.effectAllowed = "move"
                }}
                onDragOver={(e) => {
                  e.preventDefault()
                  setDragOver(i)
                }}
                onDrop={(e) => {
                  e.preventDefault()
                  if (dragFrom !== null) move(dragFrom, i)
                  setDragFrom(null)
                  setDragOver(null)
                }}
                onDragEnd={() => {
                  setDragFrom(null)
                  setDragOver(null)
                }}
                className={cn(
                  "group flex items-center gap-2 rounded-lg border bg-card p-1 pr-1.5 transition-colors",
                  bad && "border-destructive/40",
                  dragOver === i && dragFrom !== i && "border-cobalt",
                  dragFrom === i && "opacity-40",
                )}
              >
                <GripVertical className="size-3.5 shrink-0 cursor-grab text-muted-foreground/60 active:cursor-grabbing" />
                <span className="checkerboard-bg h-7 w-11 shrink-0 overflow-hidden rounded-md">
                  {!bad && (
                    <img
                      src={url}
                      alt=""
                      loading="lazy"
                      onError={() => setBroken((prev) => new Set(prev).add(url))}
                      className="size-full object-cover"
                    />
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-xs" title={url}>
                    {file}
                  </span>
                  <span className={cn("block truncate text-[11px]", bad ? "text-destructive" : "text-muted-foreground")}>
                    {bad ? "Couldn't load this image" : host}
                  </span>
                </span>
                <button
                  type="button"
                  title="Remove"
                  aria-label={`Remove ${file}`}
                  onClick={() => commit(urls.filter((u) => u !== url))}
                  className="inline-flex size-6 shrink-0 items-center justify-center rounded-md text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 hover:bg-muted hover:text-foreground focus-visible:opacity-100"
                >
                  <X className="size-3" />
                </button>
              </li>
            )
          })}
        </ol>
      )}

      <input
        value={draft}
        onChange={(e) => {
          setDraft(e.target.value)
          setRejected(false)
        }}
        onPaste={(e) => {
          const text = e.clipboardData.getData("text")
          if (/\s/.test(text.trim()) && add(text)) e.preventDefault()
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault()
            add(draft)
          }
        }}
        onBlur={() => draft.trim() && add(draft)}
        aria-invalid={rejected}
        placeholder={urls.length ? "Add another link" : "Paste image links, one or many"}
        spellCheck={false}
        className={cn(inputClass, "font-mono")}
      />
      <div className="flex items-baseline justify-between gap-2">
        <Hint>
          {rejected ? (
            <span className="text-destructive">Only https links to images work here.</span>
          ) : urls.length > 1 ? (
            "Drag to reorder."
          ) : (
            <>
              Direct https links to images. Like <Example>https://site.com/shot.png</Example>
            </>
          )}
        </Hint>
        <button type="button" onClick={() => setAsText(true)} className="shrink-0 text-[11px] text-muted-foreground hover:text-foreground">
          Edit as text
        </button>
      </div>
    </div>
  )
}

/* ───────────────────────────── Samples ───────────────────────────── */

interface Sample {
  title: string
  note: string
  thumbs: string[]
  patch: Partial<SourceConfig>
}

function samplesFor(mode: StudioMode): Sample[] {
  const scene = (name: string, files: string[]) => files.map((f) => `/samples/scenes/${name}/${f}`)
  const photos = SAMPLE_DIRECT_URLS.split("\n")
  if (mode === "parallax") {
    return [
      {
        title: "Four Blender scenes",
        note: "Folder of scene folders",
        thumbs: scene("blender-monument", ["01-background.webp", "02-architecture.webp", "03-ribbon.webp"]),
        patch: { kind: "github", repoInput: DEMO_INPUT, ref: "" },
      },
      {
        title: "One scene as links",
        note: "Five layer links",
        thumbs: scene("blender-adventure", ["01-background.webp", "02-terrain.webp", "03-hero.webp"]),
        patch: { kind: "urls", directUrlsInput: SAMPLE_LAYER_DIRECT_URLS },
      },
    ]
  }
  return [
    {
      title: "Space and sci-fi art",
      note: "A GitHub folder",
      thumbs: photos.slice(0, 3),
      patch: { kind: "github", repoInput: "https://github.com/agmmnn/random-repo-img/tree/master/sample_imgs", ref: "" },
    },
    {
      title: "Four picked links",
      note: "Direct image links",
      thumbs: photos.slice(1, 4),
      patch: { kind: "urls", directUrlsInput: SAMPLE_DIRECT_URLS },
    },
  ]
}

function SampleCards({ mode, onPick }: { mode: StudioMode; onPick: (patch: Partial<SourceConfig>) => void }) {
  return (
    <div className="space-y-1.5 pt-0.5">
      <p className="text-[11px] text-muted-foreground">Or start from a sample</p>
      <div className="grid grid-cols-2 gap-1.5">
        {samplesFor(mode).map((s) => (
          <button
            key={s.title}
            type="button"
            onClick={() => onPick(s.patch)}
            className="group rounded-xl border bg-card p-1 text-left transition-colors hover:border-foreground/20"
          >
            <span className="relative block aspect-[16/9] overflow-hidden rounded-[9px] bg-muted">
              {s.thumbs.map((src, i) => (
                <img
                  key={src}
                  src={src}
                  alt=""
                  loading="lazy"
                  className={cn(
                    "absolute inset-0 size-full object-cover transition-transform duration-500",
                    mode === "parallax"
                      ? "group-hover:translate-x-[var(--dx)]"
                      : i > 0 && "inset-auto top-[14%] w-[46%] rounded-md shadow-md ring-2 ring-card",
                  )}
                  style={
                    mode === "parallax"
                      ? ({ "--dx": `${-i * 4}px` } as CSSProperties)
                      : i > 0
                        ? { left: `${i === 1 ? 8 : 46}%`, height: "72%", transform: `rotate(${i === 1 ? -5 : 5}deg)` }
                        : { filter: "blur(2px) brightness(0.8)" }
                  }
                />
              ))}
            </span>
            <span className="block truncate px-1 pt-1.5 text-xs font-medium">{s.title}</span>
            <span className="block truncate px-1 pb-0.5 text-[11px] text-muted-foreground">{s.note}</span>
          </button>
        ))}
      </div>
    </div>
  )
}
