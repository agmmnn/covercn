import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ExternalLink,
  List,
  Loader2,
  Pencil,
  RefreshCw,
  Scale,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import type { PreviewTelemetry } from "@/hooks/useStudioPreview"
import {
  formatBytes,
  type BuiltOutput,
  type CanvasBackdrop,
  type StudioMode,
} from "@/lib/studio-state"
import { cn } from "@/lib/utils"

interface PreviewStageProps {
  mode: StudioMode
  built: BuiltOutput | null
  preview: PreviewTelemetry
  backdrop: CanvasBackdrop
  onBackdropChange: (b: CanvasBackdrop) => void
  onRoll: () => void
}

const CAMO_SOFT_LIMIT = 4_500_000
const CAMO_HARD_LIMIT = 5_000_000

const BACKDROPS: { id: CanvasBackdrop; label: string }[] = [
  { id: "dots", label: "Canvas" },
  { id: "github-light", label: "GH Light" },
  { id: "github-dark", label: "GH Dark" },
]

function extractRepoHeading(label?: string): string {
  if (!label || label === "demo/scenes") return "covercn"
  const parts = label.split("/").filter(Boolean)
  if (parts.length >= 2) return parts[1]
  return parts[0] || "covercn"
}

export function PreviewStage({
  mode,
  built,
  preview,
  backdrop,
  onBackdropChange,
  onRoll,
}: PreviewStageProps) {
  const shortType = preview.contentType
    ? preview.contentType.replace("image/", "").replace("+xml", "").toUpperCase()
    : ""

  const camoWarn = preview.byteSize > CAMO_SOFT_LIMIT
  const camoOver = preview.byteSize > CAMO_HARD_LIMIT
  const isGhLight = backdrop === "github-light"
  const isGhDark = backdrop === "github-dark"
  const isGhSim = isGhLight || isGhDark
  const repoHeading = extractRepoHeading(built?.label)

  return (
    <div className="overflow-hidden rounded-xl border bg-card">
      {/* Responsive Telemetry & Stage Toolbar */}
      <div className="flex flex-col gap-2 border-b px-3 py-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:px-3.5">
        {/* Left: Telemetry Badges */}
        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
          {shortType && (
            <span className="rounded-md border bg-input px-1.5 py-0.5 font-mono font-medium text-foreground">
              {shortType}
            </span>
          )}
          {preview.byteSize > 0 && (
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 font-mono font-medium",
                camoOver
                  ? "border-destructive/40 bg-destructive/10 text-destructive"
                  : camoWarn
                    ? "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-400"
                    : "border-primary/30 bg-secondary text-secondary-foreground",
              )}
              title="GitHub Camo proxy caps images at ~5 MB"
            >
              {camoWarn ? (
                <AlertTriangle className="size-3" />
              ) : (
                <CheckCircle2 className="size-3 text-primary" />
              )}
              {formatBytes(preview.byteSize)}
              <span className="hidden sm:inline">
                {camoOver ? " · Over 5MB" : " · Camo OK"}
              </span>
            </span>
          )}
          {preview.activeScenes.length > 0 && (
            <span className="max-w-[190px] truncate rounded-md border border-primary/30 bg-secondary px-1.5 py-0.5 font-mono text-secondary-foreground sm:max-w-none">
              {preview.activeScenes.join(" → ")}
            </span>
          )}
          {preview.cacheStatus && (
            <span className="hidden rounded-md border bg-input px-1.5 py-0.5 font-mono text-muted-foreground lg:inline">
              {preview.cacheStatus}
            </span>
          )}
          {preview.latencyMs > 0 && (
            <span className="hidden font-mono text-muted-foreground sm:inline">
              {preview.latencyMs}ms
            </span>
          )}
        </div>

        {/* Right: Backdrop Simulator + Reload + Open */}
        <div className="flex items-center justify-between gap-1.5 sm:justify-end">
          <div className="flex items-center rounded-lg border bg-input p-0.5">
            {BACKDROPS.map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => onBackdropChange(b.id)}
                className={cn(
                  "h-6 rounded-md px-2 text-[11px] font-medium whitespace-nowrap transition-colors",
                  backdrop === b.id
                    ? "bg-card text-foreground ring-1 ring-border"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {b.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={!built}
              onClick={onRoll}
              className="h-7 rounded-lg bg-input px-2.5 text-xs"
            >
              <RefreshCw className={cn("size-3", preview.loading && "animate-spin")} />
              <span className="hidden xs:inline sm:inline">
                {mode === "slideshow" || mode === "single" ? "Roll" : "Reload"}
              </span>
            </Button>

            {built && (
              <a
                href={built.imageUrl}
                target="_blank"
                rel="noreferrer"
                title="Open raw generated URL in new tab"
                className="inline-flex size-7 items-center justify-center rounded-lg border bg-input text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <ExternalLink className="size-3.5" />
              </a>
            )}
          </div>
        </div>
      </div>

      {/* Main Stage Surface */}
      <div
        className={cn(
          "relative flex min-h-[210px] items-center justify-center transition-colors sm:min-h-[410px]",
          backdrop === "dots" && "canvas-dots p-3 sm:p-8",
          isGhLight && "bg-[#ffffff] p-2.5 sm:p-5",
          isGhDark && "bg-[#0d1117] p-2.5 sm:p-5",
        )}
      >
        {isGhSim ? (
          /* 1:1 GitHub Repository README.md Container (Primer exact tokens, 896px repo column, 48px tab header, 32px desktop / 16px mobile padding) */
          <div
            className={cn(
              "w-full max-w-[896px] overflow-hidden rounded-[6px] border",
              isGhLight
                ? "border-[#d1d9e0] bg-[#ffffff] text-[#1f2328]"
                : "border-[#3d444d] bg-[#0d1117] text-[#f0f6fc]",
            )}
            style={{
              fontFamily:
                '-apple-system, BlinkMacSystemFont, "Segoe UI", "Noto Sans", Helvetica, Arial, sans-serif',
            }}
          >
            {/* Sticky GitHub README Box Header (exact 48px height + #fd8c73 / #f78166 active underline) */}
            <div
              className={cn(
                "flex h-[48px] items-center justify-between border-b px-3 sm:px-4",
                isGhLight
                  ? "border-[#d1d9e0] bg-[#ffffff]"
                  : "border-[#3d444d] bg-[#0d1117]",
              )}
            >
              <div className="flex h-full items-center gap-1">
                <div
                  className={cn(
                    "relative flex h-full items-center gap-2 px-2 text-[14px] font-semibold",
                    isGhLight ? "text-[#1f2328]" : "text-[#f0f6fc]",
                  )}
                >
                  <BookOpen
                    className={cn(
                      "size-4",
                      isGhLight ? "text-[#59636e]" : "text-[#9198a1]",
                    )}
                  />
                  <span>README</span>
                  <span
                    className="absolute right-0 bottom-0 left-0 h-[2px] rounded-full"
                    style={{ backgroundColor: isGhLight ? "#fd8c73" : "#f78166" }}
                  />
                </div>

                <div
                  className={cn(
                    "hidden h-full items-center gap-1.5 px-2.5 text-[14px] sm:flex",
                    isGhLight ? "text-[#59636e]" : "text-[#9198a1]",
                  )}
                >
                  <Scale className="size-4" />
                  <span>MIT license</span>
                </div>
              </div>

              <div
                className={cn(
                  "flex items-center gap-3",
                  isGhLight ? "text-[#59636e]" : "text-[#9198a1]",
                )}
              >
                <Pencil className="size-4" />
                <List className="size-4" />
              </div>
            </div>

            {/* GitHub .markdown-body (exact 32px desktop / 16px mobile padding, 16px body, 32px h1) */}
            <div className="p-4 sm:p-8">
              {/* Banner image rendered with exact GitHub markdown-body img rules (max-width: 100%, height: auto, transparent bg) */}
              <div className="mb-4">
                <StageImage built={built} preview={preview} framed={false} githubExact />
              </div>

              {/* Authentic GitHub markdown-body H1 */}
              <h2
                className={cn(
                  "mt-4 mb-3 border-b pb-[0.3em] text-[22px] leading-[1.25] font-semibold sm:mt-6 sm:mb-4 sm:text-[32px]",
                  isGhLight
                    ? "border-[#d1d9e0b3] text-[#1f2328]"
                    : "border-[#3d444db3] text-[#f0f6fc]",
                )}
              >
                {repoHeading}
              </h2>

              {/* Authentic GitHub markdown-body paragraph */}
              <p
                className={cn(
                  "text-[14px] leading-[1.5] sm:text-[16px]",
                  isGhLight ? "text-[#1f2328]" : "text-[#f0f6fc]",
                )}
              >
                Dynamic cover served via{" "}
                <code
                  className={cn(
                    "rounded-[6px] px-[0.4em] py-[0.2em] font-mono text-[85%]",
                    isGhLight ? "bg-[#818b981f]" : "bg-[#656c7633]",
                  )}
                >
                  camo.githubusercontent.com
                </code>{" "}
                at 1:1 GitHub README proportions (896px repo box · 32px padding).
              </p>
            </div>
          </div>
        ) : (
          <StageImage built={built} preview={preview} framed />
        )}
      </div>
    </div>
  )
}

function StageImage({
  built,
  preview,
  framed,
  githubExact = false,
}: {
  built: BuiltOutput | null
  preview: PreviewTelemetry
  framed: boolean
  githubExact?: boolean
}) {
  if (!built) {
    return (
      <div className="rounded-lg border bg-card px-4 py-3 text-xs text-muted-foreground">
        Configure a valid source to preview.
      </div>
    )
  }

  if (preview.error) {
    return (
      <div className="max-w-md rounded-lg border border-destructive/30 bg-card px-4 py-3 text-center text-xs text-destructive">
        {preview.error}
      </div>
    )
  }

  return (
    <div
      className={cn(
        "relative flex max-w-full",
        githubExact ? "items-start justify-start" : "items-center justify-center",
      )}
    >
      {preview.loading && (
        <div className="absolute top-2.5 left-1/2 z-10 inline-flex -translate-x-1/2 items-center gap-1.5 rounded-full border bg-card px-2.5 py-1 text-[11px] font-medium text-foreground shadow-xs">
          <Loader2 className="size-3 animate-spin text-primary" />
          Rendering…
        </div>
      )}
      {preview.blobUrl ? (
        <img
          src={preview.blobUrl}
          alt="Live covercn preview"
          className={cn(
            "max-w-full transition-opacity duration-200",
            githubExact
              ? "block h-auto bg-transparent"
              : "max-h-[380px] object-contain",
            framed && "rounded-xl border bg-card",
            preview.loading ? "opacity-65" : "opacity-100",
          )}
        />
      ) : (
        <div className="flex h-[180px] w-full max-w-[480px] items-center justify-center rounded-xl border bg-card/70 text-xs text-muted-foreground sm:h-[240px]">
          <Loader2 className="mr-2 size-4 animate-spin text-primary" />
          Loading preview…
        </div>
      )}
    </div>
  )
}
