import { isTruthyParam } from "./http";
import type { RepoImage } from "./types";

/** True when the request asks for an animated SVG (slideshow / parallax) instead of one image. */
export function isAnimatedMode(params: URLSearchParams): boolean {
  const mode = (params.get("mode") ?? "").toLowerCase();
  return (
    mode === "slideshow" ||
    mode === "parallax" ||
    mode === "svg" ||
    isTruthyParam(params.get("slideshow")) ||
    isTruthyParam(params.get("animated"))
  );
}

/** Parses `?exclude=a.png,scene/b.webp` into a lowercase lookup set. */
export function parseExcludeSet(params: URLSearchParams): Set<string> {
  return new Set(
    (params.get("exclude") ?? "")
      .split(",")
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean),
  );
}

/**
 * Drops excluded images, matching either the plain file name or `scene/file`.
 * If everything would be excluded, the original list is kept so a cover never goes blank.
 */
export function filterExcluded(
  list: RepoImage[],
  excluded: ReadonlySet<string>,
  sceneName?: string,
): RepoImage[] {
  if (excluded.size === 0) return list;
  const prefix = sceneName ? `${sceneName.toLowerCase()}/` : "";
  const filtered = list.filter((img) => {
    const plain = img.name.toLowerCase();
    return !excluded.has(plain) && !excluded.has(prefix + plain);
  });
  return filtered.length > 0 ? filtered : list;
}

/** Prefixes image names with their scene (`scene/file`) unless only one scene was requested. */
export function namespaceImages(
  scenes: readonly { name: string; images: readonly RepoImage[] }[],
  keepPlainNames: boolean,
): RepoImage[] {
  const out: RepoImage[] = [];
  for (const sc of scenes) {
    for (const img of sc.images) {
      out.push(keepPlainNames ? img : { ...img, name: `${sc.name}/${img.name}` });
    }
  }
  return out;
}
