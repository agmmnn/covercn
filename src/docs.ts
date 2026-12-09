export function renderLlmsTxt(origin: string): string {
  const base = origin.replace(/\/+$/, "");
  return `# covercn

> Edge-fast dynamic GitHub README covers: 2.5D layered SVG parallax scenes, animated SVG slideshows, and zero-reencode image proxies on Cloudflare Workers.

## Overview

\`covercn\` serves either a single randomly selected image (zero-copy byte stream), a CSS-animated SVG slideshow (14 transitions), or a 2.5D multi-layer / multi-scene parallax SVG compatible with GitHub READMEs (GitHub Camo proxy) from GitHub folders, manifest files, Gists, Releases, or direct HTTPS URL lists.

- Studio UI: ${base}/
- Documentation (HTML): ${base}/docs
- Documentation (Markdown): ${base}/docs.md
- Health Check: ${base}/health

## Image Sources

### 1. GitHub Folder
\`\`\`
GET ${base}/:owner/:repo/:folder
GET ${base}/:owner/:repo
\`\`\`
Lists images (\`.jpg\`, \`.jpeg\`, \`.png\`, \`.webp\`, \`.gif\`, \`.avif\`, \`.svg\`) in any public GitHub directory (nested paths supported). Optional \`?ref=branch\`.

### 2. GitHub Manifest File (\`.txt\`, \`.json\`, \`.md\`, \`.list\`)
\`\`\`
GET ${base}/:owner/:repo/path/to/images.txt
GET ${base}/:owner/:repo/path/to/gallery.json
\`\`\`
Automatically detected when the GitHub path points to a manifest file. Supports:
- JSON array of HTTPS URLs (\`["https://..."]\`) or \`{ "images": [...] }\`
- Plain text (one HTTPS URL per line, \`#\` comments ignored)
- Markdown image syntax (\`![caption](https://...)\`)

### 3. GitHub Gist
\`\`\`
GET ${base}/gist/:gistId
GET ${base}/gist/:owner/:gistId
\`\`\`
Extracts direct image files attached to the Gist AND any HTTPS image URLs inside \`.txt\`, \`.json\`, \`.md\`, or \`.list\` files in the Gist.

### 4. GitHub Releases Assets
\`\`\`
GET ${base}/releases/:owner/:repo
GET ${base}/releases/:owner/:repo/latest
GET ${base}/releases/:owner/:repo/:tag
\`\`\`
Collects image assets from recent releases (or a specific tag / \`latest\`).

### 5. Direct HTTPS URL List
\`\`\`
GET ${base}/urls?url=https://example.com/a.jpg&url=https://example.com/b.jpg
GET ${base}/urls?u=https://example.com/a.jpg,https://example.com/b.jpg
\`\`\`
Builds a random image or animated SVG slideshow directly from public HTTPS image URLs (private/loopback IPs and non-image responses are rejected).

### JSON Listing for Any Source
Append \`/list\` to any source path (e.g. \`/:owner/:repo/:folder/list\`, \`/gist/:id/list\`, \`/releases/:owner/:repo/list\`, \`/urls/list?u=...\`). Add \`?details=1\` for full metadata.

## Animated SVG Slideshow (\`?mode=slideshow\`)

Append \`?mode=slideshow\` (or \`?animated=1\`) to any source URL to return \`Content-Type: image/svg+xml; charset=utf-8\` with Base64-embedded frames and pure CSS \`@keyframes\` (works natively inside GitHub READMEs through \`camo.githubusercontent.com\`).

### Supported Transitions (\`effect=\`)
- \`none\` (aliases: \`cut\`, \`instant\`): Instant cut with no transition (\`steps(1, end)\`)
- \`fade\` (default): Smooth crossfade
- \`kenburns\`: Subtle cinematic zoom + crossfade
- \`slide\`: Horizontal slide (right to left)
- \`slide-up\`: Vertical slide upward
- \`slide-down\`: Vertical slide downward
- \`wipe\` (alias: \`curtain\`): Left-to-right clip-path wipe
- \`iris\` (alias: \`circle\`): Circular radial reveal
- \`blur\`: Blur dissolve
- \`zoom\`: Punch zoom transition
- \`flip\` (alias: \`card\`): 2D horizontal card flip
- \`stack\` (alias: \`deck\`): Card deck toss reveal
- \`filmstrip\` (alias: \`marquee\`): Continuous seamless horizontal gallery ribbon
- \`grid\` (alias: \`bento\`): 2x2 animated collage with staggered cells
- \`parallax\` (aliases: \`layers\`, \`depth\`, \`2.5d\`, \`orbital\`; shorthand \`?mode=parallax\`): 2.5D elliptical depth camera drift
- \`parallax-dolly\` (alias: \`dolly\`): Cinematic dolly zoom where foreground surges toward the viewer
- \`parallax-focus\` (aliases: \`focus\`, \`rack-focus\`, \`dof\`): Parallax combined with alternating depth-of-field blur
- \`parallax-float\` (aliases: \`float\`, \`zero-g\`): Organic independent per-layer coprime floating cycles
- \`parallax-tilt\` (aliases: \`tilt\`, \`sway\`, \`pendulum\`): Subtle 3D pendulum card rotation + horizontal parallax
- \`parallax-reveal\` (aliases: \`reveal\`, \`build\`): Staggered back-to-front layer entrance into gentle drift
- \`parallax-scroll\` (alias: \`parallax-pan\`): Infinite horizontal side-scrolling layers via \`<use>\`
- \`parallax-vscroll\` (aliases: \`vscroll\`, \`elevator\`): Infinite vertical scrolling layers via \`<use>\`

### Multi-Scene Parallax Folders
Point \`?mode=parallax\` at a parent GitHub folder containing scene subdirectories (e.g. \`sample_scenes/blender-adventure\`, \`sample_scenes/blender-space\`):
- Default (\`scenes=1\`): Picks a **random 2.5D scene** on every README load (or pin via \`?scene=blender-adventure\`).
- Multi-scene slideshow (\`?scenes=2\`..\`4\`): Embeds multiple full 2.5D parallax scenes inside a single SVG and transitions between them (\`?transition=fade|wipe|iris|none\`).

### Slideshow Query Parameters
- \`mode\`: \`slideshow\` (or \`animated=1\`)
- \`effect\`: Any transition listed above (default \`fade\`)
- \`count\`: Slides to embed (\`1\`–\`8\`, default \`4\`; auto-capped under ~3.2 MB raw bytes for GitHub Camo's ~5 MB cap)
- \`duration\`: Seconds per slide (\`1\`–\`15\`, default \`3\`)
- \`w\` / \`width\`: Viewport width in px (\`160\`–\`1920\`, default \`800\`)
- \`h\` / \`height\`: Viewport height in px (\`90\`–\`1080\`, default \`450\`)
- \`fit\`: \`cover\` (default) or \`contain\`
- \`radius\`: Corner radius in px (\`0\`–\`64\`, default \`12\`)
- \`bg\`: Background hex color without \`#\` (default \`0d1117\`)
- \`bar\`: Bottom progress bar (\`1\` or \`0\`, default \`0\`)
- \`dots\`: Slide indicator dots (\`1\` or \`0\`, default \`1\`)
- \`caption\`: Filename pill overlay (\`1\` or \`0\`, default \`0\`)
- \`shuffle\`: Shuffle selected images (\`1\` or \`0\`, default \`1\` for slideshow, \`0\` for parallax)
- \`intensity\`: Parallax depth multiplier (\`0.25\`–\`2.5\`, default \`1\`)
- \`hud\`: Parallax HUD layer float toggle (\`1\` or \`0\`, default \`1\`)
- \`scenes\`: Number of scene subdirectories to cycle inside one multi-scene parallax SVG (\`1\`–\`4\`, default \`1\` = random scene)
- \`scene\`: Pin a specific scene subdirectory name (e.g. \`blender-space\`)
- \`transition\`: Scene-to-scene transition for multi-scene parallax (\`fade\`, \`wipe\`, \`iris\`, \`none\`)
- \`exclude\`: Comma-separated filenames to exclude from output (e.g. \`05-hud.webp\`)

### Single Image Query Parameters
- \`ref\`: GitHub branch, tag, or commit SHA (alias: \`branch\`)
- \`redirect\`: \`1\` to return HTTP \`302 Found\` instead of streaming raw bytes
- \`index\`: Deterministic index (\`index % count\`)
- \`nocache\`: \`1\` to bypass cached directory/source listing

## Examples

\`\`\`markdown
![random](${base}/agmmnn/random-repo-img/sample_imgs)
![fade](${base}/agmmnn/random-repo-img/sample_imgs?mode=slideshow&effect=fade&count=4&duration=3)
![cut](${base}/agmmnn/random-repo-img/sample_imgs?mode=slideshow&effect=none&count=4&duration=2)
![filmstrip](${base}/agmmnn/random-repo-img/sample_imgs?mode=slideshow&effect=filmstrip&count=5&duration=3)
![grid](${base}/agmmnn/random-repo-img/sample_imgs?mode=slideshow&effect=grid&count=6&duration=3)
![parallax](${base}/demo/scenes?mode=parallax&scenes=4&w=900&h=360)
\`\`\`

## Response Headers
- \`X-Cache\`: \`HIT-MEMORY\`, \`HIT-KV\`, \`HIT-EDGE\`, \`MISS\`, \`DIRECT\`, or \`STATIC\`
- \`X-Source\`: \`github-folder\`, \`github-manifest\`, \`github-gist\`, \`github-releases\`, \`direct-urls\`, or \`demo-scenes\`
- \`X-Random-Image\`: Selected filename (single mode)
- \`X-Slideshow-Count\`, \`X-Slideshow-Effect\`, \`X-Slideshow-Images\`, \`X-Parallax-Scene\`, \`X-Available-Scenes\`: Slideshow & parallax metadata

## Repository
- https://github.com/agmmnn/covercn
`;
}
