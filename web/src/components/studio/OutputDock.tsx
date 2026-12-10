import { useCallback, useMemo, useState } from "react"
import { Check, Copy } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import type { BuiltOutput } from "@/lib/studio-state"

type OutputTab = "markdown" | "picture" | "html" | "url" | "list"

interface OutputDockProps {
  built: BuiltOutput | null
}

export function OutputDock({ built }: OutputDockProps) {
  const [tab, setTab] = useState<OutputTab>("markdown")
  const [copied, setCopied] = useState(false)

  const effectiveTab: OutputTab = tab === "list" && !built?.listUrl ? "markdown" : tab

  const snippet = useMemo(() => {
    if (!built) return ""
    switch (effectiveTab) {
      case "markdown":
        return built.markdown
      case "picture":
        return built.pictureHtml
      case "html":
        return built.html
      case "url":
        return built.imageUrl
      case "list":
        return built.listUrl
    }
  }, [built, effectiveTab])

  const handleCopy = useCallback(async () => {
    if (!snippet) return
    try {
      await navigator.clipboard.writeText(snippet)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1500)
    } catch {
      // ignore
    }
  }, [snippet])

  return (
    <div className="space-y-2 rounded-xl border bg-card p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Tabs value={effectiveTab} onValueChange={(v) => setTab(v as OutputTab)}>
          <TabsList className="h-7 rounded-lg border bg-input p-0.5">
            <TabsTrigger value="markdown" className="rounded-md px-2 text-[11px] sm:px-2.5 sm:text-xs">
              Markdown
            </TabsTrigger>
            <TabsTrigger value="picture" className="rounded-md px-2 text-[11px] sm:px-2.5 sm:text-xs">
              Dark/Light
            </TabsTrigger>
            <TabsTrigger value="html" className="rounded-md px-2 text-[11px] sm:px-2.5 sm:text-xs">
              HTML
            </TabsTrigger>
            <TabsTrigger value="url" className="rounded-md px-2 text-[11px] sm:px-2.5 sm:text-xs">
              URL
            </TabsTrigger>
            {built?.listUrl && (
              <TabsTrigger value="list" className="rounded-md px-2 text-[11px] sm:px-2.5 sm:text-xs">
                JSON
              </TabsTrigger>
            )}
          </TabsList>
        </Tabs>

        <Button
          type="button"
          size="sm"
          disabled={!snippet}
          onClick={handleCopy}
          className="h-7 shrink-0 rounded-lg px-2.5 text-xs sm:px-3"
        >
          {copied ? (
            <>
              <Check className="size-3.5" />
              Copied
            </>
          ) : (
            <>
              <Copy className="size-3.5" />
              Copy
            </>
          )}
        </Button>
      </div>

      <div className="overflow-x-auto rounded-lg border bg-input px-3 py-2">
        <code
          className={
            effectiveTab === "picture"
              ? "block whitespace-pre font-mono text-[11px] leading-relaxed text-foreground"
              : "block whitespace-nowrap font-mono text-xs text-foreground"
          }
        >
          {snippet || "Configure a valid source on the left"}
        </code>
      </div>
    </div>
  )
}
