import type { RepoImage } from "./types";

const EXTENSION_MIME: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
  avif: "image/avif",
  svg: "image/svg+xml",
};

const MANIFEST_EXTENSIONS = new Set(["txt", "json", "md", "list"]);
const MAX_MANIFEST_URLS = 200;

export function getMimeTypeFromFilename(filename: string): string | null {
  const clean = filename.split("?")[0].split("#")[0];
  const dot = clean.lastIndexOf(".");
  if (dot === -1 || dot === clean.length - 1) return null;
  const ext = clean.slice(dot + 1).toLowerCase();
  return EXTENSION_MIME[ext] ?? null;
}

export function isManifestFilename(filename: string): boolean {
  const dot = filename.lastIndexOf(".");
  if (dot === -1 || dot === filename.length - 1) return false;
  return MANIFEST_EXTENSIONS.has(filename.slice(dot + 1).toLowerCase());
}

function isBlockedHostname(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (!host) return true;
  if (
    host === "localhost" ||
    host.endsWith(".localhost") ||
    host.endsWith(".local") ||
    host.endsWith(".internal") ||
    host.endsWith(".arpa")
  ) {
    return true;
  }

  // Block raw IPv6 addresses (loopback ::1, ULA fc00::/7, link-local fe80::/10, etc.)
  if (host.includes(":")) return true;

  // Block private / loopback / link-local / metadata IPv4 ranges
  const ipv4 = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4) {
    const [a, b] = [Number(ipv4[1]), Number(ipv4[2])];
    if (
      a === 0 ||
      a === 10 ||
      a === 127 ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 100 && b >= 64 && b <= 127)
    ) {
      return true;
    }
  }

  return false;
}

/**
 * Validates that a user-supplied image URL is a safe public HTTPS URL (prevents SSRF).
 */
export function validatePublicImageUrl(raw: string): URL | null {
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 2048) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:") return null;
    if (isBlockedHostname(parsed.hostname)) return null;
    if (parsed.username || parsed.password) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function urlToRepoImage(url: URL, explicitName?: string): RepoImage {
  const lastSeg = url.pathname.split("/").filter(Boolean).pop() ?? "image.jpg";
  let decodedName = lastSeg;
  try {
    decodedName = decodeURIComponent(lastSeg);
  } catch {
    // keep raw segment
  }
  const name = explicitName?.trim() || decodedName || "image.jpg";
  const mimeType = getMimeTypeFromFilename(name) ?? "image/jpeg";
  return {
    name,
    path: name,
    downloadUrl: url.toString(),
    size: 0,
    sha: "",
    mimeType,
  };
}

/**
 * Extracts validated HTTPS image URLs from a JSON, TXT, LIST, or Markdown manifest.
 */
export function extractImageUrlsFromManifest(content: string): RepoImage[] {
  const seen = new Set<string>();
  const images: RepoImage[] = [];

  const pushUrl = (raw: string, explicitName?: string) => {
    if (images.length >= MAX_MANIFEST_URLS) return;
    const valid = validatePublicImageUrl(raw);
    if (!valid) return;
    const href = valid.toString();
    if (seen.has(href)) return;
    seen.add(href);
    images.push(urlToRepoImage(valid, explicitName));
  };

  const trimmed = content.trim();
  if (!trimmed) return [];

  // 1) Try JSON format: ["https://..."] | { images/urls: [...] } | [{ url, name }]
  if (trimmed.startsWith("[") || trimmed.startsWith("{")) {
    try {
      const parsed = JSON.parse(trimmed) as unknown;
      const list = Array.isArray(parsed)
        ? parsed
        : parsed && typeof parsed === "object"
          ? ((parsed as Record<string, unknown>).images ??
            (parsed as Record<string, unknown>).urls ??
            [])
          : [];
      if (Array.isArray(list)) {
        for (const item of list) {
          if (typeof item === "string") {
            pushUrl(item);
          } else if (item && typeof item === "object") {
            const rec = item as Record<string, unknown>;
            const u = rec.url ?? rec.downloadUrl ?? rec.src ?? rec.href;
            const n = rec.name ?? rec.title;
            if (typeof u === "string") {
              pushUrl(u, typeof n === "string" ? n : undefined);
            }
          }
        }
        return images;
      }
    } catch {
      // Fall through to line/text extraction
    }
  }

  // 2) Text / Markdown line-by-line parsing
  const mdImageRe = /!\[([^\]]*)\]\((https:\/\/[^)\s]+)(?:\s+"[^"]*")?\)/g;
  for (const line of trimmed.split(/\r?\n/)) {
    const cleanLine = line.trim();
    if (!cleanLine || cleanLine.startsWith("#") || cleanLine.startsWith("//")) {
      continue;
    }

    let matchedMd = false;
    mdImageRe.lastIndex = 0;
    let m: RegExpExecArray | null;
    while ((m = mdImageRe.exec(cleanLine)) !== null) {
      matchedMd = true;
      pushUrl(m[2], m[1] || undefined);
    }
    if (matchedMd) continue;

    // Bare URL or bullet item (`- https://...`)
    const bareMatch = cleanLine.match(/(?:^[-*]\s+)?(https:\/\/\S+)/);
    if (bareMatch) {
      const cleanedUrl = bareMatch[1].replace(/[),.;]+$/, "");
      pushUrl(cleanedUrl);
    }
  }

  return images;
}

/**
 * Parses direct URLs from query parameters:
 * - ?url=https://a.jpg&url=https://b.jpg
 * - ?u=https://a.jpg,https://b.jpg
 * - ?urls=https://a.jpg,https://b.jpg
 */
export function parseDirectUrlsFromParams(params: URLSearchParams): RepoImage[] {
  const rawList: string[] = [];
  for (const val of params.getAll("url")) {
    rawList.push(val);
  }
  for (const key of ["u", "urls"]) {
    for (const val of params.getAll(key)) {
      for (const part of val.split(/[\n,]+/)) {
        if (part.trim()) rawList.push(part.trim());
      }
    }
  }

  const seen = new Set<string>();
  const images: RepoImage[] = [];
  for (const raw of rawList) {
    if (images.length >= MAX_MANIFEST_URLS) break;
    const valid = validatePublicImageUrl(raw);
    if (!valid) continue;
    const href = valid.toString();
    if (seen.has(href)) continue;
    seen.add(href);
    images.push(urlToRepoImage(valid));
  }
  return images;
}
