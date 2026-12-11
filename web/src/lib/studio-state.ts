export type StudioMode = "parallax" | "slideshow" | "generate" | "data" | "kinetic" | "single"
export type ImageStudioMode = "parallax" | "slideshow" | "single"
export type SourceKind = "github" | "gist" | "releases" | "urls"
export type SizePreset = "banner" | "wide" | "card" | "square" | "custom"
export type FitMode = "cover" | "contain"
export type CanvasBackdrop = "dots" | "github-light" | "github-dark"

export type CoverFx =
  | "rain"
  | "snow"
  | "fireflies"
  | "sheen"
  | "crt"
  | "grain"
  | "halftone"
  | "duotone"
  | "glitch"

export type CoverFrame = "none" | "window" | "film" | "blueprint"

export type GeneratePattern =
  | "topo"
  | "circuit"
  | "grid"
  | "bauhaus"
  | "waves"
  | "matrix"
  | "stars"
  | "mesh"

export type CoverTheme = "light" | "dark" | "mint" | "obsidian" | "paper" | "midnight" | "amber"
export type DataArtStyle = "skyline" | "strata" | "seed"
export type KineticStyle = "terminal" | "headline"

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
  | "compare"
  | "marquee"
  | "bento"

export type ParallaxStyle =
  | "parallax"
  | "parallax-dolly"
  | "parallax-focus"
  | "parallax-float"
  | "parallax-tilt"
  | "parallax-reveal"
  | "parallax-scroll"
  | "parallax-vscroll"

/** Writes file names to `exclude` and `*.ext` patterns to `exclude_ext`. */
function setExcludeParams(url: URL, excluded: readonly string[]) {
  const exts = excluded.filter((n) => n.startsWith("*.")).map((n) => n.slice(2))
  const names = excluded.filter((n) => !n.startsWith("*."))
  if (names.length > 0) url.searchParams.set("exclude", names.join(","))
  if (exts.length > 0) url.searchParams.set("exclude_ext", exts.join(","))
}

export type SceneTransition =
  | "relay"
  | "truck"
  | "push"
  | "sweep"
  | "drop"
  | "focus"
  | "varied"
  | "fade" | "wipe" | "iris" | "none"

export const FX_OPTIONS: { value: CoverFx; label: string }[] = [
  { value: "fireflies", label: "Fireflies" },
  { value: "rain", label: "Rain" },
  { value: "snow", label: "Snow" },
  { value: "sheen", label: "Sheen" },
  { value: "crt", label: "CRT" },
  { value: "grain", label: "Grain" },
  { value: "halftone", label: "Halftone" },
  { value: "duotone", label: "Duotone" },
  { value: "glitch", label: "Glitch" },
]

export const FRAME_OPTIONS: { value: CoverFrame; label: string }[] = [
  { value: "none", label: "None" },
  { value: "window", label: "macOS Window" },
  { value: "film", label: "35mm Film" },
  { value: "blueprint", label: "Blueprint" },
]

export const GENERATE_PATTERNS: { value: GeneratePattern; label: string; desc: string }[] = [
  { value: "topo", label: "Topography", desc: "Flowing contour elevation rings" },
  { value: "circuit", label: "PCB Circuit", desc: "Animated trace data pulses" },
  { value: "grid", label: "Perspective Grid", desc: "Architectural horizon grid" },
  { value: "bauhaus", label: "Kinetic Bauhaus", desc: "Rotating flat Swiss geometry" },
  { value: "waves", label: "Paper Waves", desc: "5-layer swaying vector ridges" },
  { value: "matrix", label: "Dot Matrix", desc: "Pulsing geometric radar field" },
  { value: "stars", label: "Constellation", desc: "3-plane parallax star network" },
  { value: "mesh", label: "Ribbon Lattice", desc: "Diagonal editorial ribbon stripes" },
]

export const THEME_OPTIONS: { value: CoverTheme; label: string; swatch: string }[] = [
  { value: "light", label: "Light", swatch: "#f8fefb" },
  { value: "mint", label: "Mint", swatch: "#effaf5" },
  { value: "paper", label: "Paper", swatch: "#faf6ee" },
  { value: "dark", label: "Dark", swatch: "#0d1117" },
  { value: "obsidian", label: "Obsidian", swatch: "#090b0e" },
  { value: "midnight", label: "Midnight", swatch: "#0b1020" },
  { value: "amber", label: "Amber", swatch: "#16120d" },
]

export const DATA_ART_STYLES: { value: DataArtStyle; label: string; desc: string }[] = [
  { value: "skyline", label: "Commit Skyline", desc: "52-week commits as parallax ridges" },
  { value: "strata", label: "Language Strata", desc: "Code languages as swaying layers" },
  { value: "seed", label: "Repo DNA Seed", desc: "Unique orbital hash geometry" },
]

export const KINETIC_STYLES: { value: KineticStyle; label: string; desc: string }[] = [
  { value: "terminal", label: "CLI Terminal", desc: "Typewriter command + output demo" },
  { value: "headline", label: "Kinetic Headline", desc: "Masked vertical phrase reveal" },
]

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
  fx: CoverFx[]
  frame: CoverFrame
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
  beforeLabel: string
  afterLabel: string
  fx: CoverFx[]
  frame: CoverFrame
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
  fx: CoverFx[]
  frame: CoverFrame
  excluded: string[]
}

export interface GenerateConfig {
  pattern: GeneratePattern
  theme: CoverTheme
  title: string
  subtitle: string
  badge: string
  align: "center" | "left"
  animate: boolean
  duration: number
  accent: string
  sizePreset: SizePreset
  width: number
  height: number
  radius: number
  fx: CoverFx[]
  frame: CoverFrame
}

export interface DataArtConfig {
  repoInput: string
  style: DataArtStyle
  theme: CoverTheme
  hud: boolean
  animate: boolean
  sizePreset: SizePreset
  width: number
  height: number
  radius: number
  fx: CoverFx[]
  frame: CoverFrame
}

export interface KineticConfig {
  style: KineticStyle
  theme: CoverTheme
  cmd: string
  prompt: string
  linesInput: string
  badge: string
  subtitle: string
  duration: number
  sizePreset: SizePreset
  width: number
  height: number
  radius: number
  fx: CoverFx[]
  frame: CoverFrame
}

export interface StudioState {
  mode: StudioMode
  single: SingleConfig
  slideshow: SlideshowConfig
  parallax: ParallaxConfig
  generate: GenerateConfig
  data: DataArtConfig
  kinetic: KineticConfig
}

export interface SourceAsset {
  name: string
  path: string
  downloadUrl: string
  size: number
  sha: string
  mimeType: string
}

export function isImageStudioMode(mode: StudioMode): mode is ImageStudioMode {
  return mode === "parallax" || mode === "slideshow" || mode === "single"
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
    group: "Layouts & Compare",
    items: [
      { value: "compare", label: "Before / After" },
      { value: "marquee", label: "Tilted Marquee" },
      { value: "bento", label: "Animated Bento" },
      { value: "filmstrip", label: "Filmstrip" },
      { value: "grid", label: "Grid (2×2)" },
      { value: "flip", label: "Card Flip" },
      { value: "stack", label: "Card Stack" },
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

/** Public deployment used when the Studio runs somewhere the Worker can't fetch from (e.g. http://localhost). */
export const PUBLIC_ORIGIN = "https://covercn.agmmnn.workers.dev"

/**
 * Origin for absolute sample URLs: the current site when it is served over HTTPS (so forks
 * deployed elsewhere use their own assets), otherwise the public deployment, since /urls
 * only accepts public HTTPS URLs.
 */
export function samplesOrigin(): string {
  if (typeof window !== "undefined" && window.location.protocol === "https:") {
    return window.location.origin
  }
  return PUBLIC_ORIGIN
}

export const SAMPLE_LAYER_DIRECT_URLS = [
  "01-background.webp",
  "02-terrain.webp",
  "03-hero.webp",
  "04-foreground.webp",
  "05-hud.webp",
]
  .map((file) => `${samplesOrigin()}/samples/scenes/blender-adventure/${file}`)
  .join("\n")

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
    sceneTransition: "relay",
    selectedScene: "",
    sizePreset: "wide",
    width: 900,
    height: 360,
    fit: "cover",
    radius: 12,
    bg: "0d1117",
    fx: [],
    frame: "none",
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
    beforeLabel: "Before",
    afterLabel: "After",
    fx: [],
    frame: "none",
    excluded: [],
  },
  generate: {
    pattern: "topo",
    theme: "mint",
    title: "covercn",
    subtitle: "Dynamic SVG covers, 2.5D parallax & procedural headers for GitHub",
    badge: "v2.0 · edge-native",
    align: "center",
    animate: true,
    duration: 10,
    accent: "",
    sizePreset: "wide",
    width: 900,
    height: 360,
    radius: 12,
    fx: [],
    frame: "none",
  },
  data: {
    repoInput: "shadcn-ui/ui",
    style: "skyline",
    theme: "dark",
    hud: true,
    animate: true,
    sizePreset: "wide",
    width: 900,
    height: 360,
    radius: 12,
    fx: [],
    frame: "none",
  },
  kinetic: {
    style: "terminal",
    theme: "obsidian",
    cmd: "bunx covercn init --mode parallax",
    prompt: "$",
    linesInput:
      "✓ Connected Cloudflare Edge Worker (0ms cold start)\n✓ Built 2.5D layered SVG · 17 transitions · 9 FX filters\n→ Ready for GitHub README via camo.githubusercontent.com",
    badge: "zsh — covercn",
    subtitle: "Animated SVG covers for GitHub READMEs",
    duration: 7.5,
    sizePreset: "wide",
    width: 900,
    height: 360,
    radius: 12,
    fx: [],
    frame: "none",
  },
  single: {
    source: makeSource(
      "https://github.com/agmmnn/random-repo-img/tree/master/sample_imgs",
      SAMPLE_DIRECT_URLS,
    ),
    pinnedIndex: null,
    redirect: false,
    nocache: false,
    fx: [],
    frame: "none",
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

function buildPictureSnippet(baseUrl: URL, label: string, usesThemeParam: boolean): string {
  const darkUrl = new URL(baseUrl.toString())
  const lightUrl = new URL(baseUrl.toString())

  if (usesThemeParam) {
    const cur = (baseUrl.searchParams.get("theme") ?? "").toLowerCase()
    const isCurDark = cur === "dark" || cur === "obsidian" || cur === "midnight" || cur === "amber"
    const isCurLight = cur === "light" || cur === "mint" || cur === "paper"
    darkUrl.searchParams.set("theme", isCurDark ? cur : "obsidian")
    lightUrl.searchParams.set("theme", isCurLight ? cur : "mint")
  } else {
    darkUrl.searchParams.set("bg", "0d1117")
    lightUrl.searchParams.set("bg", "ffffff")
  }

  return `<picture>
  <source media="(prefers-color-scheme: dark)" srcset="${darkUrl.toString()}" />
  <source media="(prefers-color-scheme: light)" srcset="${lightUrl.toString()}" />
  <img alt="${label}" src="${lightUrl.toString()}" />
</picture>`
}

export interface BuiltOutput {
  imageUrl: string
  listUrl: string
  detailsListUrl: string
  markdown: string
  html: string
  pictureHtml: string
  label: string
}

export function buildStudioOutput(state: StudioState, origin: string): BuiltOutput | null {
  const cleanOrigin = origin.replace(/\/+$/, "")

  // 1) Procedural Generate mode
  if (state.mode === "generate") {
    const cfg = state.generate
    const imgUrl = new URL(`${cleanOrigin}/generate`)
    if (cfg.pattern !== "topo") imgUrl.searchParams.set("pattern", cfg.pattern)
    if (cfg.theme !== "light") imgUrl.searchParams.set("theme", cfg.theme)
    if (cfg.title.trim()) imgUrl.searchParams.set("title", cfg.title.trim())
    else imgUrl.searchParams.set("title", "")
    if (cfg.subtitle.trim()) imgUrl.searchParams.set("subtitle", cfg.subtitle.trim())
    if (cfg.badge.trim()) imgUrl.searchParams.set("badge", cfg.badge.trim())
    if (cfg.align !== "center") imgUrl.searchParams.set("align", cfg.align)
    if (!cfg.animate) imgUrl.searchParams.set("animate", "0")
    if (cfg.duration !== 10) imgUrl.searchParams.set("duration", String(cfg.duration))
    const cleanAcc = cfg.accent.trim().replace(/^#/, "")
    if (/^[0-9a-fA-F]{3}$|^[0-9a-fA-F]{6}$/.test(cleanAcc)) {
      imgUrl.searchParams.set("accent", cleanAcc)
    }

    const dims =
      cfg.sizePreset === "custom"
        ? { width: cfg.width, height: cfg.height }
        : SIZE_PRESETS[cfg.sizePreset]
    if (dims.width !== 900) imgUrl.searchParams.set("w", String(dims.width))
    if (dims.height !== 360) imgUrl.searchParams.set("h", String(dims.height))
    if (cfg.radius !== 12) imgUrl.searchParams.set("radius", String(cfg.radius))
    if (cfg.fx.length > 0) imgUrl.searchParams.set("fx", cfg.fx.join(","))
    if (cfg.frame !== "none") imgUrl.searchParams.set("frame", cfg.frame)

    const label = cfg.title.trim() || "covercn"
    const finalUrl = imgUrl.toString()
    return {
      imageUrl: finalUrl,
      listUrl: "",
      detailsListUrl: "",
      markdown: `![${label}](${finalUrl})`,
      html: `<img src="${finalUrl}" alt="${label}" />`,
      pictureHtml: buildPictureSnippet(imgUrl, label, true),
      label,
    }
  }

  // 2) Live GitHub Data-Art mode
  if (state.mode === "data") {
    const cfg = state.data
    const parsed = parseGitHubInput(cfg.repoInput)
    if (!parsed) return null
    const imgUrl = new URL(`${cleanOrigin}/data/${parsed.owner}/${parsed.repo}`)
    if (cfg.style !== "skyline") imgUrl.searchParams.set("style", cfg.style)
    if (cfg.theme !== "dark") imgUrl.searchParams.set("theme", cfg.theme)
    if (!cfg.hud) imgUrl.searchParams.set("hud", "0")
    if (!cfg.animate) imgUrl.searchParams.set("animate", "0")
    const dims =
      cfg.sizePreset === "custom"
        ? { width: cfg.width, height: cfg.height }
        : SIZE_PRESETS[cfg.sizePreset]
    if (dims.width !== 900) imgUrl.searchParams.set("w", String(dims.width))
    if (dims.height !== 360) imgUrl.searchParams.set("h", String(dims.height))
    if (cfg.radius !== 12) imgUrl.searchParams.set("radius", String(cfg.radius))
    if (cfg.fx.length > 0) imgUrl.searchParams.set("fx", cfg.fx.join(","))
    if (cfg.frame !== "none") imgUrl.searchParams.set("frame", cfg.frame)

    const label = `${parsed.owner}/${parsed.repo}`
    const finalUrl = imgUrl.toString()
    return {
      imageUrl: finalUrl,
      listUrl: `${cleanOrigin}/data/${parsed.owner}/${parsed.repo}/stats`,
      detailsListUrl: "",
      markdown: `![${label}](${finalUrl})`,
      html: `<img src="${finalUrl}" alt="${label}" />`,
      pictureHtml: buildPictureSnippet(imgUrl, label, true),
      label,
    }
  }

  // 3) Kinetic Typography & CLI Terminal mode
  if (state.mode === "kinetic") {
    const cfg = state.kinetic
    const imgUrl = new URL(`${cleanOrigin}/kinetic`)
    if (cfg.style !== "terminal") imgUrl.searchParams.set("style", cfg.style)
    const defaultTheme: CoverTheme = cfg.style === "terminal" ? "obsidian" : "light"
    if (cfg.theme !== defaultTheme) imgUrl.searchParams.set("theme", cfg.theme)
    if (cfg.style === "terminal") {
      if (cfg.cmd.trim()) imgUrl.searchParams.set("cmd", cfg.cmd.trim())
      if (cfg.prompt.trim() && cfg.prompt.trim() !== "$") {
        imgUrl.searchParams.set("prompt", cfg.prompt.trim())
      }
    }
    const cleanLines = cfg.linesInput
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean)
      .slice(0, 5)
    if (cleanLines.length > 0) {
      imgUrl.searchParams.set("lines", cleanLines.join("|"))
    }
    if (cfg.badge.trim()) imgUrl.searchParams.set("badge", cfg.badge.trim())
    if (cfg.style === "headline" && cfg.subtitle.trim()) {
      imgUrl.searchParams.set("subtitle", cfg.subtitle.trim())
    }
    if (cfg.duration !== 7.5) imgUrl.searchParams.set("duration", String(cfg.duration))
    const dims =
      cfg.sizePreset === "custom"
        ? { width: cfg.width, height: cfg.height }
        : SIZE_PRESETS[cfg.sizePreset]
    if (dims.width !== 900) imgUrl.searchParams.set("w", String(dims.width))
    if (dims.height !== 360) imgUrl.searchParams.set("h", String(dims.height))
    if (cfg.radius !== 12) imgUrl.searchParams.set("radius", String(cfg.radius))
    if (cfg.fx.length > 0) imgUrl.searchParams.set("fx", cfg.fx.join(","))
    if (cfg.frame !== "none") imgUrl.searchParams.set("frame", cfg.frame)

    const label = cfg.badge.trim() || "covercn"
    const finalUrl = imgUrl.toString()
    return {
      imageUrl: finalUrl,
      listUrl: "",
      detailsListUrl: "",
      markdown: `![${label}](${finalUrl})`,
      html: `<img src="${finalUrl}" alt="${label}" />`,
      pictureHtml: buildPictureSnippet(imgUrl, label, true),
      label,
    }
  }

  // 4) Image-backed modes: parallax, slideshow, single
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
    if (cfg.fx.length > 0) imgUrl.searchParams.set("fx", cfg.fx.join(","))
    if (cfg.frame !== "none") imgUrl.searchParams.set("frame", cfg.frame)
    setExcludeParams(imgUrl, cfg.excluded)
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
    if (cfg.effect === "compare") {
      if (cfg.beforeLabel.trim() && cfg.beforeLabel.trim() !== "Before") {
        imgUrl.searchParams.set("before", cfg.beforeLabel.trim())
      }
      if (cfg.afterLabel.trim() && cfg.afterLabel.trim() !== "After") {
        imgUrl.searchParams.set("after", cfg.afterLabel.trim())
      }
    }
    if (cfg.fx.length > 0) imgUrl.searchParams.set("fx", cfg.fx.join(","))
    if (cfg.frame !== "none") imgUrl.searchParams.set("frame", cfg.frame)
    setExcludeParams(imgUrl, cfg.excluded)
  } else {
    const cfg = state.parallax
    if (cfg.style === "parallax") {
      imgUrl.searchParams.set("mode", "parallax")
    } else {
      imgUrl.searchParams.set("mode", "slideshow")
      imgUrl.searchParams.set("effect", cfg.style)
    }
    if (cfg.selectedScene) {
      // The pool listing stays unscoped so every scene card keeps its layer composite.
      imgUrl.searchParams.set("scene", cfg.selectedScene)
    } else if (cfg.scenes > 1) {
      imgUrl.searchParams.set("scenes", String(cfg.scenes))
      if (cfg.sceneTransition !== "relay") {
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
    if (cfg.fx.length > 0) imgUrl.searchParams.set("fx", cfg.fx.join(","))
    if (cfg.frame !== "none") imgUrl.searchParams.set("frame", cfg.frame)
    setExcludeParams(imgUrl, cfg.excluded)
  }

  const finalUrl = imgUrl.toString()
  return {
    imageUrl: finalUrl,
    listUrl: listUrl.toString(),
    detailsListUrl: detailsUrl.toString(),
    markdown: `![${label}](${finalUrl})`,
    html: `<img src="${finalUrl}" alt="${label}" />`,
    pictureHtml: buildPictureSnippet(imgUrl, label, false),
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
