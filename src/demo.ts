import type { RepoImage } from "./types";

export interface DemoSceneManifest {
  name: string;
  files: { name: string; size: number }[];
}

export const DEMO_SCENES: readonly DemoSceneManifest[] = [
  {
    name: "blender-adventure",
    files: [
      { name: "01-background.webp", size: 58866 },
      { name: "02-terrain.webp", size: 46570 },
      { name: "03-hero.webp", size: 58794 },
      { name: "04-foreground.webp", size: 34634 },
      { name: "05-hud.webp", size: 10310 },
    ],
  },
  {
    name: "blender-monument",
    files: [
      { name: "01-background.webp", size: 13966 },
      { name: "02-architecture.webp", size: 38214 },
      { name: "03-ribbon.webp", size: 24346 },
      { name: "04-suzanne-clay.webp", size: 26378 },
      { name: "05-logo-overlay.webp", size: 15910 },
    ],
  },
  {
    name: "blender-sketch",
    files: [
      { name: "01-background.webp", size: 21280 },
      { name: "02-floating-island.webp", size: 28150 },
      { name: "03-sketch-viewport.webp", size: 18672 },
      { name: "04-suzanne-ledge.webp", size: 18566 },
      { name: "05-logo-overlay.webp", size: 31430 },
    ],
  },
  {
    name: "blender-space",
    files: [
      { name: "01-background.webp", size: 7204 },
      { name: "02-sculpt-cottage.webp", size: 24078 },
      { name: "03-viewport-tools.webp", size: 23966 },
      { name: "04-rocket.webp", size: 13012 },
      { name: "05-logo-overlay.webp", size: 25670 },
    ],
  },
];

export function buildDemoSceneImages(
  scene: DemoSceneManifest,
  origin: string,
): RepoImage[] {
  const base = origin.replace(/\/+$/, "");
  return scene.files.map((f) => ({
    name: f.name,
    path: `samples/scenes/${scene.name}/${f.name}`,
    downloadUrl: `${base}/samples/scenes/${scene.name}/${f.name}`,
    size: f.size,
    sha: "",
    mimeType: "image/webp",
  }));
}
