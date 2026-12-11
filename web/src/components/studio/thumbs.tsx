import type { CSSProperties, ReactNode } from "react"

import type {
  CoverFrame,
  CoverFx,
  ParallaxStyle,
  SceneTransition,
  SlideshowEffect,
} from "@/lib/studio-state"
import { Dice } from "@/components/studio/primitives"
import { cn } from "@/lib/utils"

/**
 * Tiny, honest demos of what each option does. They are static until the tile is
 * hovered, focused or selected (see `.thumb` / `.thumb-live` in index.css).
 */

/*
 * Every loop starts part-way in (negative delay), so a paused tile freezes on a
 * telling mid-motion frame instead of an identical "before" frame.
 */
const anim = (name: string, dur = 2.4, delay = 0): CSSProperties => ({
  animation: `${name} ${dur}s ease-in-out ${delay - dur * 0.45}s infinite`,
})
const linear = (name: string, dur = 2.4): CSSProperties => ({
  animation: `${name} ${dur}s linear ${-dur * 0.3}s infinite`,
})

function Frame({ live, className, children }: { live?: boolean; className?: string; children: ReactNode }) {
  return (
    <div className={cn("thumb aspect-[16/10] w-full rounded-[7px] bg-[#e9ecff] dark:bg-[#1a1d33]", live && "thumb-live", className)}>
      {children}
    </div>
  )
}

/* Pane helpers for transitions: A = dusk, B = mint */
const PaneA = () => (
  <div className="absolute inset-0 bg-[#ffcfb3] dark:bg-[#5a3a2a]">
    <div className="absolute right-[18%] bottom-[30%] size-[26%] rounded-full bg-[#ff9466]" />
    <div className="absolute inset-x-0 bottom-0 h-[30%] bg-[#e98d68]" />
  </div>
)
const paneB = "absolute inset-0 bg-[#bfeadb] dark:bg-[#1f4a3b]"
const PaneBArt = () => (
  <>
    <div className="absolute top-[22%] left-[20%] h-[12%] w-[34%] rounded-full bg-white/80" />
    <div className="absolute inset-x-0 bottom-0 h-[38%] rounded-t-[50%] bg-[#5fbf98]" />
  </>
)

/* ────────────────────────────── Parallax ────────────────────────────── */

export function MotionThumb({ style, live }: { style: ParallaxStyle; live?: boolean }) {
  const back = "absolute inset-[-10%] bg-[#c9d0ff] dark:bg-[#272c55]"
  const mid = "absolute inset-x-[-15%] bottom-[-4%] h-[55%] rounded-t-[50%] bg-[#8f9bff]"
  const front = "absolute bottom-[-6%] left-[30%] h-[52%] w-[34%] rounded-t-[40%] bg-[#3a4dff]"

  if (style === "parallax-scroll" || style === "parallax-vscroll") {
    const vertical = style === "parallax-vscroll"
    const strip = vertical ? "flex h-[200%] w-full flex-col" : "flex h-full w-[200%]"
    const cell = vertical ? "h-1/2 w-full" : "h-full w-1/2"
    return (
      <Frame live={live}>
        <div className={cn("absolute inset-0", strip)} style={linear(vertical ? "plx-scroll-y" : "plx-scroll-x", 6)}>
          {[0, 1].map((i) => (
            <div key={i} className={cn("relative", cell)}>
              <div className="absolute top-[20%] left-[20%] size-[18%] rounded-full bg-[#c9d0ff]" />
            </div>
          ))}
        </div>
        <div className={cn("absolute inset-0", strip)} style={linear(vertical ? "plx-scroll-y" : "plx-scroll-x", 2.6)}>
          {[0, 1].map((i) => (
            <div key={i} className={cn("relative", cell)}>
              <div className={cn("absolute rounded-md bg-[#3a4dff]", vertical ? "top-[30%] left-[30%] h-[36%] w-[40%]" : "bottom-0 left-[25%] h-[50%] w-[30%]")} />
            </div>
          ))}
        </div>
      </Frame>
    )
  }

  const layers: Record<ParallaxStyle, [CSSProperties, CSSProperties, CSSProperties]> = {
    parallax: [anim("plx-orbit-back", 4), anim("plx-orbit-mid", 4), anim("plx-orbit-front", 4)],
    "parallax-dolly": [anim("plx-dolly-back", 3), {}, anim("plx-dolly", 3)],
    "parallax-focus": [anim("plx-focus-b", 3), {}, anim("plx-focus-a", 3)],
    "parallax-float": [{}, anim("plx-float-2", 3.4), anim("plx-float-1", 2.6)],
    "parallax-tilt": [anim("plx-tilt", 3.2), anim("plx-tilt", 3.2), anim("plx-tilt", 3.2)],
    "parallax-reveal": [anim("plx-reveal", 3), anim("plx-reveal", 3, 0.25), anim("plx-reveal", 3, 0.5)],
    "parallax-scroll": [{}, {}, {}],
    "parallax-vscroll": [{}, {}, {}],
  }
  const [b, m, f] = layers[style]
  return (
    <Frame live={live}>
      <div className={back} style={b}>
        <div className="absolute top-[22%] right-[24%] size-[16%] rounded-full bg-white/80" />
      </div>
      <div className={mid} style={m} />
      <div className={front} style={{ ...f, transformOrigin: "50% 100%" }} />
    </Frame>
  )
}

/* ──────────────────────────── Transitions ───────────────────────────── */

export function TransitionThumb({ effect, live }: { effect: SlideshowEffect; live?: boolean }) {
  const loop = 2.8

  if (effect === "filmstrip" || effect === "marquee") {
    return (
      <Frame live={live}>
        <div
          className={cn("absolute inset-y-[22%] left-0 flex w-[200%] gap-[3%] px-[2%]", effect === "marquee" && "-rotate-6 inset-y-[18%]")}
          style={linear("tr-strip", 5)}
        >
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className={cn("h-full flex-1 rounded-[3px]", i % 2 ? "bg-[#ffb38a]" : "bg-[#8f9bff]")} />
          ))}
        </div>
      </Frame>
    )
  }

  if (effect === "grid" || effect === "bento") {
    const cells = effect === "grid" ? ["col-span-1", "col-span-1", "col-span-1", "col-span-1"] : ["col-span-2 row-span-2", "col-span-1", "col-span-1"]
    return (
      <Frame live={live}>
        <div className={cn("absolute inset-[10%] grid gap-[6%]", effect === "grid" ? "grid-cols-2 grid-rows-2" : "grid-cols-3 grid-rows-2")}>
          {cells.map((c, i) => (
            <div
              key={i}
              className={cn("rounded-[3px]", c, i % 2 ? "bg-[#ffb38a]" : "bg-[#8f9bff]")}
              style={anim("tr-bento", loop, i * 0.35)}
            />
          ))}
        </div>
      </Frame>
    )
  }

  if (effect === "compare") {
    return (
      <Frame live={live}>
        <PaneA />
        <div className={paneB} style={anim("tr-compare", 3)}>
          <PaneBArt />
        </div>
        <div className="absolute inset-y-0 w-[2px] -translate-x-1/2 bg-white shadow" style={anim("tr-compare-bar", 3)} />
      </Frame>
    )
  }

  if (effect === "kenburns") {
    return (
      <Frame live={live}>
        <div className="absolute inset-0" style={{ animation: `tr-kenburns ${loop}s ease-in-out ${-loop * 0.6}s infinite alternate` }}>
          <PaneA />
        </div>
      </Frame>
    )
  }

  if (effect === "stack") {
    return (
      <Frame live={live}>
        <div className="absolute inset-[16%] rounded-[4px] bg-[#8f9bff] shadow" />
        <div className="absolute inset-[16%] overflow-hidden rounded-[4px] shadow-md" style={anim("tr-stack", loop)}>
          <div className={paneB}>
            <PaneBArt />
          </div>
        </div>
      </Frame>
    )
  }

  const byEffect: Partial<Record<SlideshowEffect, CSSProperties>> = {
    none: { animation: `tr-cut ${loop}s steps(1) ${-loop * 0.6}s infinite` },
    fade: anim("tr-fade", loop),
    slide: anim("tr-slide-l", loop),
    "slide-up": anim("tr-slide-u", loop),
    "slide-down": anim("tr-slide-d", loop),
    zoom: anim("tr-zoom", loop),
    wipe: anim("tr-wipe", loop),
    iris: anim("tr-iris", loop),
    blur: anim("tr-blur", loop),
    flip: anim("tr-flip", loop),
  }
  return (
    <Frame live={live}>
      <PaneA />
      <div className={paneB} style={byEffect[effect]}>
        <PaneBArt />
      </div>
    </Frame>
  )
}

/**
 * Two tiny layered scenes (backdrop, far object, near object). Layered moves animate each
 * plane on its own; the classic ones reuse the whole-frame transition demos.
 */
export function SceneTransitionThumb({ value, live }: { value: SceneTransition; live?: boolean }) {
  if (value === "fade" || value === "wipe" || value === "iris" || value === "none") {
    return <TransitionThumb effect={value} live={live} />
  }
  const style = value === "varied" ? "relay" : value
  const a = (el: string): CSSProperties => ({
    animation: `lt-${style}-${el} 3s ease-in-out ${-3 * 0.12}s infinite alternate`,
    // Unanimated planes of a style hold their resting pose.
    animationFillMode: "both",
  })
  return (
    <Frame live={live}>
      <div className="absolute inset-0 bg-[#ffcfb3] dark:bg-[#5a3a2a]">
        <div className="absolute top-[18%] right-[16%] size-[20%] rounded-full bg-[#ff9466]" />
      </div>
      <div className="absolute bottom-0 left-[8%] h-[46%] w-[44%] rounded-t-[50%] bg-[#e98d68]" style={a("farA")} />
      <div className="absolute bottom-0 left-[46%] h-[58%] w-[22%] rounded-t-[40%] bg-[#b65a3c]" style={a("nearA")} />
      <div className="absolute inset-0 bg-[#bfeadb] dark:bg-[#1f4a3b]" style={a("bgB")}>
        <div className="absolute top-[20%] left-[18%] h-[12%] w-[30%] rounded-full bg-white/80" />
      </div>
      <div className="absolute right-[6%] bottom-0 h-[40%] w-[50%] rounded-t-[50%] bg-[#8fd6b8]" style={a("farB")} />
      <div className="absolute bottom-0 left-[22%] h-[60%] w-[18%] rounded-t-full bg-[#3a9a74]" style={a("nearB")} />
      {value === "varied" && (
        <span className="absolute top-[8%] left-[8%] inline-flex">
          <Dice size={11} face={5} />
        </span>
      )}
    </Frame>
  )
}

/* ───────────────────────────────── FX ───────────────────────────────── */

const FX_BASE = "absolute inset-0 bg-[#1b1f3b]"

export function FxThumb({ fx, live }: { fx: CoverFx | "none"; live?: boolean }) {
  const scene = (
    <div className={FX_BASE}>
      <div className="absolute inset-x-0 bottom-0 h-[38%] rounded-t-[50%] bg-[#2e3a8f]" />
      <div className="absolute top-[22%] right-[22%] size-[16%] rounded-full bg-[#ffd9a8]" />
    </div>
  )

  switch (fx) {
    case "none":
      return <Frame live={live}>{scene}</Frame>
    case "rain":
    case "snow": {
      const rain = fx === "rain"
      return (
        <Frame live={live}>
          {scene}
          <div className="absolute inset-x-0 top-0 h-[200%]" style={linear(rain ? "fx-rain" : "fx-snow", rain ? 0.7 : 3.2)}>
            {Array.from({ length: 22 }).map((_, i) => (
              <span
                key={i}
                className={cn("absolute bg-white/80", rain ? "h-[7%] w-px" : "size-[3px] rounded-full")}
                style={{ left: `${(i * 37) % 100}%`, top: `${(i * 53) % 100}%` }}
              />
            ))}
          </div>
        </Frame>
      )
    }
    case "fireflies":
      return (
        <Frame live={live}>
          {scene}
          {Array.from({ length: 7 }).map((_, i) => (
            <span
              key={i}
              className="absolute size-[4px] rounded-full bg-[#ffe27a] shadow-[0_0_6px_2px_#ffd34d]"
              style={{ left: `${12 + ((i * 29) % 76)}%`, top: `${18 + ((i * 41) % 60)}%`, ...anim("fx-firefly", 1.8 + (i % 3) * 0.6, i * 0.3) }}
            />
          ))}
        </Frame>
      )
    case "sheen":
      return (
        <Frame live={live}>
          {scene}
          <div className="absolute inset-y-[-10%] left-0 w-[30%] bg-white/35 blur-[2px]" style={anim("fx-sheen", 2.4)} />
        </Frame>
      )
    case "crt":
      return (
        <Frame live={live}>
          {scene}
          <div
            className="absolute inset-[-8px_0_0_0] opacity-70"
            style={{ background: "repeating-linear-gradient(to bottom, rgb(0 0 0 / 0.45) 0 1px, transparent 1px 4px)", ...linear("fx-crt", 0.4) }}
          />
          <div className="absolute inset-0 rounded-[7px] shadow-[inset_0_0_14px_rgb(0_0_0/0.7)]" />
        </Frame>
      )
    case "grain":
      return (
        <Frame live={live}>
          {scene}
          <div
            className="absolute inset-[-6px] opacity-60 mix-blend-overlay"
            style={{
              backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='60' height='60'%3E%3Cfilter id='n'%3E%3CfeTurbulence baseFrequency='1.1'/%3E%3C/filter%3E%3Crect width='60' height='60' filter='url(%23n)'/%3E%3C/svg%3E\")",
              animation: "fx-grain 0.5s steps(4) infinite",
            }}
          />
        </Frame>
      )
    case "halftone":
      return (
        <Frame live={live}>
          {scene}
          <div
            className="absolute inset-0 opacity-80 mix-blend-multiply"
            style={{ backgroundImage: "radial-gradient(#000 35%, transparent 36%)", backgroundSize: "5px 5px" }}
          />
        </Frame>
      )
    case "duotone":
      return (
        <Frame live={live}>
          <div className="absolute inset-0 bg-[#3a4dff]">
            <div className="absolute inset-x-0 bottom-0 h-[38%] rounded-t-[50%] bg-[#ff7a9a]" />
            <div className="absolute top-[22%] right-[22%] size-[16%] rounded-full bg-[#ff7a9a]" />
          </div>
        </Frame>
      )
    case "glitch":
      return (
        <Frame live={live}>
          {scene}
          <div className="absolute inset-0" style={linear("fx-glitch", 1.6)}>
            <div className="absolute inset-0 translate-x-[3px] bg-[#ff3df2]/40 mix-blend-screen" />
            <div className="absolute inset-0 -translate-x-[3px] bg-[#3dfff2]/40 mix-blend-screen" />
          </div>
        </Frame>
      )
  }
}

/* ─────────────────────────────── Frames ─────────────────────────────── */

export function FrameThumb({ frame, live }: { frame: CoverFrame; live?: boolean }) {
  const art = (
    <>
      <div className="absolute inset-x-0 bottom-0 h-[40%] rounded-t-[50%] bg-[#8f9bff]" />
      <div className="absolute top-[24%] right-[24%] size-[16%] rounded-full bg-[#ffb38a]" />
    </>
  )
  return (
    <Frame live={live} className="bg-card p-[8%] dark:bg-card">
      {frame === "none" && <div className="relative size-full overflow-hidden rounded-[3px] bg-[#e9ecff] dark:bg-[#1a1d33]">{art}</div>}
      {frame === "window" && (
        <div className="relative flex size-full flex-col overflow-hidden rounded-[4px] border border-black/10 bg-white shadow-sm dark:border-white/10 dark:bg-[#1c1c1c]">
          <div className="flex h-[22%] items-center gap-[3px] border-b border-black/5 px-[6%] dark:border-white/5">
            <span className="size-[4px] rounded-full bg-[#ff5f57]" />
            <span className="size-[4px] rounded-full bg-[#febc2e]" />
            <span className="size-[4px] rounded-full bg-[#28c840]" />
          </div>
          <div className="relative flex-1 bg-[#e9ecff] dark:bg-[#1a1d33]">{art}</div>
        </div>
      )}
      {frame === "film" && (
        <div className="relative flex size-full flex-col justify-between rounded-[2px] bg-[#111] px-[4%] py-[3%]">
          {[0, 1].map((r) => (
            <div key={r} className="flex justify-between">
              {Array.from({ length: 7 }).map((_, i) => (
                <span key={i} className="h-[3px] w-[5px] rounded-[1px] bg-white/70" />
              ))}
            </div>
          ))}
          <div className="absolute inset-x-[4%] inset-y-[22%] overflow-hidden bg-[#e9ecff]">{art}</div>
        </div>
      )}
      {frame === "blueprint" && (
        <div
          className="relative size-full overflow-hidden rounded-[3px] border border-[#7fa2ff] bg-[#1d3f9c]"
          style={{ backgroundImage: "linear-gradient(#ffffff22 1px, transparent 1px), linear-gradient(90deg, #ffffff22 1px, transparent 1px)", backgroundSize: "8px 8px" }}
        >
          <div className="absolute inset-[18%] rounded-[2px] border border-dashed border-white/70" />
        </div>
      )}
    </Frame>
  )
}

/* ─────────────────────────────── Aspect ─────────────────────────────── */

export function AspectGlyph({ w, h, active }: { w: number; h: number; active?: boolean }) {
  const max = 22
  const scale = max / Math.max(w, h)
  return (
    <span className="flex h-[24px] w-[24px] items-center justify-center">
      <span
        className={cn("rounded-[3px] border-[1.5px]", active ? "border-cobalt bg-cobalt-soft" : "border-current opacity-60")}
        style={{ width: Math.round(w * scale), height: Math.round(h * scale) }}
      />
    </span>
  )
}
