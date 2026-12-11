<div align="center">

<a href="https://covercn.agmmnn.workers.dev"><img alt="covercn: four 2.5D parallax scenes cycling with layer-aware transitions" src="https://covercn.agmmnn.workers.dev/demo/scenes?mode=parallax&scenes=4&w=900&h=360&transition=varied" width="900" /></a>

# covercn

**Your README cover, but alive.**

A new image from a folder on every visit, a 2.5D parallax scene built from layers,<br />
or a slideshow with real transitions. Each one is a single image URL. No GIFs, no build step.

[**Open the Studio**](https://covercn.agmmnn.workers.dev) · [Showcase](https://covercn.agmmnn.workers.dev/showcase) · [Docs](https://covercn.agmmnn.workers.dev/docs)

</div>

---

## Why

A repo banner is usually one PNG that never changes. covercn turns a folder of images into a cover that does something: it picks a new image each time someone opens the page, moves its layers with real depth, or flips through your screenshots. It runs on Cloudflare Workers and serves plain SVG or image bytes, so it works anywhere Markdown shows an image, GitHub included.

## Three ways to bring a cover to life

### 🎲 Roll: a different cover on every visit

Point covercn at a folder. Every page load draws one image from it.

```markdown
![cover](https://covercn.agmmnn.workers.dev/OWNER/REPO/FOLDER)
```

That's how [awesome-blender](https://github.com/agmmnn/awesome-blender) gets its banner. Its folder also holds SVG badges, so those are skipped:

```markdown
![Awesome Blender](https://covercn.agmmnn.workers.dev/agmmnn/awesome-blender/imgs?exclude_ext=svg)
```

The image is streamed through as-is, without re-encoding. Pin one with `?index=2`, or leave files out with `?exclude=old.png`.

### 🏔️ Parallax: a 2.5D scene from your layers

Put a scene's layers in a folder, back to front, and the cover becomes a camera move: far layers drift slowly, near ones swing wide.

<img alt="A layered Blender scene moving in 2.5D parallax" src="https://covercn.agmmnn.workers.dev/demo/scenes?mode=parallax&scene=blender-adventure&w=900&h=300" width="900" />

```markdown
![cover](https://covercn.agmmnn.workers.dev/OWNER/REPO/my-scene?mode=parallax)
```

**Making the layers is the fun part now.** Image models have become good at taking one picture apart into clean transparent planes. We use Nano Banana 3: give it your cover art and ask for separate transparent PNGs of the background, the middle ground, the main subject, the foreground and the logo. Name them in order and push the folder:

```
my-scene/
├── 01-background.webp
├── 02-terrain.webp
├── 03-hero.webp
├── 04-foreground.webp
└── 05-logo-overlay.webp   ← hud, ui or overlay in the name keeps it on top
```

Eight camera moves: `parallax` (orbit), `dolly`, `focus`, `float`, `tilt`, `reveal`, `parallax-scroll` and `parallax-vscroll`.

**Several scenes in one cover.** Give each scene its own subfolder and add `&scenes=4`. Scenes don't just fade into each other; every layer gets its own exit and entrance:

| `transition=` | What happens |
|---|---|
| `relay` (default) | Front layers leave first, the backdrops swap, the new layers rise back to front |
| `truck` | The camera slides sideways and near layers travel further, so the planes split apart |
| `push` | The camera flies through the old scene into the next one |
| `sweep` | The next scene's front object crosses the frame and the scene changes behind it |
| `drop` | Objects fall off screen, the new ones land front first with a small bounce |
| `focus` | Rack focus: the old scene blurs out, the new one sharpens from back to front |
| `varied` | A different one at every change |

`fade`, `wipe`, `iris` and `none` are there too for a whole-frame change.

### 🎞️ Slideshow: your screenshots, with transitions

```markdown
![cover](https://covercn.agmmnn.workers.dev/OWNER/REPO/screenshots?mode=slideshow&effect=kenburns)
```

<img alt="A slideshow with a Ken Burns effect" src="https://covercn.agmmnn.workers.dev/agmmnn/awesome-blender/imgs?mode=slideshow&exclude_ext=svg&effect=kenburns&w=900&h=300" width="900" />

17 effects: `fade`, `kenburns`, `slide`, `slide-up`, `slide-down`, `wipe`, `iris`, `blur`, `zoom`, `flip`, `stack`, `filmstrip`, `grid`, `marquee`, `bento`, a before/after `compare` slider, and a plain `none` cut. Full 24-bit color, because it's SVG and not a 256-color GIF.

## No images? Still covered

| Type | Example |
|---|---|
| **Generated pattern** with your title | `/generate?pattern=circuit&theme=obsidian&title=covercn&badge=v1.0` |
| **Live repo data art** | `/data/OWNER/REPO?style=skyline&theme=dark` |
| **Kinetic type** or a terminal | `/kinetic?style=terminal&cmd=bunx+covercn+init` |

<img alt="A generated circuit-pattern cover" src="https://covercn.agmmnn.workers.dev/generate?pattern=circuit&theme=obsidian&title=covercn&badge=v1.0&w=900&h=240" width="900" />

## Sprinkles

Add these on top of any cover:

- **Effects** with `fx=`: `rain`, `snow`, `fireflies`, `sheen`, `crt`, `grain`, `halftone`, `duotone`, `glitch`. Stack them: `fx=rain,crt`
- **Frames** with `frame=`: `window`, `film`, `blueprint`
- **Size and shape** with `w=`, `h=`, `radius=` and `fit=cover|contain`
- **Light and dark**: put two covers in a `<picture>` tag and GitHub shows the one that matches the reader's theme

The [Studio](https://covercn.agmmnn.workers.dev) puts all of this behind thumbnails, previews it inside a GitHub README mockup, and hands you the Markdown.

## Where the images come from

| Source | URL |
|---|---|
| A folder in any public GitHub repo | `/OWNER/REPO/path/to/folder` (`?ref=branch` optional) |
| A list file in a repo (`.txt`, `.json`, `.md`) | `/OWNER/REPO/path/to/images.txt` |
| A gist | `/gist/GIST_ID` |
| Release assets | `/releases/OWNER/REPO` |
| Any image links | `/urls?u=https://…,https://…` |

`.jpg`, `.png`, `.webp`, `.gif`, `.avif` and `.svg` files are picked up. Leave a type out with `exclude_ext=svg`.

Want to try parallax before making your own layers? The four sample scenes are in this repo: [`sample_scenes/`](sample_scenes).

## Built for GitHub

GitHub serves README images through its Camo proxy, which strips scripts and anything loaded from elsewhere. covercn covers are made for that:

- Animation is plain CSS inside the SVG, and every image is embedded, so nothing loads afterwards
- Rendered covers are cached at the edge and folder listings in KV, so a busy README doesn't hammer the GitHub API
- Every SVG ships with a strict sandboxing `Content-Security-Policy`
- Requests are rate-limited per IP, with a higher limit for GitHub's own proxy

Every parameter is in [`/docs`](https://covercn.agmmnn.workers.dev/docs), and in [`/llms.txt`](https://covercn.agmmnn.workers.dev/llms.txt) for your AI assistant.

## Run your own

```bash
bun install && (cd web && bun install)

bun run typecheck && bun test      # checks
bun run build:web && bun run dev   # Studio + API on http://localhost:8787
bun run deploy                     # ship to Cloudflare Workers
```

<details>
<summary>Caching and limits</summary>

- **Render cache**: rendered covers are kept for `RENDER_CACHE_TTL_SECONDS` (default `60`, `0` turns it off) in memory and in the edge Cache API, so a random cover changes at most once per TTL. Add `?nocache=1` to force a fresh render.
- **Rate limits**: routes that reach GitHub or other hosts allow 60 requests per minute per IP (`RATE_LIMITER`); cache hits don't count. GitHub's Camo proxy gets 600 per minute (`CAMO_RATE_LIMITER`) and always goes through the render cache.
- **Camo check**: `CAMO_IP_VERIFY` (`off`, `observe` or `enforce`, default `observe`) compares those requests with GitHub's published IP ranges. `observe` only logs; `enforce` treats other IPs as normal traffic.
- **GitHub tokens**: set `GH_API_KEY`, or several in `GH_API_KEYS`, to raise GitHub API limits. Requests rotate across them.

</details>

The sample scenes live in [`sample_scenes/`](sample_scenes). `web/scripts/sync-samples.mjs` copies them into the Studio on `dev` and `build`, so edit them there.

---

<div align="center">

Inspired by [shadcn](https://ui.shadcn.com) and [shieldcn](https://shieldcn.dev).

</div>
