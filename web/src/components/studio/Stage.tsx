import { BookOpen, ExternalLink, Loader2, Monitor, Moon, Pin, Repeat, Sun } from "lucide-react"

import { DiceButton, Segmented } from "@/components/studio/primitives"
import type { PreviewTelemetry } from "@/hooks/useStudioPreview"
import { formatBytes, type BuiltOutput, type CanvasBackdrop } from "@/lib/studio-state"
import { cn } from "@/lib/utils"

const CAMO_SOFT_LIMIT = 4_500_000
const CAMO_HARD_LIMIT = 5_000_000

function repoHeading(label?: string): string {
  if (!label || label === "demo/scenes") return "covercn"
  const parts = label.split("/").filter(Boolean)
  return parts[1] ?? parts[0] ?? "covercn"
}

/**
 * The dice only appears when the cover really is random on every view. Otherwise a quiet
 * label says what's fixed, so nobody rolls and wonders why nothing changed.
 */
export type RollState = { kind: "roll"; label: string } | { kind: "fixed"; label: string; icon: "pin" | "loop" } | null

export function Stage({
  roll,
  built,
  preview,
  backdrop,
  onBackdropChange,
  onRoll,
}: {
  roll: RollState
  built: BuiltOutput | null
  preview: PreviewTelemetry
  backdrop: CanvasBackdrop
  onBackdropChange: (b: CanvasBackdrop) => void
  onRoll: () => void
}) {
  const size = preview.byteSize
  const sizeTone = size > CAMO_HARD_LIMIT ? "bad" : size > CAMO_SOFT_LIMIT ? "warn" : "ok"
  const gh = backdrop !== "dots"
  const ghDark = backdrop === "github-dark"

  return (
    <div className="overflow-hidden rounded-2xl border bg-card">
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5">
        <div className="flex min-w-0 items-center gap-3 text-xs text-muted-foreground">
          {size > 0 ? (
            <span
              className="inline-flex items-center gap-1.5 tabular-nums"
              title="GitHub's image proxy (Camo) rejects images over 5 MB"
            >
              <span
                className={cn(
                  "size-1.5 rounded-full",
                  sizeTone === "ok" && "bg-emerald-500",
                  sizeTone === "warn" && "bg-amber-500",
                  sizeTone === "bad" && "bg-destructive",
                )}
              />
              <span className="font-medium text-foreground">{formatBytes(size)}</span>
              <span className="hidden sm:inline">
                {sizeTone === "bad" ? "too large for GitHub" : sizeTone === "warn" ? "close to GitHub's 5 MB limit" : "fits GitHub"}
              </span>
            </span>
          ) : (
            <span>{built ? "Rendering" : "Waiting for a source"}</span>
          )}
          {preview.latencyMs > 0 && <span className="hidden tabular-nums md:inline">{preview.latencyMs} ms</span>}
        </div>

        <div className="flex items-center gap-1.5">
          <Segmented
            size="sm"
            value={backdrop}
            onChange={onBackdropChange}
            options={[
              { value: "dots", label: <Monitor className="size-3.5" />, title: "Plain canvas" },
              { value: "github-light", label: <Sun className="size-3.5" />, title: "GitHub README, light" },
              { value: "github-dark", label: <Moon className="size-3.5" />, title: "GitHub README, dark" },
            ]}
          />
          {built && (
            <a
              href={built.imageUrl}
              target="_blank"
              rel="noreferrer"
              title="Open the image URL"
              aria-label="Open the image URL"
              className="inline-flex size-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <ExternalLink className="size-3.5" />
            </a>
          )}
          {roll?.kind === "roll" && (
            <DiceButton onRoll={onRoll} disabled={!built} label={roll.label} busy={preview.loading} />
          )}
          {roll?.kind === "fixed" && (
            <span className="inline-flex h-8 max-w-[200px] items-center gap-1.5 rounded-lg bg-muted px-2.5 text-xs text-muted-foreground">
              {roll.icon === "pin" ? <Pin className="size-3 shrink-0" /> : <Repeat className="size-3 shrink-0" />}
              <span className="truncate">{roll.label}</span>
            </span>
          )}
        </div>
      </div>

      <div
        className={cn(
          "relative flex min-h-[220px] items-center justify-center border-t sm:min-h-[380px]",
          !gh && "canvas-dots p-4 sm:p-10",
          gh && !ghDark && "bg-white p-3 sm:p-6",
          ghDark && "bg-[#0d1117] p-3 sm:p-6",
        )}
      >
        {gh ? (
          <div
            className={cn(
              "w-full max-w-[896px] overflow-hidden rounded-md border",
              ghDark ? "border-[#3d444d] bg-[#0d1117] text-[#f0f6fc]" : "border-[#d1d9e0] bg-white text-[#1f2328]",
            )}
            style={{ fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", "Noto Sans", Helvetica, Arial, sans-serif' }}
          >
            <div
              className={cn(
                "flex h-11 items-center gap-2 border-b px-4 text-sm font-semibold",
                ghDark ? "border-[#3d444d]" : "border-[#d1d9e0]",
              )}
            >
              <BookOpen className={cn("size-4", ghDark ? "text-[#9198a1]" : "text-[#59636e]")} />
              README
            </div>
            <div className="p-4 sm:p-8">
              <StageImage built={built} preview={preview} readme />
              <h2
                className={cn(
                  "mt-5 border-b pb-2 text-2xl font-semibold sm:text-[32px] sm:leading-tight",
                  ghDark ? "border-[#3d444db3]" : "border-[#d1d9e0b3]",
                )}
              >
                {repoHeading(built?.label)}
              </h2>
              <p className="mt-3 text-sm leading-normal sm:text-base">
                This is how the cover looks at the top of a GitHub README.
              </p>
            </div>
          </div>
        ) : (
          <StageImage built={built} preview={preview} />
        )}
      </div>
    </div>
  )
}

function StageImage({ built, preview, readme }: { built: BuiltOutput | null; preview: PreviewTelemetry; readme?: boolean }) {
  if (!built) {
    return <p className="max-w-xs text-center text-sm text-muted-foreground">Add a source on the left to see your cover here.</p>
  }
  if (preview.error) {
    return (
      <div className="max-w-sm rounded-xl border border-destructive/30 bg-card px-4 py-3 text-center text-sm text-destructive">
        {preview.error}
      </div>
    )
  }
  return (
    <div className={cn("relative flex max-w-full", readme ? "justify-start" : "justify-center")}>
      {preview.loading && (
        <span className="absolute top-3 left-1/2 z-10 inline-flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-foreground px-2.5 py-1 text-[11px] font-medium text-background">
          <Loader2 className="size-3 animate-spin" />
          Rendering
        </span>
      )}
      {preview.blobUrl ? (
        <img
          src={preview.blobUrl}
          alt="Cover preview"
          className={cn(
            "max-w-full transition-opacity duration-200",
            readme ? "block h-auto" : "max-h-[400px] object-contain drop-shadow-[0_10px_18px_rgb(0_0_0/0.18)]",
            preview.loading && "opacity-60",
          )}
        />
      ) : (
        <div className="flex h-[200px] w-full max-w-[520px] items-center justify-center rounded-xl bg-muted text-xs text-muted-foreground">
          <Loader2 className="mr-2 size-4 animate-spin" />
          Rendering
        </div>
      )}
    </div>
  )
}
