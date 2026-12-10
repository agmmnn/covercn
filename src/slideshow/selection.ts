import { type RepoImage } from "../types";
import { MAX_SINGLE_SLIDE_BYTES, MAX_SLIDESHOW_RAW_BYTES } from "./options";

export function sortLayersBackToFront(images: readonly RepoImage[]): RepoImage[] {
  const rank = (name: string): number => {
    const lower = name.toLowerCase();
    // Explicit numeric prefix (01-..., 02-...) should keep its exact numeric order
    if (/^\d+/.test(lower)) return 1;
    // Unnumbered background/bg files always go to the very back
    if (/(^|[_\-\s])(bg|background|sky)([_\-\s.]|$)/.test(lower)) return 0;
    // Unnumbered hud/ui/overlay files always go to the very front
    if (/(^|[_\-\s])(hud|ui|overlay|fg|foreground)([_\-\s.]|$)/.test(lower)) return 2;
    return 1;
  };
  return [...images].sort((a, b) => {
    const ra = rank(a.name);
    const rb = rank(b.name);
    if (ra !== rb) return ra - rb;
    return a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: "base" });
  });
}

export function shuffleArray<T>(items: readonly T[], rng: () => number = Math.random): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

/**
 * Picks up to `count` images while keeping combined raw byte size within `maxRawBytes`
 * so the resulting Base64 SVG stays well below GitHub Camo's ~5 MB cap.
 */
export function selectSlides(
  images: readonly RepoImage[],
  count: number,
  shuffle = true,
  maxRawBytes = MAX_SLIDESHOW_RAW_BYTES,
  rng: () => number = Math.random,
): RepoImage[] {
  if (images.length === 0) return [];
  const target = Math.max(1, Math.min(count, images.length));
  const ordered = shuffle ? shuffleArray(images, rng) : [...images];

  const picked: RepoImage[] = [];
  let totalBytes = 0;

  for (const img of ordered) {
    if (picked.length >= target) break;
    const size = img.size > 0 ? img.size : 150_000;
    if (size > MAX_SINGLE_SLIDE_BYTES) continue;
    if (picked.length > 0 && totalBytes + size > maxRawBytes) continue;
    picked.push(img);
    totalBytes += size;
  }

  // Fallback: if all files were individually huge, pick the smallest one
  if (picked.length === 0) {
    const bySmallest = [...images].sort((a, b) => a.size - b.size);
    return [bySmallest[0]];
  }

  return picked;
}

export function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000; // 32KB chunks avoid call-stack overflow
  let binary = "";
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, Math.min(i + chunkSize, bytes.length));
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}
