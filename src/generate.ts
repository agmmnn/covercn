import {
  buildFxAndFrame,
  createPrng,
  escapeSvgText,
  hashString,
  parseFrame,
  parseFxList,
  parseHex,
  parseTheme,
  THEME_PALETTES,
} from "./fx";
import {
  GENERATE_PATTERNS,
  type CoverFrame,
  type CoverFx,
  type CoverTheme,
  type GeneratePattern,
} from "./types";

const VALID_PATTERNS = new Set<string>(GENERATE_PATTERNS);

export interface GenerateOptions {
  pattern: GeneratePattern;
  theme: CoverTheme;
  title: string;
  subtitle: string;
  badge: string;
  align: "center" | "left";
  bg: string;
  surface: string;
  fg: string;
  muted: string;
  accent: string;
  accentSoft: string;
  border: string;
  width: number;
  height: number;
  radius: number;
  animate: boolean;
  duration: number;
  seed: number;
  fx: CoverFx[];
  frame: CoverFrame;
}

function clampInt(val: string | null, fallback: number, min: number, max: number): number {
  if (val === null) return fallback;
  const n = Number.parseInt(val, 10);
  return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : fallback;
}

function clampFloat(val: string | null, fallback: number, min: number, max: number): number {
  if (val === null) return fallback;
  const n = Number.parseFloat(val);
  return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : fallback;
}

function parseBool(val: string | null, fallback: boolean): boolean {
  if (val === null) return fallback;
  const v = val.toLowerCase();
  if (v === "1" || v === "true" || v === "yes" || v === "on") return true;
  if (v === "0" || v === "false" || v === "no" || v === "off") return false;
  return fallback;
}

function fmt(n: number): string {
  return Number(n.toFixed(2)).toString();
}

export function normalizePattern(raw: string | null): GeneratePattern {
  const v = (raw ?? "").trim().toLowerCase();
  if (VALID_PATTERNS.has(v)) return v as GeneratePattern;
  if (v === "topography" || v === "contour" || v === "contours") return "topo";
  if (v === "pcb" || v === "traces") return "circuit";
  if (v === "isometric" || v === "perspective") return "grid";
  if (v === "swiss" || v === "geometric") return "bauhaus";
  if (v === "wave" || v === "ribbons") return "waves";
  if (v === "dots" || v === "radar") return "matrix";
  if (v === "starfield" || v === "constellation") return "stars";
  if (v === "lattice" || v === "ribbons") return "mesh";
  return "topo";
}

export function parseGenerateOptions(params: URLSearchParams): GenerateOptions {
  const theme = parseTheme(params.get("theme"), "light");
  const palette = THEME_PALETTES[theme];
  const title = (params.get("title") ?? "covercn").slice(0, 64);
  const subtitle = (params.get("subtitle") ?? "").slice(0, 110);
  const badge = (params.get("badge") ?? "").slice(0, 36);
  const align = (params.get("align") ?? "").toLowerCase() === "left" ? "left" : "center";
  const rawSeed = params.get("seed");
  const seed =
    rawSeed !== null && rawSeed.trim().length > 0
      ? Number.isFinite(Number(rawSeed))
        ? Math.abs(Math.floor(Number(rawSeed)))
        : hashString(rawSeed)
      : hashString(`${title}|${params.get("pattern") ?? "topo"}`);

  return {
    pattern: normalizePattern(params.get("pattern") ?? params.get("bgPattern")),
    theme,
    title,
    subtitle,
    badge,
    align,
    bg: parseHex(params.get("bg"), palette.bg),
    surface: palette.surface,
    fg: parseHex(params.get("fg") ?? params.get("color"), palette.fg),
    muted: palette.muted,
    accent: parseHex(params.get("accent"), palette.accent),
    accentSoft: palette.accentSoft,
    border: palette.border,
    width: clampInt(params.get("w") ?? params.get("width"), 900, 320, 1920),
    height: clampInt(params.get("h") ?? params.get("height"), 360, 140, 1080),
    radius: clampInt(params.get("radius"), 12, 0, 64),
    animate: parseBool(params.get("animate"), true),
    duration: clampFloat(params.get("duration") ?? params.get("speed"), 10, 2, 30),
    seed,
    fx: parseFxList(params.get("fx")),
    frame: parseFrame(params.get("frame")),
  };
}

function renderPatternLayer(opts: GenerateOptions): { defs: string; styles: string; markup: string } {
  const { pattern, width: w, height: h, accent, accentSoft, border, surface, animate, duration, seed } = opts;
  const rng = createPrng(seed || 101);
  const dur = fmt(duration);

  if (pattern === "topo") {
    const paths: string[] = [];
    const rings = 9;
    const cx1 = w * (0.24 + rng() * 0.14);
    const cy1 = h * (0.42 + rng() * 0.22);
    const cx2 = w * (0.72 + rng() * 0.14);
    const cy2 = h * (0.48 + rng() * 0.2);

    const buildBlob = (cx: number, cy: number, rx: number, ry: number, phase: number): string => {
      const pts = 24;
      const coords: [number, number][] = [];
      for (let i = 0; i < pts; i++) {
        const a = (i / pts) * Math.PI * 2;
        const wobble = 1 + 0.14 * Math.sin(a * 3 + phase) + 0.08 * Math.cos(a * 5 - phase * 0.7);
        coords.push([cx + Math.cos(a) * rx * wobble, cy + Math.sin(a) * ry * wobble]);
      }
      let d = `M ${fmt(coords[0][0])},${fmt(coords[0][1])}`;
      for (let i = 0; i < pts; i++) {
        const p1 = coords[i];
        const p2 = coords[(i + 1) % pts];
        const mx = (p1[0] + p2[0]) / 2;
        const my = (p1[1] + p2[1]) / 2;
        d += ` Q ${fmt(p1[0])},${fmt(p1[1])} ${fmt(mx)},${fmt(my)}`;
      }
      return d + " Z";
    };

    for (let i = 1; i <= rings; i++) {
      const t = i / rings;
      const isAccent = i % 3 === 0;
      const stroke = isAccent ? accent : border;
      const op = isAccent ? "0.42" : "0.75";
      const d1 = buildBlob(cx1, cy1, 36 + t * w * 0.36, 22 + t * h * 0.56, i * 0.45);
      const d2 = buildBlob(cx2, cy2, 32 + t * w * 0.34, 20 + t * h * 0.54, i * 0.6 + 1.5);
      const dash = isAccent ? ` stroke-dasharray="18 10"` : "";
      const cls = animate && isAccent ? ` class="ccn-topo-flow"` : animate ? ` class="ccn-topo-drift"` : "";
      paths.push(
        `<path${cls} d="${d1}" fill="none" stroke="${stroke}" stroke-opacity="${op}" stroke-width="${isAccent ? 1.5 : 1}"${dash} style="animation-delay:${fmt(-i * 0.7)}s" />`,
      );
      paths.push(
        `<path${cls} d="${d2}" fill="none" stroke="${stroke}" stroke-opacity="${op}" stroke-width="${isAccent ? 1.5 : 1}"${dash} style="animation-delay:${fmt(-i * 0.9)}s" />`,
      );
    }

    const styles = animate
      ? `
      .ccn-topo-flow { animation: ccn-topo-dash ${dur}s linear infinite; }
      .ccn-topo-drift { animation: ccn-topo-breathe ${fmt(duration * 1.4)}s ease-in-out infinite; transform-box: fill-box; transform-origin: center; }
      @keyframes ccn-topo-dash { to { stroke-dashoffset: -112; } }
      @keyframes ccn-topo-breathe { 0%, 100% { transform: scale(1); } 50% { transform: scale(1.022); } }
    `
      : "";
    return { defs: "", styles, markup: `<g>${paths.join("")}</g>` };
  }

  if (pattern === "circuit") {
    const traces: string[] = [];
    const pulses: string[] = [];
    const nodes: string[] = [];
    const rows = 7;
    const stepY = h / (rows + 1);

    for (let r = 1; r <= rows; r++) {
      const y = Math.round(r * stepY);
      const x1 = Math.round(w * (0.14 + rng() * 0.22));
      const x2 = x1 + Math.round(28 + rng() * 55);
      const y2 = y + (r % 2 === 0 ? -18 : 18);
      const x3 = Math.round(w * (0.62 + rng() * 0.22));
      const d = `M 0,${y} H ${x1} L ${x2},${y2} H ${x3} L ${x3 + 22},${y} H ${w}`;
      traces.push(`<path d="${d}" fill="none" stroke="${border}" stroke-width="1.25" stroke-opacity="0.72" />`);
      if (animate) {
        pulses.push(
          `<path class="ccn-pcb-pulse" d="${d}" fill="none" stroke="${accent}" stroke-width="2" stroke-linecap="round" stroke-dasharray="36 ${Math.round(w * 0.65)}" style="animation-delay:${fmt(-r * 0.9)}s" />`,
        );
      } else {
        pulses.push(
          `<path d="${d}" fill="none" stroke="${accent}" stroke-opacity="0.35" stroke-width="1.5" stroke-dasharray="24 90" />`,
        );
      }
      nodes.push(
        `<circle cx="${x1}" cy="${y}" r="3.2" fill="${surface}" stroke="${accent}" stroke-width="1.5" />`,
        `<circle cx="${x3}" cy="${y2}" r="3.2" fill="${accent}" fill-opacity="0.85" />`,
      );
    }

    const styles = animate
      ? `
      .ccn-pcb-pulse { animation: ccn-pcb-run ${fmt(duration * 0.65)}s linear infinite; }
      @keyframes ccn-pcb-run { from { stroke-dashoffset: ${Math.round(w * 0.8)}; } to { stroke-dashoffset: -${Math.round(w * 0.5)}; } }
    `
      : "";
    return {
      defs: "",
      styles,
      markup: `<g>${traces.join("")}${pulses.join("")}${nodes.join("")}</g>`,
    };
  }

  if (pattern === "grid") {
    const horizonY = Math.round(h * 0.42);
    const vLines: string[] = [];
    const hLines: string[] = [];
    const cols = 14;
    for (let i = -cols; i <= cols; i++) {
      const topX = w / 2 + i * (w / 18);
      const botX = w / 2 + i * (w / 6.2);
      vLines.push(
        `<line x1="${fmt(topX)}" y1="${horizonY}" x2="${fmt(botX)}" y2="${h}" stroke="${border}" stroke-width="1" stroke-opacity="0.78" />`,
      );
    }
    const hCount = 8;
    for (let i = 0; i < hCount; i++) {
      const t = i / hCount;
      const y = horizonY + Math.pow(t, 1.85) * (h - horizonY);
      const cls = animate ? ` class="ccn-grid-row"` : "";
      hLines.push(
        `<line${cls} x1="0" y1="${fmt(y)}" x2="${w}" y2="${fmt(y)}" stroke="${i % 2 === 0 ? accent : border}" stroke-opacity="${i % 2 === 0 ? 0.35 : 0.72}" stroke-width="${i % 2 === 0 ? 1.25 : 1}" style="animation-delay:${fmt(-i * (duration / hCount))}s" />`,
      );
    }
    // Clean upper subtle architectural grid
    const defs = `<pattern id="ccn-top-grid" width="32" height="32" patternUnits="userSpaceOnUse">
      <path d="M 32 0 L 0 0 0 32" fill="none" stroke="${border}" stroke-width="0.8" stroke-opacity="0.45" />
    </pattern>`;
    const styles = animate
      ? `
      .ccn-grid-row { animation: ccn-grid-slide ${fmt(duration * 0.7)}s linear infinite; }
      @keyframes ccn-grid-slide {
        0% { transform: translateY(-${Math.round((h - horizonY) * 0.14)}px); opacity: 0.15; }
        50% { opacity: 0.65; }
        100% { transform: translateY(${Math.round((h - horizonY) * 0.18)}px); opacity: 0.15; }
      }
    `
      : "";
    return {
      defs,
      styles,
      markup: `<g>
        <rect x="0" y="0" width="${w}" height="${horizonY}" fill="url(#ccn-top-grid)" />
        <line x1="0" y1="${horizonY}" x2="${w}" y2="${horizonY}" stroke="${accent}" stroke-opacity="0.5" stroke-width="1.5" />
        <g clip-path="inset(${horizonY}px 0 0 0)">${vLines.join("")}${hLines.join("")}</g>
      </g>`,
    };
  }

  if (pattern === "bauhaus") {
    const cell = Math.max(54, Math.round(h / 4));
    const cols = Math.ceil(w / cell) + 1;
    const rows = Math.ceil(h / cell) + 1;
    const shapes: string[] = [];
    const palette = [accent, accentSoft, surface, border];

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        // Keep center clean for readable typography
        const cx = c * cell + cell / 2;
        const cy = r * cell + cell / 2;
        const inSafeCenter = cx > w * 0.24 && cx < w * 0.76 && cy > h * 0.22 && cy < h * 0.78;
        if (inSafeCenter && rng() > 0.28) continue;

        const x = c * cell;
        const y = r * cell;
        const kind = Math.floor(rng() * 5);
        const fill = palette[Math.floor(rng() * palette.length)];
        const op = inSafeCenter ? "0.24" : fill === accent ? "0.85" : "0.75";
        const spinCls = animate && kind <= 1 ? ` class="ccn-bh-spin"` : animate && kind === 2 ? ` class="ccn-bh-slide"` : "";
        const styleAttr = animate ? ` style="animation-delay:${fmt(-(r + c) * 0.6)}s"` : "";

        if (kind === 0) {
          shapes.push(
            `<path${spinCls} d="M${x},${y} L${x + cell},${y} A${cell},${cell} 0 0 1 ${x},${y + cell} Z" fill="${fill}" fill-opacity="${op}"${styleAttr} />`,
          );
        } else if (kind === 1) {
          shapes.push(
            `<circle${spinCls} cx="${fmt(cx)}" cy="${fmt(cy)}" r="${fmt(cell * 0.36)}" fill="${fill}" fill-opacity="${op}"${styleAttr} />`,
          );
        } else if (kind === 2) {
          shapes.push(
            `<rect${spinCls} x="${x + 6}" y="${y + 6}" width="${cell - 12}" height="${cell - 12}" rx="6" fill="none" stroke="${fill}" stroke-width="2" stroke-opacity="${op}"${styleAttr} />`,
          );
        } else if (kind === 3) {
          shapes.push(
            `<polygon points="${x},${y + cell} ${x + cell},${y} ${x + cell},${y + cell}" fill="${fill}" fill-opacity="${op}" />`,
          );
        }
      }
    }

    const styles = animate
      ? `
      .ccn-bh-spin { transform-box: fill-box; transform-origin: center; animation: ccn-bh-rot ${fmt(duration * 1.4)}s ease-in-out infinite; }
      .ccn-bh-slide { animation: ccn-bh-bob ${fmt(duration * 0.9)}s ease-in-out infinite; }
      @keyframes ccn-bh-rot { 0%, 100% { transform: rotate(0deg); } 50% { transform: rotate(90deg); } }
      @keyframes ccn-bh-bob { 0%, 100% { transform: translateY(0px); } 50% { transform: translateY(-6px); } }
    `
      : "";
    return { defs: "", styles, markup: `<g>${shapes.join("")}</g>` };
  }

  if (pattern === "waves") {
    const layers = 5;
    const wavePaths: string[] = [];
    const fills = [surface, accentSoft, border, accentSoft, accent];
    const opacities = [0.65, 0.55, 0.48, 0.72, 0.24];

    for (let i = 0; i < layers; i++) {
      const baseY = h * (0.48 + i * 0.11);
      const amp = 14 + i * 5;
      const freq = 2 + (i % 2);
      const spanW = w * 1.4;
      let d = `M ${-Math.round(w * 0.2)},${h + 20} L ${-Math.round(w * 0.2)},${fmt(baseY)}`;
      const steps = 28;
      for (let s = 0; s <= steps; s++) {
        const px = -w * 0.2 + (s / steps) * spanW;
        const py = baseY + Math.sin((s / steps) * Math.PI * 2 * freq + i * 1.1) * amp;
        d += ` L ${fmt(px)},${fmt(py)}`;
      }
      d += ` L ${Math.round(w * 1.2)},${h + 20} Z`;
      const cls = animate ? ` class="ccn-wave-l${i}"` : "";
      wavePaths.push(
        `<path${cls} d="${d}" fill="${fills[i]}" fill-opacity="${opacities[i]}" stroke="${accent}" stroke-opacity="${i === layers - 1 ? 0.45 : 0.16}" stroke-width="1.2" />`,
      );
    }

    const styles = animate
      ? Array.from({ length: layers }, (_, i) => {
          const shift = (i % 2 === 0 ? 1 : -1) * (18 + i * 8);
          const dSec = fmt(duration * (0.85 + i * 0.22));
          return `.ccn-wave-l${i} { animation: ccn-wv-${i} ${dSec}s ease-in-out infinite; }
          @keyframes ccn-wv-${i} { 0%, 100% { transform: translateX(0px); } 50% { transform: translateX(${shift}px); } }`;
        }).join("\n")
      : "";
    return { defs: "", styles, markup: `<g>${wavePaths.join("")}</g>` };
  }

  if (pattern === "matrix") {
    const gap = 26;
    const cols = Math.floor(w / gap);
    const rows = Math.floor(h / gap);
    const offsetX = (w - (cols - 1) * gap) / 2;
    const offsetY = (h - (rows - 1) * gap) / 2;
    const dots: string[] = [];

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const cx = offsetX + c * gap;
        const cy = offsetY + r * gap;
        const dist = Math.hypot((cx - w / 2) / (w * 0.5), (cy - h / 2) / (h * 0.5));
        const isAccent = (r + c) % 5 === 0 || dist > 0.72;
        const rad = isAccent ? 2.3 : 1.5;
        const delay = fmt(-((c * 0.14 + r * 0.18) % duration));
        const cls = animate ? ` class="ccn-mtx-dot"` : "";
        dots.push(
          `<circle${cls} cx="${fmt(cx)}" cy="${fmt(cy)}" r="${rad}" fill="${isAccent ? accent : border}" fill-opacity="${isAccent ? 0.52 : 0.6}" style="animation-delay:${delay}s" />`,
        );
      }
    }

    const styles = animate
      ? `
      .ccn-mtx-dot { animation: ccn-mtx-pulse ${fmt(duration * 0.5)}s ease-in-out infinite; transform-box: fill-box; transform-origin: center; }
      @keyframes ccn-mtx-pulse { 0%, 100% { opacity: 0.25; transform: scale(0.8); } 50% { opacity: 0.9; transform: scale(1.35); } }
    `
      : "";
    return { defs: "", styles, markup: `<g>${dots.join("")}</g>` };
  }

  if (pattern === "stars") {
    const stars: { x: number; y: number; r: number; tier: number }[] = [];
    const total = 44;
    for (let i = 0; i < total; i++) {
      stars.push({
        x: Math.round(24 + rng() * (w - 48)),
        y: Math.round(20 + rng() * (h - 40)),
        r: Number((1.1 + rng() * 2.2).toFixed(2)),
        tier: i % 3,
      });
    }
    const links: string[] = [];
    for (let i = 0; i < stars.length; i++) {
      for (let j = i + 1; j < stars.length; j++) {
        const d = Math.hypot(stars[i].x - stars[j].x, stars[i].y - stars[j].y);
        if (d < 110 && links.length < 32) {
          links.push(
            `<line x1="${stars[i].x}" y1="${stars[i].y}" x2="${stars[j].x}" y2="${stars[j].y}" stroke="${border}" stroke-opacity="0.55" stroke-width="1" />`,
          );
        }
      }
    }
    const tiers = [0, 1, 2].map((t) => {
      const items = stars
        .filter((s) => s.tier === t)
        .map(
          (s) =>
            `<circle cx="${s.x}" cy="${s.y}" r="${s.r}" fill="${t === 2 ? accent : border}" fill-opacity="${t === 2 ? 0.9 : 0.72}" />`,
        )
        .join("");
      const cls = animate ? ` class="ccn-star-t${t}"` : "";
      return `<g${cls}>${items}</g>`;
    });

    const styles = animate
      ? `
      .ccn-star-t0 { animation: ccn-st-0 ${fmt(duration * 1.4)}s ease-in-out infinite; }
      .ccn-star-t1 { animation: ccn-st-1 ${fmt(duration * 1.0)}s ease-in-out infinite; }
      .ccn-star-t2 { animation: ccn-st-2 ${fmt(duration * 0.75)}s ease-in-out infinite; }
      @keyframes ccn-st-0 { 0%, 100% { transform: translate(0, 0); } 50% { transform: translate(8px, -4px); } }
      @keyframes ccn-st-1 { 0%, 100% { transform: translate(0, 0); } 50% { transform: translate(-12px, 6px); } }
      @keyframes ccn-st-2 { 0%, 100% { transform: translate(0, 0); } 50% { transform: translate(16px, -8px); } }
    `
      : "";
    return {
      defs: "",
      styles,
      markup: `<g>${links.join("")}${tiers.join("")}</g>`,
    };
  }

  // Default / "mesh": crisp geometric diagonal ribbon lattice (flat, zero blur!)
  const ribbons: string[] = [];
  const count = 12;
  for (let i = 0; i < count; i++) {
    const offset = (i - 2) * (w / 8);
    const isAccent = i % 3 === 0;
    const sw = isAccent ? 28 : 14;
    const cls = animate ? ` class="ccn-mesh-rib"` : "";
    ribbons.push(
      `<line${cls} x1="${fmt(offset)}" y1="${h + 40}" x2="${fmt(offset + h * 0.9)}" y2="-40" stroke="${isAccent ? accentSoft : surface}" stroke-width="${sw}" stroke-opacity="${isAccent ? 0.65 : 0.85}" style="animation-delay:${fmt(-i * 0.4)}s" />`,
    );
    ribbons.push(
      `<line x1="${fmt(offset)}" y1="${h + 40}" x2="${fmt(offset + h * 0.9)}" y2="-40" stroke="${isAccent ? accent : border}" stroke-width="1" stroke-opacity="${isAccent ? 0.35 : 0.45}" />`,
    );
  }
  const styles = animate
    ? `
    .ccn-mesh-rib { animation: ccn-mesh-shift ${fmt(duration)}s ease-in-out infinite; }
    @keyframes ccn-mesh-shift { 0%, 100% { transform: translateX(0px); } 50% { transform: translateX(18px); } }
  `
    : "";
  return { defs: "", styles, markup: `<g>${ribbons.join("")}</g>` };
}

export function renderGenerateSvg(options: GenerateOptions): string {
  const {
    width: w,
    height: h,
    radius,
    bg,
    surface,
    fg,
    muted,
    accent,
    accentSoft,
    border,
    title,
    subtitle,
    badge,
    align,
    fx,
    frame,
    seed,
  } = options;

  const pat = renderPatternLayer(options);
  const fxBundle = buildFxAndFrame({
    fx,
    frame,
    width: w,
    height: h,
    radius,
    accent,
    bg,
    title: title || "covercn",
    seed,
  });

  const clipDef =
    radius > 0
      ? `<clipPath id="ccn-gen-clip"><rect x="0" y="0" width="${w}" height="${h}" rx="${radius}" ry="${radius}" /></clipPath>`
      : "";

  const textAnchor = align === "left" ? "start" : "middle";
  const anchorX = align === "left" ? Math.round(w * 0.08) : Math.round(w / 2);
  const titleSize = Math.max(26, Math.min(58, Math.round(h * 0.145)));
  const subSize = Math.max(13, Math.min(20, Math.round(h * 0.048)));
  const hasTitle = title.trim().length > 0;
  const hasSub = subtitle.trim().length > 0;
  const hasBadge = badge.trim().length > 0;

  let textCenterY = h * 0.52;
  if (hasBadge && hasSub) textCenterY = h * 0.52;
  else if (hasBadge && !hasSub) textCenterY = h * 0.56;
  else if (!hasBadge && hasSub) textCenterY = h * 0.47;

  const safeTitle = escapeSvgText(title);
  const safeSub = escapeSvgText(subtitle);
  const safeBadge = escapeSvgText(badge);

  let badgeMarkup = "";
  if (hasBadge) {
    const pillW = Math.min(w - 64, Math.max(88, badge.length * 7.6 + 28));
    const pillH = 26;
    const pillX = align === "left" ? anchorX : anchorX - pillW / 2;
    const pillY = Math.round(textCenterY - titleSize * 0.9 - pillH - 12);
    badgeMarkup = `<g>
      <rect x="${fmt(pillX)}" y="${pillY}" width="${fmt(pillW)}" height="${pillH}" rx="13" fill="${surface}" stroke="${border}" stroke-width="1" />
      <circle cx="${fmt(pillX + 13)}" cy="${pillY + 13}" r="3.5" fill="${accent}" />
      <text x="${fmt(pillX + 24)}" y="${pillY + 17}" fill="${fg}" font-family="ui-monospace,SFMono-Regular,Menlo,monospace" font-size="11.5" font-weight="600">${safeBadge}</text>
    </g>`;
  }

  // Subtle flat card backing behind text for high readability on dense patterns
  const cardMarkup = hasTitle
    ? `<g>
        ${badgeMarkup}
        <text x="${anchorX}" y="${fmt(textCenterY)}" text-anchor="${textAnchor}" fill="${fg}" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,Inter,Helvetica,Arial,sans-serif" font-size="${titleSize}" font-weight="700" letter-spacing="-0.03em">${safeTitle}</text>
        ${
          hasSub
            ? `<text x="${anchorX}" y="${fmt(textCenterY + Math.round(subSize * 1.95))}" text-anchor="${textAnchor}" fill="${muted}" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,Inter,Helvetica,Arial,sans-serif" font-size="${subSize}" font-weight="400">${safeSub}</text>`
            : ""
        }
      </g>`
    : "";

  const cornerBorder = `<rect x="0.5" y="0.5" width="${w - 1}" height="${h - 1}" rx="${radius}" fill="none" stroke="${border}" stroke-width="1" />`;

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${safeTitle || "covercn procedural cover"}">
  <defs>
    ${clipDef}
    ${pat.defs}
    ${fxBundle.defs}
  </defs>
  <style>
    ${pat.styles}
    ${fxBundle.styles}
  </style>
  <g${radius > 0 ? ' clip-path="url(#ccn-gen-clip)"' : ""}>
    <g${fxBundle.contentFilterAttr}${fxBundle.contentClass ? ` class="${fxBundle.contentClass}"` : ""}>
      <rect x="0" y="0" width="${w}" height="${h}" fill="${bg}" />
      ${pat.markup}
      <rect x="0" y="0" width="${w}" height="${h}" fill="${accentSoft}" fill-opacity="0.04" />
      ${cardMarkup}
    </g>
    ${fxBundle.overlay}
    ${fxBundle.frameOverlay}
    ${frame === "none" ? cornerBorder : ""}
  </g>
</svg>`;
}
