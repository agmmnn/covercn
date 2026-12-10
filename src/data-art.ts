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
  DATA_ART_STYLES,
  type CoverFrame,
  type CoverFx,
  type CoverTheme,
  type DataArtStyle,
  type RepoStatsData,
} from "./types";

const VALID_STYLES = new Set<string>(DATA_ART_STYLES);

export const LANGUAGE_COLORS: Record<string, string> = {
  TypeScript: "#3178c6",
  JavaScript: "#f1e05a",
  Rust: "#dea584",
  Python: "#3572a5",
  Go: "#00add8",
  Swift: "#f05138",
  CSS: "#563d7c",
  HTML: "#e34c26",
  Shell: "#89e051",
  C: "#555555",
  "C++": "#f34b7d",
  Java: "#b07219",
  Ruby: "#701516",
  Kotlin: "#a97bff",
  Vue: "#41b883",
  Svelte: "#ff3e00",
  Zig: "#ec915c",
  Dockerfile: "#384d54",
};

export function colorForLanguage(name: string, index: number): string {
  if (name in LANGUAGE_COLORS) return LANGUAGE_COLORS[name];
  const fallback = ["#0e7c66", "#38bdf8", "#f59e0b", "#a78bfa", "#fb7185", "#34d399"];
  return fallback[index % fallback.length];
}

export interface DataArtOptions {
  style: DataArtStyle;
  theme: CoverTheme;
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
  hud: boolean;
  animate: boolean;
  fx: CoverFx[];
  frame: CoverFrame;
}

function clampInt(val: string | null, fallback: number, min: number, max: number): number {
  if (val === null) return fallback;
  const n = Number.parseInt(val, 10);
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

function formatCompact(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}m`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}k`;
  return String(n);
}

export function parseDataArtOptions(params: URLSearchParams): DataArtOptions {
  const rawStyle = (params.get("style") ?? "skyline").trim().toLowerCase();
  const style: DataArtStyle = VALID_STYLES.has(rawStyle)
    ? (rawStyle as DataArtStyle)
    : rawStyle === "mountains" || rawStyle === "commits" || rawStyle === "terrain"
      ? "skyline"
      : rawStyle === "languages" || rawStyle === "lang"
        ? "strata"
        : rawStyle === "dna" || rawStyle === "hash"
          ? "seed"
          : "skyline";

  const theme = parseTheme(params.get("theme"), "dark");
  const palette = THEME_PALETTES[theme];

  return {
    style,
    theme,
    bg: parseHex(params.get("bg"), palette.bg),
    surface: palette.surface,
    fg: parseHex(params.get("fg") ?? params.get("color"), palette.fg),
    muted: palette.muted,
    accent: parseHex(params.get("accent"), palette.accent),
    accentSoft: palette.accentSoft,
    border: palette.border,
    width: clampInt(params.get("w") ?? params.get("width"), 900, 360, 1920),
    height: clampInt(params.get("h") ?? params.get("height"), 360, 160, 1080),
    radius: clampInt(params.get("radius"), 12, 0, 64),
    hud: parseBool(params.get("hud"), true),
    animate: parseBool(params.get("animate"), true),
    fx: parseFxList(params.get("fx")),
    frame: parseFrame(params.get("frame")),
  };
}

export function renderDataArtSvg(data: RepoStatsData, options: DataArtOptions): string {
  const {
    style,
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
    hud,
    animate,
    fx,
    frame,
  } = options;

  const repoKey = `${data.owner}/${data.repo}`;
  const seed = hashString(repoKey);
  const rng = createPrng(seed);
  const fxBundle = buildFxAndFrame({
    fx,
    frame,
    width: w,
    height: h,
    radius,
    accent,
    bg,
    title: repoKey,
    seed,
  });

  const clipDef =
    radius > 0
      ? `<clipPath id="ccn-da-clip"><rect x="0" y="0" width="${w}" height="${h}" rx="${radius}" ry="${radius}" /></clipPath>`
      : "";

  let artMarkup = "";
  let artStyles = "";

  if (style === "skyline") {
    // 52-week commit activity rendered as 3 parallax mountain/skyline ridges + drifting clouds
    const weeks =
      data.weeklyCommits.length >= 12
        ? data.weeklyCommits
        : Array.from({ length: 52 }, (_, i) =>
            Math.round(4 + rng() * 18 + Math.sin(i * 0.35) * 6 + (i % 7 === 0 ? 12 : 0)),
          );
    const maxVal = Math.max(1, ...weeks);
    const totalCommits = weeks.reduce((a, b) => a + b, 0);

    const buildRidge = (
      series: number[],
      baseY: number,
      peakH: number,
      offsetX: number,
      smooth: boolean,
    ): string => {
      const n = series.length;
      const span = w + 120;
      const startX = -60 + offsetX;
      let d = `M ${fmt(startX)},${h + 20}`;
      const pts: [number, number][] = [];
      for (let i = 0; i < n; i++) {
        const x = startX + (i / (n - 1)) * span;
        const norm = Math.sqrt(Math.max(0, series[i]) / maxVal);
        const y = baseY - norm * peakH;
        pts.push([x, y]);
      }
      d += ` L ${fmt(pts[0][0])},${fmt(pts[0][1])}`;
      if (smooth) {
        for (let i = 1; i < pts.length; i++) {
          const prev = pts[i - 1];
          const curr = pts[i];
          const mx = (prev[0] + curr[0]) / 2;
          const my = (prev[1] + curr[1]) / 2;
          d += ` Q ${fmt(prev[0])},${fmt(prev[1])} ${fmt(mx)},${fmt(my)}`;
        }
        const last = pts[pts.length - 1];
        d += ` L ${fmt(last[0])},${fmt(last[1])}`;
      } else {
        for (let i = 1; i < pts.length; i++) {
          d += ` L ${fmt(pts[i][0])},${fmt(pts[i][1])}`;
        }
      }
      d += ` L ${fmt(startX + span)},${h + 20} Z`;
      return d;
    };

    // Far smooth ridge, mid commit ridge, front architectural bars
    const farSeries = weeks.map((v, i) => v * 0.65 + (weeks[(i + 5) % weeks.length] ?? v) * 0.35);
    const midSeries = weeks;
    const nearSeries = weeks.map((v, i) => Math.max(2, v * 0.48 + ((i * 7) % 5)));

    const dFar = buildRidge(farSeries, h * 0.72, h * 0.34, 0, true);
    const dMid = buildRidge(midSeries, h * 0.84, h * 0.42, 0, false);
    const dNear = buildRidge(nearSeries, h * 0.94, h * 0.24, 0, true);

    // Subtle geometric stars & sun/moon disc
    const stars = Array.from({ length: 24 }, () => {
      const sx = Math.round(24 + rng() * (w - 48));
      const sy = Math.round(20 + rng() * (h * 0.44));
      const sr = fmt(1 + rng() * 1.4);
      return `<circle cx="${sx}" cy="${sy}" r="${sr}" fill="${border}" fill-opacity="0.7" />`;
    }).join("");

    const moonX = Math.round(w * 0.8);
    const moonY = Math.round(h * 0.25);

    // Commit pulse highlight dots on top 5 peaks
    const peakDots = midSeries
      .map((val, i) => ({ val, i }))
      .sort((a, b) => b.val - a.val)
      .slice(0, 5)
      .map(({ val, i }) => {
        const x = -60 + (i / (midSeries.length - 1)) * (w + 120);
        const y = h * 0.84 - Math.sqrt(val / maxVal) * (h * 0.42);
        return x > 20 && x < w - 20
          ? `<circle cx="${fmt(x)}" cy="${fmt(y)}" r="3" fill="${accent}" /><circle cx="${fmt(x)}" cy="${fmt(y)}" r="7" fill="${accent}" fill-opacity="0.22" />`
          : "";
      })
      .join("");

    const cloudCls = animate ? ` class="ccn-da-cloud"` : "";
    const farCls = animate ? ` class="ccn-da-far"` : "";
    const midCls = animate ? ` class="ccn-da-mid"` : "";
    const nearCls = animate ? ` class="ccn-da-near"` : "";

    artStyles = animate
      ? `
      .ccn-da-far { animation: ccn-da-sway1 14s ease-in-out infinite; }
      .ccn-da-mid { animation: ccn-da-sway2 11s ease-in-out infinite; }
      .ccn-da-near { animation: ccn-da-sway3 8.5s ease-in-out infinite; }
      .ccn-da-cloud { animation: ccn-da-drift 18s ease-in-out infinite; }
      @keyframes ccn-da-sway1 { 0%, 100% { transform: translateX(0px); } 50% { transform: translateX(10px); } }
      @keyframes ccn-da-sway2 { 0%, 100% { transform: translateX(0px); } 50% { transform: translateX(-16px); } }
      @keyframes ccn-da-sway3 { 0%, 100% { transform: translateX(0px); } 50% { transform: translateX(22px); } }
      @keyframes ccn-da-drift { 0%, 100% { transform: translateX(-12px); } 50% { transform: translateX(24px); } }
    `
      : "";

    artMarkup = `
      ${stars}
      <circle cx="${moonX}" cy="${moonY}" r="28" fill="${accentSoft}" fill-opacity="0.5" stroke="${accent}" stroke-opacity="0.45" stroke-width="1.2" />
      <circle cx="${moonX}" cy="${moonY}" r="42" fill="none" stroke="${border}" stroke-opacity="0.5" stroke-dasharray="4 4" />
      <g${cloudCls}>
        <rect x="${Math.round(w * 0.56)}" y="${Math.round(h * 0.24)}" width="74" height="10" rx="5" fill="${surface}" stroke="${border}" stroke-width="1" />
        <rect x="${Math.round(w * 0.64)}" y="${Math.round(h * 0.31)}" width="48" height="8" rx="4" fill="${surface}" stroke="${border}" stroke-width="1" />
      </g>
      <g${farCls}>
        <path d="${dFar}" fill="${surface}" stroke="${border}" stroke-width="1.2" />
      </g>
      <g${midCls}>
        <path d="${dMid}" fill="${accentSoft}" fill-opacity="0.52" stroke="${accent}" stroke-width="1.8" />
        ${peakDots}
      </g>
      <g${nearCls}>
        <path d="${dNear}" fill="${bg}" fill-opacity="0.88" stroke="${border}" stroke-width="1.2" />
      </g>
      <text x="${w - 22}" y="${h - 16}" text-anchor="end" fill="${muted}" font-family="ui-monospace,SFMono-Regular,Menlo,monospace" font-size="10.5">${formatCompact(totalCommits)} commits · 52w skyline</text>
    `;
  } else if (style === "strata") {
    // Language breakdown rendered as swaying geological wave strata
    const langs =
      data.languages.length > 0
        ? data.languages.slice(0, 6)
        : [
            { name: data.primaryLanguage || "TypeScript", bytes: 70, share: 0.7, color: colorForLanguage(data.primaryLanguage || "TypeScript", 0) },
            { name: "CSS", bytes: 20, share: 0.2, color: colorForLanguage("CSS", 1) },
            { name: "HTML", bytes: 10, share: 0.1, color: colorForLanguage("HTML", 2) },
          ];

    const startY = h * 0.44;
    const availH = h - startY;
    let cursorY = startY;
    const bands: string[] = [];

    langs.forEach((lang, idx) => {
      const bandH = Math.max(24, lang.share * availH);
      const yTop = cursorY;
      cursorY += bandH;
      const steps = 20;
      const amp = 8 + (idx % 3) * 4;
      let d = `M -40,${h + 20} L -40,${fmt(yTop)}`;
      for (let s = 0; s <= steps; s++) {
        const px = -40 + (s / steps) * (w + 80);
        const py = yTop + Math.sin((s / steps) * Math.PI * 2 * (1.5 + idx * 0.4) + idx) * amp;
        d += ` L ${fmt(px)},${fmt(py)}`;
      }
      d += ` L ${w + 40},${h + 20} Z`;
      const cls = animate ? ` class="ccn-str-${idx}"` : "";
      bands.push(
        `<path${cls} d="${d}" fill="${lang.color}" fill-opacity="0.82" stroke="${bg}" stroke-width="1.5" />`,
      );
    });

    // Legend pills along bottom-left
    let pillX = 24;
    const legend = langs
      .slice(0, 5)
      .map((l) => {
        const label = `${l.name} ${Math.round(l.share * 100)}%`;
        const pw = Math.max(76, label.length * 6.8 + 26);
        const el = `<g transform="translate(${fmt(pillX)}, ${h - 38})">
          <rect x="0" y="0" width="${fmt(pw)}" height="24" rx="12" fill="${bg}" fill-opacity="0.9" stroke="${border}" stroke-width="1" />
          <circle cx="11" cy="12" r="4" fill="${l.color}" />
          <text x="20" y="15.5" fill="${fg}" font-family="ui-monospace,SFMono-Regular,Menlo,monospace" font-size="10.5" font-weight="600">${escapeSvgText(label)}</text>
        </g>`;
        pillX += pw + 8;
        return pillX < w - 24 ? el : "";
      })
      .join("");

    artStyles = animate
      ? langs
          .map((_, i) => {
            const dx = (i % 2 === 0 ? 1 : -1) * (10 + i * 4);
            return `.ccn-str-${i} { animation: ccn-str-mv-${i} ${fmt(7 + i * 1.4)}s ease-in-out infinite; }
            @keyframes ccn-str-mv-${i} { 0%, 100% { transform: translateX(0px); } 50% { transform: translateX(${dx}px); } }`;
          })
          .join("\n")
      : "";

    artMarkup = `<g>${bands.join("")}</g>${legend}`;
  } else {
    // Style 3: Deterministic Repo DNA Seed Art (geometric orbit + topographic rings unique to owner/repo)
    const cx = w * 0.74;
    const cy = h * 0.5;
    const orbits: string[] = [];
    const rings = 6;
    for (let i = 1; i <= rings; i++) {
      const r = 24 + i * Math.min(w, h) * 0.085;
      const isAcc = i % 2 === 0;
      const dash = isAcc ? ` stroke-dasharray="${8 + i * 3} ${6 + i * 2}"` : "";
      const cls = animate ? ` class="ccn-dna-r${i % 2}"` : "";
      orbits.push(
        `<circle${cls} cx="${fmt(cx)}" cy="${fmt(cy)}" r="${fmt(r)}" fill="none" stroke="${isAcc ? accent : border}" stroke-opacity="${isAcc ? 0.65 : 0.72}" stroke-width="${isAcc ? 1.6 : 1}"${dash} />`,
      );
      const angle = rng() * Math.PI * 2;
      const nx = cx + Math.cos(angle) * r;
      const ny = cy + Math.sin(angle) * r;
      orbits.push(
        `<circle cx="${fmt(nx)}" cy="${fmt(ny)}" r="${isAcc ? 4.5 : 3}" fill="${isAcc ? accent : surface}" stroke="${accent}" stroke-width="1.4" />`,
      );
    }

    // DNA hash barcode bars along bottom-left
    const bars: string[] = [];
    for (let i = 0; i < 28; i++) {
      const bh = 8 + Math.round(rng() * 26);
      const bx = 28 + i * 9;
      bars.push(
        `<rect x="${bx}" y="${h - 24 - bh}" width="4" height="${bh}" rx="2" fill="${i % 4 === 0 ? accent : border}" fill-opacity="${i % 4 === 0 ? 0.85 : 0.65}" />`,
      );
    }

    artStyles = animate
      ? `
      .ccn-dna-r0 { transform-origin: ${fmt(cx)}px ${fmt(cy)}px; animation: ccn-dna-cw 22s linear infinite; }
      .ccn-dna-r1 { transform-origin: ${fmt(cx)}px ${fmt(cy)}px; animation: ccn-dna-ccw 28s linear infinite; }
      @keyframes ccn-dna-cw { to { transform: rotate(360deg); } }
      @keyframes ccn-dna-ccw { to { transform: rotate(-360deg); } }
    `
      : "";

    artMarkup = `
      <g>${orbits.join("")}</g>
      <circle cx="${fmt(cx)}" cy="${fmt(cy)}" r="12" fill="${accent}" />
      <g>${bars.join("")}</g>
      <text x="${w - 24}" y="${h - 18}" text-anchor="end" fill="${muted}" font-family="ui-monospace,SFMono-Regular,Menlo,monospace" font-size="10.5">seed #${seed.toString(16).slice(0, 8)}</text>
    `;
  }

  // Live Repo Telemetry HUD overlay (top-left)
  let hudMarkup = "";
  if (hud) {
    const safeOwner = escapeSvgText(data.owner);
    const safeRepo = escapeSvgText(data.repo);
    const descRaw = data.description || "Dynamic repository cover generated at the edge";
    const safeDesc = escapeSvgText(descRaw.length > 74 ? `${descRaw.slice(0, 71)}…` : descRaw);

    const pills: string[] = [];
    let px = 28;
    const py = 104;
    const addPill = (text: string, dotColor?: string) => {
      const pw = Math.max(60, text.length * 6.9 + (dotColor ? 26 : 18));
      pills.push(`<g transform="translate(${fmt(px)}, ${py})">
        <rect x="0" y="0" width="${fmt(pw)}" height="24" rx="12" fill="${surface}" stroke="${border}" stroke-width="1" />
        ${dotColor ? `<circle cx="11" cy="12" r="3.8" fill="${dotColor}" />` : ""}
        <text x="${dotColor ? 20 : 10}" y="15.5" fill="${fg}" font-family="ui-monospace,SFMono-Regular,Menlo,monospace" font-size="11" font-weight="600">${escapeSvgText(text)}</text>
      </g>`);
      px += pw + 8;
    };

    addPill(`★ ${formatCompact(data.stars)}`);
    if (data.forks > 0) addPill(`⑂ ${formatCompact(data.forks)}`);
    if (data.primaryLanguage) {
      addPill(data.primaryLanguage, colorForLanguage(data.primaryLanguage, 0));
    }
    if (data.latestRelease) {
      addPill(data.latestRelease);
    }

    hudMarkup = `<g>
      <text x="28" y="42" fill="${muted}" font-family="ui-monospace,SFMono-Regular,Menlo,monospace" font-size="13" font-weight="500">${safeOwner} /</text>
      <text x="28" y="72" fill="${fg}" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,Inter,Helvetica,Arial,sans-serif" font-size="30" font-weight="750" letter-spacing="-0.03em">${safeRepo}</text>
      <text x="28" y="93" fill="${muted}" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,Inter,Helvetica,Arial,sans-serif" font-size="13">${safeDesc}</text>
      ${pills.join("")}
    </g>`;
  }

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${escapeSvgText(repoKey)} live data cover">
  <defs>
    ${clipDef}
    ${fxBundle.defs}
  </defs>
  <style>
    ${artStyles}
    ${fxBundle.styles}
  </style>
  <g${radius > 0 ? ' clip-path="url(#ccn-da-clip)"' : ""}>
    <g${fxBundle.contentFilterAttr}${fxBundle.contentClass ? ` class="${fxBundle.contentClass}"` : ""}>
      <rect x="0" y="0" width="${w}" height="${h}" fill="${bg}" />
      ${artMarkup}
      ${hudMarkup}
    </g>
    ${fxBundle.overlay}
    ${fxBundle.frameOverlay}
    ${frame === "none" ? `<rect x="0.5" y="0.5" width="${w - 1}" height="${h - 1}" rx="${radius}" fill="none" stroke="${border}" stroke-width="1" />` : ""}
  </g>
</svg>`;
}
