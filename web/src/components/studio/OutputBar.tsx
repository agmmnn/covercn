import { useCallback, useMemo, useState } from "react"
import { Check, Copy } from "lucide-react"

import { Segmented } from "@/components/studio/primitives"
import type { BuiltOutput } from "@/lib/studio-state"

type Format = "markdown" | "picture" | "html" | "url" | "list"

export function OutputBar({ built }: { built: BuiltOutput | null }) {
  const [format, setFormat] = useState<Format>("markdown")
  const [copied, setCopied] = useState(false)
  const active: Format = format === "list" && !built?.listUrl ? "markdown" : format

  const snippet = useMemo(() => {
    if (!built) return ""
    return {
      markdown: built.markdown,
      picture: built.pictureHtml,
      html: built.html,
      url: built.imageUrl,
      list: built.listUrl,
    }[active]
  }, [built, active])

  const copy = useCallback(async () => {
    if (!snippet) return
    try {
      await navigator.clipboard.writeText(snippet)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1400)
    } catch {
      // clipboard blocked; the snippet stays selectable
    }
  }, [snippet])

  const options: { value: Format; label: string; title: string }[] = [
    { value: "markdown", label: "Markdown", title: "Markdown image" },
    { value: "picture", label: "Light + dark", title: "<picture> with light and dark variants" },
    { value: "html", label: "HTML", title: "HTML <img>" },
    { value: "url", label: "URL", title: "Plain image URL" },
  ]
  if (built?.listUrl) options.push({ value: "list", label: "JSON", title: "Image list as JSON" })

  return (
    <div className="rounded-2xl border bg-card p-1.5">
      <div className="flex flex-wrap items-center justify-between gap-2 px-1 pb-1.5">
        <Segmented size="sm" value={active} onChange={setFormat} options={options} className="max-w-full overflow-x-auto no-scrollbar" />
        <button
          type="button"
          disabled={!snippet}
          onClick={copy}
          className="inline-flex h-7 items-center gap-1.5 rounded-lg bg-cobalt px-3 text-xs font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-40"
        >
          {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <pre className="no-scrollbar overflow-x-auto rounded-[10px] bg-muted px-3 py-2.5 font-mono text-[11.5px] leading-relaxed text-foreground">
        {snippet || "Add a source to get a snippet."}
      </pre>
    </div>
  )
}
