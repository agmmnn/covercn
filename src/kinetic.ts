import {
  buildFxAndFrame,
  escapeSvgText,
  hashString,
  parseFrame,
  parseFxList,
  parseHex,
  parseTheme,
  THEME_PALETTES,
} from "./fx";
import { KINETIC_STYLES, type CoverFrame, type CoverFx, type CoverTheme, type KineticStyle } from "./types";

const VALID_KINETIC = new Set<string>(KINETIC_STYLES);

export interface KineticOptions {
  style: KineticStyle;
  theme: CoverTheme;
  cmd: string;
  prompt: string;
  lines: string[];
  badge: string;
  subtitle: string;
  bg: string;
  surface: string;
  fg: string;
  muted: string;
  accent: string;
  border: string;
  width: number;
  height: number;
  radius: number;
  duration: number;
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

function fmt(n: number): string {
  return Number(n.toFixed(2)).toString();
}

export function parseKineticOptions(params: URLSearchParams): KineticOptions {
  const rawStyle = (params.get("style") ?? "terminal").trim().toLowerCase();
  const style: KineticStyle = VALID_KINETIC.has(rawStyle)
    ? (rawStyle as KineticStyle)
    : rawStyle === "cli" || rawStyle === "shell"
      ? "terminal"
      : rawStyle === "text" || rawStyle === "typo" || rawStyle === "type"
        ? "headline"
        : "terminal";

  const defaultTheme: CoverTheme = style === "terminal" ? "obsidian" : "light";
  const theme = parseTheme(params.get("theme"), defaultTheme);
  const palette = THEME_PALETTES[theme];

  const cmd = (params.get("cmd") ?? "bunx covercn init --mode parallax").slice(0, 72);
  const prompt = (params.get("prompt") ?? "$").slice(0, 8);
  const rawLines = params.get("lines");
  const defaultLines =
    style === "terminal"
      ? [
          "✓ Connected Cloudflare Edge Worker (0ms cold start)",
          "✓ Built 2.5D layered SVG · 14 transitions · 9 FX filters",
          "→ Ready for GitHub README via camo.githubusercontent.com",
        ]
      : ["Edge-native.", "Zero JS.", "Pure SVG motion.", "Built for GitHub."];

  const lines = rawLines
    ? rawLines
        .split(/[|\n]+/)
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 5)
        .map((s) => s.slice(0, 84))
    : defaultLines;

  return {
    style,
    theme,
    cmd,
    prompt,
    lines: lines.length > 0 ? lines : defaultLines,
    badge: (params.get("badge") ?? "covercn · kinetic").slice(0, 36),
    subtitle: (params.get("subtitle") ?? "Animated SVG covers for GitHub READMEs").slice(0, 100),
    bg: parseHex(params.get("bg"), palette.bg),
    surface: palette.surface,
    fg: parseHex(params.get("fg") ?? params.get("color"), palette.fg),
    muted: palette.muted,
    accent: parseHex(params.get("accent"), palette.accent),
    border: palette.border,
    width: clampInt(params.get("w") ?? params.get("width"), 900, 360, 1920),
    height: clampInt(params.get("h") ?? params.get("height"), 360, 160, 1080),
    radius: clampInt(params.get("radius"), 12, 0, 64),
    duration: clampFloat(params.get("duration"), 7.5, 3, 24),
    fx: parseFxList(params.get("fx")),
    frame: parseFrame(params.get("frame")),
  };
}

export function renderKineticSvg(options: KineticOptions): string {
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
    border,
    cmd,
    prompt,
    lines,
    badge,
    subtitle,
    duration,
    fx,
    frame,
  } = options;

  const fxBundle = buildFxAndFrame({
    fx,
    frame,
    width: w,
    height: h,
    radius,
    accent,
    bg,
    title: style === "terminal" ? "covercn — cli" : badge || "covercn",
    seed: hashString(`${style}|${cmd}|${lines.join("|")}`),
  });

  const clipDef =
    radius > 0
      ? `<clipPath id="ccn-kin-clip"><rect x="0" y="0" width="${w}" height="${h}" rx="${radius}" ry="${radius}" /></clipPath>`
      : "";

  if (style === "terminal") {
    const padX = Math.round(w * 0.06);
    const padY = Math.round(h * 0.11);
    const termW = w - padX * 2;
    const termH = h - padY * 2;
    const barH = 34;
    const fontSize = Math.max(12, Math.min(16, Math.round(termH * 0.058)));
    const charW = fontSize * 0.605;
    const cmdChars = Math.max(4, cmd.length);
    const cmdPx = Math.min(termW - 96, Math.ceil(cmdChars * charW) + 8);
    const promptX = padX + 22;
    const cmdX = promptX + Math.max(18, Math.ceil(prompt.length * charW) + 10);
    const cmdY = padY + barH + Math.round(fontSize * 2.1);
    const totalSec = fmt(duration);

    const lineEls = lines
      .map((line, i) => {
        const y = cmdY + (i + 1) * Math.round(fontSize * 2.15);
        const color = line.startsWith("✓") || line.startsWith("✔") || line.startsWith("→") ? accent : muted;
        return `<text class="ccn-tline ccn-tl-${i}" x="${promptX}" y="${y}" fill="${color}" font-family="ui-monospace,SFMono-Regular,Menlo,Consolas,monospace" font-size="${fontSize}">${escapeSvgText(line)}</text>`;
      })
      .join("\n        ");

    const lineKeyframes = lines
      .map((_, i) => {
        const s = 34 + i * 13;
        return `.ccn-tl-${i} { animation: ccn-tl-kf-${i} ${totalSec}s ease-out infinite; }
        @keyframes ccn-tl-kf-${i} {
          0%, ${s}% { opacity: 0; transform: translateY(6px); }
          ${Math.min(92, s + 6)}%, 90% { opacity: 1; transform: translateY(0px); }
          96%, 100% { opacity: 0; transform: translateY(0px); }
        }`;
      })
      .join("\n    ");

    const styles = `
      .ccn-cmd-reveal { animation: ccn-type-w ${totalSec}s steps(${cmdChars}, end) infinite; }
      @keyframes ccn-type-w {
        0%, 6% { width: 0px; }
        30%, 90% { width: ${cmdPx}px; }
        96%, 100% { width: 0px; }
      }
      .ccn-cursor { animation: ccn-cur-blink 0.9s steps(1, end) infinite, ccn-cur-move ${totalSec}s steps(${cmdChars}, end) infinite; }
      @keyframes ccn-cur-blink { 0%, 49% { opacity: 1; } 50%, 100% { opacity: 0; } }
      @keyframes ccn-cur-move {
        0%, 6% { transform: translateX(0px); }
        30%, 90% { transform: translateX(${cmdPx}px); }
        96%, 100% { transform: translateX(0px); }
      }
      ${lineKeyframes}
      ${fxBundle.styles}
    `;

    return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="Animated CLI terminal: ${escapeSvgText(cmd)}">
  <defs>
    ${clipDef}
    <clipPath id="ccn-cmd-clip">
      <rect class="ccn-cmd-reveal" x="${cmdX}" y="${cmdY - fontSize - 4}" width="${cmdPx}" height="${fontSize + 14}" />
    </clipPath>
    ${fxBundle.defs}
  </defs>
  <style>
    ${styles}
  </style>
  <g${radius > 0 ? ' clip-path="url(#ccn-kin-clip)"' : ""}>
    <g${fxBundle.contentFilterAttr}${fxBundle.contentClass ? ` class="${fxBundle.contentClass}"` : ""}>
      <rect x="0" y="0" width="${w}" height="${h}" fill="${bg}" />
      <!-- Subtle dotted studio canvas -->
      <rect x="${padX}" y="${padY}" width="${termW}" height="${termH}" rx="12" fill="${surface}" stroke="${border}" stroke-width="1.2" />
      <path d="M${padX + 12},${padY} H${padX + termW - 12} A12,12 0 0 1 ${padX + termW},${padY + 12} V${padY + barH} H${padX} V${padY + 12} A12,12 0 0 1 ${padX + 12},${padY} Z" fill="${bg}" fill-opacity="0.5" />
      <line x1="${padX}" y1="${padY + barH}" x2="${padX + termW}" y2="${padY + barH}" stroke="${border}" stroke-width="1" />
      <circle cx="${padX + 18}" cy="${padY + barH / 2}" r="5" fill="#ff5f56" />
      <circle cx="${padX + 35}" cy="${padY + barH / 2}" r="5" fill="#ffbd2e" />
      <circle cx="${padX + 52}" cy="${padY + barH / 2}" r="5" fill="#27c93f" />
      <text x="${Math.round(w / 2)}" y="${padY + barH / 2 + 4}" text-anchor="middle" fill="${muted}" font-family="ui-monospace,SFMono-Regular,Menlo,monospace" font-size="11.5">${escapeSvgText(badge || "zsh — covercn")}</text>

      <!-- Prompt & Typed Command -->
      <text x="${promptX}" y="${cmdY}" fill="${accent}" font-family="ui-monospace,SFMono-Regular,Menlo,Consolas,monospace" font-size="${fontSize}" font-weight="700">${escapeSvgText(prompt)}</text>
      <g clip-path="url(#ccn-cmd-clip)">
        <text x="${cmdX}" y="${cmdY}" fill="${fg}" font-family="ui-monospace,SFMono-Regular,Menlo,Consolas,monospace" font-size="${fontSize}" font-weight="600">${escapeSvgText(cmd)}</text>
      </g>
      <rect class="ccn-cursor" x="${cmdX + 2}" y="${cmdY - fontSize + 2}" width="8" height="${fontSize + 2}" rx="1.5" fill="${accent}" />

      <!-- Staggered Output Lines -->
      ${lineEls}
    </g>
    ${fxBundle.overlay}
    ${fxBundle.frameOverlay}
    ${frame === "none" ? `<rect x="0.5" y="0.5" width="${w - 1}" height="${h - 1}" rx="${radius}" fill="none" stroke="${border}" stroke-width="1" />` : ""}
  </g>
</svg>`;
  }

  // Style 2: Kinetic Headline Reveal (Apple/Linear masked typography)
  const count = lines.length;
  const totalSec = fmt(Math.max(4, count * (duration / 3.5)));
  const slotPct = 100 / count;
  const enterPct = Math.min(slotPct * 0.22, 6);
  const exitPct = Math.min(slotPct * 0.18, 5);
  const fontSize = Math.max(30, Math.min(64, Math.round(h * 0.175)));
  const maskH = Math.round(fontSize * 1.38);
  const maskY = Math.round(h * 0.52 - maskH * 0.62);
  const textBaseY = maskY + Math.round(maskH * 0.75);

  const keyframeRules = lines
    .map((_, i) => {
      const s = i * slotPct;
      const inEnd = s + enterPct;
      const holdEnd = s + slotPct - exitPct;
      const outEnd = s + slotPct;
      const k0 =
        i === 0
          ? `0% { transform: translateY(0px); opacity: 1; }
             ${fmt(holdEnd)}% { transform: translateY(0px); opacity: 1; }
             ${fmt(outEnd)}% { transform: translateY(-${maskH}px); opacity: 0; }
             ${fmt(100 - enterPct)}% { transform: translateY(${maskH}px); opacity: 0; }
             100% { transform: translateY(0px); opacity: 1; }`
          : `0%, ${fmt(Math.max(0, s - 0.1))}% { transform: translateY(${maskH}px); opacity: 0; }
             ${fmt(inEnd)}% { transform: translateY(0px); opacity: 1; }
             ${fmt(holdEnd)}% { transform: translateY(0px); opacity: 1; }
             ${fmt(Math.min(100, outEnd))}% { transform: translateY(-${maskH}px); opacity: 0; }
             100% { transform: translateY(${maskH}px); opacity: 0; }`;
      return `.ccn-hl-${i} { animation: ccn-hl-kf-${i} ${totalSec}s cubic-bezier(0.22, 1, 0.36, 1) infinite; }
      @keyframes ccn-hl-kf-${i} { ${k0} }`;
    })
    .join("\n    ");

  const headlineEls = lines
    .map(
      (line, i) =>
        `<text class="ccn-hl-${i}" x="${Math.round(w / 2)}" y="${textBaseY}" text-anchor="middle" fill="${i === count - 1 ? accent : fg}" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,Inter,Helvetica,Arial,sans-serif" font-size="${fontSize}" font-weight="800" letter-spacing="-0.035em">${escapeSvgText(line)}</text>`,
    )
    .join("\n        ");

  const dotStep = 14;
  const dotsStartX = w / 2 - ((count - 1) * dotStep) / 2;
  const dots = lines
    .map((_, i) => {
      return `<circle class="ccn-hdot-${i}" cx="${fmt(dotsStartX + i * dotStep)}" cy="${h - 32}" r="3.5" fill="${accent}" />`;
    })
    .join("");

  const dotRules = lines
    .map((_, i) => {
      const s = i * slotPct;
      const e = s + slotPct;
      return `.ccn-hdot-${i} { animation: ccn-hd-${i} ${totalSec}s linear infinite; }
      @keyframes ccn-hd-${i} {
        0%, ${fmt(Math.max(0, s - 0.2))}% { opacity: 0.25; }
        ${fmt(s)}%, ${fmt(Math.max(s, e - 1))}% { opacity: 1; }
        ${fmt(Math.min(100, e))}%, 100% { opacity: 0.25; }
      }`;
    })
    .join("\n    ");

  const pillW = Math.min(w - 64, Math.max(96, badge.length * 7.6 + 28));
  const pillX = Math.round(w / 2 - pillW / 2);
  const pillY = Math.max(24, maskY - 46);

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${escapeSvgText(lines.join(" "))}">
  <defs>
    ${clipDef}
    <clipPath id="ccn-hl-mask">
      <rect x="24" y="${maskY}" width="${w - 48}" height="${maskH}" />
    </clipPath>
    <pattern id="ccn-hl-dots" width="24" height="24" patternUnits="userSpaceOnUse">
      <circle cx="2" cy="2" r="1" fill="${border}" fill-opacity="0.6" />
    </pattern>
    ${fxBundle.defs}
  </defs>
  <style>
    ${keyframeRules}
    ${dotRules}
    ${fxBundle.styles}
  </style>
  <g${radius > 0 ? ' clip-path="url(#ccn-kin-clip)"' : ""}>
    <g${fxBundle.contentFilterAttr}${fxBundle.contentClass ? ` class="${fxBundle.contentClass}"` : ""}>
      <rect x="0" y="0" width="${w}" height="${h}" fill="${bg}" />
      <rect x="0" y="0" width="${w}" height="${h}" fill="url(#ccn-hl-dots)" />
      ${
        badge
          ? `<g>
        <rect x="${pillX}" y="${pillY}" width="${fmt(pillW)}" height="26" rx="13" fill="${surface}" stroke="${border}" stroke-width="1" />
        <circle cx="${pillX + 13}" cy="${pillY + 13}" r="3.5" fill="${accent}" />
        <text x="${pillX + 24}" y="${pillY + 17}" fill="${fg}" font-family="ui-monospace,SFMono-Regular,Menlo,monospace" font-size="11.5" font-weight="600">${escapeSvgText(badge)}</text>
      </g>`
          : ""
      }
      <g clip-path="url(#ccn-hl-mask)">
        ${headlineEls}
      </g>
      ${
        subtitle
          ? `<text x="${Math.round(w / 2)}" y="${maskY + maskH + 26}" text-anchor="middle" fill="${muted}" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,Inter,Helvetica,Arial,sans-serif" font-size="14">${escapeSvgText(subtitle)}</text>`
          : ""
      }
      ${dots}
    </g>
    ${fxBundle.overlay}
    ${fxBundle.frameOverlay}
    ${frame === "none" ? `<rect x="0.5" y="0.5" width="${w - 1}" height="${h - 1}" rx="${radius}" fill="none" stroke="${border}" stroke-width="1" />` : ""}
  </g>
</svg>`;
}
