import { useState } from "react"
import { ChevronDown, Sparkles, X } from "lucide-react"

import {
  Field,
  inputClass,
  Section,
  Segmented,
  SliderRow,
  SwitchRow,
  Tile,
  TileGrid,
} from "@/components/studio/primitives"
import {
  AspectGlyph,
  FrameThumb,
  FxThumb,
  MotionThumb,
  TransitionThumb,
} from "@/components/studio/thumbs"
import {
  ALL_SLIDESHOW_EFFECTS,
  DATA_ART_STYLES,
  FRAME_OPTIONS,
  FX_OPTIONS,
  GENERATE_PATTERNS,
  KINETIC_STYLES,
  PARALLAX_STYLES,
  SIZE_PRESETS,
  THEME_OPTIONS,
  type CoverFrame,
  type CoverFx,
  type CoverTheme,
  type DataArtConfig,
  type DataArtStyle,
  type FitMode,
  type GenerateConfig,
  type KineticConfig,
  type KineticStyle,
  type ParallaxConfig,
  type SingleConfig,
  type SizePreset,
  type SlideshowConfig,
  type SlideshowEffect,
} from "@/lib/studio-state"
import { cn } from "@/lib/utils"

/* ───────────────────────────── Parallax ───────────────────────────── */

const MOTION_SHORT: Record<string, string> = {
  parallax: "Orbit",
  "parallax-dolly": "Dolly",
  "parallax-focus": "Focus",
  "parallax-float": "Float",
  "parallax-tilt": "Sway",
  "parallax-reveal": "Reveal",
  "parallax-scroll": "Pan",
  "parallax-vscroll": "Rise",
}

export function ParallaxControls({
  config,
  onChange,
}: {
  config: ParallaxConfig
  onChange: (patch: Partial<ParallaxConfig>) => void
}) {
  const isScroll =
    config.style === "parallax-scroll" || config.style === "parallax-vscroll"
  const active = PARALLAX_STYLES.find((s) => s.value === config.style)
  return (
    <>
      <Section title="Camera move" aside={active?.desc}>
        <TileGrid cols={4}>
          {PARALLAX_STYLES.map((s) => (
            <Tile
              key={s.value}
              label={MOTION_SHORT[s.value] ?? s.label}
              title={`${s.label}: ${s.desc}`}
              selected={config.style === s.value}
              onClick={() => onChange({ style: s.value })}
              thumb={(live) => <MotionThumb style={s.value} live={live} />}
            />
          ))}
        </TileGrid>
      </Section>
      <Section title="Feel">
        <div className="space-y-4">
          <SliderRow
            label={isScroll ? "Scroll speed" : "Depth"}
            value={config.intensity}
            display={`${config.intensity.toFixed(2)}×`}
            min={0.25}
            max={2}
            step={0.25}
            onChange={(intensity) => onChange({ intensity })}
          />
          <SliderRow
            label="Loop length"
            value={config.duration}
            display={`${Math.max(3, config.duration * 3)} s`}
            min={1}
            max={8}
            step={1}
            onChange={(duration) => onChange({ duration })}
          />
          {!isScroll && (
            <SwitchRow
              label="Let overlays float"
              hint="Layers named hud, ui or overlay bob gently"
              checked={config.hud}
              onChange={(hud) => onChange({ hud })}
            />
          )}
        </div>
      </Section>
    </>
  )
}

/* ───────────────────────────── Slideshow ───────────────────────────── */

const EFFECT_SHORT: Partial<Record<SlideshowEffect, string>> = {
  none: "Cut",
  kenburns: "Ken Burns",
  "slide-up": "Up",
  "slide-down": "Down",
  slide: "Slide",
  zoom: "Zoom",
  compare: "Compare",
  marquee: "Marquee",
  grid: "Grid",
  flip: "Flip",
  stack: "Stack",
  wipe: "Wipe",
  iris: "Iris",
  blur: "Blur",
  bento: "Bento",
}

export function SlideshowControls({
  config,
  onChange,
}: {
  config: SlideshowConfig
  onChange: (patch: Partial<SlideshowConfig>) => void
}) {
  const loop = config.count * config.duration
  return (
    <>
      <Section
        title="Transition"
        aside={`${ALL_SLIDESHOW_EFFECTS.length} styles`}
      >
        <TileGrid cols={4}>
          {ALL_SLIDESHOW_EFFECTS.map((e) => (
            <Tile
              key={e.value}
              label={EFFECT_SHORT[e.value] ?? e.label}
              title={e.label}
              selected={config.effect === e.value}
              onClick={() => onChange({ effect: e.value })}
              thumb={(live) => <TransitionThumb effect={e.value} live={live} />}
            />
          ))}
        </TileGrid>
        {config.effect === "compare" && (
          <div className="grid grid-cols-2 gap-1.5 pt-1">
            <Field label="Left label">
              <input
                className={inputClass}
                value={config.beforeLabel}
                placeholder="Before"
                onChange={(e) => onChange({ beforeLabel: e.target.value })}
              />
            </Field>
            <Field label="Right label">
              <input
                className={inputClass}
                value={config.afterLabel}
                placeholder="After"
                onChange={(e) => onChange({ afterLabel: e.target.value })}
              />
            </Field>
          </div>
        )}
      </Section>
      <Section title="Timing" aside={`${loop} s loop`}>
        <div className="space-y-4">
          <SliderRow
            label="Slides"
            value={config.count}
            display={String(config.count)}
            min={2}
            max={8}
            step={1}
            onChange={(count) => onChange({ count })}
          />
          <SliderRow
            label="Each slide"
            value={config.duration}
            display={`${config.duration} s`}
            min={1}
            max={10}
            step={1}
            onChange={(duration) => onChange({ duration })}
          />
        </div>
      </Section>
      <Section title="On top">
        <div className="space-y-2">
          <SwitchRow
            label="Progress bar"
            checked={config.bar}
            onChange={(bar) => onChange({ bar })}
          />
          <SwitchRow
            label="Dots"
            checked={config.dots}
            onChange={(dots) => onChange({ dots })}
          />
          <SwitchRow
            label="File name caption"
            checked={config.caption}
            onChange={(caption) => onChange({ caption })}
          />
        </div>
      </Section>
    </>
  )
}

/* ───────────────────────────── Single ───────────────────────────── */

export function SingleControls({
  config,
  onChange,
}: {
  config: SingleConfig
  onChange: (patch: Partial<SingleConfig>) => void
}) {
  return (
    <Section title="Delivery">
      <div className="space-y-2.5">
        <SwitchRow
          label="Redirect to the image"
          hint="Sends a 302 instead of streaming the bytes"
          checked={config.redirect}
          onChange={(redirect) => onChange({ redirect })}
        />
        {config.source.kind !== "urls" && (
          <SwitchRow
            label="Always re-read the folder"
            hint="Skips the folder listing cache"
            checked={config.nocache}
            onChange={(nocache) => onChange({ nocache })}
          />
        )}
        <p className="text-[11px] leading-relaxed text-muted-foreground">
          The image is passed through untouched. Adding an effect or frame wraps
          it in an SVG.
        </p>
      </div>
    </Section>
  )
}

/* ───────────────────────────── Generate ───────────────────────────── */

export function GenerateControls({
  config,
  origin,
  onChange,
}: {
  config: GenerateConfig
  origin: string
  onChange: (patch: Partial<GenerateConfig>) => void
}) {
  const active = GENERATE_PATTERNS.find((p) => p.value === config.pattern)
  return (
    <>
      <Section title="Pattern" aside={active?.desc}>
        <TileGrid cols={2}>
          {GENERATE_PATTERNS.map((p) => (
            <Tile
              key={p.value}
              label={p.label}
              title={p.desc}
              selected={config.pattern === p.value}
              onClick={() => onChange({ pattern: p.value })}
              thumb={() => (
                <RenderThumb
                  src={`${origin}/generate?pattern=${p.value}&theme=${config.theme}&title=%20&animate=0&w=320&h=200&radius=0`}
                />
              )}
            />
          ))}
        </TileGrid>
      </Section>
      <Section title="Words">
        <div className="space-y-2">
          <input
            aria-label="Title"
            className={cn(inputClass, "h-9 text-sm font-medium")}
            value={config.title}
            placeholder="Project name"
            onChange={(e) => onChange({ title: e.target.value })}
          />
          <input
            aria-label="Subtitle"
            className={inputClass}
            value={config.subtitle}
            placeholder="One line about it"
            onChange={(e) => onChange({ subtitle: e.target.value })}
          />
          <div className="grid grid-cols-[1fr_auto] gap-1.5">
            <input
              aria-label="Badge"
              className={inputClass}
              value={config.badge}
              placeholder="Badge, e.g. v2.0"
              onChange={(e) => onChange({ badge: e.target.value })}
            />
            <Segmented
              size="sm"
              value={config.align}
              onChange={(align) => onChange({ align })}
              options={[
                {
                  value: "center",
                  label: <AlignGlyph center />,
                  title: "Centered",
                },
                { value: "left", label: <AlignGlyph />, title: "Left" },
              ]}
            />
          </div>
        </div>
      </Section>
      <Section title="Colors">
        <ThemeSwatches
          value={config.theme}
          onChange={(theme) => onChange({ theme })}
        />
        <ColorField
          label="Accent"
          value={config.accent}
          placeholder="theme"
          onChange={(accent) => onChange({ accent })}
        />
        <SwitchRow
          label="Animate the pattern"
          checked={config.animate}
          onChange={(animate) => onChange({ animate })}
        />
      </Section>
    </>
  )
}

function AlignGlyph({ center }: { center?: boolean }) {
  return (
    <svg viewBox="0 0 16 16" className="size-3.5" aria-hidden="true">
      {[3, 7, 11].map((y, i) => {
        const w = [12, 8, 10][i]
        const x = center ? (16 - w) / 2 : 2
        return (
          <rect
            key={y}
            x={x}
            y={y}
            width={w}
            height="1.6"
            rx="0.8"
            fill="currentColor"
          />
        )
      })}
    </svg>
  )
}

/** A real render from the Worker, used where a drawn demo couldn't do the style justice. */
function RenderThumb({ src }: { src: string }) {
  return (
    <span className="block aspect-[16/10] w-full overflow-hidden rounded-[7px] bg-muted">
      <img src={src} alt="" loading="lazy" className="size-full object-cover" />
    </span>
  )
}

/* ───────────────────────────── Data art ───────────────────────────── */

const DATA_PRESETS = ["shadcn-ui/ui", "oven-sh/bun", "agmmnn/random-repo-img"]

function DataGlyph({ style, live }: { style: DataArtStyle; live: boolean }) {
  return (
    <span
      className={cn(
        "thumb block aspect-[16/10] w-full rounded-[7px] bg-[#0d1117]",
        live && "thumb-live"
      )}
    >
      <svg viewBox="0 0 160 100" className="size-full" aria-hidden="true">
        {style === "skyline" &&
          Array.from({ length: 20 }).map((_, i) => {
            const h = 12 + ((i * 37) % 50)
            return (
              <rect
                key={i}
                x={8 + i * 7.3}
                y={88 - h}
                width="5"
                height={h}
                rx="1"
                fill={i % 5 === 3 ? "#7383ff" : "#2f3b8f"}
              />
            )
          })}
        {style === "strata" &&
          ["#7383ff", "#4a5bd8", "#2f3b8f", "#1d2560"].map((c, i) => (
            <path
              key={c}
              d={`M0 ${40 + i * 14} Q40 ${28 + i * 14} 80 ${40 + i * 14} T160 ${40 + i * 14} V100 H0Z`}
              fill={c}
            />
          ))}
        {style === "seed" && (
          <g transform="translate(80 50)">
            {[14, 24, 34].map((r, i) => (
              <circle
                key={r}
                r={r}
                fill="none"
                stroke="#7383ff"
                strokeOpacity={0.9 - i * 0.25}
                strokeDasharray={i === 1 ? "3 4" : undefined}
              />
            ))}
            {[0, 72, 144, 216, 288].map((a) => (
              <circle
                key={a}
                cx={Math.cos((a * Math.PI) / 180) * 24}
                cy={Math.sin((a * Math.PI) / 180) * 24}
                r="3"
                fill="#ffb38a"
              />
            ))}
          </g>
        )}
      </svg>
    </span>
  )
}

export function DataControls({
  config,
  onChange,
}: {
  config: DataArtConfig
  onChange: (patch: Partial<DataArtConfig>) => void
}) {
  return (
    <>
      <Section title="Repository">
        <input
          aria-label="Repository"
          className={cn(inputClass, "font-mono")}
          value={config.repoInput}
          placeholder="owner/repo"
          onChange={(e) => onChange({ repoInput: e.target.value })}
        />
        <div className="flex flex-wrap gap-1">
          {DATA_PRESETS.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => onChange({ repoInput: p })}
              className={cn(
                "rounded-md px-2 py-0.5 font-mono text-[11px] transition-colors",
                config.repoInput === p
                  ? "bg-foreground text-background"
                  : "bg-muted text-muted-foreground hover:text-foreground"
              )}
            >
              {p}
            </button>
          ))}
        </div>
      </Section>
      <Section
        title="Drawn from"
        aside={DATA_ART_STYLES.find((s) => s.value === config.style)?.desc}
      >
        <TileGrid cols={3}>
          {DATA_ART_STYLES.map((s) => (
            <Tile
              key={s.value}
              label={s.label.split(" ").slice(-1)[0]}
              title={`${s.label}: ${s.desc}`}
              selected={config.style === s.value}
              onClick={() => onChange({ style: s.value })}
              thumb={(live) => <DataGlyph style={s.value} live={live} />}
            />
          ))}
        </TileGrid>
      </Section>
      <Section title="Colors">
        <ThemeSwatches
          value={config.theme}
          onChange={(theme) => onChange({ theme })}
        />
        <SwitchRow
          label="Show repo stats"
          checked={config.hud}
          onChange={(hud) => onChange({ hud })}
        />
        <SwitchRow
          label="Animate"
          checked={config.animate}
          onChange={(animate) => onChange({ animate })}
        />
      </Section>
    </>
  )
}

/* ───────────────────────────── Kinetic ───────────────────────────── */

function KineticGlyph({ style }: { style: KineticStyle }) {
  return (
    <span className="flex aspect-[16/10] w-full flex-col justify-center gap-1 overflow-hidden rounded-[7px] bg-[#0d1117] px-[12%]">
      {style === "terminal" ? (
        <>
          <span className="flex items-center gap-1 font-mono text-[9px] text-[#7383ff]">
            $ <span className="h-[5px] w-[46%] rounded-full bg-[#ededed]/80" />
          </span>
          <span className="h-[4px] w-[70%] rounded-full bg-[#4ade80]/70" />
          <span className="h-[4px] w-[56%] rounded-full bg-[#ededed]/30" />
        </>
      ) : (
        <>
          <span className="h-[7px] w-[64%] rounded-full bg-[#ededed]" />
          <span className="h-[7px] w-[44%] rounded-full bg-[#7383ff]" />
        </>
      )}
    </span>
  )
}

export function KineticControls({
  config,
  onChange,
}: {
  config: KineticConfig
  onChange: (patch: Partial<KineticConfig>) => void
}) {
  const switchStyle = (next: KineticStyle) => {
    if (next === config.style) return
    onChange(
      next === "headline"
        ? {
            style: "headline",
            theme: "mint",
            badge: "covercn · kinetic",
            linesInput:
              "Edge-native.\nZero JS.\nPure SVG motion.\nBuilt for GitHub.",
          }
        : {
            style: "terminal",
            theme: "obsidian",
            badge: "zsh — covercn",
            linesInput:
              "✓ Connected Cloudflare Edge Worker (0ms cold start)\n✓ Built 2.5D layered SVG · 17 transitions · 9 FX filters\n→ Ready for GitHub README via camo.githubusercontent.com",
          }
    )
  }
  return (
    <>
      <Section title="Style">
        <TileGrid cols={2}>
          {KINETIC_STYLES.map((s) => (
            <Tile
              key={s.value}
              label={s.value === "terminal" ? "Terminal" : "Headline"}
              title={s.desc}
              selected={config.style === s.value}
              onClick={() => switchStyle(s.value)}
              thumb={() => <KineticGlyph style={s.value} />}
            />
          ))}
        </TileGrid>
      </Section>
      <Section title="Words">
        <div className="space-y-2">
          {config.style === "terminal" && (
            <div className="grid grid-cols-[44px_1fr] gap-1.5">
              <input
                aria-label="Prompt"
                className={cn(inputClass, "font-mono")}
                value={config.prompt}
                onChange={(e) => onChange({ prompt: e.target.value })}
              />
              <input
                aria-label="Command"
                className={cn(inputClass, "font-mono")}
                value={config.cmd}
                onChange={(e) => onChange({ cmd: e.target.value })}
              />
            </div>
          )}
          <Field
            label={
              config.style === "terminal"
                ? "Output, one line each"
                : "Phrases, one per line"
            }
          >
            <textarea
              rows={4}
              value={config.linesInput}
              onChange={(e) => onChange({ linesInput: e.target.value })}
              className={cn(
                inputClass,
                "h-auto py-2 font-mono text-[11px] leading-relaxed"
              )}
            />
          </Field>
          <input
            aria-label="Header"
            className={inputClass}
            value={config.badge}
            placeholder="Header"
            onChange={(e) => onChange({ badge: e.target.value })}
          />
          {config.style === "headline" && (
            <input
              aria-label="Subtitle"
              className={inputClass}
              value={config.subtitle}
              placeholder="Subtitle"
              onChange={(e) => onChange({ subtitle: e.target.value })}
            />
          )}
        </div>
      </Section>
      <Section title="Feel">
        <ThemeSwatches
          value={config.theme}
          onChange={(theme) => onChange({ theme })}
        />
        <SliderRow
          label="Loop length"
          value={config.duration}
          display={`${config.duration} s`}
          min={3}
          max={24}
          step={0.5}
          onChange={(duration) => onChange({ duration })}
        />
      </Section>
    </>
  )
}

/* ───────────────────────────── Shared ───────────────────────────── */

function ThemeSwatches({
  value,
  onChange,
}: {
  value: CoverTheme
  onChange: (t: CoverTheme) => void
}) {
  return (
    <div
      className="flex flex-wrap gap-1.5"
      role="radiogroup"
      aria-label="Theme"
    >
      {THEME_OPTIONS.map((t) => {
        const active = value === t.value
        return (
          <button
            key={t.value}
            type="button"
            role="radio"
            aria-checked={active}
            title={t.label}
            onClick={() => onChange(t.value)}
            className={cn(
              "size-7 rounded-full border transition-shadow",
              active
                ? "ring-2 ring-cobalt ring-offset-2 ring-offset-card"
                : "hover:ring-2 hover:ring-border hover:ring-offset-1 hover:ring-offset-card"
            )}
            style={{ backgroundColor: t.swatch }}
          />
        )
      })}
    </div>
  )
}

function ColorField({
  label,
  value,
  placeholder,
  onChange,
}: {
  label: string
  value: string
  placeholder: string
  onChange: (hex: string) => void
}) {
  const valid = /^[0-9a-fA-F]{6}$/.test(value)
  return (
    <div className="flex items-center gap-2">
      <span className="w-14 shrink-0 text-xs text-muted-foreground">
        {label}
      </span>
      <label className="checkerboard-bg relative size-7 shrink-0 cursor-pointer overflow-hidden rounded-lg border">
        {valid && (
          <span
            className="absolute inset-0"
            style={{ backgroundColor: `#${value}` }}
          />
        )}
        <input
          type="color"
          aria-label={`${label} color`}
          value={valid ? `#${value}` : "#3a4dff"}
          onChange={(e) => onChange(e.target.value.slice(1))}
          className="absolute inset-0 cursor-pointer opacity-0"
        />
      </label>
      <input
        aria-label={`${label} hex`}
        className={cn(inputClass, "h-7 font-mono")}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value.replace(/^#/, "").slice(0, 6))}
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange("")}
          title="Use the theme color"
          className="text-muted-foreground hover:text-foreground"
        >
          <X className="size-3.5" />
        </button>
      )}
    </div>
  )
}

interface CanvasPatch {
  sizePreset?: SizePreset
  width?: number
  height?: number
  radius?: number
  fit?: FitMode
  bg?: string
}

export function CanvasControls({
  sizePreset,
  width,
  height,
  radius,
  fit,
  bg,
  onChange,
}: {
  sizePreset: SizePreset
  width: number
  height: number
  radius: number
  fit?: FitMode
  bg?: string
  onChange: (patch: CanvasPatch) => void
}) {
  const presets: SizePreset[] = ["wide", "banner", "card", "square", "custom"]
  return (
    <Section title="Canvas" aside={`${width} × ${height}`}>
      <div className="grid grid-cols-5 gap-1">
        {presets.map((p) => {
          const active = sizePreset === p
          const dims = p === "custom" ? { width, height } : SIZE_PRESETS[p]
          return (
            <button
              key={p}
              type="button"
              aria-pressed={active}
              title={p === "custom" ? "Custom size" : SIZE_PRESETS[p].label}
              onClick={() =>
                onChange(
                  p === "custom"
                    ? { sizePreset: "custom" }
                    : {
                        sizePreset: p,
                        width: SIZE_PRESETS[p].width,
                        height: SIZE_PRESETS[p].height,
                      }
                )
              }
              className={cn(
                "flex flex-col items-center gap-0.5 rounded-lg py-1.5 text-[11px] transition-colors",
                active
                  ? "bg-cobalt-soft text-foreground ring-[1.5px] ring-cobalt ring-inset"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              )}
            >
              {p === "custom" ? (
                <span className="flex h-[24px] items-center text-base leading-none">
                  ⋯
                </span>
              ) : (
                <AspectGlyph w={dims.width} h={dims.height} active={active} />
              )}
              {p === "custom" ? "Custom" : p[0].toUpperCase() + p.slice(1)}
            </button>
          )
        })}
      </div>
      {sizePreset === "custom" && (
        <div className="grid grid-cols-2 gap-1.5">
          <Field label="Width">
            <input
              type="number"
              min={320}
              max={1920}
              className={cn(inputClass, "tabular-nums")}
              value={width}
              onChange={(e) =>
                onChange({
                  width: Math.max(
                    320,
                    Math.min(1920, Number(e.target.value) || 900)
                  ),
                })
              }
            />
          </Field>
          <Field label="Height">
            <input
              type="number"
              min={140}
              max={1080}
              className={cn(inputClass, "tabular-nums")}
              value={height}
              onChange={(e) =>
                onChange({
                  height: Math.max(
                    140,
                    Math.min(1080, Number(e.target.value) || 360)
                  ),
                })
              }
            />
          </Field>
        </div>
      )}
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs text-muted-foreground">Corners</span>
        <Segmented
          size="sm"
          value={String(radius)}
          onChange={(v) => onChange({ radius: Number(v) })}
          options={[0, 8, 12, 20].map((r) => ({
            value: String(r),
            label: <CornerGlyph r={r} />,
            title: `${r}px`,
          }))}
        />
      </div>
      {fit && (
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs text-muted-foreground">Image fit</span>
          <Segmented
            size="sm"
            value={fit}
            onChange={(f) => onChange({ fit: f })}
            options={[
              {
                value: "cover",
                label: "Fill",
                title: "Crop to fill the canvas",
              },
              { value: "contain", label: "Fit", title: "Show the whole image" },
            ]}
          />
        </div>
      )}
      {bg !== undefined && (
        <ColorField
          label="Fill"
          value={bg}
          placeholder="0d1117"
          onChange={(v) => onChange({ bg: v })}
        />
      )}
    </Section>
  )
}

function CornerGlyph({ r }: { r: number }) {
  return (
    <svg viewBox="0 0 16 16" className="size-3.5" aria-hidden="true">
      <path
        d={`M3 14 V${3 + r / 3} Q3 3 ${3 + r / 3} 3 H14`}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  )
}

/* ───────────────────────────── Effects ───────────────────────────── */

export function EffectsBar({
  fx,
  frame,
  onChange,
}: {
  fx: CoverFx[]
  frame: CoverFrame
  onChange: (patch: { fx?: CoverFx[]; frame?: CoverFrame }) => void
}) {
  const toggle = (item: CoverFx) =>
    onChange({
      fx: fx.includes(item) ? fx.filter((x) => x !== item) : [...fx, item],
    })
  const [open, setOpen] = useState(false)
  const frameLabel = FRAME_OPTIONS.find((o) => o.value === frame)
    ?.label.replace("macOS ", "")
    .replace("35mm ", "")
  const summary = [
    ...fx.map((v) => FX_OPTIONS.find((o) => o.value === v)?.label ?? v),
    ...(frame !== "none" && frameLabel ? [`${frameLabel} frame`] : []),
  ]
  return (
    <div className="rounded-2xl border bg-card">
      <div className="flex items-center gap-2 p-1.5">
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
          className="flex min-w-0 flex-1 items-center gap-3 rounded-xl px-1.5 py-1 text-left transition-colors hover:bg-muted"
        >
          {fx.length > 0 ? (
            <span className="flex shrink-0 -space-x-3">
              {fx.slice(0, 3).map((v) => (
                <span key={v} className="w-11 overflow-hidden rounded-md ring-2 ring-card">
                  <FxThumb fx={v} />
                </span>
              ))}
            </span>
          ) : (
            <span className="flex h-[27px] w-11 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
              <Sparkles className="size-3.5" />
            </span>
          )}
          <span className="min-w-0 flex-1">
            <span className="block text-[13px] font-medium">
              Effects and frame
            </span>
            <span className="block truncate text-xs text-muted-foreground">
              {summary.length > 0
                ? summary.join(", ")
                : "None yet. Rain, glitch, film frame and more"}
            </span>
          </span>
          <ChevronDown
            className={cn(
              "size-4 shrink-0 text-muted-foreground transition-transform",
              open && "rotate-180"
            )}
          />
        </button>
        {summary.length > 0 && (
          <button
            type="button"
            onClick={() => onChange({ fx: [], frame: "none" })}
            className="shrink-0 rounded-lg px-2 py-1 text-xs text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            Clear
          </button>
        )}
      </div>
      {open && (
        <div className="border-t p-3">
          <h3 className="mb-2.5 text-[13px] font-medium">
            Effects{" "}
            <span className="font-normal text-muted-foreground">
              stack as many as you like
            </span>
          </h3>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(84px,1fr))] gap-1">
            {FX_OPTIONS.map((o) => (
              <Tile
                key={o.value}
                label={o.label}
                selected={fx.includes(o.value)}
                onClick={() => toggle(o.value)}
                thumb={(live) => <FxThumb fx={o.value} live={live} />}
              />
            ))}
          </div>
          <h3 className="mt-3 mb-2.5 text-[13px] font-medium">
            Frame{" "}
            <span className="font-normal text-muted-foreground">pick one</span>
          </h3>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(84px,1fr))] gap-1">
            {FRAME_OPTIONS.map((o) => (
              <Tile
                key={o.value}
                label={
                  o.value === "none"
                    ? "None"
                    : o.label.replace("macOS ", "").replace("35mm ", "")
                }
                title={o.label}
                selected={frame === o.value}
                onClick={() => onChange({ frame: o.value })}
                thumb={(live) => <FrameThumb frame={o.value} live={live} />}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
