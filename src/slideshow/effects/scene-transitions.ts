import type { SceneTransition } from "../../types";
import { fmtNum } from "../svg-utils";

/**
 * Layer-aware transitions between parallax scenes. Instead of fading a whole scene, each
 * layer gets a wrapper that choreographs its own exit and entrance by role and depth:
 *
 *   relay  front objects leave first, backdrops cross-fade, new objects rise back to front
 *   truck  a sideways camera move; nearer layers travel further, so the planes separate
 *   push   the camera flies through: objects grow past the viewer, the next scene settles in
 *   sweep  a natural wipe: the new front object crosses the frame and the scene changes in its wake
 *   drop   objects fall away, the next scene's objects land front first with a small bounce
 *   focus  a rack focus: the old scene blurs out, the new one sharpens from back to front
 *   varied each scene change uses the next style in turn
 *
 * Layers are drawn in three bands (all backdrops, then all objects, then all overlays) so a
 * scene's objects are never hidden behind another scene's opaque backdrop mid-transition.
 * Everything is CSS on existing images: no extra bytes beyond a few keyframes per layer.
 */

export type LayeredTransition = "relay" | "truck" | "push" | "sweep" | "drop" | "focus";
export const LAYERED_TRANSITIONS: readonly SceneTransition[] = ["relay", "truck", "push", "sweep", "drop", "focus", "varied"];
/** Order `varied` walks through, alternating calm and lively moves. */
const VARIED_ORDER: readonly LayeredTransition[] = ["relay", "drop", "truck", "focus", "push", "sweep"];

export function isLayeredTransition(t: SceneTransition): boolean {
  return LAYERED_TRANSITIONS.includes(t);
}

export interface TransitionLayer {
  markup: string;
  role: "bg" | "obj" | "hud";
  /** 0 = furthest object, 1 = nearest. Backdrops and overlays use 0. */
  depth: number;
}

interface State {
  o: number;
  x: number;
  y: number;
  s: number;
  /** Blur in px. */
  f?: number;
  /** Clip insets from the left and right edge, in %. */
  l?: number;
  r?: number;
  /** Easing for the segment that starts at this stop. */
  e?: string;
}

const STEADY: State = { o: 1, x: 0, y: 0, s: 1 };
const EASE_IN = "cubic-bezier(0.55, 0, 1, 0.45)";
const EASE_OUT = "cubic-bezier(0, 0.55, 0.45, 1)";

/** A layer's motion inside one transition window: stops at window-relative time u ∈ [0, 1]. */
type Move = [number, State][];

interface Ctx {
  layer: TransitionLayer;
  width: number;
  height: number;
  /** Entering: the new backdrop is drawn above the old one. Exiting: the next one is above. */
  above: boolean;
}

function styleFor(t: SceneTransition, boundary: number): LayeredTransition {
  if (t === "varied") return VARIED_ORDER[boundary % VARIED_ORDER.length];
  return t as LayeredTransition;
}

const line = (a: number, from: State, b: number, to: State): Move => [
  [a, from],
  [b, to],
];

/** Backdrop cross-fade: the one on top fades, the one below holds until it is covered. */
function backdrop(c: Ctx, entering: boolean, a: number, b: number, extra: Partial<State> = {}): Move {
  const moving = { ...STEADY, ...extra };
  if (entering) return line(a, c.above ? { ...moving, o: 0 } : moving, b, STEADY);
  return line(a, STEADY, b, c.above ? moving : { ...moving, o: 0 });
}

function exitMove(style: LayeredTransition, c: Ctx): Move {
  const { layer, width, height } = c;
  const d = layer.depth;
  if (layer.role === "hud") return line(0.7, STEADY, 0.85, { ...STEADY, o: 0 });
  switch (style) {
    case "relay": {
      if (layer.role === "bg") return backdrop(c, false, 0.3, 0.65);
      const a = (1 - d) * 0.3;
      return line(a, STEADY, a + 0.3, { ...STEADY, o: 0, y: Math.round(height * 0.16) });
    }
    case "truck": {
      if (layer.role === "bg") return backdrop(c, false, 0.25, 0.75);
      return line(0, STEADY, 0.65, { ...STEADY, o: 0, x: -Math.round(width * (0.3 + d * 0.9)) });
    }
    case "push": {
      if (layer.role === "bg") return backdrop(c, false, 0.3, 0.7, { s: 1.12 });
      return line(0, STEADY, 0.55, { ...STEADY, o: 0, s: Number((1.25 + d * 0.9).toFixed(3)) });
    }
    case "sweep":
      // The old scene is wiped off from the right, behind the new scene's front object.
      return line(0.15, { ...STEADY, r: 0 }, 0.85, { ...STEADY, r: 100 });
    case "drop": {
      if (layer.role === "bg") return backdrop(c, false, 0.35, 0.6);
      const a = (1 - d) * 0.25;
      return line(a, { ...STEADY, e: EASE_IN }, a + 0.35, { ...STEADY, y: Math.round(height * 1.15) });
    }
    case "focus": {
      if (layer.role === "bg") return backdrop(c, false, 0.3, 0.65, { f: 4 });
      return line(0.05, { ...STEADY, f: 0 }, 0.55, { ...STEADY, o: 0, s: 1.03, f: Number((3 + d * 5).toFixed(2)) });
    }
  }
}

function enterMove(style: LayeredTransition, c: Ctx): Move {
  const { layer, width, height } = c;
  const d = layer.depth;
  if (layer.role === "hud") return line(0.7, { ...STEADY, o: 0 }, 0.85, STEADY);
  switch (style) {
    case "relay": {
      if (layer.role === "bg") return backdrop(c, true, 0.3, 0.65, { s: 1.04 });
      const a = 0.55 + d * 0.25;
      return line(a, { ...STEADY, o: 0, y: Math.round(height * 0.12) }, a + 0.2, STEADY);
    }
    case "truck": {
      if (layer.role === "bg") return backdrop(c, true, 0.25, 0.75);
      return line(0.35, { ...STEADY, o: 0, x: Math.round(width * (0.3 + d * 0.9)) }, 1, STEADY);
    }
    case "push": {
      if (layer.role === "bg") return backdrop(c, true, 0.3, 0.7, { s: 1.08 });
      return line(0.45, { ...STEADY, o: 0, s: Number((0.8 + (1 - d) * 0.1).toFixed(3)) }, 1, STEADY);
    }
    case "sweep": {
      // The nearest object crosses the frame and the new scene opens up in its wake.
      if (layer.role === "obj" && d === 1) {
        return line(0.15, { ...STEADY, x: Math.round(width * 0.95) }, 0.85, STEADY);
      }
      return line(0.15, { ...STEADY, l: 100 }, 0.85, { ...STEADY, l: 0 });
    }
    case "drop": {
      if (layer.role === "bg") return backdrop(c, true, 0.35, 0.6);
      // Front objects land first, each with one small bounce.
      const a = 0.45 + (1 - d) * 0.2;
      const len = 0.32;
      return [
        [a, { ...STEADY, y: -Math.round(height * 1.1), e: EASE_IN }],
        [a + len * 0.6, { ...STEADY, e: EASE_OUT }],
        [a + len * 0.8, { ...STEADY, y: -Math.max(2, Math.round(height * 0.05)), e: EASE_IN }],
        [a + len, STEADY],
      ];
    }
    case "focus": {
      if (layer.role === "bg") return backdrop(c, true, 0.3, 0.65, { f: 6, s: 1.02 });
      // Focus racks forward: far objects come sharp first, the nearest last.
      const a = 0.45 + d * 0.25;
      return line(a, { ...STEADY, o: 0, s: 0.98, f: 5 }, a + 0.3, { ...STEADY, f: 0 });
    }
  }
}

function frame(st: State, blur: boolean, clip: boolean): string {
  let out = `opacity: ${fmtNum(st.o)}; transform: translate(${st.x}px, ${st.y}px) scale(${st.s});`;
  if (blur) out += ` filter: blur(${fmtNum(st.f ?? 0)}px);`;
  if (clip) out += ` clip-path: inset(0 ${fmtNum(st.r ?? 0)}% 0 ${fmtNum(st.l ?? 0)}%);`;
  if (st.e) out += ` animation-timing-function: ${st.e};`;
  return out;
}

/**
 * Builds keyframes for every layer of every scene on one shared loop.
 * Scene s holds the stage from s·slot to (s+1)·slot − W, then hands over during the last W.
 */
export function buildLayeredSceneTransitions(
  scenes: readonly (readonly TransitionLayer[])[],
  opts: { width: number; height: number; totalSec: number; windowSec: number; transition: SceneTransition },
): { css: string; markup: string } {
  const n = scenes.length;
  const slot = 100 / n;
  const w = (opts.windowSec / opts.totalSec) * 100;
  const css: string[] = [];
  const bands: Record<TransitionLayer["role"], string[]> = { bg: [], obj: [], hud: [] };

  scenes.forEach((layers, s) => {
    // Boundary k hands scene k−1 over to scene k; boundary 0 is the wrap from the last scene.
    const enterBoundary = s;
    const exitBoundary = (s + 1) % n;
    const enterStyle = styleFor(opts.transition, enterBoundary);
    const exitStyle = styleFor(opts.transition, exitBoundary);
    // Backdrops stack in scene order, so the incoming one is above except when wrapping to 0.
    const enterAbove = s !== 0;
    const exitNextAbove = exitBoundary !== 0;

    const enterStart = s === 0 ? 100 - w : s * slot - w;
    const exitStart = (s + 1) * slot - w;

    layers.forEach((layer, i) => {
      const base = { layer, width: opts.width, height: opts.height };
      const enter = enterMove(enterStyle, { ...base, above: enterAbove });
      const exit = exitMove(exitStyle, { ...base, above: exitNextAbove });
      const enterFirst = enter[0];
      const enterLast = enter[enter.length - 1][1];
      const before: State = { ...enterFirst[1], o: 0, e: undefined };
      const hidden: State = { ...exit[exit.length - 1][1], o: 0 };
      const pts: [number, State][] = [];
      const push = (pct: number, st: State) => pts.push([Math.min(100, Math.max(0, pct)), st]);
      const span = (start: number, m: Move) => m.forEach(([u, st]) => push(start + u * w, st));
      // Stay hidden until the entrance starts, then jump to its first pose.
      const enterAt = enterStart + enterFirst[0] * w;

      if (s === 0) {
        push(0, enterLast);
        span(exitStart, exit);
        push(exitStart + w, hidden);
        push(enterAt - 0.01, before);
        span(enterStart, enter);
        push(100, enterLast);
      } else {
        push(0, before);
        push(enterAt - 0.01, before);
        span(enterStart, enter);
        span(exitStart, exit);
        push(exitStart + w, hidden);
        push(100, hidden);
      }

      // Keyframe percentages must rise; collapse duplicates to the later state.
      pts.sort((p, q) => p[0] - q[0]);
      const keyed = new Map<string, State>();
      for (const [pct, st] of pts) keyed.set(fmtNum(pct), st);

      const states = [...keyed.values()];
      const blur = states.some((st) => st.f !== undefined);
      const clip = states.some((st) => st.l !== undefined || st.r !== undefined);
      const name = `rri-t${s}-${i}`;
      const stops = [...keyed.entries()].map(([pct, st]) => `  ${pct}% { ${frame(st, blur, clip)} }`).join("\n");
      css.push(`@keyframes ${name} {\n${stops}\n}\n.${name} { animation: ${name} ${fmtNum(opts.totalSec)}s infinite; }`);
      bands[layer.role].push(`<g class="rri-t rri-ts${s} ${name}">${layer.markup}</g>`);
    });
  });

  css.unshift(
    `.rri-t { transform-box: view-box; transform-origin: 50% 50%; animation-timing-function: cubic-bezier(0.65, 0, 0.35, 1) !important; }`,
  );
  css.push(`@media (prefers-reduced-motion: reduce) {
  .rri-t { animation: none !important; opacity: 0; transform: none; }
  .rri-ts0 { opacity: 1; }
}`);

  return {
    css: css.join("\n"),
    markup: [...bands.bg, ...bands.obj, ...bands.hud].join("\n    "),
  };
}
