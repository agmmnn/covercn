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

const splitList = (raw: string | null): string[] =>
  (raw ?? "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);

/**
 * Parses `?exclude=a.png,scene/b.webp,*.svg` and `?exclude_ext=svg,gif` into one lowercase
 * lookup set. Extensions are stored as `*.ext`.
 */
export function parseExcludeSet(params: URLSearchParams): Set<string> {
  const set = new Set(splitList(params.get("exclude")));
  for (const ext of splitList(params.get("exclude_ext") ?? params.get("exclude-ext"))) {
    set.add(`*.${ext.replace(/^\*?\./, "")}`);
  }
  return set;
}

function extensionOf(name: string): string {
  const dot = name.lastIndexOf(".");
  return dot > name.lastIndexOf("/") ? name.slice(dot + 1) : "";
}

/**
 * Drops excluded images, matching the plain file name, `scene/file` or `*.ext`.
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
    const ext = extensionOf(plain);
    return !excluded.has(plain) && !excluded.has(prefix + plain) && !(ext && excluded.has(`*.${ext}`));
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
