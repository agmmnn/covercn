import { useMemo, useState } from "react"
import { Eye, EyeOff, Layers, Pin } from "lucide-react"

import {
  formatBytes,
  sortLayersClient,
  type SourceAsset,
  type StudioMode,
} from "@/lib/studio-state"
import { cn } from "@/lib/utils"

interface IncludedAssetsTrayProps {
  mode: StudioMode
  assets: SourceAsset[]
  includedNames: string[]
  excludedNames: string[]
  pinnedIndex: number | null
  parallaxIntensity: number
  parallaxWidth: number
  onToggleExclude: (name: string) => void
  onClearExclusions: () => void
  onPinSingleIndex?: (index: number | null) => void
}

function isHudName(name: string): boolean {
  return /(^|[_\-\s])(hud|ui|overlay)([_\-\s.]|$)/i.test(name)
}

export function IncludedAssetsTray({
  mode,
  assets,
  includedNames,
  excludedNames,
  pinnedIndex,
  parallaxIntensity,
  parallaxWidth,
  onToggleExclude,
  onClearExclusions,
  onPinSingleIndex,
}: IncludedAssetsTrayProps) {
  const [showAllSlideshow, setShowAllSlideshow] = useState(false)

  const excludedSet = useMemo(
    () => new Set(excludedNames.map((n) => n.toLowerCase())),
    [excludedNames],
  )

  const includedOrderMap = useMemo(() => {
    const map = new Map<string, number>()
    includedNames.forEach((n, idx) => map.set(n.toLowerCase(), idx))
    return map
  }, [includedNames])

  // Ordered items depending on mode
  const displayItems = useMemo(() => {
    if (mode === "parallax") {
      // If multi-scene container has prefixed names (scene/file), filter to active scenes when only 1 scene is rendered
      const hasScenePrefixes = assets.some((a) => a.name.includes("/"))
      if (hasScenePrefixes && includedNames.length > 0) {
        const activeScenePrefixes = new Set(
          includedNames
            .filter((n) => n.includes("/"))
            .map((n) => n.split("/")[0].toLowerCase()),
        )
        const scoped =
          activeScenePrefixes.size > 0
            ? assets.filter((a) => activeScenePrefixes.has(a.name.split("/")[0].toLowerCase()))
            : assets
        // Group by scene prefix preserving back-to-front order within each scene
        const grouped = new Map<string, SourceAsset[]>()
        for (const item of scoped) {
          const sc = item.name.includes("/") ? item.name.split("/")[0] : ""
          const arr = grouped.get(sc) ?? []
          arr.push(item)
          grouped.set(sc, arr)
        }
        const ordered: SourceAsset[] = []
        for (const list of grouped.values()) {
          ordered.push(...sortLayersClient(list))
        }
        return ordered
      }
      return sortLayersClient(assets)
    }
    if (mode === "slideshow") {
      if (showAllSlideshow) return assets
      // Put actually included slides in their exact render order first
      const byName = new Map(assets.map((a) => [a.name.toLowerCase(), a]))
      const included: SourceAsset[] = []
      for (const name of includedNames) {
        const found = byName.get(name.toLowerCase())
        if (found) included.push(found)
      }
      // Also keep excluded items visible at the end so user can re-enable them
      for (const a of assets) {
        if (excludedSet.has(a.name.toLowerCase())) {
          included.push(a)
        }
      }
      return included.length > 0 ? included : assets
    }
    return assets
  }, [mode, assets, includedNames, excludedSet, showAllSlideshow])

  const activeCount = assets.filter((a) => !excludedSet.has(a.name.toLowerCase())).length

  // Precompute parallax depth shifts for active non-HUD layers so badges match Worker math
  const parallaxShiftMap = useMemo(() => {
    if (mode !== "parallax") return new Map<string, string>()
    const ordered = sortLayersClient(assets).filter((a) => !excludedSet.has(a.name.toLowerCase()))
    const sceneLayers = ordered.filter((a) => !isHudName(a.name))
    const maxRank = Math.max(1, sceneLayers.length - 1)
    const map = new Map<string, string>()
    ordered.forEach((layer) => {
      if (isHudName(layer.name)) {
        map.set(layer.name.toLowerCase(), "HUD")
      } else {
        const rank = Math.max(0, sceneLayers.findIndex((s) => s.name === layer.name))
        const depth = sceneLayers.length > 1 ? rank / maxRank : 0.5
        const dx = Math.max(2, Math.round(parallaxWidth * (0.004 + depth * 0.028 * parallaxIntensity)))
        map.set(layer.name.toLowerCase(), `±${dx}px`)
      }
    })
    return map
  }, [mode, assets, excludedSet, parallaxWidth, parallaxIntensity])

  if (assets.length === 0) {
    return null
  }

  return (
    <div className="rounded-xl border bg-card">
      {/* Tray Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b px-3.5 py-2.5">
        <div className="flex items-center gap-2">
          <Layers className="size-3.5 text-primary" />
          <span className="text-xs font-semibold text-foreground">
            {mode === "parallax"
              ? `Scene layers (${includedNames.length || activeCount}/${assets.length})`
              : mode === "slideshow"
                ? `Included in cover (${includedNames.length} of ${assets.length})`
                : `Folder gallery (${assets.length})`}
          </span>
          {mode === "parallax" && (
            <span className="hidden text-[11px] text-muted-foreground sm:inline">
              · Back → Front z-order
            </span>
          )}
          {mode === "single" && (
            <span className="hidden text-[11px] text-muted-foreground sm:inline">
              · Click any image to pin
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {mode === "slideshow" && (
            <div className="flex items-center rounded-md border bg-input p-0.5 text-[11px]">
              <button
                type="button"
                onClick={() => setShowAllSlideshow(false)}
                className={cn(
                  "rounded-sm px-2 py-0.5 font-medium transition-colors",
                  !showAllSlideshow
                    ? "bg-card text-foreground ring-1 ring-border"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                Included ({includedNames.length})
              </button>
              <button
                type="button"
                onClick={() => setShowAllSlideshow(true)}
                className={cn(
                  "rounded-sm px-2 py-0.5 font-medium transition-colors",
                  showAllSlideshow
                    ? "bg-card text-foreground ring-1 ring-border"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                All ({assets.length})
              </button>
            </div>
          )}

          {mode === "single" && pinnedIndex !== null && onPinSingleIndex && (
            <button
              type="button"
              onClick={() => onPinSingleIndex(null)}
              className="text-[11px] font-medium text-primary underline underline-offset-2 hover:opacity-80"
            >
              Unpin (Random)
            </button>
          )}

          {excludedNames.length > 0 && (
            <button
              type="button"
              onClick={onClearExclusions}
              className="text-[11px] font-medium text-primary underline underline-offset-2 hover:opacity-80"
            >
              Show all ({excludedNames.length} hidden)
            </button>
          )}
        </div>
      </div>

      {/* Horizontal Thumbnail Strip */}
      <div className="flex gap-2 overflow-x-auto p-2.5 sm:gap-2.5 sm:p-3">
        {displayItems.map((asset, idx) => {
          const lower = asset.name.toLowerCase()
          const isExcluded = excludedSet.has(lower)
          const includedPos = includedOrderMap.get(lower)
          const isIncluded = includedPos !== undefined && !isExcluded
          const originalIdx = assets.findIndex((a) => a.name === asset.name)
          const isPinned = mode === "single" && pinnedIndex === originalIdx
          const canDisable = isExcluded || activeCount > 1

          const shiftLabel = parallaxShiftMap.get(lower)
          const layerBadge =
            mode === "parallax"
              ? isHudName(asset.name)
                ? `L${idx} · HUD`
                : idx === 0
                  ? "L0 · BG"
                  : `L${idx}`
              : mode === "slideshow"
                ? isIncluded
                  ? `#${includedPos + 1}`
                  : isExcluded
                    ? "Hidden"
                    : "Pool"
                : isPinned
                  ? "Pinned"
                  : isIncluded
                    ? "Active"
                    : `#${originalIdx + 1}`

          return (
            <div
              key={asset.name}
              onClick={() => {
                if (mode === "single" && onPinSingleIndex && !isExcluded) {
                  onPinSingleIndex(isPinned ? null : originalIdx)
                }
              }}
              className={cn(
                "group relative flex w-[138px] shrink-0 flex-col overflow-hidden rounded-lg border transition-all",
                mode === "single" && !isExcluded && "cursor-pointer",
                isExcluded
                  ? "border-dashed border-border bg-muted/40 opacity-55"
                  : isIncluded || isPinned
                    ? "border-primary/60 bg-background ring-1 ring-primary/25"
                    : "border-border bg-background/60 hover:border-foreground/30",
              )}
            >
              {/* Thumbnail with transparency checkerboard */}
              <div className="checkerboard-bg relative h-[76px] w-full overflow-hidden border-b">
                <img
                  src={asset.downloadUrl}
                  alt={asset.name}
                  loading="lazy"
                  className={cn(
                    "size-full object-contain p-1 transition-transform duration-200",
                    !isExcluded && "group-hover:scale-[1.03]",
                  )}
                />

                {/* Top-left badge */}
                <span
                  className={cn(
                    "absolute top-1.5 left-1.5 inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold",
                    isExcluded
                      ? "bg-card/90 text-muted-foreground"
                      : isIncluded || isPinned
                        ? "bg-primary text-primary-foreground"
                        : "bg-card/90 text-foreground ring-1 ring-border",
                  )}
                >
                  {isPinned && <Pin className="size-2.5" />}
                  {layerBadge}
                </span>

                {/* Top-right eye toggle */}
                <button
                  type="button"
                  disabled={!canDisable}
                  onClick={(e) => {
                    e.stopPropagation()
                    if (canDisable) onToggleExclude(asset.name)
                  }}
                  title={
                    isExcluded
                      ? `Show ${asset.name}`
                      : canDisable
                        ? `Hide ${asset.name} from cover`
                        : "At least 1 image must stay active"
                  }
                  aria-label={isExcluded ? `Show ${asset.name}` : `Hide ${asset.name}`}
                  className={cn(
                    "absolute top-1.5 right-1.5 inline-flex size-6 items-center justify-center rounded-md border bg-card/95 text-muted-foreground transition-colors hover:text-foreground disabled:opacity-35",
                    isExcluded && "text-destructive",
                  )}
                >
                  {isExcluded ? <EyeOff className="size-3" /> : <Eye className="size-3" />}
                </button>
              </div>

              {/* Footer metadata */}
              <div className="flex flex-col gap-0.5 px-2 py-1.5">
                <span
                  title={asset.name}
                  className="truncate font-mono text-[10px] font-medium text-foreground"
                >
                  {asset.name}
                </span>
                <div className="flex items-center justify-between font-mono text-[10px] text-muted-foreground">
                  <span>{formatBytes(asset.size)}</span>
                  {shiftLabel && !isExcluded && (
                    <span className="font-semibold text-primary">{shiftLabel}</span>
                  )}
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
