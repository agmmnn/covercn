import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import {
  ALL_SLIDESHOW_EFFECTS,
  PARALLAX_STYLES,
  SIZE_PRESETS,
  SLIDESHOW_EFFECT_GROUPS,
  type FitMode,
  type ParallaxConfig,
  type ParallaxStyle,
  type SceneTransition,
  type SingleConfig,
  type SizePreset,
  type SlideshowConfig,
  type SlideshowEffect,
  type SourceAsset,
} from "@/lib/studio-state"
import { cn } from "@/lib/utils"

function FrameSection({
  sizePreset,
  width,
  height,
  fit,
  radius,
  bg,
  onChange,
}: {
  sizePreset: SizePreset
  width: number
  height: number
  fit: FitMode
  radius: number
  bg: string
  onChange: (patch: {
    sizePreset?: SizePreset
    width?: number
    height?: number
    fit?: FitMode
    radius?: number
    bg?: string
  }) => void
}) {
  return (
    <div className="space-y-3">
      <span className="block text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
        Frame &amp; Canvas
      </span>

      <div className="grid grid-cols-2 gap-2.5">
        <div className="space-y-1">
          <Label className="text-xs text-muted-foreground">Aspect / Size</Label>
          <Select
            value={sizePreset}
            onValueChange={(v) => {
              if (!v) return
              const preset = v as SizePreset
              if (preset !== "custom") {
                const d = SIZE_PRESETS[preset]
                onChange({ sizePreset: preset, width: d.width, height: d.height })
              } else {
                onChange({ sizePreset: "custom" })
              }
            }}
          >
            <SelectTrigger className="h-8 w-full rounded-lg border-border bg-input text-xs">
              <SelectValue>
                {sizePreset === "custom" ? `${width}×${height}` : SIZE_PRESETS[sizePreset].short}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="wide">{SIZE_PRESETS.wide.label}</SelectItem>
              <SelectItem value="banner">{SIZE_PRESETS.banner.label}</SelectItem>
              <SelectItem value="card">{SIZE_PRESETS.card.label}</SelectItem>
              <SelectItem value="square">{SIZE_PRESETS.square.label}</SelectItem>
              <SelectItem value="custom">Custom size…</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1">
          <Label className="text-xs text-muted-foreground">Image Fit</Label>
          <Select
            value={fit}
            onValueChange={(v) => {
              if (v) onChange({ fit: v as FitMode })
            }}
          >
            <SelectTrigger className="h-8 w-full rounded-lg border-border bg-input text-xs">
              <SelectValue>{fit === "cover" ? "Cover" : "Contain"}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="cover">Cover (crop)</SelectItem>
              <SelectItem value="contain">Contain (fit)</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {sizePreset === "custom" && (
        <div className="grid grid-cols-2 gap-2.5">
          <div className="space-y-1">
            <Label htmlFor="frame-w" className="text-xs text-muted-foreground">
              Width (px)
            </Label>
            <Input
              id="frame-w"
              type="number"
              min={160}
              max={1920}
              value={width}
              onChange={(e) =>
                onChange({ width: Math.max(160, Math.min(1920, Number(e.target.value) || 800)) })
              }
              className="h-8 rounded-lg border-border bg-input font-mono text-xs"
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="frame-h" className="text-xs text-muted-foreground">
              Height (px)
            </Label>
            <Input
              id="frame-h"
              type="number"
              min={90}
              max={1080}
              value={height}
              onChange={(e) =>
                onChange({ height: Math.max(90, Math.min(1080, Number(e.target.value) || 450)) })
              }
              className="h-8 rounded-lg border-border bg-input font-mono text-xs"
            />
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 gap-2.5">
        <div className="space-y-1">
          <Label className="text-xs text-muted-foreground">Radius</Label>
          <Select
            value={String(radius)}
            onValueChange={(v) => {
              if (v !== null) onChange({ radius: Number(v) })
            }}
          >
            <SelectTrigger className="h-8 w-full rounded-lg border-border bg-input text-xs">
              <SelectValue>{`${radius}px`}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="0">0px (Sharp)</SelectItem>
              <SelectItem value="8">8px (Subtle)</SelectItem>
              <SelectItem value="12">12px (Default)</SelectItem>
              <SelectItem value="20">20px (Large)</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1">
          <Label htmlFor="frame-bg" className="text-xs text-muted-foreground">
            Fill color
          </Label>
          <div className="flex items-center gap-1.5">
            <span
              className="size-8 shrink-0 rounded-lg border"
              style={{
                backgroundColor: /^[0-9a-fA-F]{3}$|^[0-9a-fA-F]{6}$/.test(bg) ? `#${bg}` : "#0d1117",
              }}
            />
            <Input
              id="frame-bg"
              value={bg}
              onChange={(e) => onChange({ bg: e.target.value.replace(/^#/, "").slice(0, 6) })}
              placeholder="0d1117"
              className="h-8 rounded-lg border-border bg-input font-mono text-xs"
            />
          </div>
        </div>
      </div>
    </div>
  )
}

export function ParallaxInspector({
  config,
  availableScenes,
  onChange,
}: {
  config: ParallaxConfig
  availableScenes: string[]
  onChange: (patch: Partial<ParallaxConfig>) => void
}) {
  const cycleSec = Math.max(3, config.duration * 3)
  const activeStyle = PARALLAX_STYLES.find((s) => s.value === config.style) ?? PARALLAX_STYLES[0]
  const isScroll = config.style === "parallax-scroll" || config.style === "parallax-vscroll"
  const hasMultiScenes = availableScenes.length > 1

  return (
    <div className="space-y-4">
      {/* Multi-Scene Switcher (automatically shown when folder contains scene subdirectories!) */}
      {hasMultiScenes && (
        <>
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                Scenes ({availableScenes.length})
              </span>
              <span className="font-mono text-[10px] text-primary">
                {config.selectedScene
                  ? "Pinned"
                  : config.scenes > 1
                    ? `Cycling ${Math.min(config.scenes, availableScenes.length)}`
                    : "Random"}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => onChange({ selectedScene: "", scenes: 1 })}
                className={cn(
                  "h-8 rounded-lg border text-xs font-medium transition-colors",
                  !config.selectedScene && config.scenes === 1
                    ? "border-primary/50 bg-secondary text-foreground"
                    : "border-border bg-input/50 text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                Random scene
              </button>
              <button
                type="button"
                onClick={() =>
                  onChange({ selectedScene: "", scenes: Math.min(4, availableScenes.length) })
                }
                className={cn(
                  "h-8 rounded-lg border text-xs font-medium transition-colors",
                  !config.selectedScene && config.scenes > 1
                    ? "border-primary/50 bg-secondary text-foreground"
                    : "border-border bg-input/50 text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                Cycle all ({Math.min(4, availableScenes.length)})
              </button>
            </div>

            {/* Individual scene pills */}
            <div className="flex flex-wrap gap-1">
              {availableScenes.map((sc) => {
                const pinned = config.selectedScene === sc
                return (
                  <button
                    key={sc}
                    type="button"
                    onClick={() =>
                      onChange({ selectedScene: pinned ? "" : sc, scenes: pinned ? 1 : 1 })
                    }
                    className={cn(
                      "rounded-md border px-2 py-0.5 font-mono text-[10px] transition-colors",
                      pinned
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-input text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {sc}
                  </button>
                )
              })}
            </div>

            {!config.selectedScene && config.scenes > 1 && (
              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">Scene transition</Label>
                <Select
                  value={config.sceneTransition}
                  onValueChange={(v) => {
                    if (v) onChange({ sceneTransition: v as SceneTransition })
                  }}
                >
                  <SelectTrigger className="h-8 w-full rounded-lg border-border bg-input text-xs">
                    <SelectValue>
                      {config.sceneTransition === "none"
                        ? "Cut (None)"
                        : config.sceneTransition.charAt(0).toUpperCase() +
                          config.sceneTransition.slice(1)}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="fade">Fade</SelectItem>
                    <SelectItem value="wipe">Wipe Curtain</SelectItem>
                    <SelectItem value="iris">Iris Circle</SelectItem>
                    <SelectItem value="none">Cut (None)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>
          <Separator />
        </>
      )}

      <div className="space-y-3">
        <span className="block text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
          Parallax Camera
        </span>

        {/* All 8 Parallax Motion Styles */}
        <div className="space-y-1">
          <Label className="text-xs text-muted-foreground">Motion style</Label>
          <Select
            value={config.style}
            onValueChange={(v) => {
              if (v) onChange({ style: v as ParallaxStyle })
            }}
          >
            <SelectTrigger className="h-8 w-full rounded-lg border-border bg-input text-xs">
              <SelectValue>{activeStyle.label}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              {PARALLAX_STYLES.map((s) => (
                <SelectItem key={s.value} value={s.value}>
                  {s.label} — {s.desc}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Depth Intensity slider */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <Label htmlFor="plx-intensity" className="text-muted-foreground">
              {isScroll ? "Scroll speed" : "Depth intensity"}
            </Label>
            <span className="font-mono text-[11px] font-medium text-foreground">
              {config.intensity.toFixed(2)}×
            </span>
          </div>
          <input
            id="plx-intensity"
            type="range"
            min={0.25}
            max={2}
            step={0.25}
            value={config.intensity}
            onChange={(e) => onChange({ intensity: Number(e.target.value) })}
            className="studio-range w-full"
          />
        </div>

        {/* Cycle Speed slider */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <Label htmlFor="plx-speed" className="text-muted-foreground">
              Cycle duration
            </Label>
            <span className="font-mono text-[11px] font-medium text-foreground">
              {cycleSec}s loop
            </span>
          </div>
          <input
            id="plx-speed"
            type="range"
            min={1}
            max={8}
            step={1}
            value={config.duration}
            onChange={(e) => onChange({ duration: Number(e.target.value) })}
            className="studio-range w-full"
          />
        </div>

        {!isScroll && (
          <label className="flex cursor-pointer items-center gap-2 pt-0.5 text-xs">
            <Checkbox
              checked={config.hud}
              onCheckedChange={(checked) => onChange({ hud: Boolean(checked) })}
            />
            <span>Float HUD / overlay layers</span>
          </label>
        )}
      </div>

      <Separator />

      <FrameSection
        sizePreset={config.sizePreset}
        width={config.width}
        height={config.height}
        fit={config.fit}
        radius={config.radius}
        bg={config.bg}
        onChange={onChange}
      />
    </div>
  )
}

export function SlideshowInspector({
  config,
  onChange,
}: {
  config: SlideshowConfig
  onChange: (patch: Partial<SlideshowConfig>) => void
}) {
  const activeEffectLabel =
    ALL_SLIDESHOW_EFFECTS.find((e) => e.value === config.effect)?.label ?? "Fade"
  const totalLoop = config.count * config.duration

  return (
    <div className="space-y-4">
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
            Animation
          </span>
          <span className="font-mono text-[10px] text-muted-foreground">
            {totalLoop}s cycle
          </span>
        </div>

        {/* Categorized Transition Picker */}
        <div className="space-y-1">
          <Label className="text-xs text-muted-foreground">Transition</Label>
          <Select
            value={config.effect}
            onValueChange={(v) => {
              if (v) onChange({ effect: v as SlideshowEffect })
            }}
          >
            <SelectTrigger className="h-8 w-full rounded-lg border-border bg-input text-xs">
              <SelectValue>{activeEffectLabel}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              {SLIDESHOW_EFFECT_GROUPS.map((grp) => (
                <SelectGroup key={grp.group}>
                  <SelectLabel>{grp.group}</SelectLabel>
                  {grp.items.map((item) => (
                    <SelectItem key={item.value} value={item.value}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectGroup>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Slides & Duration */}
        <div className="grid grid-cols-2 gap-2.5">
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Slides</Label>
            <Select
              value={String(config.count)}
              onValueChange={(v) => {
                if (v) onChange({ count: Number(v) })
              }}
            >
              <SelectTrigger className="h-8 w-full rounded-lg border-border bg-input text-xs">
                <SelectValue>{`${config.count} slides`}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                {[2, 3, 4, 5, 6, 7, 8].map((n) => (
                  <SelectItem key={n} value={String(n)}>
                    {n} slides
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Per slide</Label>
            <Select
              value={String(config.duration)}
              onValueChange={(v) => {
                if (v) onChange({ duration: Number(v) })
              }}
            >
              <SelectTrigger className="h-8 w-full rounded-lg border-border bg-input text-xs">
                <SelectValue>{`${config.duration}s`}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                {[1, 2, 3, 4, 5, 8, 10].map((sec) => (
                  <SelectItem key={sec} value={String(sec)}>
                    {sec}s / slide
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      <Separator />

      <FrameSection
        sizePreset={config.sizePreset}
        width={config.width}
        height={config.height}
        fit={config.fit}
        radius={config.radius}
        bg={config.bg}
        onChange={onChange}
      />

      <Separator />

      <div className="space-y-2.5">
        <span className="block text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
          Overlays &amp; Order
        </span>
        <div className="grid grid-cols-2 gap-y-2.5">
          <label className="flex cursor-pointer items-center gap-2 text-xs">
            <Checkbox
              checked={config.dots}
              onCheckedChange={(checked) => onChange({ dots: Boolean(checked) })}
            />
            <span>Dots</span>
          </label>
          <label className="flex cursor-pointer items-center gap-2 text-xs">
            <Checkbox
              checked={config.bar}
              onCheckedChange={(checked) => onChange({ bar: Boolean(checked) })}
            />
            <span>Progress bar</span>
          </label>
          <label className="flex cursor-pointer items-center gap-2 text-xs">
            <Checkbox
              checked={config.caption}
              onCheckedChange={(checked) => onChange({ caption: Boolean(checked) })}
            />
            <span>Caption</span>
          </label>
          <label className="flex cursor-pointer items-center gap-2 text-xs">
            <Checkbox
              checked={config.shuffle}
              onCheckedChange={(checked) => onChange({ shuffle: Boolean(checked) })}
            />
            <span>Shuffle</span>
          </label>
        </div>
      </div>
    </div>
  )
}

export function SingleInspector({
  config,
  assets,
  onChange,
}: {
  config: SingleConfig
  assets: SourceAsset[]
  onChange: (patch: Partial<SingleConfig>) => void
}) {
  const pinnedAsset =
    config.pinnedIndex !== null && assets[config.pinnedIndex] ? assets[config.pinnedIndex] : null

  return (
    <div className="space-y-4">
      <div className="space-y-2.5">
        <span className="block text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
          Selection
        </span>

        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => onChange({ pinnedIndex: null })}
            className={cn(
              "h-8 rounded-lg border text-xs font-medium transition-colors",
              config.pinnedIndex === null
                ? "border-primary/50 bg-secondary text-foreground"
                : "border-border bg-input/50 text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
          >
            Random
          </button>
          <button
            type="button"
            onClick={() => onChange({ pinnedIndex: config.pinnedIndex ?? 0 })}
            className={cn(
              "h-8 rounded-lg border text-xs font-medium transition-colors",
              config.pinnedIndex !== null
                ? "border-primary/50 bg-secondary text-foreground"
                : "border-border bg-input/50 text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
          >
            Pinned index
          </button>
        </div>

        {config.pinnedIndex !== null ? (
          <div className="rounded-lg border bg-input px-3 py-2 text-[11px] text-muted-foreground">
            Pinned to <code className="font-mono text-foreground">index={config.pinnedIndex}</code>
            {pinnedAsset ? ` (${pinnedAsset.name})` : ""}. Click any image below to change.
          </div>
        ) : (
          <p className="text-[11px] text-muted-foreground">
            Picks a fresh random image on each README load. Click any thumbnail below to pin a specific one.
          </p>
        )}
      </div>

      <Separator />

      <div className="space-y-2.5">
        <span className="block text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
          Delivery
        </span>

        <div className="space-y-2">
          <label className="flex cursor-pointer items-center gap-2 text-xs">
            <Checkbox
              checked={config.redirect}
              onCheckedChange={(checked) => onChange({ redirect: Boolean(checked) })}
            />
            <span>HTTP 302 Redirect instead of stream</span>
          </label>
          {config.source.kind !== "urls" && (
            <label className="flex cursor-pointer items-center gap-2 text-xs">
              <Checkbox
                checked={config.nocache}
                onCheckedChange={(checked) => onChange({ nocache: Boolean(checked) })}
              />
              <span>Bypass folder cache (?nocache=1)</span>
            </label>
          )}
        </div>

        <p className="rounded-lg border bg-input px-3 py-2 text-[11px] leading-relaxed text-muted-foreground">
          Default mode streams raw image bytes directly with zero re-encoding and{" "}
          <code className="font-mono text-foreground">no-cache</code> headers for GitHub Camo.
        </p>
      </div>
    </div>
  )
}
