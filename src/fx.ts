import {
  COVER_THEMES,
  FRAME_STYLES,
  FX_LIST,
  type CoverFrame,
  type CoverFx,
  type CoverTheme,
} from "./types";

const VALID_FX_SET = new Set<string>(FX_LIST);
const VALID_FRAME_SET = new Set<string>(FRAME_STYLES);
const VALID_THEME_SET = new Set<string>(COVER_THEMES);

export interface ThemePalette {
  id: CoverTheme;
  bg: string;
  surface: string;
  fg: string;
  muted: string;
  accent: string;
  accentSoft: string;
  border: string;
  isDark: boolean;
}

export const THEME_PALETTES: Record<CoverTheme, ThemePalette> = {
  light: {
    id: "light",
    bg: "#f8fefb",
    surface: "#effaf5",
    fg: "#0f241f",
    muted: "#4d6b63",
    accent: "#0e7c66",
    accentSoft: "#c7ebe0",
    border: "#cde5dc",
    isDark: false,
  },
  dark: {
    id: "dark",
    bg: "#0d1117",
    surface: "#161b22",
    fg: "#f0f6fc",
    muted: "#8b949e",
    accent: "#10b981",
    accentSoft: "#14352c",
    border: "#30363d",
    isDark: true,
  },
  mint: {
    id: "mint",
    bg: "#effaf5",
    surface: "#ffffff",
    fg: "#0b2822",
    muted: "#3e645b",
    accent: "#0e7c66",
    accentSoft: "#b5e6d6",
    border: "#bce0d4",
    isDark: false,
  },
  obsidian: {
    id: "obsidian",
    bg: "#090b0e",
    surface: "#12161c",
    fg: "#eef4f2",
    muted: "#7c8b87",
    accent: "#34d399",
    accentSoft: "#102b23",
    border: "#222933",
    isDark: true,
  },
  paper: {
    id: "paper",
    bg: "#faf6ee",
    surface: "#f2eadb",
    fg: "#1f1d1a",
    muted: "#6d6558",
    accent: "#0e7c66",
    accentSoft: "#d8e5dd",
    border: "#ddd3c0",
    isDark: false,
  },
  midnight: {
    id: "midnight",
    bg: "#0b1020",
    surface: "#131b33",
    fg: "#edf2ff",
    muted: "#8795b8",
    accent: "#38bdf8",
    accentSoft: "#132c46",
    border: "#253152",
    isDark: true,
  },
  amber: {
    id: "amber",
    bg: "#16120d",
    surface: "#221b13",
    fg: "#fdf6e9",
    muted: "#a9987e",
    accent: "#f59e0b",
    accentSoft: "#3a2a12",
    border: "#3a2e20",
    isDark: true,
  },
};

export function parseTheme(raw: string | null, fallback: CoverTheme = "light"): CoverTheme {
  const v = (raw ?? "").trim().toLowerCase();
  if (VALID_THEME_SET.has(v)) return v as CoverTheme;
  return fallback;
}

export function parseHex(raw: string | null, fallback: string): string {
  if (!raw) return fallback;
  const cleaned = raw.trim().replace(/^#/, "");
  if (/^[0-9a-fA-F]{3}$|^[0-9a-fA-F]{6}$/.test(cleaned)) {
    return `#${cleaned}`;
  }
  return fallback;
}

export function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace(/^#/, "");
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean.padEnd(6, "0").slice(0, 6);
  const num = Number.parseInt(full, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

export function parseFxList(raw: string | null): CoverFx[] {
  if (!raw) return [];
  const out: CoverFx[] = [];
  const seen = new Set<CoverFx>();
  for (const part of raw.split(/[,+\s]+/)) {
    const k = part.trim().toLowerCase();
    if (!k || k === "none") continue;
    const mapped =
      k === "scanlines"
        ? "crt"
        : k === "noise" || k === "filmgrain" || k === "risograph"
          ? "grain"
          : k === "dots"
            ? "halftone"
            : k === "glare" || k === "shine"
              ? "sheen"
              : k === "particles" || k === "dust"
                ? "fireflies"
                : k;
    if (VALID_FX_SET.has(mapped) && mapped !== "none") {
      const fx = mapped as CoverFx;
      if (!seen.has(fx)) {
        seen.add(fx);
        out.push(fx);
      }
    }
  }
  return out;
}

export function parseFrame(raw: string | null): CoverFrame {
  const v = (raw ?? "").trim().toLowerCase();
  if (v === "macos" || v === "browser" || v === "mac") return "window";
  if (v === "35mm" || v === "cinema") return "film";
  if (v === "drafting" || v === "ruler") return "blueprint";
  if (VALID_FRAME_SET.has(v)) return v as CoverFrame;
  return "none";
}

export function escapeSvgText(str: string): string {
  return str
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

/** Deterministic PRNG (Mulberry32) so procedural art & particles stay crisp and repeatable */
export function createPrng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function fmt(n: number): string {
  return Number(n.toFixed(2)).toString();
}

export interface FxLayerBundle {
  defs: string;
  styles: string;
  contentFilterAttr: string;
  contentClass: string;
  overlay: string;
  frameOverlay: string;
}

export function buildFxAndFrame(opts: {
  fx: readonly CoverFx[];
  frame: CoverFrame;
  width: number;
  height: number;
  radius: number;
  accent: string;
  bg: string;
  title?: string;
  seed?: number;
}): FxLayerBundle {
  const { fx, frame, width, height, radius, accent, bg, title, seed = 42 } = opts;
  const defs: string[] = [];
  const styles: string[] = [];
  const overlays: string[] = [];
  let contentFilterAttr = "";
  let contentClass = "";

  const rng = createPrng(seed + 1337);
  const fxSet = new Set(fx);

  // 1) Duotone SVG ColorMatrix filter applied to underlying scene
  if (fxSet.has("duotone")) {
    const [r1, g1, b1] = hexToRgb(bg);
    const [r2, g2, b2] = hexToRgb(accent);
    // Lighten highlight end slightly so dark-accent duotones stay readable
    const hr = Math.min(255, Math.round(r2 + (255 - r2) * 0.45)) / 255;
    const hg = Math.min(255, Math.round(g2 + (255 - g2) * 0.45)) / 255;
    const hb = Math.min(255, Math.round(b2 + (255 - b2) * 0.45)) / 255;
    const lr = (r1 * 0.65) / 255;
    const lg = (g1 * 0.65) / 255;
    const lb = (b1 * 0.65) / 255;

    defs.push(`<filter id="ccn-duotone" color-interpolation-filters="sRGB">
      <feColorMatrix type="saturate" values="0" result="gray" />
      <feComponentTransfer in="gray">
        <feFuncR type="table" tableValues="${fmt(lr)} ${fmt(hr)}" />
        <feFuncG type="table" tableValues="${fmt(lg)} ${fmt(hg)}" />
        <feFuncB type="table" tableValues="${fmt(lb)} ${fmt(hb)}" />
      </feComponentTransfer>
    </filter>`);
    contentFilterAttr = ` filter="url(#ccn-duotone)"`;
  }

  // 2) Glitch horizontal jitter pulse on scene
  if (fxSet.has("glitch")) {
    contentClass = "ccn-fx-glitch";
    styles.push(`
      .ccn-fx-glitch {
        animation: ccn-glitch-shake 4.2s steps(1, end) infinite;
      }
      @keyframes ccn-glitch-shake {
        0%, 86%, 100% { transform: translate(0, 0); }
        88% { transform: translate(-4px, 0); }
        90% { transform: translate(5px, -1px); }
        92% { transform: translate(-2px, 1px); }
        94% { transform: translate(0, 0); }
      }
      .ccn-glitch-bar {
        animation: ccn-glitch-bar 4.2s steps(1, end) infinite;
        opacity: 0;
      }
      @keyframes ccn-glitch-bar {
        0%, 86%, 95%, 100% { opacity: 0; transform: translateX(0); }
        88% { opacity: 0.35; transform: translateX(-14px); }
        91% { opacity: 0.25; transform: translateX(18px); }
      }
    `);
    const y1 = Math.round(height * 0.26);
    const y2 = Math.round(height * 0.64);
    overlays.push(`<g pointer-events="none">
      <rect class="ccn-glitch-bar" x="0" y="${y1}" width="${width}" height="${Math.max(4, Math.round(height * 0.03))}" fill="${accent}" />
      <rect class="ccn-glitch-bar" x="0" y="${y2}" width="${width}" height="${Math.max(3, Math.round(height * 0.02))}" fill="#ffffff" />
    </g>`);
  }

  // 3) Rain atmospheric streaks
  if (fxSet.has("rain")) {
    styles.push(`
      .ccn-rain-drop { animation: ccn-rain-fall var(--d, 1.4s) linear infinite; animation-delay: var(--dl, 0s); }
      @keyframes ccn-rain-fall {
        0% { transform: translate(0, -40px); opacity: 0; }
        12% { opacity: var(--op, 0.45); }
        88% { opacity: var(--op, 0.45); }
        100% { transform: translate(-48px, ${height + 60}px); opacity: 0; }
      }
    `);
    const count = Math.min(44, Math.max(22, Math.round(width / 22)));
    const drops: string[] = [];
    for (let i = 0; i < count; i++) {
      const x = Math.round(rng() * (width + 80));
      const len = Math.round(16 + rng() * 24);
      const dur = fmt(0.85 + rng() * 0.9);
      const delay = fmt(-rng() * 1.8);
      const op = fmt(0.22 + rng() * 0.38);
      const sw = rng() > 0.6 ? "1.4" : "1";
      drops.push(
        `<line class="ccn-rain-drop" x1="${x}" y1="0" x2="${x - 6}" y2="${len}" stroke="#e6f4ff" stroke-width="${sw}" stroke-linecap="round" style="--d:${dur}s;--dl:${delay}s;--op:${op}" />`,
      );
    }
    overlays.push(`<g pointer-events="none">${drops.join("")}</g>`);
  }

  // 4) Snow multi-depth drifting flakes
  if (fxSet.has("snow")) {
    styles.push(`
      .ccn-snow-flake { animation: ccn-snow-fall var(--d, 6s) linear infinite; animation-delay: var(--dl, 0s); }
      @keyframes ccn-snow-fall {
        0% { transform: translate(0px, -16px); opacity: 0; }
        10% { opacity: var(--op, 0.8); }
        50% { transform: translate(var(--sway, 18px), ${Math.round(height * 0.5)}px); opacity: var(--op, 0.85); }
        90% { opacity: var(--op, 0.75); }
        100% { transform: translate(0px, ${height + 20}px); opacity: 0; }
      }
    `);
    const count = Math.min(48, Math.max(26, Math.round(width / 20)));
    const flakes: string[] = [];
    for (let i = 0; i < count; i++) {
      const cx = Math.round(rng() * width);
      const r = fmt(1.2 + rng() * 2.6);
      const dur = fmt(4.5 + rng() * 5.5);
      const delay = fmt(-rng() * 9);
      const sway = Math.round((rng() - 0.5) * 44);
      const op = fmt(0.35 + rng() * 0.55);
      flakes.push(
        `<circle class="ccn-snow-flake" cx="${cx}" cy="0" r="${r}" fill="#ffffff" style="--d:${dur}s;--dl:${delay}s;--sway:${sway}px;--op:${op}" />`,
      );
    }
    overlays.push(`<g pointer-events="none">${flakes.join("")}</g>`);
  }

  // 5) Fireflies / ambient light dust particles
  if (fxSet.has("fireflies")) {
    styles.push(`
      .ccn-firefly { animation: ccn-ff-drift var(--d, 7s) ease-in-out infinite; animation-delay: var(--dl, 0s); }
      @keyframes ccn-ff-drift {
        0%, 100% { transform: translate(0px, 0px) scale(0.7); opacity: 0.15; }
        35% { transform: translate(var(--dx, 24px), var(--dy, -22px)) scale(1.15); opacity: 0.92; }
        70% { transform: translate(var(--dx2, -16px), var(--dy2, -36px)) scale(0.9); opacity: 0.55; }
      }
    `);
    const count = Math.min(28, Math.max(16, Math.round(width / 36)));
    const dots: string[] = [];
    for (let i = 0; i < count; i++) {
      const cx = Math.round(24 + rng() * (width - 48));
      const cy = Math.round(24 + rng() * (height - 48));
      const r = fmt(1.8 + rng() * 2.4);
      const dur = fmt(4.2 + rng() * 4.8);
      const delay = fmt(-rng() * 8);
      const dx = Math.round((rng() - 0.5) * 60);
      const dy = Math.round(-12 - rng() * 34);
      const dx2 = Math.round((rng() - 0.5) * 48);
      const dy2 = Math.round(-20 - rng() * 40);
      const color = i % 3 === 0 ? "#ffffff" : accent;
      dots.push(
        `<g class="ccn-firefly" style="--d:${dur}s;--dl:${delay}s;--dx:${dx}px;--dy:${dy}px;--dx2:${dx2}px;--dy2:${dy2}px"><circle cx="${cx}" cy="${cy}" r="${fmt(Number(r) * 2.6)}" fill="${color}" fill-opacity="0.22" /><circle cx="${cx}" cy="${cy}" r="${r}" fill="${color}" /></g>`,
      );
    }
    overlays.push(`<g pointer-events="none">${dots.join("")}</g>`);
  }

  // 6) Diagonal Sheen / Glossy sweep
  if (fxSet.has("sheen")) {
    styles.push(`
      .ccn-sheen-beam { animation: ccn-sheen-sweep 5.5s ease-in-out infinite; }
      @keyframes ccn-sheen-sweep {
        0%, 28% { transform: translateX(-${Math.round(width * 0.45)}px); opacity: 0; }
        34% { opacity: 0.24; }
        60% { opacity: 0.2; }
        68%, 100% { transform: translateX(${Math.round(width * 1.45)}px); opacity: 0; }
      }
    `);
    const beamW = Math.round(width * 0.14);
    overlays.push(`<g pointer-events="none" class="ccn-sheen-beam">
      <polygon points="0,0 ${beamW},0 ${beamW - Math.round(height * 0.45)},${height} ${-Math.round(height * 0.45)},${height}" fill="#ffffff" />
      <polygon points="${beamW + 14},0 ${beamW + 26},0 ${beamW + 26 - Math.round(height * 0.45)},${height} ${beamW + 14 - Math.round(height * 0.45)},${height}" fill="#ffffff" fill-opacity="0.55" />
    </g>`);
  }

  // 7) CRT Scanlines
  if (fxSet.has("crt")) {
    defs.push(`<pattern id="ccn-crt-pat" width="4" height="4" patternUnits="userSpaceOnUse">
      <rect width="4" height="2" fill="#000000" fill-opacity="0.24" />
    </pattern>`);
    styles.push(`
      .ccn-crt-scan { animation: ccn-crt-bar 7s linear infinite; }
      @keyframes ccn-crt-bar {
        0% { transform: translateY(-28px); }
        100% { transform: translateY(${height + 28}px); }
      }
    `);
    overlays.push(`<g pointer-events="none">
      <rect x="0" y="0" width="${width}" height="${height}" fill="url(#ccn-crt-pat)" />
      <rect class="ccn-crt-scan" x="0" y="0" width="${width}" height="24" fill="#ffffff" fill-opacity="0.06" />
      <rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" rx="${radius}" fill="none" stroke="rgba(0,0,0,0.4)" stroke-width="6" />
    </g>`);
  }

  // 8) Halftone editorial dot screen
  if (fxSet.has("halftone")) {
    defs.push(`<pattern id="ccn-halftone-pat" width="7" height="7" patternUnits="userSpaceOnUse">
      <circle cx="2" cy="2" r="1.05" fill="#000000" fill-opacity="0.16" />
      <circle cx="5.5" cy="5.5" r="0.85" fill="#ffffff" fill-opacity="0.1" />
    </pattern>`);
    overlays.push(
      `<rect pointer-events="none" x="0" y="0" width="${width}" height="${height}" fill="url(#ccn-halftone-pat)" />`,
    );
  }

  // 9) Static fine print grain (lightweight feTurbulence)
  if (fxSet.has("grain")) {
    defs.push(`<filter id="ccn-grain-flt" x="0%" y="0%" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency="0.82" numOctaves="2" stitchTiles="stitch" />
      <feColorMatrix type="saturate" values="0" />
    </filter>`);
    overlays.push(
      `<rect pointer-events="none" x="0" y="0" width="${width}" height="${height}" filter="url(#ccn-grain-flt)" opacity="0.13" />`,
    );
  }

  // 10) Frame / Mockup chrome
  let frameOverlay = "";
  if (frame === "window") {
    const barH = 30;
    const labelText = escapeSvgText(title ? title.slice(0, 40) : "covercn — preview");
    frameOverlay = `<g pointer-events="none">
      <rect x="0" y="0" width="${width}" height="${barH}" fill="rgba(15,20,25,0.88)" />
      <line x1="0" y1="${barH}" x2="${width}" y2="${barH}" stroke="rgba(255,255,255,0.12)" stroke-width="1" />
      <circle cx="16" cy="15" r="4.5" fill="#ff5f56" />
      <circle cx="31" cy="15" r="4.5" fill="#ffbd2e" />
      <circle cx="46" cy="15" r="4.5" fill="#27c93f" />
      <text x="${Math.round(width / 2)}" y="19" text-anchor="middle" fill="rgba(240,246,252,0.78)" font-family="ui-monospace,SFMono-Regular,Menlo,monospace" font-size="11">${labelText}</text>
      <rect x="0.75" y="0.75" width="${width - 1.5}" height="${height - 1.5}" rx="${radius}" fill="none" stroke="rgba(255,255,255,0.16)" stroke-width="1.5" />
    </g>`;
  } else if (frame === "film") {
    const stripH = 22;
    const holeW = 12;
    const holeH = 8;
    const step = 26;
    const holes: string[] = [];
    for (let x = 10; x < width - 12; x += step) {
      holes.push(
        `<rect x="${x}" y="7" width="${holeW}" height="${holeH}" rx="2" fill="rgba(255,255,255,0.22)" />`,
      );
      holes.push(
        `<rect x="${x}" y="${height - stripH + 7}" width="${holeW}" height="${holeH}" rx="2" fill="rgba(255,255,255,0.22)" />`,
      );
    }
    frameOverlay = `<g pointer-events="none">
      <rect x="0" y="0" width="${width}" height="${stripH}" fill="rgba(9,11,14,0.9)" />
      <rect x="0" y="${height - stripH}" width="${width}" height="${stripH}" fill="rgba(9,11,14,0.9)" />
      ${holes.join("")}
    </g>`;
  } else if (frame === "blueprint") {
    const pad = 14;
    const tick = 10;
    const ticks: string[] = [];
    for (let x = pad + 40; x < width - pad - 20; x += 40) {
      ticks.push(
        `<line x1="${x}" y1="${pad}" x2="${x}" y2="${pad + 4}" stroke="${accent}" stroke-opacity="0.55" stroke-width="1" />`,
      );
      ticks.push(
        `<line x1="${x}" y1="${height - pad}" x2="${x}" y2="${height - pad - 4}" stroke="${accent}" stroke-opacity="0.55" stroke-width="1" />`,
      );
    }
    frameOverlay = `<g pointer-events="none">
      <rect x="${pad}" y="${pad}" width="${width - pad * 2}" height="${height - pad * 2}" fill="none" stroke="${accent}" stroke-opacity="0.45" stroke-width="1" stroke-dasharray="4 4" />
      <path d="M${pad - 4},${pad + tick} L${pad - 4},${pad - 4} L${pad + tick},${pad - 4}
               M${width - pad - tick},${pad - 4} L${width - pad + 4},${pad - 4} L${width - pad + 4},${pad + tick}
               M${pad - 4},${height - pad - tick} L${pad - 4},${height - pad + 4} L${pad + tick},${height - pad + 4}
               M${width - pad - tick},${height - pad + 4} L${width - pad + 4},${height - pad + 4} L${width - pad + 4},${height - pad - tick}"
            fill="none" stroke="${accent}" stroke-width="1.6" />
      ${ticks.join("")}
      <text x="${width - pad - 6}" y="${height - pad - 6}" text-anchor="end" fill="${accent}" fill-opacity="0.82" font-family="ui-monospace,SFMono-Regular,Menlo,monospace" font-size="10">${width}×${height}px</text>
    </g>`;
  }

  return {
    defs: defs.join("\n    "),
    styles: styles.join("\n"),
    contentFilterAttr,
    contentClass,
    overlay: overlays.join("\n  "),
    frameOverlay,
  };
}
