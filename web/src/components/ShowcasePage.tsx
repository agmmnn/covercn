import { useMemo, useState } from "react"
import { ArrowUpRight, Check, Copy, SlidersHorizontal, Sparkles } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  buildStudioOutput,
  INITIAL_STUDIO_STATE,
  type StudioState,
} from "@/lib/studio-state"
import { cn } from "@/lib/utils"

type ShowcaseCategory =
  | "all"
  | "parallax"
  | "generate"
  | "data"
  | "kinetic"
  | "layouts"
  | "fx"

interface ShowcaseItem {
  id: string
  category: Exclude<ShowcaseCategory, "all">
  title: string
  description: string
  tags: string[]
  featured?: boolean
  state: StudioState
}

const CATEGORIES: { id: ShowcaseCategory; label: string }[] = [
  { id: "all", label: "All" },
  { id: "parallax", label: "Parallax" },
  { id: "generate", label: "Procedural" },
  { id: "data", label: "Data Art" },
  { id: "kinetic", label: "Kinetic" },
  { id: "layouts", label: "Layouts" },
  { id: "fx", label: "FX & Frames" },
]

function makeState(patch: {
  mode: StudioState["mode"]
  parallax?: Partial<StudioState["parallax"]>
  slideshow?: Partial<StudioState["slideshow"]>
  generate?: Partial<StudioState["generate"]>
  data?: Partial<StudioState["data"]>
  kinetic?: Partial<StudioState["kinetic"]>
  single?: Partial<StudioState["single"]>
}): StudioState {
  return {
    mode: patch.mode,
    parallax: { ...INITIAL_STUDIO_STATE.parallax, ...patch.parallax },
    slideshow: { ...INITIAL_STUDIO_STATE.slideshow, ...patch.slideshow },
    generate: { ...INITIAL_STUDIO_STATE.generate, ...patch.generate },
    data: { ...INITIAL_STUDIO_STATE.data, ...patch.data },
    kinetic: { ...INITIAL_STUDIO_STATE.kinetic, ...patch.kinetic },
    single: { ...INITIAL_STUDIO_STATE.single, ...patch.single },
  }
}

const SHOWCASE_ITEMS: ShowcaseItem[] = [
  {
    id: "parallax-4-scenes",
    category: "parallax",
    featured: true,
    title: "4-Scene 2.5D Parallax World",
    description: "20 WebP depth layers across 4 worlds cycling inside one GitHub Camo-ready SVG.",
    tags: ["parallax", "scenes=4", "20 layers"],
    state: makeState({
      mode: "parallax",
      parallax: { style: "parallax", scenes: 4, selectedScene: "", sceneTransition: "relay" },
    }),
  },
  {
    id: "generate-topo-mint",
    category: "generate",
    featured: true,
    title: "Topographic Mint Header",
    description: "Zero-asset procedural contour banner with flowing emerald elevation lines.",
    tags: ["generate", "topo", "mint"],
    state: makeState({
      mode: "generate",
      generate: {
        pattern: "topo",
        theme: "mint",
        title: "covercn",
        subtitle: "Dynamic SVG covers, 2.5D parallax & procedural headers for GitHub",
        badge: "v2.0 · edge-native",
      },
    }),
  },
  {
    id: "data-skyline-shadcn",
    category: "data",
    title: "Live Commit Skyline",
    description: "52-week GitHub commit activity rendered as a 3-layer parallax mountain range.",
    tags: ["data", "skyline", "shadcn-ui/ui"],
    state: makeState({
      mode: "data",
      data: { repoInput: "shadcn-ui/ui", style: "skyline", theme: "dark", hud: true },
    }),
  },
  {
    id: "kinetic-terminal",
    category: "kinetic",
    title: "Animated CLI Terminal",
    description: "Pure CSS steps() typewriter demo with staggered output lines (~4 KB SVG).",
    tags: ["kinetic", "terminal", "zero-gif"],
    state: makeState({
      mode: "kinetic",
      kinetic: {
        style: "terminal",
        theme: "obsidian",
        cmd: "bunx covercn init --mode parallax",
        badge: "zsh — covercn",
      },
    }),
  },
  {
    id: "generate-circuit-blueprint",
    category: "generate",
    title: "PCB Circuit + Blueprint Frame",
    description: "Animated circuit trace pulses paired with fireflies and architectural rulers.",
    tags: ["circuit", "fireflies", "blueprint"],
    state: makeState({
      mode: "generate",
      generate: {
        pattern: "circuit",
        theme: "obsidian",
        title: "Edge Runtime",
        subtitle: "Zero cold start · Animated SVG trace pulses",
        badge: "circuit · v2",
        fx: ["fireflies"],
        frame: "blueprint",
      },
    }),
  },
  {
    id: "data-strata-bun",
    category: "data",
    title: "Language Strata Waves",
    description: "Live repository language shares sculpted into swaying geological layers.",
    tags: ["data", "strata", "oven-sh/bun"],
    state: makeState({
      mode: "data",
      data: { repoInput: "oven-sh/bun", style: "strata", theme: "obsidian", hud: true },
    }),
  },
  {
    id: "layout-compare",
    category: "layouts",
    title: "Before / After Wipe Slider",
    description: "Smooth animated divider sweeping between two images with custom corner pills.",
    tags: ["compare", "before/after", "wipe"],
    state: makeState({
      mode: "slideshow",
      slideshow: {
        effect: "compare",
        count: 2,
        sizePreset: "wide",
        width: 900,
        height: 360,
        beforeLabel: "Before",
        afterLabel: "After",
        shuffle: false,
      },
    }),
  },
  {
    id: "layout-marquee",
    category: "layouts",
    title: "Tilted Infinite Marquee Wall",
    description: "Counter-scrolling angled screenshot showcase using zero-duplication <use>.",
    tags: ["marquee", "wall", "infinite"],
    state: makeState({
      mode: "slideshow",
      slideshow: {
        effect: "marquee",
        count: 4,
        sizePreset: "wide",
        width: 900,
        height: 360,
        shuffle: false,
      },
    }),
  },
  {
    id: "kinetic-headline",
    category: "kinetic",
    title: "Kinetic Headline Reveal",
    description: "Masked vertical phrase choreography with diagonal glossy sheen sweep.",
    tags: ["kinetic", "headline", "sheen"],
    state: makeState({
      mode: "kinetic",
      kinetic: {
        style: "headline",
        theme: "mint",
        badge: "covercn · kinetic",
        linesInput: "Edge-native.\nZero JS.\nPure SVG motion.\nBuilt for GitHub.",
        subtitle: "Animated SVG covers for GitHub READMEs",
        fx: ["sheen"],
      },
    }),
  },
  {
    id: "generate-bauhaus-paper",
    category: "generate",
    title: "Kinetic Bauhaus Editorial",
    description: "Flat Swiss geometric blocks rotating calmly on warm paper stock.",
    tags: ["bauhaus", "paper", "left-align"],
    state: makeState({
      mode: "generate",
      generate: {
        pattern: "bauhaus",
        theme: "paper",
        title: "Design System",
        subtitle: "Modular flat Swiss geometry · Zero CSS gradients",
        badge: "bauhaus",
        align: "left",
      },
    }),
  },
  {
    id: "parallax-dolly-window",
    category: "parallax",
    title: "Dolly Zoom + macOS Frame",
    description: "Foreground surges toward the camera with drifting fireflies inside a window chrome.",
    tags: ["parallax-dolly", "fireflies", "window"],
    state: makeState({
      mode: "parallax",
      parallax: {
        style: "parallax-dolly",
        selectedScene: "blender-adventure",
        scenes: 1,
        fx: ["fireflies"],
        frame: "window",
      },
    }),
  },
  {
    id: "layout-bento",
    category: "layouts",
    title: "Animated 3-Cell Bento Grid",
    description: "Asymmetric hero + stacked cards cycling with staggered crossfade phases.",
    tags: ["bento", "collage", "svg-use"],
    state: makeState({
      mode: "slideshow",
      slideshow: {
        effect: "bento",
        count: 4,
        sizePreset: "wide",
        width: 900,
        height: 360,
        shuffle: false,
      },
    }),
  },
  {
    id: "data-seed-dna",
    category: "data",
    title: "Deterministic Repo DNA",
    description: "Unique orbital rings & hash barcode generated deterministically from owner/repo.",
    tags: ["data", "seed", "hash-art"],
    state: makeState({
      mode: "data",
      data: {
        repoInput: "agmmnn/random-repo-img",
        style: "seed",
        theme: "mint",
        hud: true,
      },
    }),
  },
  {
    id: "generate-waves-midnight",
    category: "generate",
    title: "Paper-Cut Waves · Midnight",
    description: "Five flat layered ridges swaying at staggered periods with gloss sheen.",
    tags: ["waves", "midnight", "sheen"],
    state: makeState({
      mode: "generate",
      generate: {
        pattern: "waves",
        theme: "midnight",
        title: "Ocean Engine",
        subtitle: "Five flat vector waves gliding smoothly at the edge",
        badge: "waves",
        fx: ["sheen"],
      },
    }),
  },
  {
    id: "fx-rain-crt-film",
    category: "fx",
    title: "Rain + CRT + 35mm Film",
    description: "Turn any static single image into a moody atmospheric cover via ?fx=rain,crt&frame=film.",
    tags: ["single", "rain", "crt", "film"],
    state: makeState({
      mode: "single",
      single: {
        pinnedIndex: 1,
        fx: ["rain", "crt"],
        frame: "film",
      },
    }),
  },
  {
    id: "fx-duotone-glitch",
    category: "fx",
    title: "Emerald Duotone + Glitch",
    description: "SVG ColorMatrix duotone recoloring paired with horizontal glitch pulse & print grain.",
    tags: ["single", "duotone", "glitch", "grain"],
    state: makeState({
      mode: "single",
      single: {
        pinnedIndex: 2,
        fx: ["duotone", "glitch", "grain"],
        frame: "none",
      },
    }),
  },
]

interface ShowcasePageProps {
  origin: string
  onOpenInStudio: (nextState: StudioState) => void
}

export function ShowcasePage({ origin, onOpenInStudio }: ShowcasePageProps) {
  const [category, setCategory] = useState<ShowcaseCategory>("all")
  const [surface, setSurface] = useState<"canvas" | "github-light" | "github-dark">("canvas")
  const [copiedId, setCopiedId] = useState<string | null>(null)

  const items = useMemo(() => {
    const filtered =
      category === "all"
        ? SHOWCASE_ITEMS
        : SHOWCASE_ITEMS.filter((item) => item.category === category)
    return filtered.map((item) => ({
      item,
      built: buildStudioOutput(item.state, origin),
    }))
  }, [category, origin])

  const handleCopy = async (id: string, markdown: string) => {
    try {
      await navigator.clipboard.writeText(markdown)
      setCopiedId(id)
      window.setTimeout(() => {
        setCopiedId((cur) => (cur === id ? null : cur))
      }, 1500)
    } catch {
      // ignore
    }
  }

  return (
    <main className="mx-auto w-full max-w-[1260px] flex-1 px-3 py-6 sm:px-6 sm:py-8">
      {/* Header */}
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 rounded-full border bg-card px-2.5 py-0.5 text-[11px] font-medium text-primary">
            <Sparkles className="size-3" />
            <span>{SHOWCASE_ITEMS.length} live GitHub Camo-ready presets</span>
          </div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Showcase</h1>
          <p className="max-w-2xl text-xs leading-relaxed text-muted-foreground sm:text-sm">
            Every cover below is rendered live by the <code className="font-mono text-foreground">covercn</code>{" "}
            Cloudflare Worker as pure SVG + CSS. Click any preset to customize it in Studio or copy its Markdown straight into a README.
          </p>
        </div>

        {/* Surface toggle */}
        <div className="flex w-fit items-center rounded-lg border bg-card p-0.5 text-xs">
          {(
            [
              { id: "canvas", label: "Canvas" },
              { id: "github-light", label: "GH Light" },
              { id: "github-dark", label: "GH Dark" },
            ] as const
          ).map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setSurface(s.id)}
              className={cn(
                "rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors",
                surface === s.id
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {/* Category Filter Pills */}
      <div className="mb-6 flex flex-wrap items-center gap-1.5">
        {CATEGORIES.map((cat) => {
          const count =
            cat.id === "all"
              ? SHOWCASE_ITEMS.length
              : SHOWCASE_ITEMS.filter((i) => i.category === cat.id).length
          const active = category === cat.id
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategory(cat.id)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors",
                active
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              <span>{cat.label}</span>
              <span
                className={cn(
                  "rounded-full px-1.5 py-0.2 font-mono text-[10px]",
                  active ? "bg-primary-foreground/15 text-primary-foreground" : "bg-input text-muted-foreground",
                )}
              >
                {count}
              </span>
            </button>
          )
        })}
      </div>

      {/* Showcase Grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {items.map(({ item, built }) => {
          if (!built) return null
          const isCopied = copiedId === item.id
          return (
            <article
              key={item.id}
              className="flex flex-col overflow-hidden rounded-xl border bg-card transition-colors hover:border-primary/40"
            >
              {/* Live SVG Preview Area */}
              <div
                className={cn(
                  "flex items-center justify-center border-b p-3 sm:p-4",
                  surface === "canvas" && "canvas-dots",
                  surface === "github-light" && "bg-[#ffffff]",
                  surface === "github-dark" && "bg-[#0d1117]",
                )}
              >
                <div className="aspect-[5/2] w-full overflow-hidden rounded-lg">
                  <img
                    src={built.imageUrl}
                    alt={item.title}
                    loading="lazy"
                    className="h-full w-full object-contain"
                  />
                </div>
              </div>

              {/* Card Details & Actions */}
              <div className="flex flex-1 flex-col justify-between gap-3 p-3.5 sm:p-4">
                <div className="space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="text-sm font-semibold tracking-tight text-foreground">
                      {item.title}
                    </h2>
                    <div className="flex shrink-0 flex-wrap justify-end gap-1">
                      {item.tags.slice(0, 3).map((tag) => (
                        <span
                          key={tag}
                          className="rounded-md border bg-input px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {item.description}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-2 pt-1">
                  <div className="flex items-center gap-1.5">
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => onOpenInStudio(item.state)}
                      className="h-7 rounded-lg px-2.5 text-xs"
                    >
                      <SlidersHorizontal className="size-3" />
                      Open in Studio
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleCopy(item.id, built.markdown)}
                      className="h-7 rounded-lg bg-input px-2.5 text-xs"
                    >
                      {isCopied ? (
                        <>
                          <Check className="size-3 text-primary" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="size-3" />
                          Markdown
                        </>
                      )}
                    </Button>
                  </div>

                  <a
                    href={built.imageUrl}
                    target="_blank"
                    rel="noreferrer"
                    title="Open raw SVG in new tab"
                    className="inline-flex size-7 items-center justify-center rounded-lg border bg-input text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                  >
                    <ArrowUpRight className="size-3.5" />
                  </a>
                </div>
              </div>
            </article>
          )
        })}
      </div>
    </main>
  )
}
