// Copies the canonical sample scenes (repo root /sample_scenes, also usable as a GitHub
// folder source) into web/public/samples/scenes so Vite serves and bundles them.
// The copy is git-ignored; edit the files in /sample_scenes only.
import { cpSync, existsSync, rmSync } from "node:fs"
import { dirname, resolve } from "node:path"
import { fileURLToPath } from "node:url"

const webDir = resolve(dirname(fileURLToPath(import.meta.url)), "..")
const src = resolve(webDir, "../sample_scenes")
const dest = resolve(webDir, "public/samples/scenes")

if (!existsSync(src)) {
  console.error(`sync-samples: missing ${src}`)
  process.exit(1)
}
rmSync(dest, { recursive: true, force: true })
cpSync(src, dest, { recursive: true })
console.log("sync-samples: copied sample_scenes → public/samples/scenes")
