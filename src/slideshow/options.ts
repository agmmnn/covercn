import { parseFrame, parseFxList, parseHex } from "../fx";
import { SLIDESHOW_EFFECTS, type SceneTransition, type SlideshowEffect, type SlideshowFit, type SlideshowOptions } from "../types";

// GitHub Camo proxy caps images at ~5 MB; Base64 adds ~33% overhead,
// so capping raw image payloads at ~3.2 MB keeps the final SVG safely under 4.5 MB.
export const MAX_SLIDESHOW_RAW_BYTES = 3_200_000;

export const MAX_SINGLE_SLIDE_BYTES = 2_000_000;

export const DEFAULT_SLIDESHOW_OPTIONS: SlideshowOptions = {
  count: 4,
  duration: 3,
  effect: "fade",
  width: 800,
  height: 450,
  radius: 12,
  fit: "cover",
  bar: false,
  dots: true,
  caption: false,
  bg: "#0d1117",
  shuffle: true,
  intensity: 1,
  hud: true,
  scenes: 1,
  sceneTransition: "relay",
  fx: [],
  frame: "none",
  accent: "#0e7c66",
  beforeLabel: "Before",
  afterLabel: "After",
};

const EFFECT_ALIASES: Record<string, SlideshowEffect> = {
  cut: "none",
  instant: "none",
  "before-after": "compare",
  split: "compare",
  diff: "compare",
  wall: "marquee",
  tilted: "marquee",
  collage: "grid",
  curtain: "wipe",
  circle: "iris",
  deck: "stack",
  card: "flip",
  layers: "parallax",
  depth: "parallax",
  "2.5d": "parallax",
  orbital: "parallax",
  dolly: "parallax-dolly",
  focus: "parallax-focus",
  "rack-focus": "parallax-focus",
  dof: "parallax-focus",
  float: "parallax-float",
  "zero-g": "parallax-float",
  tilt: "parallax-tilt",
  sway: "parallax-tilt",
  pendulum: "parallax-tilt",
  reveal: "parallax-reveal",
  build: "parallax-reveal",
  "parallax-pan": "parallax-scroll",
  vscroll: "parallax-vscroll",
  elevator: "parallax-vscroll",
};

const VALID_EFFECT_SET = new Set<string>(SLIDESHOW_EFFECTS);

export function normalizeEffect(raw: string | null): SlideshowEffect {
  const key = (raw ?? "").trim().toLowerCase();
  if (VALID_EFFECT_SET.has(key)) return key as SlideshowEffect;
  if (key in EFFECT_ALIASES) return EFFECT_ALIASES[key];
  return DEFAULT_SLIDESHOW_OPTIONS.effect;
}

function clampInt(val: string | null, fallback: number, min: number, max: number): number {
  if (val === null) return fallback;
  const n = Number.parseInt(val, 10);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function clampFloat(val: string | null, fallback: number, min: number, max: number): number {
  if (val === null) return fallback;
  const n = Number.parseFloat(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function parseBool(val: string | null, fallback: boolean): boolean {
  if (val === null) return fallback;
  const v = val.toLowerCase();
  if (v === "1" || v === "true" || v === "yes" || v === "on") return true;
  if (v === "0" || v === "false" || v === "no" || v === "off") return false;
  return fallback;
}

function parseHexColor(val: string | null, fallback: string): string {
  if (!val) return fallback;
  const cleaned = val.trim().replace(/^#/, "");
  if (/^[0-9a-fA-F]{3}$|^[0-9a-fA-F]{6}$/.test(cleaned)) {
    return `#${cleaned}`;
  }
  return fallback;
}

export function isParallaxEffect(effect: SlideshowEffect): boolean {
  return effect === "parallax" || effect.startsWith("parallax-");
}

function parseSceneTransition(raw: string | null): SceneTransition {
  const v = (raw ?? "").trim().toLowerCase();
  if (
    v === "relay" ||
    v === "truck" ||
    v === "push" ||
    v === "sweep" ||
    v === "drop" ||
    v === "focus" ||
    v === "varied" ||
    v === "wipe" ||
    v === "iris" ||
    v === "none" ||
    v === "fade"
  ) {
    return v;
  }
  if (v === "pan") return "truck";
  if (v === "natural-wipe" || v === "wipe-through") return "sweep";
  if (v === "gravity" || v === "fall") return "drop";
  if (v === "rack" || v === "rack-focus") return "focus";
  if (v === "mix" || v === "random") return "varied";
  if (v === "cut") return "none";
  if (v === "curtain") return "wipe";
  if (v === "circle") return "iris";
  return "relay";
}

export function parseSlideshowOptions(params: URLSearchParams): SlideshowOptions {
  const modeParam = (params.get("mode") ?? "").toLowerCase();
  const effect =
    params.get("effect") !== null
      ? normalizeEffect(params.get("effect"))
      : modeParam === "parallax"
        ? "parallax"
        : DEFAULT_SLIDESHOW_OPTIONS.effect;

  const isParallax = isParallaxEffect(effect);

  const rawFit = (params.get("fit") ?? "").toLowerCase();
  const fit: SlideshowFit =
    rawFit === "contain" || rawFit === "cover"
      ? rawFit
      : DEFAULT_SLIDESHOW_OPTIONS.fit;

  return {
    count: clampInt(params.get("count"), isParallax ? 8 : DEFAULT_SLIDESHOW_OPTIONS.count, 1, 8),
    duration: clampFloat(params.get("duration"), DEFAULT_SLIDESHOW_OPTIONS.duration, 1, 15),
    effect,
    width: clampInt(params.get("width") ?? params.get("w"), DEFAULT_SLIDESHOW_OPTIONS.width, 160, 1920),
    height: clampInt(params.get("height") ?? params.get("h"), DEFAULT_SLIDESHOW_OPTIONS.height, 90, 1080),
    radius: clampInt(params.get("radius"), DEFAULT_SLIDESHOW_OPTIONS.radius, 0, 64),
    fit,
    bar: parseBool(params.get("bar"), DEFAULT_SLIDESHOW_OPTIONS.bar),
    dots: parseBool(params.get("dots"), isParallax ? false : DEFAULT_SLIDESHOW_OPTIONS.dots),
    caption: parseBool(params.get("caption"), DEFAULT_SLIDESHOW_OPTIONS.caption),
    bg: parseHexColor(params.get("bg"), DEFAULT_SLIDESHOW_OPTIONS.bg),
    shuffle: parseBool(params.get("shuffle"), isParallax ? false : DEFAULT_SLIDESHOW_OPTIONS.shuffle),
    intensity: clampFloat(params.get("intensity"), DEFAULT_SLIDESHOW_OPTIONS.intensity, 0.25, 2.5),
    hud: parseBool(params.get("hud"), DEFAULT_SLIDESHOW_OPTIONS.hud),
    scenes: clampInt(params.get("scenes"), DEFAULT_SLIDESHOW_OPTIONS.scenes, 1, 4),
    sceneTransition: parseSceneTransition(params.get("transition")),
    fx: parseFxList(params.get("fx")),
    frame: parseFrame(params.get("frame")),
    accent: parseHex(params.get("accent"), DEFAULT_SLIDESHOW_OPTIONS.accent),
    beforeLabel: (params.get("before") ?? DEFAULT_SLIDESHOW_OPTIONS.beforeLabel).slice(0, 28),
    afterLabel: (params.get("after") ?? DEFAULT_SLIDESHOW_OPTIONS.afterLabel).slice(0, 28),
  };
}
