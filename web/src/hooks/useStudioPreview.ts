import { useEffect, useMemo, useRef, useState } from "react"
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

const EMPTY_POOL: SourcePoolState = { assets: [], availableScenes: [], loading: false, error: null }

const INITIAL_PREVIEW: PreviewTelemetry = {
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
}

const poolCache = new Map<string, { assets: SourceAsset[]; availableScenes: string[] }>()

function splitHeader(value: string | null): string[] {
  return (value ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
}

async function readErrorMessage(res: Response, fallback: string): Promise<string> {
  try {
    const j = (await res.json()) as { error?: string }
    if (j.error) return j.error
  } catch {
    // ignore
  }
  return fallback
}

/**
 * Results are stored together with the key (URL) they were fetched for; `loading` is derived
 * at render time by comparing that key with the current one. This keeps every setState call
 * inside async callbacks instead of synchronously in effect bodies.
 */
export function useStudioPreview(built: BuiltOutput | null, rollSeed: number): {
  preview: PreviewTelemetry
  pool: SourcePoolState
} {
  const [poolResult, setPoolResult] = useState<{ url: string; state: SourcePoolState } | null>(null)
  const [previewResult, setPreviewResult] = useState<{ key: string; data: PreviewTelemetry }>({
    key: "",
    data: INITIAL_PREVIEW,
  })

  const activeBlobRef = useRef<string | null>(null)

  // 1) Fetch source asset pool (/list?details=1) with lightweight client cache
  const detailsUrl = built?.detailsListUrl ?? ""
  useEffect(() => {
    if (!detailsUrl || poolCache.has(detailsUrl)) return

    const controller = new AbortController()
    const timer = window.setTimeout(async () => {
      try {
        const res = await fetch(detailsUrl, { signal: controller.signal })
        if (!res.ok) {
          const msg = await readErrorMessage(res, `Source returned HTTP ${res.status}`)
          setPoolResult({ url: detailsUrl, state: { ...EMPTY_POOL, error: msg } })
          return
        }
        const availableScenes = splitHeader(res.headers.get("x-available-scenes"))
        const items = (await res.json()) as SourceAsset[]
        if (Array.isArray(items)) {
          poolCache.set(detailsUrl, { assets: items, availableScenes })
          setPoolResult({
            url: detailsUrl,
            state: { assets: items, availableScenes, loading: false, error: null },
          })
        }
      } catch (err) {
        if ((err as Error).name === "AbortError") return
        setPoolResult({
          url: detailsUrl,
          state: { ...EMPTY_POOL, error: "Could not load folder images" },
        })
      }
    }, 180)

    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [detailsUrl])

  const pool = useMemo<SourcePoolState>(() => {
    if (!detailsUrl) return EMPTY_POOL
    const cached = poolCache.get(detailsUrl)
    if (cached) return { ...cached, loading: false, error: null }
    if (poolResult?.url === detailsUrl) return poolResult.state
    // Keep showing the previous pool while the new one loads
    return { ...(poolResult?.state ?? EMPTY_POOL), loading: true, error: null }
  }, [detailsUrl, poolResult])

  // 2) Fetch live preview image as Blob (debounced) to read exact size + Worker headers
  const imageUrl = built?.imageUrl ?? ""
  const previewKey = imageUrl ? `${imageUrl}#${rollSeed}` : ""
  useEffect(() => {
    if (!imageUrl) return

    const key = `${imageUrl}#${rollSeed}`
    const controller = new AbortController()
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
          const msg = await readErrorMessage(res, `Preview failed (HTTP ${res.status})`)
          setPreviewResult((prev) => ({
            key,
            data: { ...prev.data, loading: false, error: msg, latencyMs },
          }))
          return
        }

        const contentType = res.headers.get("content-type")?.split(";")[0].trim() ?? ""
        const slideshowHeader = res.headers.get("x-slideshow-images")
        const singleHeader = res.headers.get("x-random-image")
        const includedNames = slideshowHeader
          ? splitHeader(slideshowHeader)
          : singleHeader
            ? [singleHeader.trim()]
            : []

        const blob = await res.blob()
        const nextUrl = URL.createObjectURL(blob)

        if (activeBlobRef.current) {
          URL.revokeObjectURL(activeBlobRef.current)
        }
        activeBlobRef.current = nextUrl

        setPreviewResult({
          key,
          data: {
            blobUrl: nextUrl,
            byteSize: blob.size,
            contentType,
            cacheStatus: res.headers.get("x-cache") ?? "",
            sourceType: res.headers.get("x-source") ?? "",
            latencyMs,
            includedNames,
            activeScenes: splitHeader(res.headers.get("x-parallax-scene")),
            availableScenes: splitHeader(res.headers.get("x-available-scenes")),
            loading: false,
            error: null,
          },
        })
      } catch (err) {
        if ((err as Error).name === "AbortError") return
        setPreviewResult((prev) => ({
          key,
          data: { ...prev.data, loading: false, error: "Could not load live preview" },
        }))
      }
    }, 200)

    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [imageUrl, rollSeed])

  const preview = useMemo<PreviewTelemetry>(() => {
    const data = previewResult.data
    if (!previewKey) return { ...data, loading: false, error: null }
    if (previewResult.key === previewKey) return data
    // Keep the previous image visible while the new one loads
    return { ...data, loading: true, error: null }
  }, [previewKey, previewResult])

  useEffect(() => {
    return () => {
      if (activeBlobRef.current) {
        URL.revokeObjectURL(activeBlobRef.current)
      }
    }
  }, [])

  return { preview, pool }
}
