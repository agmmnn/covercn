import { useMemo, useState, type CSSProperties, type ReactNode } from "react"
import { Eye, EyeOff, Pin, Repeat } from "lucide-react"

import { Dice, Segmented, Tile } from "@/components/studio/primitives"
import { SceneTransitionThumb } from "@/components/studio/thumbs"
import {
  formatBytes,
  sortLayersClient,
  type ParallaxConfig,
  type SceneTransition,
  type SourceAsset,
  type StudioMode,
} from "@/lib/studio-state"
import { cn } from "@/lib/utils"

/** Layer-aware moves first; the classic whole-frame ones after the divider. */
const SCENE_TRANSITIONS: { value: SceneTransition; label: string; note: string }[] = [
  { value: "relay", label: "Relay", note: "Front layers leave, backdrops swap, new layers rise" },
  { value: "truck", label: "Truck", note: "Camera slides sideways; near layers move further" },
  { value: "push", label: "Push", note: "Camera flies through the layers into the next scene" },
  { value: "sweep", label: "Sweep", note: "The new front object crosses and the scene changes behind it" },
  { value: "drop", label: "Drop", note: "Objects fall away, new ones land with a bounce" },
  { value: "focus", label: "Focus", note: "Old scene blurs out, new one sharpens back to front" },
  { value: "varied", label: "Varied", note: "A different layered move at each change" },
  { value: "fade", label: "Fade", note: "Whole scenes cross-fade" },
  { value: "wipe", label: "Wipe", note: "A curtain wipes across" },
  { value: "iris", label: "Iris", note: "A circle opens on the next scene" },
  { value: "none", label: "Cut", note: "Straight cut" },
]

const isHud = (name: string) => /(^|[_\-\s/])(hud|ui|overlay)([_\-\s.]|$)/i.test(name)
const sceneOf = (name: string) => (name.includes("/") ? name.split("/")[0] : "")
const fileOf = (name: string) => (name.includes("/") ? name.slice(name.indexOf("/") + 1) : name)
const extOf = (name: string) => {
  const dot = name.lastIndexOf(".")
  return dot > name.lastIndexOf("/") ? name.slice(dot + 1).toLowerCase() : ""
}
/** Matches `scene/file`, the plain file name, or a `*.ext` pattern. */
const isOff = (name: string, set: Set<string>) =>
  set.has(name.toLowerCase()) || set.has(fileOf(name).toLowerCase()) || set.has(`*.${extOf(name)}`)

/** File-type toggles, shown only when the pool mixes types (say PNG and SVG). */
function TypeFilter({
  names,
  excluded,
  onToggle,
}: {
  names: string[]
  excluded: Set<string>
  onToggle: (pattern: string) => void
}) {
  const counts = new Map<string, number>()
  for (const n of names) {
    const e = extOf(n)
    if (e) counts.set(e, (counts.get(e) ?? 0) + 1)
  }
  if (counts.size < 2) return null
  return (
    <div className="flex items-center gap-1" role="group" aria-label="File types">
      {[...counts.entries()].map(([ext, n]) => {
        const off = excluded.has(`*.${ext}`)
        return (
          <button
            key={ext}
            type="button"
            aria-pressed={!off}
            title={off ? `Include .${ext} files` : `Skip all .${ext} files`}
            onClick={() => onToggle(`*.${ext}`)}
            className={cn(
              "inline-flex h-6 items-center gap-1 rounded-full border px-2 text-[11px] font-medium uppercase transition-colors",
              off
                ? "border-dashed text-muted-foreground line-through decoration-1 hover:text-foreground"
                : "bg-muted text-foreground hover:bg-accent",
            )}
          >
            {ext}
            <span className="font-normal text-muted-foreground tabular-nums normal-case">{n}</span>
          </button>
        )
      })}
    </div>
  )
}

interface StripProps {
  mode: StudioMode
  assets: SourceAsset[]
  loading: boolean
  includedNames: string[]
  activeScenes: string[]
  excluded: string[]
  parallax: ParallaxConfig
  pinnedIndex: number | null
  shuffle: boolean
  onToggleExclude: (name: string) => void
  onClearExclusions: () => void
  onParallaxChange: (patch: Partial<ParallaxConfig>) => void
  onPin: (index: number | null) => void
  onShuffleChange: (v: boolean) => void
}

export function AssetStrip(props: StripProps) {
  const { mode, assets, loading } = props
  if (assets.length === 0) {
    return loading ? (
      <div className="rounded-2xl border bg-card px-4 py-6 text-center text-xs text-muted-foreground">Reading your source</div>
    ) : null
  }
  if (mode === "parallax") return <ParallaxStrip {...props} />
  return <ImageStrip {...props} />
}

/* ───────────────────────────── Parallax ───────────────────────────── */

function ParallaxStrip({
  assets,
  includedNames,
  activeScenes,
  excluded,
  parallax,
  onToggleExclude,
  onClearExclusions,
  onParallaxChange,
}: StripProps) {
  const excludedSet = useMemo(() => new Set(excluded.map((n) => n.toLowerCase())), [excluded])

  const scenes = useMemo(() => {
    const map = new Map<string, SourceAsset[]>()
    for (const a of assets) {
      const sc = sceneOf(a.name)
      map.set(sc, [...(map.get(sc) ?? []), a])
    }
    return [...map.entries()].map(([name, layers]) => ({ name, layers: sortLayersClient(layers) }))
  }, [assets])

  const multi = scenes.length > 1 || (scenes[0] && scenes[0].name !== "")
  const cycleCount = Math.min(4, scenes.length)
  const choice = parallax.selectedScene ? "pinned" : parallax.scenes > 1 ? "cycle" : "random"

  // Which scene's layers to show: the pinned one, else one that's in the current render.
  const rendered = activeScenes.filter((s) => scenes.some((x) => x.name === s))
  const [inspect, setInspect] = useState("")
  const focusName =
    parallax.selectedScene ||
    (rendered.includes(inspect) ? inspect : rendered[0]) ||
    scenes[0]?.name ||
    ""
  const focus = scenes.find((s) => s.name === focusName) ?? scenes[0]

  const includedSet = new Set(includedNames.map((n) => n.toLowerCase()))
  const sceneLayers = focus ? focus.layers.filter((l) => !isHud(l.name)) : []

  return (
    <div className="overflow-hidden rounded-2xl border bg-card">
      {multi && (
        <div className="border-b p-3">
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-[13px] font-medium">
              Scenes <span className="font-normal text-muted-foreground tabular-nums">{scenes.length}</span>
            </h3>
            {choice === "cycle" && (
              <span className="text-xs text-muted-foreground">
                {SCENE_TRANSITIONS.find((t) => t.value === parallax.sceneTransition)?.note}
              </span>
            )}
          </div>

          {choice === "cycle" && (
            <div className="no-scrollbar -mx-1.5 -mt-1.5 mb-0.5 flex items-start gap-1 overflow-x-auto p-1.5">
              {SCENE_TRANSITIONS.map((t, i) => (
                <div key={t.value} className="flex shrink-0 items-start">
                  {i === SCENE_TRANSITIONS.findIndex((x) => x.value === "fade") && <span className="mx-1.5 mt-2 h-8 w-px bg-border" aria-hidden="true" />}
                  <div className="w-[76px]">
                    <Tile
                      label={t.label}
                      title={t.note}
                      selected={parallax.sceneTransition === t.value}
                      onClick={() => onParallaxChange({ sceneTransition: t.value })}
                      thumb={(live) => <SceneTransitionThumb value={t.value} live={live} />}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="no-scrollbar -m-1.5 flex gap-2 overflow-x-auto p-1.5">
            <ChoiceCard
              selected={choice === "random"}
              onClick={() => onParallaxChange({ selectedScene: "", scenes: 1 })}
              title="Any scene"
              note="Changes every view"
              art={<Dice size={30} face={5} />}
            />
            <ChoiceCard
              selected={choice === "cycle"}
              onClick={() => onParallaxChange({ selectedScene: "", scenes: cycleCount })}
              title={`Cycle ${cycleCount}`}
              note="All in one loop"
              art={<Repeat className="size-7 text-foreground" strokeWidth={1.75} />}
            />
            {scenes.map((sc) => {
              const pinned = parallax.selectedScene === sc.name
              const live = rendered.includes(sc.name)
              return (
                <button
                  key={sc.name}
                  type="button"
                  aria-pressed={pinned}
                  onClick={() => {
                    onParallaxChange({ selectedScene: pinned ? "" : sc.name, scenes: 1 })
                    setInspect(sc.name)
                  }}
                  title={pinned ? `Unpin ${sc.name}` : `Always show ${sc.name}`}
                  className={cn(
                    "group relative w-[168px] shrink-0 rounded-xl p-1 text-left transition-colors",
                    pinned ? "bg-cobalt-soft ring-[1.5px] ring-cobalt ring-inset" : "hover:bg-muted",
                  )}
                >
                  <SceneComposite layers={sc.layers} excluded={excludedSet} live={pinned} />
                  <span className="flex items-center gap-1.5 px-1 pt-1.5 pb-0.5 text-xs">
                    {pinned && <Pin className="size-3 shrink-0 text-cobalt" />}
                    <span className={cn("truncate", pinned ? "font-medium" : "text-muted-foreground group-hover:text-foreground")}>
                      {sc.name}
                    </span>
                    {live && !pinned && (
                      <span className="ml-auto size-1.5 shrink-0 rounded-full bg-cobalt" title="In the current preview" />
                    )}
                  </span>
                </button>
              )
            })}
          </div>
        </div>
      )}

      {focus && (
        <div className="p-3">
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-[13px] font-medium">
              Layers{" "}
              <span className="font-normal text-muted-foreground">
                {multi ? `in ${focus.name}, back to front` : "back to front"}
              </span>
            </h3>
            <div className="flex flex-wrap items-center gap-2">
              <TypeFilter names={focus.layers.map((l) => l.name)} excluded={excludedSet} onToggle={onToggleExclude} />
              {!parallax.selectedScene && rendered.length > 1 && (
                <Segmented
                  size="sm"
                  value={focus.name}
                  onChange={setInspect}
                  options={rendered.map((s) => ({ value: s, label: s.replace(/^blender-/, "") }))}
                />
              )}
              {excluded.length > 0 && (
                <button type="button" onClick={onClearExclusions} className="text-xs text-cobalt hover:underline">
                  Show all {excluded.length} hidden
                </button>
              )}
            </div>
          </div>

          <div className="no-scrollbar -m-1.5 flex gap-2 overflow-x-auto p-1.5">
            {focus.layers.map((layer, i) => {
              const off = isOff(layer.name, excludedSet)
              const hud = isHud(layer.name)
              const rank = sceneLayers.findIndex((l) => l.name === layer.name)
              const depth = sceneLayers.length > 1 ? rank / (sceneLayers.length - 1) : 0.5
              const shift = Math.max(2, Math.round(parallax.width * (0.004 + depth * 0.028 * parallax.intensity)))
              const visibleCount = focus.layers.filter((l) => !isOff(l.name, excludedSet)).length
              const canHide = off || visibleCount > 1
              const inCover = includedSet.size === 0 || includedSet.has(layer.name.toLowerCase())
              return (
                <LayerCard
                  key={layer.name}
                  asset={layer}
                  name={fileOf(layer.name)}
                  role={hud ? "Overlay" : i === 0 ? "Back" : rank === sceneLayers.length - 1 ? "Front" : `Layer ${i + 1}`}
                  meta={off ? "Hidden" : hud ? "Stays still" : `Moves ${shift}px`}
                  off={off}
                  dim={!off && !inCover}
                  canToggle={canHide}
                  onToggle={() => onToggleExclude(layer.name)}
                />
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}

function ChoiceCard({
  selected,
  onClick,
  title,
  note,
  art,
}: {
  selected: boolean
  onClick: () => void
  title: string
  note: string
  art: ReactNode
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={cn(
        "group flex w-[132px] shrink-0 flex-col rounded-xl p-1 text-left transition-colors",
        selected ? "bg-cobalt-soft ring-[1.5px] ring-cobalt ring-inset" : "hover:bg-muted",
      )}
    >
      <span className="flex aspect-[16/10] w-full items-center justify-center rounded-[9px] bg-muted">
        {art}
      </span>
      <span className={cn("truncate px-1 pt-1.5 text-xs", selected ? "font-medium" : "text-muted-foreground group-hover:text-foreground")}>
        {title}
      </span>
      <span className="truncate px-1 pb-0.5 text-[11px] text-muted-foreground">{note}</span>
    </button>
  )
}

/** A scene drawn from its own layers, stacked back to front; it drifts on hover. */
function SceneComposite({ layers, excluded, live }: { layers: SourceAsset[]; excluded: Set<string>; live?: boolean }) {
  const visible = layers.filter(
    (l) => !isOff(l.name, excluded),
  )
  return (
    <span className={cn("relative block aspect-[16/10] w-full overflow-hidden rounded-[9px] bg-muted", live && "scene-live")}>
      {visible.map((l, i) => (
        <img
          key={l.name}
          src={l.downloadUrl}
          alt=""
          loading="lazy"
          className="scene-layer absolute inset-0 size-full object-cover"
          style={{ "--depth": isHud(l.name) ? 0 : i / Math.max(1, visible.length - 1) } as CSSProperties}
        />
      ))}
    </span>
  )
}

function LayerCard({
  asset,
  name,
  role,
  meta,
  off,
  dim,
  canToggle,
  onToggle,
  onClick,
  selected,
  badge,
}: {
  asset: SourceAsset
  name: string
  role?: string
  meta: string
  off: boolean
  dim?: boolean
  canToggle: boolean
  onToggle: () => void
  onClick?: () => void
  selected?: boolean
  badge?: ReactNode
}) {
  return (
    <div
      className={cn(
        "group relative w-[132px] shrink-0 rounded-xl p-1 transition-colors",
        selected ? "bg-cobalt-soft ring-[1.5px] ring-cobalt ring-inset" : "hover:bg-muted",
        onClick && "cursor-pointer",
      )}
      onClick={onClick}
    >
      <div className={cn("checkerboard-bg relative aspect-[16/10] overflow-hidden rounded-[9px] border", off && "opacity-35")}>
        <img src={asset.downloadUrl} alt={name} loading="lazy" className="size-full object-contain" />
        {badge && <span className="absolute top-1 left-1">{badge}</span>}
        <button
          type="button"
          disabled={!canToggle}
          onClick={(e) => {
            e.stopPropagation()
            onToggle()
          }}
          title={off ? `Show ${name}` : canToggle ? `Hide ${name}` : "Keep at least one visible"}
          aria-label={off ? `Show ${name}` : `Hide ${name}`}
          className={cn(
            "absolute top-1 right-1 inline-flex size-6 items-center justify-center rounded-md bg-card/90 text-muted-foreground shadow-sm backdrop-blur transition-opacity hover:text-foreground disabled:opacity-0",
            !off && "opacity-0 group-hover:opacity-100 focus-visible:opacity-100",
          )}
        >
          {off ? <EyeOff className="size-3" /> : <Eye className="size-3" />}
        </button>
      </div>
      <div className={cn("px-1 pt-1.5 pb-0.5", (off || dim) && "opacity-55")}>
        <div className="flex items-baseline justify-between gap-1 text-xs">
          <span className="truncate font-medium" title={name}>
            {role ?? name}
          </span>
        </div>
        <div className="flex items-baseline justify-between gap-1 text-[11px] text-muted-foreground">
          <span className="truncate">{role ? name : formatBytes(asset.size)}</span>
          <span className="shrink-0 tabular-nums">{meta}</span>
        </div>
      </div>
    </div>
  )
}

/* ───────────────────────── Slideshow / single ───────────────────────── */

function ImageStrip({
  mode,
  assets,
  includedNames,
  excluded,
  pinnedIndex,
  shuffle,
  onToggleExclude,
  onClearExclusions,
  onPin,
  onShuffleChange,
}: StripProps) {
  const excludedSet = new Set(excluded.map((n) => n.toLowerCase()))
  const order = new Map(includedNames.map((n, i) => [n.toLowerCase(), i]))
  const visible = assets.filter((a) => !isOff(a.name, excludedSet)).length
  const single = mode === "single"

  return (
    <div className="rounded-2xl border bg-card p-3">
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-[13px] font-medium">
          Images{" "}
          <span className="font-normal text-muted-foreground tabular-nums">
            {single
              ? pinnedIndex === null
                ? `${visible} in the draw`
                : "one pinned"
              : `${includedNames.length} of ${visible} in this roll`}
          </span>
        </h3>
        <div className="flex flex-wrap items-center gap-3">
          <TypeFilter names={assets.map((a) => a.name)} excluded={excludedSet} onToggle={onToggleExclude} />
          {excluded.length > 0 && (
            <button type="button" onClick={onClearExclusions} className="text-xs text-cobalt hover:underline">
              Show all {excluded.length} hidden
            </button>
          )}
          {!single && (
            <Segmented
              size="sm"
              value={shuffle ? "shuffle" : "order"}
              onChange={(v) => onShuffleChange(v === "shuffle")}
              options={[
                { value: "order", label: "In order" },
                {
                  value: "shuffle",
                  label: (
                    <>
                      <Dice size={12} face={3} />
                      Shuffled
                    </>
                  ),
                },
              ]}
            />
          )}
        </div>
      </div>

      <div className="no-scrollbar -m-1.5 flex gap-2 overflow-x-auto p-1.5">
        {single && (
          <ChoiceCard
            selected={pinnedIndex === null}
            onClick={() => onPin(null)}
            title="Random"
            note="Changes every view"
            art={<Dice size={30} face={6} />}
          />
        )}
        {assets.map((a, idx) => {
          const off = isOff(a.name, excludedSet)
          const pos = order.get(a.name.toLowerCase())
          const pinned = single && pinnedIndex === idx
          return (
            <LayerCard
              key={a.name}
              asset={a}
              name={a.name}
              meta={off ? "Hidden" : single ? (pinned ? "Pinned" : "") : pos !== undefined ? `#${pos + 1}` : ""}
              off={off}
              dim={!single && pos === undefined}
              canToggle={off || visible > 1}
              onToggle={() => onToggleExclude(a.name)}
              selected={pinned}
              onClick={single && !off ? () => onPin(pinned ? null : idx) : undefined}
              badge={
                !single && pos !== undefined && !off ? (
                  <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-md bg-foreground px-1 text-[11px] font-medium text-background tabular-nums">
                    {pos + 1}
                  </span>
                ) : pinned ? (
                  <span className="inline-flex size-5 items-center justify-center rounded-md bg-cobalt text-white">
                    <Pin className="size-3" />
                  </span>
                ) : null
              }
            />
          )
        })}
      </div>
    </div>
  )
}
