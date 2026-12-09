export type StudioMode = "parallax" | "slideshow" | "single"
export type SourceKind = "github" | "gist" | "releases" | "urls"
export type SizePreset = "banner" | "wide" | "card" | "square" | "custom"
export type FitMode = "cover" | "contain"
export type CanvasBackdrop = "dots" | "github-light" | "github-dark"

export type SlideshowEffect =
  | "none"
  | "fade"
  | "kenburns"
  | "slide"
  | "slide-up"
  | "slide-down"
  | "wipe"
  | "iris"
  | "blur"
  | "zoom"
  | "flip"
  | "stack"
  | "filmstrip"
  | "grid"

export type ParallaxStyle =
  | "parallax"
  | "parallax-dolly"
  | "parallax-focus"
  | "parallax-float"
  | "parallax-tilt"
  | "parallax-reveal"
  | "parallax-scroll"
  | "parallax-vscroll"

export type SceneTransition = "fade" | "wipe" | "iris" | "none"

export const PARALLAX_STYLES: { value: ParallaxStyle; label: string; desc: string }[] = [
  { value: "parallax", label: "2.5D Orbital", desc: "Smooth elliptical depth drift" },
  { value: "parallax-dolly", label: "Dolly Zoom", desc: "Foreground surges toward camera" },
  { value: "parallax-focus", label: "Rack Focus", desc: "Alternating depth-of-field blur" },
  { value: "parallax-float", label: "Zero-G Float", desc: "Independent organic periods" },
  { value: "parallax-tilt", label: "Card Sway", desc: "Subtle 3D pendulum rotation" },
  { value: "parallax-reveal", label: "Layer Reveal", desc: "Staggered back-to-front entrance" },
  { value: "parallax-scroll", label: "Side Scroll", desc: "Infinite horizontal parallax pan" },
  { value: "parallax-vscroll", label: "Vert Scroll", desc: "Infinite vertical parallax pan" },
]

export interface SourceConfig {
  kind: SourceKind
  repoInput: string
  ref: string
  gistInput: string
  releasesInput: string
  releaseTag: string
  directUrlsInput: string
}

export interface SingleConfig {
  source: SourceConfig
  pinnedIndex: number | null
  redirect: boolean
  nocache: boolean
  excluded: string[]
}

export interface SlideshowConfig {
  source: SourceConfig
  effect: SlideshowEffect
  count: number
  duration: number
  sizePreset: SizePreset
  width: number
  height: number
  fit: FitMode
  radius: number
  bg: string
  bar: boolean
  dots: boolean
  caption: boolean
  shuffle: boolean
  excluded: string[]
}

export interface ParallaxConfig {
  source: SourceConfig
  style: ParallaxStyle
  intensity: number
  duration: number
  hud: boolean
  scenes: number
  sceneTransition: SceneTransition
  selectedScene: string
  sizePreset: SizePreset
  width: number
  height: number
  fit: FitMode
  radius: number
  bg: string
  excluded: string[]
}

export interface StudioState {
  mode: StudioMode
  single: SingleConfig
  slideshow: SlideshowConfig
  parallax: ParallaxConfig
}

export interface SourceAsset {
  name: string
  path: string
  downloadUrl: string
  size: number
  sha: string
  mimeType: string
}

export const SIZE_PRESETS: Record<
  Exclude<SizePreset, "custom">,
  { label: string; short: string; width: number; height: number }
> = {
  wide: { label: "Wide 2.5:1 (900×360)", short: "Wide 900×360", width: 900, height: 360 },
  banner: { label: "Banner 16:9 (800×450)", short: "Banner 800×450", width: 800, height: 450 },
  card: { label: "Card 16:10 (640×400)", short: "Card 640×400", width: 640, height: 400 },
  square: { label: "Square 1:1 (500×500)", short: "Square 500×500", width: 500, height: 500 },
}

export const SLIDESHOW_EFFECT_GROUPS: {
  group: string
  items: { value: SlideshowEffect; label: string }[]
}[] = [
  {
    group: "Classic",
    items: [
      { value: "fade", label: "Fade" },
      { value: "none", label: "None (Cut)" },
      { value: "kenburns", label: "Ken Burns" },
    ],
  },
  {
    group: "Motion",
    items: [
      { value: "slide", label: "Slide Left" },
      { value: "slide-up", label: "Slide Up" },
      { value: "slide-down", label: "Slide Down" },
      { value: "zoom", label: "Punch Zoom" },
    ],
  },
  {
    group: "Mask & Lens",
    items: [
      { value: "wipe", label: "Wipe Curtain" },
      { value: "iris", label: "Iris Circle" },
      { value: "blur", label: "Blur Dissolve" },
    ],
  },
  {
    group: "Creative",
    items: [
      { value: "flip", label: "Card Flip" },
      { value: "stack", label: "Card Stack" },
      { value: "filmstrip", label: "Filmstrip" },
      { value: "grid", label: "Grid (2×2)" },
    ],
  },
]

export const ALL_SLIDESHOW_EFFECTS = SLIDESHOW_EFFECT_GROUPS.flatMap((g) => g.items)

export const SAMPLE_DIRECT_URLS = [
  "https://raw.githubusercontent.com/agmmnn/random-repo-img/master/sample_imgs/STSCI-H-p2001a-f-9917x7438_result.jpg",
  "https://raw.githubusercontent.com/agmmnn/random-repo-img/master/sample_imgs/paul-chadeisson-testspeed-0153b2_result.jpg",
  "https://raw.githubusercontent.com/agmmnn/random-repo-img/master/sample_imgs/wallhaven-646447_result.png",
  "https://raw.githubusercontent.com/agmmnn/random-repo-img/master/sample_imgs/wallhaven-md9oxm_result.jpg",
].join("\n")

export const SAMPLE_LAYER_DIRECT_URLS = [
  "https://covercn.agmmnn.workers.dev/samples/scenes/blender-adventure/01-background.webp",
  "https://covercn.agmmnn.workers.dev/samples/scenes/blender-adventure/02-terrain.webp",
  "https://covercn.agmmnn.workers.dev/samples/scenes/blender-adventure/03-hero.webp",
  "https://covercn.agmmnn.workers.dev/samples/scenes/blender-adventure/04-foreground.webp",
  "https://covercn.agmmnn.workers.dev/samples/scenes/blender-adventure/05-hud.webp",
].join("\n")

function makeSource(repoInput: string, directUrlsInput: string): SourceConfig {
  return {
    kind: "github",
    repoInput,
    ref: "",
    gistInput: "",
    releasesInput: "",
    releaseTag: "",
    directUrlsInput,
  }
}

export const INITIAL_STUDIO_STATE: StudioState = {
  mode: "parallax",
  parallax: {
    source: makeSource("demo/scenes", SAMPLE_LAYER_DIRECT_URLS),
    style: "parallax",
    intensity: 1,
    duration: 3,
    hud: true,
    scenes: 4,
    sceneTransition: "fade",
    selectedScene: "",
    sizePreset: "wide",
    width: 900,
    height: 360,
    fit: "cover",
    radius: 12,
    bg: "0d1117",
    excluded: [],
  },
  slideshow: {
    source: makeSource(
      "https://github.com/agmmnn/random-repo-img/tree/master/sample_imgs",
      SAMPLE_DIRECT_URLS,
    ),
    effect: "fade",
    count: 4,
    duration: 3,
    sizePreset: "banner",
    width: 800,
    height: 450,
    fit: "cover",
    radius: 12,
    bg: "0d1117",
    bar: false,
    dots: true,
    caption: false,
    shuffle: true,
    excluded: [],
  },
  single: {
    source: makeSource(
      "https://github.com/agmmnn/random-repo-img/tree/master/sample_imgs",
      SAMPLE_DIRECT_URLS,
    ),
    pinnedIndex: null,
    redirect: false,
    nocache: false,
    excluded: [],
  },
}

const VALID_SEGMENT = /^[A-Za-z0-9_.-]+$/
const VALID_GIST_ID = /^[a-fA-F0-9]{6,64}$/

export function parseGitHubInput(raw: string): {
  owner: string
  repo: string
  path: string
  refFromUrl?: string
} | null {
  const value = raw.trim().replace(/\/+$/, "")
  if (!value) return null

  if (value.startsWith("http://") || value.startsWith("https://")) {
    try {
      const u = new URL(value)
      if (u.hostname !== "github.com" && u.hostname !== "www.github.com") return null
      const parts = u.pathname.split("/").filter(Boolean)
      if (parts.length < 2) return null
      const [owner, repo, ...rest] = parts
      if (!VALID_SEGMENT.test(owner) || !VALID_SEGMENT.test(repo)) return null
      if ((rest[0] === "tree" || rest[0] === "blob") && rest.length >= 2) {
        return { owner, repo, refFromUrl: rest[1], path: rest.slice(2).join("/") }
      }
      return { owner, repo, path: rest.join("/") }
    } catch {
      return null
    }
  }

  const parts = value.replace(/^\/+/, "").split("/").filter(Boolean)
  if (parts.length < 2) return null
  const [owner, repo, ...rest] = parts
  if (!VALID_SEGMENT.test(owner) || !VALID_SEGMENT.test(repo)) return null
  return { owner, repo, path: rest.join("/") }
}

export function parseGistInput(raw: string): string | null {
  const value = raw.trim().replace(/\/+$/, "")
  if (!value) return null
  if (VALID_GIST_ID.test(value)) return value
  if (value.startsWith("http://") || value.startsWith("https://")) {
    try {
      const u = new URL(value)
      if (u.hostname !== "gist.github.com") return null
      const parts = u.pathname.split("/").filter(Boolean)
      const candidate = parts.length >= 2 ? parts[1] : parts[0]
      return candidate && VALID_GIST_ID.test(candidate) ? candidate : null
    } catch {
      return null
    }
  }
  const parts = value.split("/").filter(Boolean)
  const candidate = parts[parts.length - 1]
  return candidate && VALID_GIST_ID.test(candidate) ? candidate : null
}

export function parseReleasesInput(
  raw: string,
): { owner: string; repo: string; tagFromUrl?: string } | null {
  const value = raw.trim().replace(/\/+$/, "")
  if (!value) return null
  if (value.startsWith("http://") || value.startsWith("https://")) {
    try {
      const u = new URL(value)
      if (u.hostname !== "github.com" && u.hostname !== "www.github.com") return null
      const parts = u.pathname.split("/").filter(Boolean)
      if (parts.length < 2) return null
      const [owner, repo, ...rest] = parts
      if (!VALID_SEGMENT.test(owner) || !VALID_SEGMENT.test(repo)) return null
      if (rest[0] === "releases" && rest[1] === "tag" && rest[2]) {
        return { owner, repo, tagFromUrl: rest[2] }
      }
      if (rest[0] === "releases" && rest[1] === "latest") {
        return { owner, repo, tagFromUrl: "latest" }
      }
      return { owner, repo }
    } catch {
      return null
    }
  }
  const parts = value.replace(/^\/+/, "").split("/").filter(Boolean)
  if (parts.length < 2) return null
  const [owner, repo, tag] = parts
  if (!VALID_SEGMENT.test(owner) || !VALID_SEGMENT.test(repo)) return null
  return { owner, repo, tagFromUrl: tag }
}

export function parseDirectUrlsInput(raw: string): string[] {
  const out: string[] = []
  const seen = new Set<string>()
  for (const line of raw.split(/[\r\n,]+/)) {
    const trimmed = line.trim()
    if (!trimmed) continue
    try {
      const u = new URL(trimmed)
      if (u.protocol === "https:" && !seen.has(u.toString())) {
        seen.add(u.toString())
        out.push(u.toString())
      }
    } catch {
      // skip invalid lines
    }
  }
  return out
}

function buildSourceBaseUrls(
  source: SourceConfig,
  origin: string,
): { imgUrl: URL; listUrl: URL; label: string } | null {
  const cleanOrigin = origin.replace(/\/+$/, "")

  if (source.kind === "github") {
    const target = parseGitHubInput(source.repoInput)
    if (!target) return null
    const pathPart = target.path ? `/${target.path}` : ""
    const basePath = `${cleanOrigin}/${target.owner}/${target.repo}${pathPart}`
    const imgUrl = new URL(basePath)
    const listUrl = new URL(`${basePath}/list`)
    const activeRef = source.ref.trim() || target.refFromUrl || ""
    if (activeRef) {
      imgUrl.searchParams.set("ref", activeRef)
      listUrl.searchParams.set("ref", activeRef)
    }
    return { imgUrl, listUrl, label: `${target.owner}/${target.repo}${pathPart}` }
  }

  if (source.kind === "gist") {
    const gistId = parseGistInput(source.gistInput)
    if (!gistId) return null
    return {
      imgUrl: new URL(`${cleanOrigin}/gist/${gistId}`),
      listUrl: new URL(`${cleanOrigin}/gist/${gistId}/list`),
      label: `gist/${gistId.slice(0, 8)}`,
    }
  }

  if (source.kind === "releases") {
    const rel = parseReleasesInput(source.releasesInput)
    if (!rel) return null
    const tag = source.releaseTag.trim() || rel.tagFromUrl || ""
    const tagPart = tag ? `/${encodeURIComponent(tag)}` : ""
    return {
      imgUrl: new URL(`${cleanOrigin}/releases/${rel.owner}/${rel.repo}${tagPart}`),
      listUrl: new URL(`${cleanOrigin}/releases/${rel.owner}/${rel.repo}${tagPart}/list`),
      label: `${rel.owner}/${rel.repo} releases`,
    }
  }

  const urls = parseDirectUrlsInput(source.directUrlsInput)
  if (urls.length === 0) return null
  const imgUrl = new URL(`${cleanOrigin}/urls`)
  const listUrl = new URL(`${cleanOrigin}/urls/list`)
  for (const u of urls) {
    imgUrl.searchParams.append("url", u)
    listUrl.searchParams.append("url", u)
  }
  return { imgUrl, listUrl, label: `${urls.length} direct URLs` }
}

export interface BuiltOutput {
  imageUrl: string
  listUrl: string
  detailsListUrl: string
  markdown: string
  html: string
  label: string
}

export function buildStudioOutput(state: StudioState, origin: string): BuiltOutput | null {
  const activeSource =
    state.mode === "parallax"
      ? state.parallax.source
      : state.mode === "slideshow"
        ? state.slideshow.source
        : state.single.source

  const base = buildSourceBaseUrls(activeSource, origin)
  if (!base) return null

  const { imgUrl, listUrl, label } = base
  const detailsUrl = new URL(listUrl.toString())
  detailsUrl.searchParams.set("details", "1")

  if (state.mode === "single") {
    const cfg = state.single
    if (cfg.pinnedIndex !== null && cfg.pinnedIndex >= 0) {
      imgUrl.searchParams.set("index", String(cfg.pinnedIndex))
    }
    if (cfg.redirect) imgUrl.searchParams.set("redirect", "1")
    if (cfg.nocache && cfg.source.kind !== "urls") imgUrl.searchParams.set("nocache", "1")
    if (cfg.excluded.length > 0) imgUrl.searchParams.set("exclude", cfg.excluded.join(","))
  } else if (state.mode === "slideshow") {
    const cfg = state.slideshow
    imgUrl.searchParams.set("mode", "slideshow")
    if (cfg.effect !== "fade") imgUrl.searchParams.set("effect", cfg.effect)
    if (cfg.count !== 4) imgUrl.searchParams.set("count", String(cfg.count))
    if (cfg.duration !== 3) imgUrl.searchParams.set("duration", String(cfg.duration))

    const dims =
      cfg.sizePreset === "custom"
        ? { width: cfg.width, height: cfg.height }
        : SIZE_PRESETS[cfg.sizePreset]
    if (dims.width !== 800) imgUrl.searchParams.set("w", String(dims.width))
    if (dims.height !== 450) imgUrl.searchParams.set("h", String(dims.height))
    if (cfg.fit !== "cover") imgUrl.searchParams.set("fit", cfg.fit)
    if (cfg.radius !== 12) imgUrl.searchParams.set("radius", String(cfg.radius))

    const cleanBg = cfg.bg.trim().replace(/^#/, "")
    if (cleanBg && cleanBg.toLowerCase() !== "0d1117") imgUrl.searchParams.set("bg", cleanBg)

    if (cfg.bar) imgUrl.searchParams.set("bar", "1")
    if (!cfg.dots) imgUrl.searchParams.set("dots", "0")
    if (cfg.caption) imgUrl.searchParams.set("caption", "1")
    if (!cfg.shuffle) imgUrl.searchParams.set("shuffle", "0")
    if (cfg.excluded.length > 0) imgUrl.searchParams.set("exclude", cfg.excluded.join(","))
  } else {
    const cfg = state.parallax
    if (cfg.style === "parallax") {
      imgUrl.searchParams.set("mode", "parallax")
    } else {
      imgUrl.searchParams.set("mode", "slideshow")
      imgUrl.searchParams.set("effect", cfg.style)
    }
    if (cfg.selectedScene) {
      imgUrl.searchParams.set("scene", cfg.selectedScene)
      detailsUrl.searchParams.set("scene", cfg.selectedScene)
    } else if (cfg.scenes > 1) {
      imgUrl.searchParams.set("scenes", String(cfg.scenes))
      if (cfg.sceneTransition !== "fade") {
        imgUrl.searchParams.set("transition", cfg.sceneTransition)
      }
    }
    if (Math.abs(cfg.intensity - 1) > 0.01) {
      imgUrl.searchParams.set("intensity", String(Number(cfg.intensity.toFixed(2))))
    }
    if (cfg.duration !== 3) imgUrl.searchParams.set("duration", String(cfg.duration))
    if (!cfg.hud) imgUrl.searchParams.set("hud", "0")

    const dims =
      cfg.sizePreset === "custom"
        ? { width: cfg.width, height: cfg.height }
        : SIZE_PRESETS[cfg.sizePreset]
    if (dims.width !== 800) imgUrl.searchParams.set("w", String(dims.width))
    if (dims.height !== 450) imgUrl.searchParams.set("h", String(dims.height))
    if (cfg.fit !== "cover") imgUrl.searchParams.set("fit", cfg.fit)
    if (cfg.radius !== 12) imgUrl.searchParams.set("radius", String(cfg.radius))

    const cleanBg = cfg.bg.trim().replace(/^#/, "")
    if (cleanBg && cleanBg.toLowerCase() !== "0d1117") imgUrl.searchParams.set("bg", cleanBg)
    if (cfg.excluded.length > 0) imgUrl.searchParams.set("exclude", cfg.excluded.join(","))
  }

  const finalUrl = imgUrl.toString()
  return {
    imageUrl: finalUrl,
    listUrl: listUrl.toString(),
    detailsListUrl: detailsUrl.toString(),
    markdown: `![${label}](${finalUrl})`,
    html: `<img src="${finalUrl}" alt="${label}" />`,
    label,
  }
}

export function sortLayersClient(assets: readonly SourceAsset[]): SourceAsset[] {
  const rank = (name: string): number => {
    const lower = name.toLowerCase()
    if (/^\d+/.test(lower)) return 1
    if (/(^|[_\-\s])(bg|background|sky)([_\-\s.]|$)/.test(lower)) return 0
    if (/(^|[_\-\s])(hud|ui|overlay|fg|foreground)([_\-\s.]|$)/.test(lower)) return 2
    return 1
  }
  return [...assets].sort((a, b) => {
    const ra = rank(a.name)
    const rb = rank(b.name)
    if (ra !== rb) return ra - rb
    return a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: "base" })
  })
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "—"
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}
