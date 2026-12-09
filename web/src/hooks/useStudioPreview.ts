import { useEffect, useRef, useState } from "react"
import type { BuiltOutput, SourceAsset } from "@/lib/studio-state"

export interface PreviewTelemetry {
  blobUrl: string | null
  byteSize: number
  contentType: string
  cacheStatus: string
  sourceType: string
  latencyMs: number
  includedNames: string[]
  activeScenes: string[]
  availableScenes: string[]
  loading: boolean
  error: string | null
}

export interface SourcePoolState {
  assets: SourceAsset[]
  availableScenes: string[]
  loading: boolean
  error: string | null
}

const poolCache = new Map<string, { assets: SourceAsset[]; availableScenes: string[] }>()

export function useStudioPreview(built: BuiltOutput | null, rollSeed: number): {
  preview: PreviewTelemetry
  pool: SourcePoolState
} {
  const [pool, setPool] = useState<SourcePoolState>({
    assets: [],
    availableScenes: [],
    loading: false,
    error: null,
  })

  const [preview, setPreview] = useState<PreviewTelemetry>({
    blobUrl: null,
    byteSize: 0,
    contentType: "",
    cacheStatus: "",
    sourceType: "",
    latencyMs: 0,
    includedNames: [],
    activeScenes: [],
    availableScenes: [],
    loading: false,
    error: null,
  })

  const activeBlobRef = useRef<string | null>(null)

  // 1) Fetch source asset pool (/list?details=1) with lightweight client cache
  const detailsUrl = built?.detailsListUrl ?? ""
  useEffect(() => {
    if (!detailsUrl) {
      setPool({ assets: [], availableScenes: [], loading: false, error: null })
      return
    }

    const cached = poolCache.get(detailsUrl)
    if (cached) {
      setPool({
        assets: cached.assets,
        availableScenes: cached.availableScenes,
        loading: false,
        error: null,
      })
      return
    }

    const controller = new AbortController()
    setPool((prev) => ({ ...prev, loading: true, error: null }))

    const timer = window.setTimeout(async () => {
      try {
        const res = await fetch(detailsUrl, { signal: controller.signal })
        if (!res.ok) {
          let msg = `Source returned HTTP ${res.status}`
          try {
            const j = (await res.json()) as { error?: string }
            if (j.error) msg = j.error
          } catch {
            // ignore
          }
          setPool({ assets: [], availableScenes: [], loading: false, error: msg })
          return
        }
        const availHeader = res.headers.get("x-available-scenes") ?? ""
        const availableScenes = availHeader
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean)
        const items = (await res.json()) as SourceAsset[]
        if (Array.isArray(items)) {
          poolCache.set(detailsUrl, { assets: items, availableScenes })
          setPool({ assets: items, availableScenes, loading: false, error: null })
        }
      } catch (err) {
        if ((err as Error).name === "AbortError") return
        setPool({ assets: [], availableScenes: [], loading: false, error: "Could not load folder images" })
      }
    }, 180)

    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [detailsUrl])

  // 2) Fetch live preview image as Blob (debounced) to read exact size + Worker headers
  const imageUrl = built?.imageUrl ?? ""
  useEffect(() => {
    if (!imageUrl) {
      setPreview((prev) => ({ ...prev, loading: false, error: null }))
      return
    }

    const controller = new AbortController()
    setPreview((prev) => ({ ...prev, loading: true, error: null }))

    const timer = window.setTimeout(async () => {
      const fetchUrl = new URL(imageUrl)
      fetchUrl.searchParams.set("_t", String(rollSeed))
      const t0 = performance.now()

      try {
        const res = await fetch(fetchUrl.toString(), {
          signal: controller.signal,
          cache: "no-store",
        })
        const latencyMs = Math.round(performance.now() - t0)

        if (!res.ok) {
          let msg = `Preview failed (HTTP ${res.status})`
          try {
            const j = (await res.json()) as { error?: string }
            if (j.error) msg = j.error
          } catch {
            // ignore
          }
          setPreview((prev) => ({
            ...prev,
            loading: false,
            error: msg,
            latencyMs,
          }))
          return
        }

        const contentType = res.headers.get("content-type")?.split(";")[0].trim() ?? ""
        const cacheStatus = res.headers.get("x-cache") ?? ""
        const sourceType = res.headers.get("x-source") ?? ""
        const slideshowHeader = res.headers.get("x-slideshow-images")
        const singleHeader = res.headers.get("x-random-image")
        const sceneHeader = res.headers.get("x-parallax-scene") ?? ""
        const availScenesHeader = res.headers.get("x-available-scenes") ?? ""

        const activeScenes = sceneHeader
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean)
        const availableScenes = availScenesHeader
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean)

        const includedNames = slideshowHeader
          ? slideshowHeader
              .split(",")
              .map((s) => s.trim())
              .filter(Boolean)
          : singleHeader
            ? [singleHeader.trim()]
            : []

        const blob = await res.blob()
        const nextUrl = URL.createObjectURL(blob)

        if (activeBlobRef.current) {
          URL.revokeObjectURL(activeBlobRef.current)
        }
        activeBlobRef.current = nextUrl

        setPreview({
          blobUrl: nextUrl,
          byteSize: blob.size,
          contentType,
          cacheStatus,
          sourceType,
          latencyMs,
          includedNames,
          activeScenes,
          availableScenes,
          loading: false,
          error: null,
        })
      } catch (err) {
        if ((err as Error).name === "AbortError") return
        setPreview((prev) => ({
          ...prev,
          loading: false,
          error: "Could not load live preview",
        }))
      }
    }, 200)

    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [imageUrl, rollSeed])

  useEffect(() => {
    return () => {
      if (activeBlobRef.current) {
        URL.revokeObjectURL(activeBlobRef.current)
      }
    }
  }, [])

  return { preview, pool }
}
