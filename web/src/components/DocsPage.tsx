import { useState } from "react"
import { ArrowLeft, Check, Copy, FileText } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"

interface DocsPageProps {
  origin: string
  onNavigateStudio: () => void
}

const EFFECTS = [
  { name: "none", aliases: "cut, instant", desc: "Instant cut without transition (steps(1, end))." },
  { name: "fade", aliases: "default", desc: "Smooth crossfade between slides." },
  { name: "kenburns", aliases: "—", desc: "Subtle slow zoom paired with crossfade." },
  { name: "slide", aliases: "—", desc: "Horizontal slide from right to left." },
  { name: "slide-up", aliases: "—", desc: "Vertical slide moving upward." },
  { name: "slide-down", aliases: "—", desc: "Vertical slide moving downward." },
  { name: "wipe", aliases: "curtain", desc: "Left-to-right clip-path curtain reveal." },
  { name: "iris", aliases: "circle", desc: "Radial circular reveal from the center." },
  { name: "blur", aliases: "—", desc: "Lens blur dissolve transition." },
  { name: "zoom", aliases: "—", desc: "Punch zoom scale transition." },
  { name: "flip", aliases: "card", desc: "2D horizontal card flip (scaleX)." },
  { name: "stack", aliases: "deck", desc: "Card deck toss revealing the next image underneath." },
  { name: "filmstrip", aliases: "—", desc: "Continuous seamless horizontal gallery ribbon." },
  { name: "grid", aliases: "collage", desc: "2×2 collage where cells cycle with staggered phases." },
  { name: "compare", aliases: "before-after, split, diff", desc: "Animated Before/After wipe divider between 2 images (?before=&after=)." },
  { name: "marquee", aliases: "wall, tilted", desc: "Tilted dual-row counter-scrolling infinite screenshot wall." },
  { name: "bento", aliases: "—", desc: "Asymmetric 3-cell animated bento showcase using zero-duplication <use>." },
  { name: "parallax", aliases: "layers, depth, 2.5d", desc: "2.5D orbital camera parallax across stacked transparent layers." },
  { name: "parallax-dolly", aliases: "dolly", desc: "Cinematic dolly zoom where foreground surges toward the camera." },
  { name: "parallax-focus", aliases: "focus, rack-focus, dof", desc: "Parallax paired with alternating depth-of-field blur (rack focus)." },
  { name: "parallax-float", aliases: "float, zero-g", desc: "Organic independent coprime floating cycles per layer." },
  { name: "parallax-tilt", aliases: "tilt, sway, pendulum", desc: "Subtle depth-scaled 3D card sway rotation + horizontal drift." },
  { name: "parallax-reveal", aliases: "reveal, build", desc: "Staggered back-to-front layer entrance into gentle parallax." },
  { name: "parallax-scroll", aliases: "parallax-pan", desc: "Infinite horizontal side-scrolling multi-layer parallax." },
  { name: "parallax-vscroll", aliases: "vscroll, elevator", desc: "Infinite vertical multi-layer parallax." },
]

const SLIDESHOW_PARAMS = [
  { name: "mode", def: "single", desc: "Set to slideshow (or animated=1) for a self-contained animated SVG." },
  { name: "effect", def: "fade", desc: "Any of the 14 transitions listed above." },
  { name: "count", def: "4", desc: "Number of slides (1–8). Auto-capped under ~3.2 MB raw bytes for GitHub Camo." },
  { name: "duration", def: "3", desc: "Seconds per slide (1–15)." },
  { name: "w / h", def: "800 / 450", desc: "SVG viewport width (160–1920) and height (90–1080) in pixels." },
  { name: "fit", def: "cover", desc: "cover (crop to fill) or contain (fit inside viewport)." },
  { name: "radius", def: "12", desc: "Corner radius in pixels (0–64)." },
  { name: "bg", def: "0d1117", desc: "Hex background color without #." },
  { name: "bar", def: "0", desc: "Show bottom slide progress bar (1 or 0)." },
  { name: "dots", def: "1", desc: "Show slide indicator dots (1 or 0)." },
  { name: "caption", def: "0", desc: "Show subtle filename pill overlay (1 or 0)." },
  { name: "shuffle", def: "1 / 0", desc: "Shuffle selected images (1 for slideshow, 0 for parallax)." },
  { name: "intensity", def: "1", desc: "Parallax depth/speed multiplier (0.25–2.5)." },
  { name: "hud", def: "1", desc: "Float *hud*/*overlay* layers gently in parallax mode (1 or 0)." },
  { name: "scenes", def: "1", desc: "Cycle 2–4 scene subdirectories inside a single multi-scene parallax SVG." },
  { name: "scene", def: "random", desc: "Pin a specific scene subdirectory name (e.g. blender-space)." },
  { name: "transition", def: "fade", desc: "Scene-to-scene transition for multi-scene parallax: fade, wipe, iris, none." },
  { name: "exclude", def: "—", desc: "Comma-separated filenames to hide from output (e.g. 05-hud.webp)." },
  { name: "fx", def: "none", desc: "Universal FX overlay(s): rain, snow, fireflies, sheen, crt, grain, halftone, duotone, glitch." },
  { name: "frame", def: "none", desc: "Auto mockup frame chrome: window (macOS), film (35mm), blueprint." },
  { name: "before / after", def: "Before / After", desc: "Custom corner labels for effect=compare." },
]

const NEW_ENDPOINTS = [
  {
    name: "GET /generate",
    desc: "Zero-asset procedural SVG cover (patterns: topo, circuit, grid, bauhaus, waves, matrix, stars, mesh; themes: light, dark, mint, obsidian, paper, midnight, amber; animate=0 for static).",
  },
  {
    name: "GET /data/:owner/:repo",
    desc: "Live GitHub repo data art (style: skyline, strata, seed; live stars, forks, languages & 52-week commit ridge). Append /stats for JSON.",
  },
  {
    name: "GET /kinetic",
    desc: "Animated CLI terminal typing demo (style=terminal) or masked kinetic headline reveal (style=headline).",
  },
]

const SINGLE_PARAMS = [
  { name: "ref", def: "default", desc: "GitHub branch, tag, or commit SHA (alias: branch)." },
  { name: "redirect", def: "0", desc: "Return HTTP 302 redirect instead of streaming raw bytes." },
  { name: "index", def: "random", desc: "Deterministically pick image at index % total." },
  { name: "nocache", def: "0", desc: "Bypass cached directory/source listing (alias: refresh)." },
  { name: "/list", def: "—", desc: "Append /list to any source to return JSON URLs (?details=1 for metadata)." },
]

function CodeRow({ label, code }: { label: string; code: string }) {
  const [copied, setCopied] = useState(false)

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1400)
    } catch {
      // ignore
    }
  }

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-muted-foreground">{label}</span>
        <button
          type="button"
          onClick={copy}
          className="inline-flex items-center gap-1 text-xs text-muted-foreground transition-colors hover:text-foreground"
        >
          {copied ? <Check className="size-3 text-primary" /> : <Copy className="size-3" />}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <pre className="overflow-x-auto rounded-lg border bg-input px-3 py-2.5 font-mono text-xs text-foreground">
        <code>{code}</code>
      </pre>
    </div>
  )
}

export function DocsPage({ origin, onNavigateStudio }: DocsPageProps) {
  const base = origin.replace(/\/+$/, "")

  return (
    <article className="mx-auto w-full max-w-[860px] flex-1 px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onNavigateStudio}
          className="inline-flex items-center gap-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-3.5" />
          Back to Studio
        </button>

        <div className="flex items-center gap-2">
          <a
            href="/llms.txt"
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-7 items-center gap-1.5 rounded-lg border bg-card px-2.5 font-mono text-xs text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <FileText className="size-3.5" />
            /llms.txt
          </a>
          <a
            href="/docs.md"
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-7 items-center gap-1.5 rounded-lg border bg-card px-2.5 font-mono text-xs text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            /docs.md
          </a>
        </div>
      </div>

      <header className="mb-8 space-y-2">
        <h1 className="text-3xl font-semibold tracking-tight">Documentation</h1>
        <p className="text-sm text-muted-foreground">
          Generate procedural SVG headers, live GitHub repo data art, kinetic CLI covers, 2.5D layered parallax scenes, animated slideshows, and FX-enhanced image covers for GitHub READMEs.
          Machine-readable docs are available at{" "}
          <a href="/llms.txt" className="font-mono text-foreground underline underline-offset-4">
            /llms.txt
          </a>{" "}
          and{" "}
          <a href="/docs.md" className="font-mono text-foreground underline underline-offset-4">
            /docs.md
          </a>
          .
        </p>
      </header>

      <section className="mb-8 space-y-4">
        <h2 className="text-base font-semibold">Zero-Asset, Data-Art &amp; Kinetic Engines</h2>
        <div className="space-y-2.5">
          {NEW_ENDPOINTS.map((ep) => (
            <div key={ep.name} className="rounded-xl border bg-card p-3.5">
              <code className="font-mono text-xs font-semibold text-primary">{ep.name}</code>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{ep.desc}</p>
            </div>
          ))}
        </div>
        <div className="space-y-3">
          <CodeRow
            label="Procedural Cover (zero images, static or animated)"
            code={`![cover](${base}/generate?pattern=topo&theme=mint&title=covercn&badge=v2.0)`}
          />
          <CodeRow
            label="Live GitHub Commit Skyline"
            code={`![skyline](${base}/data/shadcn-ui/ui?style=skyline&theme=dark)`}
          />
          <CodeRow
            label="Animated CLI Terminal"
            code={`![cli](${base}/kinetic?style=terminal&cmd=bunx+covercn+init)`}
          />
        </div>
      </section>

      <Separator className="my-8" />

      <div className="space-y-8">
        {/* Image Sources */}
        <section className="space-y-4 rounded-xl border bg-card p-5">
          <div className="space-y-1">
            <h2 className="text-base font-semibold">Supported image sources</h2>
            <p className="text-xs text-muted-foreground">
              Every source works with single random mode, <code className="font-mono text-foreground">?mode=slideshow</code>, and <code className="font-mono text-foreground">/list</code>.
            </p>
          </div>

          <CodeRow
            label="1. GitHub Folder"
            code={`![random](${base}/agmmnn/random-repo-img/sample_imgs)`}
          />
          <CodeRow
            label="2. GitHub Manifest File (.txt, .json, .md, .list)"
            code={`![manifest](${base}/owner/repo/images.txt?mode=slideshow&effect=fade)`}
          />
          <CodeRow
            label="3. GitHub Gist (attached images or URL lists inside .txt/.json/.md)"
            code={`![gist](${base}/gist/:gistId?mode=slideshow&effect=kenburns)`}
          />
          <CodeRow
            label="4. GitHub Releases Assets (all recent, latest, or specific tag)"
            code={`![releases](${base}/releases/owner/repo/latest?mode=slideshow&effect=wipe)`}
          />
          <CodeRow
            label="5. Direct HTTPS URL List"
            code={`![urls](${base}/urls?url=https://example.com/1.jpg&url=https://example.com/2.jpg&mode=slideshow&effect=filmstrip)`}
          />
        </section>

        {/* Transitions */}
        <section className="space-y-3">
          <div className="space-y-1">
            <h2 className="text-base font-semibold">Slideshow &amp; parallax transitions (22 effects)</h2>
            <p className="text-xs text-muted-foreground">
              Pure CSS <code className="font-mono text-foreground">@keyframes</code> inside self-contained SVG — no JavaScript, no FFmpeg, fully compatible with GitHub Camo.
            </p>
          </div>

          <div className="overflow-hidden rounded-xl border bg-card">
            <div className="hidden grid-cols-[120px_110px_1fr] gap-3 border-b bg-muted/60 px-4 py-2 text-[11px] font-medium text-muted-foreground sm:grid">
              <span>Effect</span>
              <span>Aliases</span>
              <span>Description</span>
            </div>
            <div className="divide-y text-xs">
              {EFFECTS.map((e) => (
                <div
                  key={e.name}
                  className="flex flex-col gap-1 px-3.5 py-2.5 sm:grid sm:grid-cols-[120px_110px_1fr] sm:gap-3 sm:px-4"
                >
                  <div className="flex items-center justify-between gap-2 sm:contents">
                    <code className="font-mono font-medium text-primary">{e.name}</code>
                    <span className="font-mono text-[11px] text-muted-foreground">{e.aliases}</span>
                  </div>
                  <span className="text-muted-foreground">{e.desc}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Slideshow Parameters */}
        <section className="space-y-3">
          <h2 className="text-base font-semibold">Slideshow parameters</h2>
          <div className="overflow-hidden rounded-xl border bg-card">
            <div className="hidden grid-cols-[110px_84px_1fr] gap-3 border-b bg-muted/60 px-4 py-2 text-[11px] font-medium text-muted-foreground sm:grid">
              <span>Parameter</span>
              <span>Default</span>
              <span>Description</span>
            </div>
            <div className="divide-y text-xs">
              {SLIDESHOW_PARAMS.map((p) => (
                <div
                  key={p.name}
                  className="flex flex-col gap-1 px-3.5 py-2.5 sm:grid sm:grid-cols-[110px_84px_1fr] sm:gap-3 sm:px-4"
                >
                  <div className="flex items-center justify-between gap-2 sm:contents">
                    <code className="font-mono font-medium text-primary">{p.name}</code>
                    <span className="font-mono text-[11px] text-muted-foreground">{p.def}</span>
                  </div>
                  <span className="text-muted-foreground">{p.desc}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Single & General Parameters */}
        <section className="space-y-3">
          <h2 className="text-base font-semibold">Single image &amp; general parameters</h2>
          <div className="overflow-hidden rounded-xl border bg-card">
            <div className="hidden grid-cols-[110px_84px_1fr] gap-3 border-b bg-muted/60 px-4 py-2 text-[11px] font-medium text-muted-foreground sm:grid">
              <span>Parameter</span>
              <span>Default</span>
              <span>Description</span>
            </div>
            <div className="divide-y text-xs">
              {SINGLE_PARAMS.map((p) => (
                <div
                  key={p.name}
                  className="flex flex-col gap-1 px-3.5 py-2.5 sm:grid sm:grid-cols-[110px_84px_1fr] sm:gap-3 sm:px-4"
                >
                  <div className="flex items-center justify-between gap-2 sm:contents">
                    <code className="font-mono font-medium text-primary">{p.name}</code>
                    <span className="font-mono text-[11px] text-muted-foreground">{p.def}</span>
                  </div>
                  <span className="text-muted-foreground">{p.desc}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Architecture & Caching */}
        <section className="space-y-3 rounded-xl border bg-card p-5 text-xs text-muted-foreground">
          <h2 className="text-base font-semibold text-foreground">Caching, security &amp; limits</h2>
          <Separator />
          <ul className="list-disc space-y-2 pl-4 leading-relaxed">
            <li>
              <strong className="text-foreground">Global KV + Edge caching:</strong> GitHub source listings are cached for 10 minutes across isolate memory and Cloudflare KV (<code className="font-mono text-foreground">X-Cache</code> &amp; <code className="font-mono text-foreground">X-Source</code> headers).
            </li>
            <li>
              <strong className="text-foreground">SSRF protection:</strong> Manifest and direct URL sources strictly require public <code className="font-mono text-foreground">https://</code> URLs, block private/loopback/metadata IPs, and verify upstream image content types.
            </li>
            <li>
              <strong className="text-foreground">GitHub Camo budget:</strong> Slideshow payloads automatically stay under ~3.2 MB raw bytes (~4.3 MB Base64). <code className="font-mono text-foreground">filmstrip</code> and <code className="font-mono text-foreground">grid</code> reuse embedded frames via SVG <code className="font-mono text-foreground">&lt;use&gt;</code> with zero Base64 duplication.
            </li>
          </ul>
          <div className="pt-2">
            <Button variant="outline" size="sm" onClick={onNavigateStudio} className="rounded-lg">
              Open interactive Studio
            </Button>
          </div>
        </section>
      </div>
    </article>
  )
}
