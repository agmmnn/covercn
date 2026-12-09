export interface Env {
  GH_API_KEY?: string;
  GH_API_KEYS?: string;
  CACHE?: KVNamespace;
  CACHE_TTL_SECONDS?: string;
  ASSETS?: Fetcher;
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
export type SceneTransition = "fade" | "wipe" | "iris" | "none";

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
