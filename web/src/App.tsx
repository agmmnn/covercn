import { useCallback, useEffect, useMemo, useState } from "react"
import {
  Activity,
  Image as ImageIcon,
  Layers,
  Moon,
  Play,
  Sparkles,
  Sun,
  Terminal,
} from "lucide-react"

import { DocsPage } from "@/components/DocsPage"
import { ShowcasePage } from "@/components/ShowcasePage"
import { IncludedAssetsTray } from "@/components/studio/IncludedAssetsTray"
import {
  DataArtInspector,
  GenerateInspector,
  KineticInspector,
  ParallaxInspector,
  SingleInspector,
  SlideshowInspector,
} from "@/components/studio/InspectorPanels"
import { OutputDock } from "@/components/studio/OutputDock"
import { PreviewStage } from "@/components/studio/PreviewStage"
import { SourcePanel } from "@/components/studio/SourcePanel"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { useStudioPreview } from "@/hooks/useStudioPreview"
import {
  buildStudioOutput,
  INITIAL_STUDIO_STATE,
  isImageStudioMode,
  SAMPLE_DIRECT_URLS,
  SAMPLE_LAYER_DIRECT_URLS,
  type CanvasBackdrop,
  type DataArtConfig,
  type GenerateConfig,
  type KineticConfig,
  type ParallaxConfig,
  type SingleConfig,
  type SlideshowConfig,
  type SourceConfig,
  type StudioMode,
  type StudioState,
} from "@/lib/studio-state"
import { cn } from "@/lib/utils"

type PageRoute = "studio" | "showcase" | "docs"

function readRouteFromLocation(): PageRoute {
  if (typeof window === "undefined") return "studio"
  const p = window.location.pathname.replace(/\/+$/, "")
  if (p === "/docs") return "docs"
  if (p === "/showcase") return "showcase"
  return "studio"
}

function GithubIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
    </svg>
  )
}

const MODE_META: {
  id: StudioMode
  label: string
  tagline: string
  icon: typeof Layers
}[] = [
  {
    id: "parallax",
    label: "Parallax",
    tagline: "2.5D layered SVG scenes",
    icon: Layers,
  },
  {
    id: "slideshow",
    label: "Slideshow",
    tagline: "17 transitions, Compare & Marquee",
    icon: Play,
  },
  {
    id: "generate",
    label: "Generate",
    tagline: "Zero-asset procedural SVG covers",
    icon: Sparkles,
  },
  {
    id: "data",
    label: "Data Art",
    tagline: "Live GitHub repo DNA & skyline",
    icon: Activity,
  },
  {
    id: "kinetic",
    label: "Kinetic",
    tagline: "Animated CLI terminal & headlines",
    icon: Terminal,
  },
  {
    id: "single",
    label: "Single",
    tagline: "Random or pinned stream proxy",
    icon: ImageIcon,
  },
]

export function App() {
  const [route, setRoute] = useState<PageRoute>(readRouteFromLocation)
  const [state, setState] = useState<StudioState>(INITIAL_STUDIO_STATE)
  const [backdrop, setBackdrop] = useState<CanvasBackdrop>("dots")
  const [rollSeed, setRollSeed] = useState<number>(() => Date.now())

  const [dark, setDark] = useState<boolean>(() => {
    if (typeof document === "undefined") return false
    return document.documentElement.classList.contains("dark")
  })

  useEffect(() => {
    const onPopState = () => setRoute(readRouteFromLocation())
    window.addEventListener("popstate", onPopState)
    return () => window.removeEventListener("popstate", onPopState)
  }, [])

  const navigate = useCallback((next: PageRoute) => {
    const targetPath = next === "docs" ? "/docs" : next === "showcase" ? "/showcase" : "/"
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, "", targetPath)
    }
    setRoute(next)
    window.scrollTo({ top: 0 })
  }, [])

  const handleOpenInStudio = useCallback(
    (nextState: StudioState) => {
      setState(nextState)
      setRollSeed(Date.now())
      navigate("studio")
    },
    [navigate],
  )

  const toggleTheme = useCallback(() => {
    setDark((prev) => {
      const next = !prev
      document.documentElement.classList.toggle("dark", next)
      try {
        localStorage.setItem("covercn-theme", next ? "dark" : "light")
      } catch {
        // ignore
      }
      return next
    })
  }, [])

  const origin =
    typeof window !== "undefined" ? window.location.origin : "https://covercn.agmmnn.workers.dev"

  const built = useMemo(() => buildStudioOutput(state, origin), [state, origin])
  const { preview, pool } = useStudioPreview(route === "studio" ? built : null, rollSeed)

  const activeMode = state.mode
  const isImageMode = isImageStudioMode(activeMode)
  const activeSource: SourceConfig | null = isImageMode
    ? activeMode === "parallax"
      ? state.parallax.source
      : activeMode === "slideshow"
        ? state.slideshow.source
        : state.single.source
    : null

  const activeExcluded: string[] = isImageMode
    ? activeMode === "parallax"
      ? state.parallax.excluded
      : activeMode === "slideshow"
        ? state.slideshow.excluded
        : state.single.excluded
    : []

  const updateSource = useCallback((patch: Partial<SourceConfig>) => {
    setState((prev) => {
      const m = prev.mode
      if (!isImageStudioMode(m)) return prev
      const current = prev[m]
      const sourceChanged =
        patch.kind !== undefined ||
        patch.repoInput !== undefined ||
        patch.gistInput !== undefined ||
        patch.releasesInput !== undefined
      return {
        ...prev,
        [m]: {
          ...current,
          source: { ...current.source, ...patch },
          ...(sourceChanged ? { excluded: [] } : {}),
          ...(m === "single" && sourceChanged ? { pinnedIndex: null } : {}),
        },
      }
    })
  }, [])

  const handleResetSample = useCallback(() => {
    setState((prev) => {
      if (prev.mode === "parallax") {
        return {
          ...prev,
          parallax: {
            ...prev.parallax,
            source: {
              ...prev.parallax.source,
              repoInput: "demo/scenes",
              ref: "",
              directUrlsInput: SAMPLE_LAYER_DIRECT_URLS,
            },
            scenes: 4,
            selectedScene: "",
            excluded: [],
          },
        }
      }
      if (prev.mode === "slideshow") {
        return {
          ...prev,
          slideshow: {
            ...prev.slideshow,
            source: {
              ...prev.slideshow.source,
              repoInput: "https://github.com/agmmnn/random-repo-img/tree/master/sample_imgs",
              ref: "",
              directUrlsInput: SAMPLE_DIRECT_URLS,
            },
            excluded: [],
          },
        }
      }
      if (prev.mode === "single") {
        return {
          ...prev,
          single: {
            ...prev.single,
            source: {
              ...prev.single.source,
              repoInput: "https://github.com/agmmnn/random-repo-img/tree/master/sample_imgs",
              ref: "",
              directUrlsInput: SAMPLE_DIRECT_URLS,
            },
            pinnedIndex: null,
            excluded: [],
          },
        }
      }
      return prev
    })
    setRollSeed(Date.now())
  }, [])

  const updateParallax = useCallback((patch: Partial<ParallaxConfig>) => {
    setState((prev) => ({ ...prev, parallax: { ...prev.parallax, ...patch } }))
  }, [])

  const updateSlideshow = useCallback((patch: Partial<SlideshowConfig>) => {
    setState((prev) => ({ ...prev, slideshow: { ...prev.slideshow, ...patch } }))
  }, [])

  const updateSingle = useCallback((patch: Partial<SingleConfig>) => {
    setState((prev) => ({ ...prev, single: { ...prev.single, ...patch } }))
  }, [])

  const updateGenerate = useCallback((patch: Partial<GenerateConfig>) => {
    setState((prev) => ({ ...prev, generate: { ...prev.generate, ...patch } }))
  }, [])

  const updateData = useCallback((patch: Partial<DataArtConfig>) => {
    setState((prev) => ({ ...prev, data: { ...prev.data, ...patch } }))
  }, [])

  const updateKinetic = useCallback((patch: Partial<KineticConfig>) => {
    setState((prev) => ({ ...prev, kinetic: { ...prev.kinetic, ...patch } }))
  }, [])

  const handleToggleExclude = useCallback((name: string) => {
    setState((prev) => {
      const m = prev.mode
      if (!isImageStudioMode(m)) return prev
      const list = prev[m].excluded
      const exists = list.some((n) => n.toLowerCase() === name.toLowerCase())
      const next = exists
        ? list.filter((n) => n.toLowerCase() !== name.toLowerCase())
        : [...list, name]
      return {
        ...prev,
        [m]: {
          ...prev[m],
          excluded: next,
        },
      }
    })
  }, [])

  const handleClearExclusions = useCallback(() => {
    setState((prev) => {
      if (!isImageStudioMode(prev.mode)) return prev
      return {
        ...prev,
        [prev.mode]: { ...prev[prev.mode], excluded: [] },
      }
    })
  }, [])

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b bg-background/95 backdrop-blur-xs">
        <div className="mx-auto flex h-13 max-w-[1260px] items-center justify-between gap-2 px-3 sm:h-14 sm:px-6">
          <div className="flex min-w-0 items-center gap-3 sm:gap-6">
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault()
                navigate("studio")
              }}
              className="flex shrink-0 items-center gap-2 font-semibold tracking-tight"
            >
              <span className="flex size-7 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                <Layers className="size-4" />
              </span>
              <span className="text-sm font-semibold">covercn</span>
            </a>

            <nav className="flex items-center gap-3 text-xs text-muted-foreground sm:gap-5 sm:text-sm">
              <a
                href="/"
                onClick={(e) => {
                  e.preventDefault()
                  navigate("studio")
                }}
                className={cn(
                  "transition-colors hover:text-foreground",
                  route === "studio" && "font-medium text-foreground",
                )}
              >
                Studio
              </a>
              <a
                href="/showcase"
                onClick={(e) => {
                  e.preventDefault()
                  navigate("showcase")
                }}
                className={cn(
                  "transition-colors hover:text-foreground",
                  route === "showcase" && "font-medium text-foreground",
                )}
              >
                Showcase
              </a>
              <a
                href="/docs"
                onClick={(e) => {
                  e.preventDefault()
                  navigate("docs")
                }}
                className={cn(
                  "transition-colors hover:text-foreground",
                  route === "docs" && "font-medium text-foreground",
                )}
              >
                Docs
              </a>
            </nav>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <a
              href="https://github.com/agmmnn/covercn"
              target="_blank"
              rel="noreferrer"
              aria-label="GitHub repository"
              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-foreground px-2.5 text-xs font-medium text-background transition-opacity hover:opacity-90 sm:px-3"
            >
              <GithubIcon className="size-3.5" />
              <span className="hidden sm:inline">agmmnn/covercn</span>
            </a>

            <Button
              variant="ghost"
              size="icon"
              onClick={toggleTheme}
              aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
              title={dark ? "Switch to light mode" : "Switch to dark mode"}
              className="rounded-lg"
            >
              {dark ? <Sun className="size-4" /> : <Moon className="size-4" />}
            </Button>
          </div>
        </div>
      </header>

      {route === "docs" ? (
        <DocsPage origin={origin} onNavigateStudio={() => navigate("studio")} />
      ) : route === "showcase" ? (
        <ShowcasePage origin={origin} onOpenInStudio={handleOpenInStudio} />
      ) : (
        <main id="studio" className="mx-auto w-full max-w-[1260px] flex-1 px-3 py-4 sm:px-6 sm:py-6">
          {/* Top Mode Bar + Docs link */}
          <div className="mb-4 flex flex-col justify-between gap-2.5 sm:mb-5 xl:flex-row xl:items-center">
            <div className="grid w-full grid-cols-3 gap-1 rounded-xl border bg-card p-1 sm:inline-flex sm:w-fit sm:flex-wrap sm:items-center">
              {MODE_META.map((m) => {
                const Icon = m.icon
                const active = activeMode === m.id
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setState((prev) => ({ ...prev, mode: m.id }))}
                    className={cn(
                      "inline-flex items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-xs font-medium transition-colors sm:px-3 sm:gap-1.5",
                      active
                        ? "bg-primary text-primary-foreground"
                        : "text-muted-foreground hover:bg-muted hover:text-foreground",
                    )}
                  >
                    <Icon className="size-3.5 shrink-0" />
                    <span>{m.label}</span>
                  </button>
                )
              })}
            </div>

            <div className="flex items-center justify-between gap-3 text-xs text-muted-foreground xl:justify-end">
              <span>{MODE_META.find((m) => m.id === activeMode)?.tagline}</span>
              <a
                href="/docs"
                onClick={(e) => {
                  e.preventDefault()
                  navigate("docs")
                }}
                className="shrink-0 underline underline-offset-4 transition-colors hover:text-foreground"
              >
                Docs &amp; parameters
              </a>
            </div>
          </div>

          {/* 2-Column Studio Workspace */}
          <div className="grid grid-cols-1 items-start gap-4 sm:gap-5 lg:grid-cols-[324px_1fr]">
            {/* Left Mode-Specific Inspector */}
            <aside className="order-2 rounded-xl border bg-card p-3.5 sm:p-4 lg:order-1">
              <div className="space-y-4">
                {activeSource && (
                  <>
                    <SourcePanel
                      mode={activeMode}
                      source={activeSource}
                      valid={Boolean(built)}
                      assets={pool.assets}
                      poolLoading={pool.loading}
                      poolError={pool.error}
                      onChange={updateSource}
                      onResetSample={handleResetSample}
                    />
                    <Separator />
                  </>
                )}

                {activeMode === "parallax" && (
                  <ParallaxInspector
                    config={state.parallax}
                    availableScenes={
                      pool.availableScenes.length > 0
                        ? pool.availableScenes
                        : preview.availableScenes
                    }
                    onChange={updateParallax}
                  />
                )}

                {activeMode === "slideshow" && (
                  <SlideshowInspector config={state.slideshow} onChange={updateSlideshow} />
                )}

                {activeMode === "generate" && (
                  <GenerateInspector config={state.generate} onChange={updateGenerate} />
                )}

                {activeMode === "data" && (
                  <DataArtInspector config={state.data} onChange={updateData} />
                )}

                {activeMode === "kinetic" && (
                  <KineticInspector config={state.kinetic} onChange={updateKinetic} />
                )}

                {activeMode === "single" && (
                  <SingleInspector
                    config={state.single}
                    assets={pool.assets}
                    onChange={updateSingle}
                  />
                )}
              </div>
            </aside>

            {/* Right Main Column: Preview Stage + Included Assets Tray + Output Dock */}
            <section className="order-1 flex min-w-0 flex-col gap-3 sm:gap-3.5 lg:order-2">
              <PreviewStage
                mode={activeMode}
                built={built}
                preview={preview}
                backdrop={backdrop}
                onBackdropChange={setBackdrop}
                onRoll={() => setRollSeed(Date.now())}
              />

              {isImageMode && (
                <IncludedAssetsTray
                  mode={activeMode}
                  assets={pool.assets}
                  includedNames={preview.includedNames}
                  excludedNames={activeExcluded}
                  pinnedIndex={state.single.pinnedIndex}
                  parallaxIntensity={state.parallax.intensity}
                  parallaxWidth={state.parallax.width}
                  onToggleExclude={handleToggleExclude}
                  onClearExclusions={handleClearExclusions}
                  onPinSingleIndex={(idx) => updateSingle({ pinnedIndex: idx })}
                />
              )}

              <OutputDock built={built} />
            </section>
          </div>
        </main>
      )}

      {/* Minimal Footer */}
      <footer className="mt-10 border-t">
        <div className="mx-auto flex max-w-[1260px] flex-col justify-between gap-6 px-4 py-8 text-xs text-muted-foreground sm:flex-row sm:px-6">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 font-semibold text-foreground">
              <span className="flex size-5 items-center justify-center rounded bg-primary text-primary-foreground">
                <Layers className="size-3" />
              </span>
              <span>covercn</span>
            </div>
            <p>Dynamic 2.5D parallax, procedural headers, live repo data art, kinetic CLI &amp; animated SVG covers for GitHub READMEs.</p>
            <p>Inspired by shadcn · Powered by Cloudflare Workers</p>
          </div>

          <div className="flex gap-12">
            <div className="space-y-2">
              <p className="font-medium text-foreground">Docs</p>
              <ul className="space-y-1.5">
                <li>
                  <a
                    href="/showcase"
                    onClick={(e) => {
                      e.preventDefault()
                      navigate("showcase")
                    }}
                    className="hover:text-foreground"
                  >
                    Showcase
                  </a>
                </li>
                <li>
                  <a
                    href="/docs"
                    onClick={(e) => {
                      e.preventDefault()
                      navigate("docs")
                    }}
                    className="hover:text-foreground"
                  >
                    Parameters
                  </a>
                </li>
                <li>
                  <a href="/llms.txt" className="font-mono hover:text-foreground">
                    llms.txt
                  </a>
                </li>
                <li>
                  <a href="/docs.md" className="font-mono hover:text-foreground">
                    docs.md
                  </a>
                </li>
              </ul>
            </div>

            <div className="space-y-2">
              <p className="font-medium text-foreground">Project</p>
              <ul className="space-y-1.5">
                <li>
                  <a
                    href="https://github.com/agmmnn/covercn"
                    target="_blank"
                    rel="noreferrer"
                    className="hover:text-foreground"
                  >
                    GitHub
                  </a>
                </li>
                <li>
                  <a
                    href="/generate?pattern=topo&theme=mint&title=covercn"
                    target="_blank"
                    rel="noreferrer"
                    className="hover:text-foreground"
                  >
                    Procedural Demo
                  </a>
                </li>
                <li>
                  <a
                    href="/demo/scenes?mode=parallax&scenes=4&w=900&h=360"
                    target="_blank"
                    rel="noreferrer"
                    className="hover:text-foreground"
                  >
                    4-Scene Parallax
                  </a>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}

export default App
