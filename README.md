# covercn

Dynamic, animated GitHub README covers — **2.5D layered SVG parallax scenes**, **14-transition SVG slideshows**, and **zero-reencode random image proxies**, running on Cloudflare Workers.

> Inspired by [shadcn](https://ui.shadcn.com) & [shieldcn](https://shieldcn.dev).

---

## Features

- **2.5D Layered & Multi-Scene Parallax (`?mode=parallax`)**: 8 pure-CSS SVG camera modes (`parallax`, `dolly`, `focus`, `float`, `tilt`, `reveal`, `parallax-scroll`, `parallax-vscroll`) + multi-scene cycling (`?scenes=2..4&transition=relay|truck|push|sweep|drop|focus|varied|fade|wipe|iris|none`) — 100% compatible with GitHub's Camo image proxy.
- **Animated SVG Slideshows (`?mode=slideshow`)**: 14 transitions (`none`/cut, `fade`, `kenburns`, `slide`, `slide-up`, `slide-down`, `wipe`, `iris`, `blur`, `zoom`, `flip`, `stack`, `filmstrip`, `grid`) with full 24-bit color (no 256-color GIF limits).
- **Single Random / Pinned Image**: Zero-copy byte stream proxy (or `?redirect=1`) with global Cloudflare KV caching and multi-token GitHub API rotation.
- **5 Image Sources**: GitHub Folders, GitHub Manifests (`.txt`/`.json`/`.md`), GitHub Gists, GitHub Releases Assets, and Direct HTTPS URL lists (`/urls`).
- **Interactive Studio + AI-Ready Docs**: Live 1:1 GitHub Light/Dark README simulator, included layers/images tray with eye-toggles (`?exclude=`, `?exclude_ext=svg`), `/docs`, `/llms.txt`, and `/docs.md`.

---

## Quick Usage

```markdown
<!-- 4-scene 2.5D parallax demo (20 embedded layers in 1 SVG) -->
![covercn-demo](https://covercn.agmmnn.workers.dev/demo/scenes?mode=parallax&scenes=4&w=900&h=360)

<!-- Your own GitHub layered scene folder -->
![parallax](https://covercn.agmmnn.workers.dev/:owner/:repo/:layers_folder?mode=parallax&w=900&h=360)

<!-- Animated SVG slideshow -->
![slideshow](https://covercn.agmmnn.workers.dev/:owner/:repo/:folder?mode=slideshow&effect=fade&count=4&duration=3)

<!-- Single random image -->
![random](https://covercn.agmmnn.workers.dev/:owner/:repo/:folder)
```

---

## Caching, Limits & Security

- **Render cache**: rendered SVG covers are cached for `RENDER_CACHE_TTL_SECONDS` (default `60`, `0` disables) — per-isolate memory plus the edge Cache API. Random covers change at most once per TTL; add `?nocache=1` to force a fresh render.
- **Rate limit**: routes that fetch from GitHub or third-party hosts are limited to 60 req/min per IP (`RATE_LIMITER` binding). Cache hits are exempt; requests from GitHub Camo get a higher 600 req/min per-IP limit (`CAMO_RATE_LIMITER`) and always go through the render cache (`nocache` is ignored for them). `CAMO_IP_VERIFY` (`off` | `observe` | `enforce`, default `observe`) checks those requests against GitHub's published IP ranges; `observe` only logs `camo_ip_check` events, `enforce` treats non-GitHub IPs as normal traffic.
- **Hardening**: every SVG is served with a strict `Content-Security-Policy` (`sandbox`, no external loads) and `nosniff`; redirects of user-supplied image URLs are re-validated on each hop.

---

## Development & Deploy

```bash
bun install && cd web && bun install && cd ..

# Run typecheck & tests
bun run typecheck
bun test

# Build Studio frontend & start local Worker (UI + API on http://localhost:8787)
bun run build:web
bun run dev

# Deploy to Cloudflare Workers
bun run deploy
```

Sample scenes live in `/sample_scenes` (also usable as a GitHub folder source). `web/scripts/sync-samples.mjs` copies them into `web/public/samples/scenes` on `dev`/`build`; that copy is git-ignored, so edit `/sample_scenes` only.
