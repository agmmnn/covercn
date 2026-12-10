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
  DATA_ART_STYLES,
  FRAME_OPTIONS,
  FX_OPTIONS,
  GENERATE_PATTERNS,
  KINETIC_STYLES,
  PARALLAX_STYLES,
  SIZE_PRESETS,
  SLIDESHOW_EFFECT_GROUPS,
  THEME_OPTIONS,
  type CoverFrame,
  type CoverFx,
  type CoverTheme,
  type DataArtConfig,
  type DataArtStyle,
  type FitMode,
  type GenerateConfig,
  type GeneratePattern,
  type KineticConfig,
  type KineticStyle,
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

function FxFrameSection({
  fx,
  frame,
  onChange,
}: {
  fx: CoverFx[]
  frame: CoverFrame
  onChange: (patch: { fx?: CoverFx[]; frame?: CoverFrame }) => void
}) {
  const toggleFx = (item: CoverFx) => {
    const exists = fx.includes(item)
    onChange({ fx: exists ? fx.filter((x) => x !== item) : [...fx, item] })
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
          FX &amp; Mockup Frame
        </span>
        {fx.length > 0 && (
          <button
            type="button"
            onClick={() => onChange({ fx: [] })}
            className="text-[10px] text-muted-foreground underline underline-offset-2 hover:text-foreground"
          >
            Clear ({fx.length})
          </button>
        )}
      </div>

      <div className="flex flex-wrap gap-1.5">
        {FX_OPTIONS.map((item) => {
          const active = fx.includes(item.value)
          return (
            <button
              key={item.value}
              type="button"
              onClick={() => toggleFx(item.value)}
              className={cn(
                "rounded-md border px-2 py-1 text-[11px] font-medium transition-colors",
                active
                  ? "border-primary/60 bg-secondary text-foreground"
                  : "border-border bg-input/50 text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              {item.label}
            </button>
          )
        })}
      </div>

      <div className="space-y-1">
        <Label className="text-xs text-muted-foreground">Frame Chrome</Label>
        <Select
          value={frame}
          onValueChange={(v) => {
            if (v) onChange({ frame: v as CoverFrame })
          }}
        >
          <SelectTrigger className="h-8 w-full rounded-lg border-border bg-input text-xs">
            <SelectValue>
              {FRAME_OPTIONS.find((f) => f.value === frame)?.label ?? "None"}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            {FRAME_OPTIONS.map((f) => (
              <SelectItem key={f.value} value={f.value}>
                {f.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  )
}

function ThemePicker({
  value,
  onChange,
}: {
  value: CoverTheme
  onChange: (theme: CoverTheme) => void
}) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs text-muted-foreground">Theme Palette</Label>
      <div className="grid grid-cols-4 gap-1.5">
        {THEME_OPTIONS.map((t) => {
          const active = value === t.value
          return (
            <button
              key={t.value}
              type="button"
              onClick={() => onChange(t.value)}
              className={cn(
                "flex items-center gap-1.5 rounded-lg border px-2 py-1.5 text-[11px] font-medium transition-colors",
                active
                  ? "border-primary/60 bg-secondary text-foreground"
                  : "border-border bg-input/50 text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              <span
                className="size-3 shrink-0 rounded-full border border-border/80"
                style={{ backgroundColor: t.swatch }}
              />
              <span className="truncate">{t.label}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

function SizeRadiusRow({
  sizePreset,
  width,
  height,
  radius,
  onChange,
}: {
  sizePreset: SizePreset
  width: number
  height: number
  radius: number
  onChange: (patch: { sizePreset?: SizePreset; width?: number; height?: number; radius?: number }) => void
}) {
  return (
    <div className="space-y-2.5">
      <span className="block text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
        Dimensions
      </span>
      <div className="grid grid-cols-2 gap-2.5">
        <div className="space-y-1">
          <Label className="text-xs text-muted-foreground">Size</Label>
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
              <SelectItem value="custom">Custom…</SelectItem>
            </SelectContent>
          </Select>
        </div>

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
              <SelectItem value="8">8px</SelectItem>
              <SelectItem value="12">12px (Default)</SelectItem>
              <SelectItem value="20">20px</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {sizePreset === "custom" && (
        <div className="grid grid-cols-2 gap-2.5">
          <Input
            type="number"
            min={320}
            max={1920}
            value={width}
            onChange={(e) =>
              onChange({ width: Math.max(320, Math.min(1920, Number(e.target.value) || 900)) })
            }
            placeholder="Width"
            className="h-8 rounded-lg border-border bg-input font-mono text-xs"
          />
          <Input
            type="number"
            min={140}
            max={1080}
            value={height}
            onChange={(e) =>
              onChange({ height: Math.max(140, Math.min(1080, Number(e.target.value) || 360)) })
            }
            placeholder="Height"
            className="h-8 rounded-lg border-border bg-input font-mono text-xs"
          />
        </div>
      )}
    </div>
  )
}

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

      <Separator />

      <FxFrameSection fx={config.fx} frame={config.frame} onChange={onChange} />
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

        {/* Before / After custom labels */}
        {config.effect === "compare" && (
          <div className="grid grid-cols-2 gap-2.5">
            <div className="space-y-1">
              <Label className="text-xs text-muted-foreground">Left label</Label>
              <Input
                value={config.beforeLabel}
                onChange={(e) => onChange({ beforeLabel: e.target.value })}
                placeholder="Before"
                className="h-8 rounded-lg border-border bg-input text-xs"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs text-muted-foreground">Right label</Label>
              <Input
                value={config.afterLabel}
                onChange={(e) => onChange({ afterLabel: e.target.value })}
                placeholder="After"
                className="h-8 rounded-lg border-border bg-input text-xs"
              />
            </div>
          </div>
        )}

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

      <Separator />

      <FxFrameSection fx={config.fx} frame={config.frame} onChange={onChange} />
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
          Default mode streams raw image bytes directly with zero re-encoding. Adding any FX or Frame wraps the image in a crisp SVG automatically.
        </p>
      </div>

      <Separator />

      <FxFrameSection fx={config.fx} frame={config.frame} onChange={onChange} />
    </div>
  )
}

export function GenerateInspector({
  config,
  onChange,
}: {
  config: GenerateConfig
  onChange: (patch: Partial<GenerateConfig>) => void
}) {
  const activePat = GENERATE_PATTERNS.find((p) => p.value === config.pattern) ?? GENERATE_PATTERNS[0]

  return (
    <div className="space-y-4">
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
            Procedural Pattern
          </span>
          <span className="font-mono text-[10px] text-primary">
            {config.animate ? "Dynamic" : "Static"}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          {GENERATE_PATTERNS.map((p) => {
            const active = config.pattern === p.value
            return (
              <button
                key={p.value}
                type="button"
                onClick={() => onChange({ pattern: p.value as GeneratePattern })}
                className={cn(
                  "rounded-lg border px-2.5 py-2 text-left text-xs font-medium transition-colors",
                  active
                    ? "border-primary/50 bg-secondary text-foreground"
                    : "border-border bg-input/50 text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                {p.label}
              </button>
            )
          })}
        </div>
        <p className="text-[11px] text-muted-foreground">{activePat.desc}</p>
      </div>

      <Separator />

      <div className="space-y-2.5">
        <span className="block text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
          Typography &amp; Theme
        </span>

        <div className="space-y-1">
          <Label className="text-xs text-muted-foreground">Title</Label>
          <Input
            value={config.title}
            onChange={(e) => onChange({ title: e.target.value })}
            placeholder="covercn"
            className="h-8 rounded-lg border-border bg-input text-xs"
          />
        </div>

        <div className="space-y-1">
          <Label className="text-xs text-muted-foreground">Subtitle</Label>
          <Input
            value={config.subtitle}
            onChange={(e) => onChange({ subtitle: e.target.value })}
            placeholder="Optional tagline"
            className="h-8 rounded-lg border-border bg-input text-xs"
          />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Badge Pill</Label>
            <Input
              value={config.badge}
              onChange={(e) => onChange({ badge: e.target.value })}
              placeholder="v2.0"
              className="h-8 rounded-lg border-border bg-input text-xs"
            />
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Align</Label>
            <Select
              value={config.align}
              onValueChange={(v) => {
                if (v === "center" || v === "left") onChange({ align: v })
              }}
            >
              <SelectTrigger className="h-8 w-full rounded-lg border-border bg-input text-xs">
                <SelectValue>{config.align === "center" ? "Center" : "Left"}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="center">Center</SelectItem>
                <SelectItem value="left">Left</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <ThemePicker value={config.theme} onChange={(theme) => onChange({ theme })} />

        <div className="flex items-center justify-between pt-1">
          <label className="flex cursor-pointer items-center gap-2 text-xs">
            <Checkbox
              checked={config.animate}
              onCheckedChange={(checked) => onChange({ animate: Boolean(checked) })}
            />
            <span>Animate pattern</span>
          </label>
          <Input
            value={config.accent}
            onChange={(e) => onChange({ accent: e.target.value.replace(/^#/, "").slice(0, 6) })}
            placeholder="Accent hex"
            className="h-7 w-24 rounded-lg border-border bg-input font-mono text-[11px]"
          />
        </div>
      </div>

      <Separator />

      <SizeRadiusRow
        sizePreset={config.sizePreset}
        width={config.width}
        height={config.height}
        radius={config.radius}
        onChange={onChange}
      />

      <Separator />

      <FxFrameSection fx={config.fx} frame={config.frame} onChange={onChange} />
    </div>
  )
}

const DATA_PRESETS = ["shadcn-ui/ui", "oven-sh/bun", "agmmnn/random-repo-img"]

export function DataArtInspector({
  config,
  onChange,
}: {
  config: DataArtConfig
  onChange: (patch: Partial<DataArtConfig>) => void
}) {
  const activeStyle = DATA_ART_STYLES.find((s) => s.value === config.style) ?? DATA_ART_STYLES[0]

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <span className="block text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
          GitHub Repository
        </span>
        <Input
          value={config.repoInput}
          onChange={(e) => onChange({ repoInput: e.target.value })}
          placeholder="owner/repo or https://github.com/..."
          className="h-8 rounded-lg border-border bg-input font-mono text-xs"
        />
        <div className="flex flex-wrap gap-1">
          {DATA_PRESETS.map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => onChange({ repoInput: preset })}
              className={cn(
                "rounded-md border px-2 py-0.5 font-mono text-[10px] transition-colors",
                config.repoInput === preset
                  ? "border-primary/50 bg-secondary text-foreground"
                  : "border-border bg-input/50 text-muted-foreground hover:text-foreground",
              )}
            >
              {preset}
            </button>
          ))}
        </div>
      </div>

      <Separator />

      <div className="space-y-2.5">
        <span className="block text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
          Data Visualization
        </span>
        <div className="grid grid-cols-1 gap-1.5">
          {DATA_ART_STYLES.map((s) => {
            const active = config.style === s.value
            return (
              <button
                key={s.value}
                type="button"
                onClick={() => onChange({ style: s.value as DataArtStyle })}
                className={cn(
                  "flex items-center justify-between rounded-lg border px-2.5 py-2 text-left transition-colors",
                  active
                    ? "border-primary/50 bg-secondary text-foreground"
                    : "border-border bg-input/50 text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                <span className="text-xs font-medium">{s.label}</span>
                <span className="text-[10px] opacity-80">{s.value}</span>
              </button>
            )
          })}
        </div>
        <p className="text-[11px] text-muted-foreground">{activeStyle.desc}</p>

        <ThemePicker value={config.theme} onChange={(theme) => onChange({ theme })} />

        <div className="grid grid-cols-2 gap-2 pt-1">
          <label className="flex cursor-pointer items-center gap-2 text-xs">
            <Checkbox
              checked={config.hud}
              onCheckedChange={(checked) => onChange({ hud: Boolean(checked) })}
            />
            <span>Live HUD</span>
          </label>
          <label className="flex cursor-pointer items-center gap-2 text-xs">
            <Checkbox
              checked={config.animate}
              onCheckedChange={(checked) => onChange({ animate: Boolean(checked) })}
            />
            <span>Animate</span>
          </label>
        </div>
      </div>

      <Separator />

      <SizeRadiusRow
        sizePreset={config.sizePreset}
        width={config.width}
        height={config.height}
        radius={config.radius}
        onChange={onChange}
      />

      <Separator />

      <FxFrameSection fx={config.fx} frame={config.frame} onChange={onChange} />
    </div>
  )
}

export function KineticInspector({
  config,
  onChange,
}: {
  config: KineticConfig
  onChange: (patch: Partial<KineticConfig>) => void
}) {
  const switchStyle = (next: KineticStyle) => {
    if (next === config.style) return
    if (next === "headline") {
      onChange({
        style: "headline",
        theme: "mint",
        badge: "covercn · kinetic",
        linesInput: "Edge-native.\nZero JS.\nPure SVG motion.\nBuilt for GitHub.",
      })
    } else {
      onChange({
        style: "terminal",
        theme: "obsidian",
        badge: "zsh — covercn",
        linesInput:
          "✓ Connected Cloudflare Edge Worker (0ms cold start)\n✓ Built 2.5D layered SVG · 17 transitions · 9 FX filters\n→ Ready for GitHub README via camo.githubusercontent.com",
      })
    }
  }

  return (
    <div className="space-y-4">
      <div className="space-y-2.5">
        <span className="block text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
          Kinetic Style
        </span>
        <div className="grid grid-cols-2 gap-1.5">
          {KINETIC_STYLES.map((s) => {
            const active = config.style === s.value
            return (
              <button
                key={s.value}
                type="button"
                onClick={() => switchStyle(s.value)}
                className={cn(
                  "rounded-lg border px-2.5 py-2 text-xs font-medium transition-colors",
                  active
                    ? "border-primary/50 bg-secondary text-foreground"
                    : "border-border bg-input/50 text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                {s.label}
              </button>
            )
          })}
        </div>
      </div>

      <Separator />

      <div className="space-y-2.5">
        <span className="block text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
          Content
        </span>

        {config.style === "terminal" && (
          <div className="grid grid-cols-[54px_1fr] gap-2">
            <div className="space-y-1">
              <Label className="text-xs text-muted-foreground">Prompt</Label>
              <Input
                value={config.prompt}
                onChange={(e) => onChange({ prompt: e.target.value })}
                className="h-8 rounded-lg border-border bg-input font-mono text-xs"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs text-muted-foreground">Command</Label>
              <Input
                value={config.cmd}
                onChange={(e) => onChange({ cmd: e.target.value })}
                className="h-8 rounded-lg border-border bg-input font-mono text-xs"
              />
            </div>
          </div>
        )}

        <div className="space-y-1">
          <Label className="text-xs text-muted-foreground">
            {config.style === "terminal" ? "Output lines (one per line)" : "Rotating phrases (one per line)"}
          </Label>
          <textarea
            rows={4}
            value={config.linesInput}
            onChange={(e) => onChange({ linesInput: e.target.value })}
            className="w-full rounded-lg border border-border bg-input px-2.5 py-2 font-mono text-[11px] leading-relaxed text-foreground outline-none focus:border-primary"
          />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Header / Badge</Label>
            <Input
              value={config.badge}
              onChange={(e) => onChange({ badge: e.target.value })}
              className="h-8 rounded-lg border-border bg-input text-xs"
            />
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Loop (sec)</Label>
            <Input
              type="number"
              min={3}
              max={24}
              step={0.5}
              value={config.duration}
              onChange={(e) =>
                onChange({ duration: Math.max(3, Math.min(24, Number(e.target.value) || 7.5)) })
              }
              className="h-8 rounded-lg border-border bg-input font-mono text-xs"
            />
          </div>
        </div>

        {config.style === "headline" && (
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Subtitle</Label>
            <Input
              value={config.subtitle}
              onChange={(e) => onChange({ subtitle: e.target.value })}
              className="h-8 rounded-lg border-border bg-input text-xs"
            />
          </div>
        )}

        <ThemePicker value={config.theme} onChange={(theme) => onChange({ theme })} />
      </div>

      <Separator />

      <SizeRadiusRow
        sizePreset={config.sizePreset}
        width={config.width}
        height={config.height}
        radius={config.radius}
        onChange={onChange}
      />

      <Separator />

      <FxFrameSection fx={config.fx} frame={config.frame} onChange={onChange} />
    </div>
  )
}
