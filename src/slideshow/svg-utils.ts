import { buildFxAndFrame, hashString } from "../fx";
import { type SlideshowOptions } from "../types";

export function escapeXml(str: string): string {
  return str
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

export function fmtNum(n: number): string {
  return Number(n.toFixed(3)).toString();
}

function cleanCaptionName(filename: string): string {
  const noExt = filename.replace(/\.[^.]+$/, "");
  return noExt.length > 44 ? `${noExt.slice(0, 41)}...` : noExt;
}

export function buildCaptionMarkup(name: string, width: number, height: number): string {
  const safeName = escapeXml(cleanCaptionName(name));
  const pillW = Math.min(width - 32, Math.max(120, safeName.length * 7.6 + 24));
  return `<g transform="translate(16, ${height - 46})">
            <rect x="0" y="0" width="${fmtNum(pillW)}" height="28" rx="14" fill="rgba(13,17,23,0.72)" stroke="rgba(255,255,255,0.16)" stroke-width="1" />
            <text x="12" y="18.5" fill="#f0f6fc" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,Helvetica,Arial,sans-serif" font-size="12" font-weight="500">${safeName}</text>
          </g>`;
}

export function applyFxAndFrameOverlay(
  svg: string,
  options: Pick<SlideshowOptions, "fx" | "frame" | "width" | "height" | "radius" | "accent" | "bg">,
  title?: string,
): string {
  if (options.fx.length === 0 && options.frame === "none") {
    return svg;
  }

  const fxBundle = buildFxAndFrame({
    fx: options.fx,
    frame: options.frame,
    width: options.width,
    height: options.height,
    radius: options.radius,
    accent: options.accent,
    bg: options.bg,
    title,
    seed: hashString(title || `${options.width}x${options.height}`),
  });

  let out = svg;
  if (fxBundle.defs) {
    out = out.replace("</defs>", `    ${fxBundle.defs}\n  </defs>`);
  }
  if (fxBundle.styles) {
    out = out.replace("</style>", `\n${fxBundle.styles}\n    </style>`);
  }
  if (fxBundle.contentFilterAttr || fxBundle.contentClass) {
    const classAttr = fxBundle.contentClass ? ` class="${fxBundle.contentClass}"` : "";
    const openTag = `<g${fxBundle.contentFilterAttr}${classAttr}>`;
    const bodyMatch = out.match(/<\/defs>\s*<g[^>]*>/);
    if (bodyMatch && bodyMatch.index !== undefined) {
      const insertPos = bodyMatch.index + bodyMatch[0].length;
      out = `${out.slice(0, insertPos)}\n    ${openTag}${out.slice(insertPos)}`;
      const lastClose = out.lastIndexOf("</g>");
      if (lastClose !== -1) {
        out = `${out.slice(0, lastClose)}</g>\n    ${fxBundle.overlay}\n    ${fxBundle.frameOverlay}\n  ${out.slice(lastClose)}`;
      }
      return out;
    }
  }

  const lastClose = out.lastIndexOf("</g>");
  if (lastClose !== -1) {
    out = `${out.slice(0, lastClose)}\n    ${fxBundle.overlay}\n    ${fxBundle.frameOverlay}\n  ${out.slice(lastClose)}`;
  }
  return out;
}
