export function renderLlmsTxt(origin: string): string {
  const base = origin.replace(/\/+$/, "");
  return `# covercn

> Edge-fast dynamic GitHub README covers: 2.5D layered SVG parallax scenes, zero-asset procedural headers, live GitHub repo data art, kinetic CLI & headline covers, animated SVG slideshows, and universal FX/frame overlays on Cloudflare Workers.

## Overview

\`covercn\` renders pure CSS-animated and static SVG covers compatible with GitHub READMEs (\`camo.githubusercontent.com\`), with zero client-side JavaScript:

- **Parallax**: 2.5D multi-layer & multi-scene SVG parallax (8 styles)
- **Slideshow & Layouts**: 17 animated transitions including Before/After \`compare\`, tilted \`marquee\`, animated \`bento\`, \`filmstrip\`, and \`grid\`
- **Procedural (\`/generate\`)**: Zero-asset static or animated SVG covers (8 patterns, 7 themes)
- **Live Repo Data Art (\`/data/:owner/:repo\`)**: Commit Skyline, Language Strata, and deterministic Repo DNA generated live from GitHub API stats
- **Kinetic (\`/kinetic\`)**: Animated CLI terminal typing demos & masked kinetic headline reveals
- **Universal FX & Frames**: Append \`?fx=...\` (\`rain\`, \`snow\`, \`fireflies\`, \`sheen\`, \`crt\`, \`grain\`, \`halftone\`, \`duotone\`, \`glitch\`) and \`?frame=...\` (\`window\`, \`film\`, \`blueprint\`) to **any** mode — including single images!

- Studio UI: ${base}/
- Showcase Gallery: ${base}/showcase
- Documentation (HTML): ${base}/docs
- Documentation (Markdown): ${base}/docs.md
- Health Check: ${base}/health

## Zero-Asset & Live Data Endpoints

### 1. Procedural Cover (\`/generate\` or \`/gen\`)
\`\`\`
GET ${base}/generate?pattern=topo&theme=mint&title=covercn&subtitle=Dynamic+README+covers
\`\`\`
- \`pattern\`: \`topo\`, \`circuit\`, \`grid\`, \`bauhaus\`, \`waves\`, \`matrix\`, \`stars\`, \`mesh\`
- \`theme\`: \`light\`, \`dark\`, \`mint\`, \`obsidian\`, \`paper\`, \`midnight\`, \`amber\`
- \`title\`, \`subtitle\`, \`badge\`, \`align\` (\`center\` | \`left\`)
- \`animate\`: \`1\` (default) or \`0\` (crisp static cover)
- \`duration\`, \`accent\`, \`bg\`, \`fg\`, \`seed\`, \`w\`, \`h\`, \`radius\`, \`fx\`, \`frame\`

### 2. Live GitHub Repo Data Art (\`/data/:owner/:repo\`)
\`\`\`
GET ${base}/data/shadcn-ui/ui?style=skyline&theme=dark
GET ${base}/data/oven-sh/bun?style=strata&theme=obsidian
GET ${base}/data/agmmnn/random-repo-img?style=seed&theme=mint
GET ${base}/data/:owner/:repo/stats
\`\`\`
- \`style\`: \`skyline\` (52-week commit parallax ridges), \`strata\` (language breakdown waves), \`seed\` (deterministic repo hash orbit)
- \`theme\`, \`hud\` (\`1\`|\`0\`), \`animate\` (\`1\`|\`0\`), \`w\`, \`h\`, \`radius\`, \`fx\`, \`frame\`, \`nocache\`
- \`GET ${base}/tree/:owner/:repo?ref=\` returns JSON listing every folder with images (count, size, 3 preview URLs, scene-folder count) plus branches. The Studio's folder browser uses it.

### 3. Kinetic CLI & Headlines (\`/kinetic\`)
\`\`\`
GET ${base}/kinetic?style=terminal&cmd=bunx+covercn+init&lines=Connected+Edge|Ready+for+GitHub
GET ${base}/kinetic?style=headline&lines=Edge-native.|Zero+JS.|Pure+SVG+motion.
\`\`\`
- \`style\`: \`terminal\` (animated CLI typing demo) or \`headline\` (masked vertical phrase reveal)
- \`cmd\`, \`prompt\`, \`lines\` (\`|\`-separated), \`badge\`, \`subtitle\`, \`theme\`, \`duration\`, \`w\`, \`h\`, \`radius\`, \`fx\`, \`frame\`

## Universal FX & Frame Overlays (Works on ALL Modes)
- \`fx\`: Comma-separated list of \`rain\`, \`snow\`, \`fireflies\`, \`sheen\`, \`crt\`, \`grain\`, \`halftone\`, \`duotone\`, \`glitch\` (e.g. \`?fx=fireflies,grain\`)
- \`frame\`: \`none\`, \`window\` (macOS titlebar), \`film\` (35mm sprockets), \`blueprint\` (architectural drafting rulers)

## Image Sources

### 1. GitHub Folder
\`\`\`
GET ${base}/:owner/:repo/:folder
GET ${base}/:owner/:repo
\`\`\`
Lists images (\`.jpg\`, \`.jpeg\`, \`.png\`, \`.webp\`, \`.gif\`, \`.avif\`, \`.svg\`) in any public GitHub directory (nested paths supported). Optional \`?ref=branch\`.

Skip files with \`?exclude=a.png,scene/b.webp\`, or whole file types with \`?exclude_ext=svg,gif\` (same as \`?exclude=*.svg,*.gif\`). If a filter would remove every image, it is ignored.

### 2. GitHub Manifest File (\`.txt\`, \`.json\`, \`.md\`, \`.list\`)
\`\`\`
GET ${base}/:owner/:repo/path/to/images.txt
GET ${base}/:owner/:repo/path/to/gallery.json
\`\`\`

### 3. GitHub Gist
\`\`\`
GET ${base}/gist/:gistId
GET ${base}/gist/:owner/:gistId
\`\`\`

### 4. GitHub Releases Assets
\`\`\`
GET ${base}/releases/:owner/:repo
GET ${base}/releases/:owner/:repo/latest
GET ${base}/releases/:owner/:repo/:tag
\`\`\`

### 5. Direct HTTPS URL List
\`\`\`
GET ${base}/urls?url=https://example.com/a.jpg&url=https://example.com/b.jpg
GET ${base}/urls?u=https://example.com/a.jpg,https://example.com/b.jpg
\`\`\`

### JSON Listing for Any Source
Append \`/list\` to any source path. Add \`?details=1\` for full metadata.

## Animated SVG Slideshow & Parallax (\`?mode=slideshow\` / \`?mode=parallax\`)

### Supported Effects (\`effect=\`)
- \`none\` (aliases: \`cut\`, \`instant\`): Instant cut with no transition (\`steps(1, end)\`)
- \`fade\` (default): Smooth crossfade
- \`kenburns\`: Subtle cinematic zoom + crossfade
- \`slide\`, \`slide-up\`, \`slide-down\`: Directional slides
- \`wipe\` (\`curtain\`), \`iris\` (\`circle\`), \`blur\`, \`zoom\`, \`flip\` (\`card\`), \`stack\` (\`deck\`)
- \`compare\` (aliases: \`before-after\`, \`split\`, \`diff\`): Animated Before/After wipe comparison (\`?before=Light&after=Dark\`)
- \`marquee\` (aliases: \`wall\`, \`tilted\`): Tilted dual-row infinite marquee wall
- \`bento\`: Asymmetric 3-cell animated bento grid (zero Base64 duplication via \`<use>\`)
- \`filmstrip\`: Continuous seamless horizontal gallery ribbon
- \`grid\` (\`collage\`): 2×2 animated collage with staggered cells
- \`parallax\` (\`layers\`, \`depth\`, \`2.5d\`), \`parallax-dolly\`, \`parallax-focus\`, \`parallax-float\`, \`parallax-tilt\`, \`parallax-reveal\`, \`parallax-scroll\`, \`parallax-vscroll\`

### Between Parallax Scenes (\`?scenes=2..4&transition=\`)
- \`relay\` (default): Front layers leave first, backdrops cross-fade, the next scene's layers rise back to front
- \`truck\` (\`pan\`): Sideways camera move; nearer layers travel further so the planes separate
- \`push\`: The camera flies through the layers into the next scene
- \`sweep\` (\`natural-wipe\`): The next scene's front object crosses the frame and the scene changes in its wake
- \`drop\` (\`gravity\`): Objects fall away; the next scene's objects land front first with a small bounce
- \`focus\` (\`rack-focus\`): Rack focus; the old scene blurs out and the new one sharpens from back to front
- \`varied\` (\`mix\`): A different layered move at each scene change
- \`fade\`, \`wipe\`, \`iris\`, \`none\`: Whole-scene transitions

### Auto GitHub Light/Dark \`<picture>\` Snippet
\`\`\`html
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="${base}/generate?pattern=topo&theme=obsidian&title=covercn" />
  <source media="(prefers-color-scheme: light)" srcset="${base}/generate?pattern=topo&theme=mint&title=covercn" />
  <img alt="covercn" src="${base}/generate?pattern=topo&theme=mint&title=covercn" />
</picture>
\`\`\`

## Examples

\`\`\`markdown
![procedural](${base}/generate?pattern=circuit&theme=obsidian&title=covercn&badge=v2.0)
![skyline](${base}/data/shadcn-ui/ui?style=skyline&theme=dark)
![cli](${base}/kinetic?style=terminal&cmd=bunx+covercn+init)
![compare](${base}/agmmnn/random-repo-img/sample_imgs?mode=slideshow&effect=compare&before=Light&after=Dark)
![parallax-rain](${base}/demo/scenes?mode=parallax&scenes=4&w=900&h=360&fx=fireflies)
\`\`\`

## Repository
- https://github.com/agmmnn/covercn
`;
}
