import { useState, type CSSProperties, type ReactNode } from "react"

import { cn } from "@/lib/utils"

/* ───────────────────────────── Section ───────────────────────────── */

export function Section({
  title,
  aside,
  children,
  className,
}: {
  title: string
  aside?: ReactNode
  children: ReactNode
  className?: string
}) {
  return (
    <section className={cn("space-y-2.5", className)}>
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="text-[13px] font-medium text-foreground">{title}</h3>
        {aside && <div className="text-xs text-muted-foreground tabular-nums">{aside}</div>}
      </div>
      {children}
    </section>
  )
}

/* ─────────────────────────── Visual tiles ─────────────────────────── */

export function TileGrid({
  children,
  cols = 4,
  className,
}: {
  children: ReactNode
  cols?: 2 | 3 | 4 | 5
  className?: string
}) {
  const grid = { 2: "grid-cols-2", 3: "grid-cols-3", 4: "grid-cols-4", 5: "grid-cols-5" }[cols]
  return <div className={cn("grid gap-1.5", grid, className)}>{children}</div>
}

/**
 * A selectable option drawn as a picture of itself. `thumb` receives `live` so its
 * mini-demo keeps playing while selected.
 */
export function Tile({
  label,
  selected,
  onClick,
  thumb,
  title,
  disabled,
}: {
  label: string
  selected: boolean
  onClick: () => void
  thumb: (live: boolean) => ReactNode
  title?: string
  disabled?: boolean
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={title ?? label}
      aria-pressed={selected}
      className={cn(
        "group flex w-full min-w-0 flex-col gap-1 rounded-[10px] p-1 text-left transition-colors disabled:opacity-40",
        selected ? "bg-cobalt-soft ring-[1.5px] ring-cobalt ring-inset" : "hover:bg-muted",
      )}
    >
      {thumb(selected)}
      <span
        className={cn(
          "truncate px-0.5 pb-0.5 text-[11px] leading-tight",
          selected ? "font-medium text-foreground" : "text-muted-foreground group-hover:text-foreground",
        )}
      >
        {label}
      </span>
    </button>
  )
}

/* ──────────────────────────── Segmented ──────────────────────────── */

export function Segmented<T extends string>({
  value,
  options,
  onChange,
  className,
  size = "md",
}: {
  value: T
  options: { value: T; label: ReactNode; title?: string }[]
  onChange: (v: T) => void
  className?: string
  size?: "sm" | "md"
}) {
  return (
    <div className={cn("inline-flex rounded-lg bg-muted p-0.5", className)} role="radiogroup">
      {options.map((o) => {
        const active = o.value === value
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            title={o.title}
            onClick={() => onChange(o.value)}
            className={cn(
              "inline-flex flex-1 items-center justify-center gap-1.5 rounded-md font-medium whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-cobalt/40",
              size === "sm" ? "h-6 px-2 text-[11px]" : "h-7 px-2.5 text-xs",
              active
                ? "bg-card text-foreground shadow-[0_1px_2px_rgb(0_0_0/0.08),0_0_0_1px_var(--border)]"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {o.label}
          </button>
        )
      })}
    </div>
  )
}

/* ───────────────────────────── Slider ───────────────────────────── */

export function SliderRow({
  label,
  value,
  display,
  min,
  max,
  step,
  onChange,
}: {
  label: string
  value: number
  display: string
  min: number
  max: number
  step: number
  onChange: (v: number) => void
}) {
  const fill = `${((value - min) / (max - min)) * 100}%`
  return (
    <label className="block space-y-2">
      <span className="flex items-baseline justify-between text-xs">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-medium text-foreground tabular-nums">{display}</span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="studio-range block w-full"
        style={{ "--fill": fill } as CSSProperties}
      />
    </label>
  )
}

/* ───────────────────────────── Switch ───────────────────────────── */

export function SwitchRow({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string
  hint?: string
  checked: boolean
  onChange: (v: boolean) => void
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="flex w-full items-center justify-between gap-3 py-0.5 text-left"
    >
      <span className="min-w-0">
        <span className="block text-xs text-foreground">{label}</span>
        {hint && <span className="block text-[11px] text-muted-foreground">{hint}</span>}
      </span>
      <span
        className={cn(
          "relative inline-flex h-[18px] w-[30px] shrink-0 rounded-full transition-colors",
          checked ? "bg-cobalt" : "bg-border",
        )}
      >
        <span
          className={cn(
            "absolute top-[2px] size-[14px] rounded-full bg-white shadow-sm transition-transform",
            checked ? "translate-x-[14px]" : "translate-x-[2px]",
          )}
        />
      </span>
    </button>
  )
}

/* ─────────────────────────── Text field ─────────────────────────── */

export function Field({
  label,
  children,
  className,
}: {
  label: string
  children: ReactNode
  className?: string
}) {
  return (
    <label className={cn("block space-y-1.5", className)}>
      <span className="block text-xs text-muted-foreground">{label}</span>
      {children}
    </label>
  )
}

export const inputClass =
  "h-8 w-full rounded-lg border border-border bg-input px-2.5 text-xs text-foreground outline-none transition-colors placeholder:text-muted-foreground/70 focus:border-foreground/40 aria-invalid:border-destructive"

/* ────────────────────────────── Dice ────────────────────────────── */

const PIPS: Record<number, [number, number][]> = {
  1: [[50, 50]],
  2: [[28, 28], [72, 72]],
  3: [[26, 26], [50, 50], [74, 74]],
  4: [[28, 28], [72, 28], [28, 72], [72, 72]],
  5: [[26, 26], [74, 26], [50, 50], [26, 74], [74, 74]],
  6: [[28, 24], [72, 24], [28, 50], [72, 50], [28, 76], [72, 76]],
}

/** Cube rotation (x°, y°) that brings each face to the front. */
const FACE_TURN: Record<number, [number, number]> = {
  1: [0, 0],
  6: [0, 180],
  2: [0, -90],
  5: [0, 90],
  3: [-90, 0],
  4: [90, 0],
}

/** Where each face sits on the cube and how lit it is (light from top-left). */
const FACES: { n: number; t: string; shade: number }[] = [
  { n: 1, t: "rotateY(0deg)", shade: 0 },
  { n: 6, t: "rotateY(180deg)", shade: 0.1 },
  { n: 2, t: "rotateY(90deg)", shade: 0.28 },
  { n: 5, t: "rotateY(-90deg)", shade: 0.12 },
  { n: 3, t: "rotateX(90deg)", shade: -0.12 },
  { n: 4, t: "rotateX(-90deg)", shade: 0.35 },
]

/**
 * A real CSS 3D die, resting at a three-quarter angle so three faces show.
 * Pass a growing `spin` to make it tumble onto `face`.
 */
export function Dice({ size, face, spin = 0, className }: { size: number; face: number; spin?: number; className?: string }) {
  const [fx, fy] = FACE_TURN[face]
  const half = size / 2
  // Extra full turns per roll so it visibly tumbles; alternate direction for variety.
  const turnsX = spin * 360
  const turnsY = spin * 360 * (spin % 2 ? -1 : 1)
  return (
    <span
      aria-hidden="true"
      className={cn("inline-block shrink-0", className)}
      style={{ width: size, height: size, perspective: size * 5 }}
    >
      <span
        className="dice-cube relative block size-full"
        style={{
          transformStyle: "preserve-3d",
          transform: `rotateX(-24deg) rotateY(-34deg) rotateX(${fx + turnsX}deg) rotateY(${fy + turnsY}deg)`,
        }}
      >
        {FACES.map(({ n, t, shade }) => (
          <span
            key={n}
            className="absolute inset-0 rounded-[22%]"
            style={{
              transform: `${t} translateZ(${half}px)`,
              backfaceVisibility: "hidden",
              background: `linear-gradient(145deg, color-mix(in oklab, var(--cobalt) ${100 - Math.abs(shade) * 100}%, ${shade < 0 ? "white" : "black"}), color-mix(in oklab, var(--cobalt) ${84 - Math.max(shade, 0) * 100}%, black))`,
              boxShadow: `inset 0 0 0 ${Math.max(1, size / 24)}px rgb(255 255 255 / 0.18)`,
            }}
          >
            <svg viewBox="0 0 100 100" className="size-full">
              {PIPS[n].map(([x, y], i) => (
                <circle key={i} cx={x} cy={y} r="9" fill="white" />
              ))}
            </svg>
          </span>
        ))}
      </span>
    </span>
  )
}

/** A die that tumbles onto a new face each time it's pressed. */
export function DiceButton({
  onRoll,
  disabled,
  label = "Roll again",
  busy,
}: {
  onRoll: () => void
  disabled?: boolean
  label?: string
  busy?: boolean
}) {
  const [face, setFace] = useState(5)
  const [spin, setSpin] = useState(0)
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => {
        setFace((f) => {
          let next = f
          while (next === f) next = 1 + Math.floor(Math.random() * 6)
          return next
        })
        setSpin((s) => s + 1)
        onRoll()
      }}
      title={label}
      aria-label={label}
      className="group inline-flex h-8 items-center gap-2 rounded-lg bg-foreground pr-3 pl-2 text-xs font-medium text-background transition-opacity hover:opacity-90 disabled:opacity-40"
    >
      <Dice size={17} face={face} spin={spin} className={cn("transition-transform group-hover:-rotate-6", busy && "opacity-80")} />
      {label}
    </button>
  )
}
