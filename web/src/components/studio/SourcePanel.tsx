import { RotateCcw } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  formatBytes,
  type SourceAsset,
  type SourceConfig,
  type SourceKind,
  type StudioMode,
} from "@/lib/studio-state"
import { cn } from "@/lib/utils"

const SOURCE_TABS: { id: SourceKind; label: string }[] = [
  { id: "github", label: "GitHub" },
  { id: "gist", label: "Gist" },
  { id: "releases", label: "Releases" },
  { id: "urls", label: "URLs" },
]

interface SourcePanelProps {
  mode: StudioMode
  source: SourceConfig
  valid: boolean
  assets: SourceAsset[]
  poolLoading: boolean
  poolError: string | null
  onChange: (patch: Partial<SourceConfig>) => void
  onResetSample: () => void
}

export function SourcePanel({
  mode,
  source,
  valid,
  assets,
  poolLoading,
  poolError,
  onChange,
  onResetSample,
}: SourcePanelProps) {
  const totalBytes = assets.reduce((sum, a) => sum + (a.size || 0), 0)

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
          Source
        </span>
        {poolLoading ? (
          <span className="text-[11px] text-muted-foreground">Scanning…</span>
        ) : poolError ? (
          <span className="text-[11px] text-destructive">Unavailable</span>
        ) : assets.length > 0 ? (
          <span className="rounded-md bg-secondary px-1.5 py-0.5 font-mono text-[10px] font-medium text-secondary-foreground">
            {assets.length} {mode === "parallax" ? "layers" : "images"}
            {totalBytes > 0 ? ` · ${formatBytes(totalBytes)}` : ""}
          </span>
        ) : null}
      </div>

      {/* 4-tab compact source selector */}
      <div className="grid grid-cols-4 gap-1 rounded-lg border bg-input p-0.5">
        {SOURCE_TABS.map((tab) => {
          const active = source.kind === tab.id
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onChange({ kind: tab.id })}
              className={cn(
                "h-7 rounded-md text-[11px] font-medium transition-colors",
                active
                  ? "bg-card text-foreground shadow-2xs ring-1 ring-border"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {tab.label}
            </button>
          )
        })}
      </div>

      {source.kind === "github" && (
        <div className="space-y-2.5">
          <div className="space-y-1">
            <Label htmlFor="src-github" className="text-xs text-muted-foreground">
              {mode === "parallax" ? "Layer folder or manifest" : "Folder or manifest (.txt/.json/.md)"}
            </Label>
            <div className="flex gap-1.5">
              <Input
                id="src-github"
                value={source.repoInput}
                onChange={(e) => onChange({ repoInput: e.target.value })}
                placeholder="owner/repo/folder"
                aria-invalid={!valid}
                className="h-8 rounded-lg border-border bg-input font-mono text-xs"
              />
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={onResetSample}
                title={mode === "parallax" ? "Load 5-layer sample" : "Load sample folder"}
                className="size-8 shrink-0 rounded-lg bg-input"
              >
                <RotateCcw className="size-3.5" />
              </Button>
            </div>
          </div>

          <div className="space-y-1">
            <Label htmlFor="src-ref" className="text-xs text-muted-foreground">
              Branch / ref <span className="text-muted-foreground/70">(optional)</span>
            </Label>
            <Input
              id="src-ref"
              value={source.ref}
              onChange={(e) => onChange({ ref: e.target.value })}
              placeholder="Default branch"
              className="h-8 rounded-lg border-border bg-input font-mono text-xs"
            />
          </div>
        </div>
      )}

      {source.kind === "gist" && (
        <div className="space-y-1">
          <Label htmlFor="src-gist" className="text-xs text-muted-foreground">
            GitHub Gist URL or ID
          </Label>
          <Input
            id="src-gist"
            value={source.gistInput}
            onChange={(e) => onChange({ gistInput: e.target.value })}
            placeholder="https://gist.github.com/user/abc123..."
            aria-invalid={!valid}
            className="h-8 rounded-lg border-border bg-input font-mono text-xs"
          />
          <p className="text-[11px] text-muted-foreground">
            Reads attached image files or HTTPS URLs inside <code className="font-mono">.txt/.json/.md</code>.
          </p>
        </div>
      )}

      {source.kind === "releases" && (
        <div className="space-y-2.5">
          <div className="space-y-1">
            <Label htmlFor="src-rel" className="text-xs text-muted-foreground">
              Repository
            </Label>
            <Input
              id="src-rel"
              value={source.releasesInput}
              onChange={(e) => onChange({ releasesInput: e.target.value })}
              placeholder="owner/repo or releases URL"
              aria-invalid={!valid}
              className="h-8 rounded-lg border-border bg-input font-mono text-xs"
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="src-tag" className="text-xs text-muted-foreground">
              Release tag <span className="text-muted-foreground/70">(optional)</span>
            </Label>
            <Input
              id="src-tag"
              value={source.releaseTag}
              onChange={(e) => onChange({ releaseTag: e.target.value })}
              placeholder="all recent · latest · v1.0.0"
              className="h-8 rounded-lg border-border bg-input font-mono text-xs"
            />
          </div>
        </div>
      )}

      {source.kind === "urls" && (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <Label htmlFor="src-urls" className="text-xs text-muted-foreground">
              HTTPS image URLs (1 per line)
            </Label>
            <button
              type="button"
              onClick={onResetSample}
              className="text-[11px] text-primary underline underline-offset-2 hover:opacity-80"
            >
              Load sample
            </button>
          </div>
          <textarea
            id="src-urls"
            rows={4}
            value={source.directUrlsInput}
            onChange={(e) => onChange({ directUrlsInput: e.target.value })}
            placeholder="https://example.com/layer-1.webp"
            className="w-full rounded-lg border border-border bg-input p-2 font-mono text-[11px] text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30"
          />
        </div>
      )}
    </div>
  )
}
