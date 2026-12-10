import { type EmbeddedSlide, type SlideshowOptions } from "../../types";
import { escapeXml, fmtNum } from "../svg-utils";

export function renderCompareSvg(slides: readonly EmbeddedSlide[], options: SlideshowOptions): string {
  const { width: w, height: h, radius, fit, bg, duration, beforeLabel, afterLabel, accent } = options;
  const preserveAspectRatio = fit === "contain" ? "xMidYMid meet" : "xMidYMid slice";
  const before = slides[0];
  const after = slides[1] ?? slides[0];
  const cycleSec = fmtNum(Math.max(3, duration * 2));
  const minX = Math.round(w * 0.14);
  const maxX = Math.round(w * 0.86);
  const midY = Math.round(h / 2);

  const clipDef =
    radius > 0
      ? `<clipPath id="rri-clip"><rect x="0" y="0" width="${w}" height="${h}" rx="${radius}" ry="${radius}" /></clipPath>`
      : "";
  const clipAttr = radius > 0 ? ` clip-path="url(#rri-clip)"` : "";

  const leftPill = beforeLabel
    ? `<g transform="translate(14, 14)">
        <rect x="0" y="0" width="${fmtNum(Math.max(66, beforeLabel.length * 7.5 + 22))}" height="24" rx="12" fill="rgba(13,17,23,0.74)" stroke="rgba(255,255,255,0.2)" stroke-width="1" />
        <text x="11" y="15.5" fill="#f0f6fc" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,Helvetica,Arial,sans-serif" font-size="11.5" font-weight="600">${escapeXml(beforeLabel)}</text>
      </g>`
    : "";

  const rightPillW = Math.max(66, afterLabel.length * 7.5 + 22);
  const rightPill = afterLabel
    ? `<g transform="translate(${fmtNum(w - rightPillW - 14)}, 14)">
        <rect x="0" y="0" width="${fmtNum(rightPillW)}" height="24" rx="12" fill="rgba(13,17,23,0.74)" stroke="rgba(255,255,255,0.2)" stroke-width="1" />
        <text x="11" y="15.5" fill="#f0f6fc" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,Helvetica,Arial,sans-serif" font-size="11.5" font-weight="600">${escapeXml(afterLabel)}</text>
      </g>`
    : "";

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="Before and after image comparison">
  <defs>
    ${clipDef}
    <style>
      .rri-cmp-top { animation: rri-compare ${cycleSec}s cubic-bezier(0.45, 0, 0.55, 1) infinite; }
      .rri-cmp-bar { animation: rri-cmp-line ${cycleSec}s cubic-bezier(0.45, 0, 0.55, 1) infinite; }
      @keyframes rri-compare {
        0%, 8% { clip-path: inset(0 86% 0 0); }
        42%, 58% { clip-path: inset(0 14% 0 0); }
        92%, 100% { clip-path: inset(0 86% 0 0); }
      }
      @keyframes rri-cmp-line {
        0%, 8% { transform: translateX(${minX}px); }
        42%, 58% { transform: translateX(${maxX}px); }
        92%, 100% { transform: translateX(${minX}px); }
      }
      @media (prefers-reduced-motion: reduce) {
        .rri-cmp-top { animation: none !important; clip-path: inset(0 50% 0 0) !important; }
        .rri-cmp-bar { animation: none !important; transform: translateX(${Math.round(w / 2)}px) !important; }
      }
    </style>
  </defs>
  <g${clipAttr}>
    <rect x="0" y="0" width="${w}" height="${h}" fill="${bg}" />
    <image href="data:${after.mimeType};base64,${after.base64}" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="${preserveAspectRatio}" />
    <g class="rri-cmp-top">
      <image href="data:${before.mimeType};base64,${before.base64}" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="${preserveAspectRatio}" />
    </g>
    <g class="rri-cmp-bar">
      <line x1="0" y1="0" x2="0" y2="${h}" stroke="#ffffff" stroke-width="2.2" />
      <circle cx="0" cy="${midY}" r="16" fill="${accent}" stroke="#ffffff" stroke-width="2" />
      <path d="M-5,${midY} L-2,${midY - 3.5} M-5,${midY} L-2,${midY + 3.5} M5,${midY} L2,${midY - 3.5} M5,${midY} L2,${midY + 3.5}" fill="none" stroke="#ffffff" stroke-width="1.8" stroke-linecap="round" />
    </g>
    ${leftPill}
    ${rightPill}
  </g>
</svg>`;
}

export function renderMarqueeSvg(slides: readonly EmbeddedSlide[], options: SlideshowOptions): string {
  const { width: w, height: h, radius, fit, bg, duration } = options;
  const preserveAspectRatio = fit === "contain" ? "xMidYMid meet" : "xMidYMid slice";
  const cardW = Math.max(150, Math.round(w * 0.34));
  const cardH = Math.max(84, Math.round(h * 0.44));
  const gap = 14;
  const step = cardW + gap;
  const loopDist = slides.length * step;
  const durSec = fmtNum(Math.max(6, slides.length * duration * 1.4));
  const clones = Math.max(2, Math.ceil((w * 1.5) / step) + 1);

  const cardDefs = slides
    .map(
      (s, i) => `<g id="rri-mq-${i}">
      <g clip-path="url(#rri-mq-cclip)">
        <rect x="0" y="0" width="${cardW}" height="${cardH}" fill="${bg}" />
        <image href="data:${s.mimeType};base64,${s.base64}" x="0" y="0" width="${cardW}" height="${cardH}" preserveAspectRatio="${preserveAspectRatio}" />
      </g>
      <rect x="0.5" y="0.5" width="${cardW - 1}" height="${cardH - 1}" rx="10" fill="none" stroke="rgba(255,255,255,0.18)" stroke-width="1" />
    </g>`,
    )
    .join("\n    ");

  const makeRow = (offsetIdx: number): string => {
    const out: string[] = [];
    const total = slides.length + clones;
    for (let i = 0; i < total; i++) {
      const idx = (i + offsetIdx) % slides.length;
      out.push(`<use href="#rri-mq-${idx}" x="${i * step}" y="0" />`);
    }
    return out.join("");
  };

  const clipDef =
    radius > 0
      ? `<clipPath id="rri-clip"><rect x="0" y="0" width="${w}" height="${h}" rx="${radius}" ry="${radius}" /></clipPath>`
      : "";
  const clipAttr = radius > 0 ? ` clip-path="url(#rri-clip)"` : "";

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="Tilted infinite marquee gallery">
  <defs>
    ${clipDef}
    <clipPath id="rri-mq-cclip"><rect x="0" y="0" width="${cardW}" height="${cardH}" rx="10" ry="10" /></clipPath>
    ${cardDefs}
    <style>
      .rri-mq-r1 { animation: rri-marquee ${durSec}s linear infinite; }
      .rri-mq-r2 { animation: rri-mq-right ${durSec}s linear infinite; }
      @keyframes rri-marquee { from { transform: translateX(0px); } to { transform: translateX(-${loopDist}px); } }
      @keyframes rri-mq-right { from { transform: translateX(-${loopDist}px); } to { transform: translateX(0px); } }
      @media (prefers-reduced-motion: reduce) { .rri-mq-r1, .rri-mq-r2 { animation: none !important; } }
    </style>
  </defs>
  <g${clipAttr}>
    <rect x="0" y="0" width="${w}" height="${h}" fill="${bg}" />
    <g transform="translate(${Math.round(w / 2)}, ${Math.round(h / 2)}) rotate(-7) translate(${-Math.round(w * 0.62)}, ${-Math.round(cardH + gap / 2)})">
      <g class="rri-mq-r1">${makeRow(0)}</g>
      <g transform="translate(0, ${cardH + gap})">
        <g class="rri-mq-r2">${makeRow(Math.max(1, Math.floor(slides.length / 2)))}</g>
      </g>
    </g>
  </g>
</svg>`;
}

export function renderBentoSvg(slides: readonly EmbeddedSlide[], options: SlideshowOptions): string {
  const { width: w, height: h, radius, fit, bg, duration } = options;
  const preserveAspectRatio = fit === "contain" ? "xMidYMid meet" : "xMidYMid slice";
  const pad = 12;
  const gap = 10;
  const leftW = Math.round((w - pad * 2 - gap) * 0.58);
  const rightW = w - pad * 2 - gap - leftW;
  const fullH = h - pad * 2;
  const halfH = Math.round((fullH - gap) / 2);
  const cr = Math.max(6, Math.min(12, radius));

  const cells = [
    { id: "b0", x: pad, y: pad, cw: leftW, ch: fullH, offset: 0 },
    { id: "b1", x: pad + leftW + gap, y: pad, cw: rightW, ch: halfH, offset: 1 },
    { id: "b2", x: pad + leftW + gap, y: pad + halfH + gap, cw: rightW, ch: fullH - halfH - gap, offset: 2 },
  ];

  const count = slides.length;
  const totalSec = Math.max(4, count * duration);
  const slotPct = 100 / count;
  const fadePct = Math.min(slotPct * 0.22, 9);

  const symbolDefs = slides
    .map(
      (s, i) => `<symbol id="rri-bsym-${i}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="${preserveAspectRatio}">
      <image href="data:${s.mimeType};base64,${s.base64}" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="${preserveAspectRatio}" />
    </symbol>`,
    )
    .join("\n    ");

  const cellClips = cells
    .map((c) => `<clipPath id="rri-${c.id}"><rect x="${c.x}" y="${c.y}" width="${c.cw}" height="${c.ch}" rx="${cr}" ry="${cr}" /></clipPath>`)
    .join("\n    ");

  const cellGroups = cells
    .map((c, ci) => {
      const imgs = slides
        .map((_, si) => {
          const idx = (si + c.offset) % count;
          const delay = -(((count - si) % count) * duration + ci * (duration * 0.35));
          return `<use class="rri-bslide" style="animation-delay:${fmtNum(delay)}s" href="#rri-bsym-${idx}" x="${c.x}" y="${c.y}" width="${c.cw}" height="${c.ch}" />`;
        })
        .join("\n      ");
      return `<g clip-path="url(#rri-${c.id})">
      <rect x="${c.x}" y="${c.y}" width="${c.cw}" height="${c.ch}" fill="${bg}" />
      ${imgs}
    </g>
    <rect x="${c.x + 0.5}" y="${c.y + 0.5}" width="${c.cw - 1}" height="${c.ch - 1}" rx="${cr}" fill="none" stroke="rgba(255,255,255,0.14)" stroke-width="1" />`;
    })
    .join("\n    ");

  const clipDef =
    radius > 0
      ? `<clipPath id="rri-clip"><rect x="0" y="0" width="${w}" height="${h}" rx="${radius}" ry="${radius}" /></clipPath>`
      : "";
  const clipAttr = radius > 0 ? ` clip-path="url(#rri-clip)"` : "";

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="Animated bento grid showcase">
  <defs>
    ${clipDef}
    ${cellClips}
    ${symbolDefs}
    <style>
      .rri-bslide { opacity: 0; animation: rri-bento ${fmtNum(totalSec)}s ease-in-out infinite; }
      @keyframes rri-bento {
        0% { opacity: 0; }
        ${fmtNum(fadePct)}% { opacity: 1; }
        ${fmtNum(slotPct)}% { opacity: 1; }
        ${fmtNum(Math.min(100, slotPct + fadePct))}% { opacity: 0; }
        100% { opacity: 0; }
      }
      @media (prefers-reduced-motion: reduce) {
        .rri-bslide { animation: none !important; opacity: 0 !important; }
        .rri-bslide:first-of-type { opacity: 1 !important; }
      }
    </style>
  </defs>
  <g${clipAttr}>
    <rect x="0" y="0" width="${w}" height="${h}" fill="${bg}" />
    ${cellGroups}
  </g>
</svg>`;
}
