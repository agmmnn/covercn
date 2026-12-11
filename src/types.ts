export interface Env {
  GH_API_KEY?: string;
  GH_API_KEYS?: string;
  CACHE?: KVNamespace;
  CACHE_TTL_SECONDS?: string;
  ASSETS?: Fetcher;
  /** Optional Workers Rate Limiting binding for upstream-fetching routes. */
  RATE_LIMITER?: RateLimit;
  /** Shared, higher-limit bucket for requests identifying as GitHub Camo. */
  CAMO_RATE_LIMITER?: RateLimit;
  /** Camo source-IP verification: "off" | "observe" (default, log only) | "enforce". */
  CAMO_IP_VERIFY?: string;
  /** TTL for rendered SVG covers in the render cache (default 60, 0 disables). */
  RENDER_CACHE_TTL_SECONDS?: string;
}

export interface RepoImage {
  name: string;
  path: string;
  downloadUrl: string;
  size: number;
  sha: string;
  mimeType: string;
}

export interface RepoSubdir {
  name: string;
  path: string;
}

export interface RepoImagesResult {
  images: RepoImage[];
  subdirs?: RepoSubdir[];
  cacheStatus: "HIT-MEMORY" | "HIT-KV" | "HIT-EDGE" | "MISS" | "DIRECT" | "STATIC";
  source:
    | "github-folder"
    | "github-manifest"
    | "github-gist"
    | "github-releases"
    | "direct-urls"
    | "demo-scenes";
}

export const SLIDESHOW_EFFECTS = [
  "none",
  "fade",
  "kenburns",
  "slide",
  "slide-up",
  "slide-down",
  "wipe",
  "iris",
  "blur",
  "zoom",
  "flip",
  "stack",
  "filmstrip",
  "grid",
  "compare",
  "marquee",
  "bento",
  "parallax",
  "parallax-dolly",
  "parallax-focus",
  "parallax-float",
  "parallax-tilt",
  "parallax-reveal",
  "parallax-scroll",
  "parallax-vscroll",
] as const;

export type SlideshowEffect = (typeof SLIDESHOW_EFFECTS)[number];
export type SlideshowFit = "cover" | "contain";
export type SceneTransition =
  | "relay"
  | "truck"
  | "push"
  | "sweep"
  | "drop"
  | "focus"
  | "varied"
  | "fade"
  | "wipe"
  | "iris"
  | "none";

export const FX_LIST = [
  "none",
  "rain",
  "snow",
  "fireflies",
  "sheen",
  "crt",
  "grain",
  "halftone",
  "duotone",
  "glitch",
] as const;

export type CoverFx = (typeof FX_LIST)[number];

export const FRAME_STYLES = ["none", "window", "film", "blueprint"] as const;
export type CoverFrame = (typeof FRAME_STYLES)[number];

export const GENERATE_PATTERNS = [
  "topo",
  "circuit",
  "grid",
  "bauhaus",
  "waves",
  "matrix",
  "stars",
  "mesh",
] as const;
export type GeneratePattern = (typeof GENERATE_PATTERNS)[number];

export const COVER_THEMES = [
  "light",
  "dark",
  "mint",
  "obsidian",
  "paper",
  "midnight",
  "amber",
] as const;
export type CoverTheme = (typeof COVER_THEMES)[number];

export const DATA_ART_STYLES = ["skyline", "strata", "seed"] as const;
export type DataArtStyle = (typeof DATA_ART_STYLES)[number];

export const KINETIC_STYLES = ["terminal", "headline"] as const;
export type KineticStyle = (typeof KINETIC_STYLES)[number];

export interface SlideshowOptions {
  count: number;
  duration: number;
  effect: SlideshowEffect;
  width: number;
  height: number;
  radius: number;
  fit: SlideshowFit;
  bar: boolean;
  dots: boolean;
  caption: boolean;
  bg: string;
  shuffle: boolean;
  intensity: number;
  hud: boolean;
  scenes: number;
  sceneTransition: SceneTransition;
  fx: CoverFx[];
  frame: CoverFrame;
  accent: string;
  beforeLabel: string;
  afterLabel: string;
}

export interface EmbeddedSlide {
  name: string;
  mimeType: string;
  base64: string;
}

export interface EmbeddedScene {
  name: string;
  slides: EmbeddedSlide[];
}

export interface RepoStatsData {
  owner: string;
  repo: string;
  description: string;
  stars: number;
  forks: number;
  openIssues: number;
  primaryLanguage: string;
  languages: { name: string; bytes: number; share: number; color: string }[];
  weeklyCommits: number[];
  latestRelease: string | null;
  cacheStatus: "HIT-MEMORY" | "HIT-KV" | "HIT-EDGE" | "MISS" | "SYNTHETIC";
}
