import { beforeEach, describe, expect, it } from "bun:test";
import { clearMemoryCache, parseGitHubTokens } from "../src/github";
import { clearRepoTreeCache, summarizeTree } from "../src/github-tree";
import { renderMultiSceneParallaxSvg } from "../src/slideshow";
import { filterExcluded, parseExcludeSet } from "../src/image-filters";
import { clearCamoLogDedupe, clearGitHubIpCache, ipInRanges, parseCidr } from "../src/github-ips";
import { handleRequest } from "../src/index";
import { clearRenderCache } from "../src/render-cache";
import {
  arrayBufferToBase64,
  escapeXml,
  normalizeEffect,
  parseSlideshowOptions,
  renderSlideshowSvg,
  selectSlides,
  sortLayersBackToFront,
} from "../src/slideshow";
import { extractImageUrlsFromManifest, validatePublicImageUrl } from "../src/sources";
import { SLIDESHOW_EFFECTS, type Env, type RepoImage } from "../src/types";

const MOCK_GH_ITEMS = [
  {
    type: "file",
    name: "photo-1.jpg",
    path: "sample_imgs/photo-1.jpg",
    size: 12_000,
    sha: "aaa",
    download_url: "https://raw.githubusercontent.com/agmmnn/random-repo-img/master/sample_imgs/photo-1.jpg",
  },
  {
    type: "file",
    name: "photo-2.PNG",
    path: "sample_imgs/photo-2.PNG",
    size: 18_000,
    sha: "bbb",
    download_url: "https://raw.githubusercontent.com/agmmnn/random-repo-img/master/sample_imgs/photo-2.PNG",
  },
  {
    type: "file",
    name: "photo-3.webp",
    path: "sample_imgs/photo-3.webp",
    size: 15_000,
    sha: "ccc",
    download_url: "https://raw.githubusercontent.com/agmmnn/random-repo-img/master/sample_imgs/photo-3.webp",
  },
  {
    type: "file",
    name: "README.md",
    path: "sample_imgs/README.md",
    size: 500,
    sha: "ddd",
    download_url: "https://raw.githubusercontent.com/agmmnn/random-repo-img/master/sample_imgs/README.md",
  },
  {
    type: "dir",
    name: "nested",
    path: "sample_imgs/nested",
    size: 0,
    sha: "eee",
    download_url: null,
  },
];

function createMockFetch() {
  const calls: string[] = [];
  const fn: typeof fetch = (async (input: RequestInfo | URL) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;
    calls.push(url);

    if (url.startsWith("https://api.github.com/repos/agmmnn/random-repo-img/contents/sample_imgs")) {
      return new Response(JSON.stringify(MOCK_GH_ITEMS), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }

    if (url.startsWith("https://api.github.com/repos/agmmnn/missing/contents/")) {
      return new Response(JSON.stringify({ message: "Not Found" }), { status: 404 });
    }

    if (url.startsWith("https://raw.githubusercontent.com/")) {
      const mime = url.endsWith(".PNG")
        ? "image/png"
        : url.endsWith(".webp")
          ? "image/webp"
          : "image/jpeg";
      const bytes = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);
      return new Response(bytes, {
        status: 200,
        headers: {
          "Content-Type": mime,
          "Content-Length": String(bytes.byteLength),
        },
      });
    }

    return new Response("Not Found", { status: 404 });
  }) as typeof fetch;

  return { fn, calls };
}

describe("random-repo-img Worker", () => {
  const env: Env = { CACHE_TTL_SECONDS: "600" };

  beforeEach(() => {
    clearMemoryCache();
    clearRenderCache();
  });

  it("renders landing page at /", async () => {
    const res = await handleRequest(new Request("https://example.workers.dev/"), env);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("text/html");
    const html = await res.text();
    expect(html).toContain("random-repo-img");
    expect(html).toContain("https://example.workers.dev/agmmnn/random-repo-img/sample_imgs");
  });

  it("returns health status at /health", async () => {
    const res = await handleRequest(new Request("https://example.workers.dev/health"), env);
    expect(res.status).toBe(200);
    const body = (await res.json()) as { ok: boolean };
    expect(body.ok).toBe(true);
  });

  it("serves AI-readable docs at /llms.txt, /docs.md, and /docs", async () => {
    const llms = await handleRequest(new Request("https://example.workers.dev/llms.txt"), env);
    expect(llms.status).toBe(200);
    expect(llms.headers.get("content-type")).toContain("text/plain");
    const llmsText = await llms.text();
    expect(llmsText).toContain("# covercn");
    expect(llmsText).toContain("?mode=slideshow");

    const docsMd = await handleRequest(new Request("https://example.workers.dev/docs.md"), env);
    expect(docsMd.status).toBe(200);
    expect(docsMd.headers.get("content-type")).toContain("text/markdown");

    const docsNegotiated = await handleRequest(
      new Request("https://example.workers.dev/docs", {
        headers: { Accept: "text/markdown" },
      }),
      env,
    );
    expect(docsNegotiated.status).toBe(200);
    expect(docsNegotiated.headers.get("content-type")).toContain("text/markdown");
  });

  it("lists image URLs (v1 compatible) and caches GitHub API response", async () => {
    const { fn, calls } = createMockFetch();

    const first = await handleRequest(
      new Request("https://example.workers.dev/agmmnn/random-repo-img/sample_imgs/list"),
      env,
      undefined,
      { fetchImpl: fn },
    );
    expect(first.status).toBe(200);
    expect(first.headers.get("x-cache")).toBe("MISS");
    const urls = (await first.json()) as string[];
    expect(urls).toHaveLength(3); // excludes README.md & dir
    expect(urls[1]).toContain("photo-2.PNG");

    const second = await handleRequest(
      new Request("https://example.workers.dev/agmmnn/random-repo-img/sample_imgs/list?details=1"),
      env,
      undefined,
      { fetchImpl: fn },
    );
    expect(second.status).toBe(200);
    expect(second.headers.get("x-cache")).toBe("HIT-MEMORY");
    const detailed = (await second.json()) as RepoImage[];
    expect(detailed[0].mimeType).toBe("image/jpeg");
    expect(calls).toHaveLength(1); // Only 1 GitHub API hit!
  });

  it("streams raw image bytes with no-cache headers", async () => {
    const { fn } = createMockFetch();
    const res = await handleRequest(
      new Request("https://example.workers.dev/agmmnn/random-repo-img/sample_imgs?index=1"),
      env,
      undefined,
      { fetchImpl: fn },
    );
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("image/png");
    expect(res.headers.get("x-random-image")).toBe("photo-2.PNG");
    expect(res.headers.get("cache-control")).toContain("no-cache");
    const bytes = new Uint8Array(await res.arrayBuffer());
    expect(bytes.length).toBe(6);
  });

  it("supports ?redirect=1 mode", async () => {
    const { fn } = createMockFetch();
    const res = await handleRequest(
      new Request("https://example.workers.dev/agmmnn/random-repo-img/sample_imgs?index=0&redirect=1"),
      env,
      undefined,
      { fetchImpl: fn },
    );
    expect(res.status).toBe(302);
    expect(res.headers.get("location")).toContain("photo-1.jpg");
  });

  it("generates an animated self-contained SVG slideshow", async () => {
    const { fn } = createMockFetch();
    const res = await handleRequest(
      new Request(
        "https://example.workers.dev/agmmnn/random-repo-img/sample_imgs?mode=slideshow&count=3&duration=2&effect=kenburns&caption=1",
      ),
      env,
      undefined,
      { fetchImpl: fn },
    );
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("image/svg+xml");
    expect(res.headers.get("x-slideshow-count")).toBe("3");
    expect(res.headers.get("x-slideshow-effect")).toBe("kenburns");

    const svg = await res.text();
    expect(svg).toContain("<svg xmlns=\"http://www.w3.org/2000/svg\"");
    expect(svg).toContain("@keyframes rri-kenburns");
    expect(svg).toContain("data:image/");
    expect(svg).toContain(";base64,");
    expect(svg).toContain("prefers-reduced-motion");
  });

  it("rejects path traversal and handles 404 cleanly", async () => {
    const { fn } = createMockFetch();

    const traversal = await handleRequest(
      new Request("https://example.workers.dev/agmmnn/random-repo-img/..%2Fsecret"),
      env,
      undefined,
      { fetchImpl: fn },
    );
    expect(traversal.status).toBe(400);

    const missing = await handleRequest(
      new Request("https://example.workers.dev/agmmnn/missing/folder"),
      env,
      undefined,
      { fetchImpl: fn },
    );
    expect(missing.status).toBe(404);
  });

  it("rotates and fails over across multiple GH_API_KEYS on 429", async () => {
    expect(
      parseGitHubTokens({ GH_API_KEYS: "tok_a, tok_b\ntok_c", GH_API_KEY: "tok_b" }),
    ).toEqual(["tok_a", "tok_b", "tok_c"]);

    const seenAuths: string[] = [];
    const mockPoolFetch: typeof fetch = (async (_input, init) => {
      const headers = new Headers(init?.headers);
      const auth = headers.get("authorization") ?? "";
      seenAuths.push(auth);
      // Fail the first token tried with 429, succeed on the second
      if (seenAuths.length === 1) {
        return new Response("rate limited", {
          status: 429,
          headers: { "x-ratelimit-remaining": "0" },
        });
      }
      return new Response(JSON.stringify(MOCK_GH_ITEMS), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }) as typeof fetch;

    const res = await handleRequest(
      new Request("https://example.workers.dev/agmmnn/random-repo-img/sample_imgs/list"),
      { GH_API_KEYS: "tok_1,tok_2,tok_3", CACHE_TTL_SECONDS: "600" },
      undefined,
      { fetchImpl: mockPoolFetch },
    );
    expect(res.status).toBe(200);
    expect(seenAuths).toHaveLength(2);
    expect(seenAuths[0]).not.toBe(seenAuths[1]);
  });
});

describe("slideshow helpers", () => {
  it("clamps and sanitizes query options safely", () => {
    const opts = parseSlideshowOptions(
      new URLSearchParams("count=99&duration=0.1&effect=slide&w=9999&h=10&bg=notacolor&bar=1"),
    );
    expect(opts.count).toBe(8);
    expect(opts.duration).toBe(1);
    expect(opts.effect).toBe("slide");
    expect(opts.width).toBe(1920);
    expect(opts.height).toBe(90);
    expect(opts.bg).toBe("#0d1117");
    expect(opts.bar).toBe(true);
    expect(parseSlideshowOptions(new URLSearchParams("")).bar).toBe(false);
  });

  it("respects byte budget in selectSlides", () => {
    const imgs: RepoImage[] = [
      { name: "a.jpg", path: "a.jpg", downloadUrl: "u1", size: 1_500_000, sha: "1", mimeType: "image/jpeg" },
      { name: "b.jpg", path: "b.jpg", downloadUrl: "u2", size: 1_500_000, sha: "2", mimeType: "image/jpeg" },
      { name: "c.jpg", path: "c.jpg", downloadUrl: "u3", size: 1_500_000, sha: "3", mimeType: "image/jpeg" },
    ];
    const picked = selectSlides(imgs, 3, false, 3_200_000);
    expect(picked).toHaveLength(2);
  });

  it("escapes XML safely in captions and encodes base64", () => {
    expect(escapeXml(`<img "a&b">`)).toBe("&lt;img &quot;a&amp;b&quot;&gt;");
    const buf = new TextEncoder().encode("hello world").buffer;
    expect(arrayBufferToBase64(buf)).toBe("aGVsbG8gd29ybGQ=");

    const svg = renderSlideshowSvg(
      [{ name: `<xss&"test">.jpg`, mimeType: "image/jpeg", base64: "AAAA" }],
      parseSlideshowOptions(new URLSearchParams("caption=1")),
    );
    expect(svg).not.toContain("<xss");
    expect(svg).toContain("&lt;xss&amp;&quot;test&quot;&gt;");
  });

  it("renders valid SVG for all 25 slideshow, layout & parallax effects and resolves aliases", () => {
    expect(normalizeEffect("cut")).toBe("none");
    expect(normalizeEffect("instant")).toBe("none");
    expect(normalizeEffect("before-after")).toBe("compare");
    expect(normalizeEffect("split")).toBe("compare");
    expect(normalizeEffect("wall")).toBe("marquee");
    expect(normalizeEffect("bento")).toBe("bento");
    expect(normalizeEffect("curtain")).toBe("wipe");
    expect(normalizeEffect("circle")).toBe("iris");
    expect(normalizeEffect("layers")).toBe("parallax");
    expect(normalizeEffect("2.5d")).toBe("parallax");
    expect(normalizeEffect("dolly")).toBe("parallax-dolly");
    expect(normalizeEffect("rack-focus")).toBe("parallax-focus");
    expect(normalizeEffect("zero-g")).toBe("parallax-float");
    expect(normalizeEffect("sway")).toBe("parallax-tilt");
    expect(normalizeEffect("reveal")).toBe("parallax-reveal");
    expect(normalizeEffect("vscroll")).toBe("parallax-vscroll");

    // Verify natural back-to-front layer ordering
    const sorted = sortLayersBackToFront([
      { name: "image_png_layer_2.png", path: "a", downloadUrl: "u", size: 10, sha: "", mimeType: "image/png" },
      { name: "image_png_background.png", path: "b", downloadUrl: "u", size: 10, sha: "", mimeType: "image/png" },
      { name: "image_png_layer_1.png", path: "c", downloadUrl: "u", size: 10, sha: "", mimeType: "image/png" },
    ]);
    expect(sorted.map((s) => s.name)).toEqual([
      "image_png_background.png",
      "image_png_layer_1.png",
      "image_png_layer_2.png",
    ]);

    // Verify ?mode=parallax shorthand defaults & intensity/hud params
    const plxOpts = parseSlideshowOptions(new URLSearchParams("mode=parallax&intensity=1.5&hud=0"));
    expect(plxOpts.effect).toBe("parallax");
    expect(plxOpts.shuffle).toBe(false);
    expect(plxOpts.count).toBe(8);
    expect(plxOpts.intensity).toBe(1.5);
    expect(plxOpts.hud).toBe(false);

    const sampleSlides = [
      { name: "01-background.webp", mimeType: "image/webp", base64: "AAAA" },
      { name: "02-terrain.webp", mimeType: "image/webp", base64: "BBBB" },
      { name: "03-hero.webp", mimeType: "image/webp", base64: "CCCC" },
      { name: "04-hud.webp", mimeType: "image/webp", base64: "DDDD" },
    ];

    for (const effect of SLIDESHOW_EFFECTS) {
      const opts = parseSlideshowOptions(new URLSearchParams(`effect=${effect}&count=4&duration=2`));
      const svg = renderSlideshowSvg(sampleSlides, opts);
      expect(svg).toContain(`xmlns="http://www.w3.org/2000/svg"`);
      expect(svg).toContain(`@keyframes rri-${effect}`);
      expect(svg).toContain("prefers-reduced-motion");
      // Filmstrip, grid, parallax & parallax-scroll never duplicate base64 data
      expect(svg.split("AAAA").length - 1).toBe(1);
    }
  });
});

describe("new image sources and SSRF protection", () => {
  const env: Env = { CACHE_TTL_SECONDS: "600" };

  beforeEach(() => {
    clearMemoryCache();
    clearRenderCache();
  });

  it("blocks unsafe / private / non-HTTPS URLs", () => {
    expect(validatePublicImageUrl("http://example.com/a.jpg")).toBeNull();
    expect(validatePublicImageUrl("https://localhost/a.jpg")).toBeNull();
    expect(validatePublicImageUrl("https://127.0.0.1/a.jpg")).toBeNull();
    expect(validatePublicImageUrl("https://169.254.169.254/latest/meta-data")).toBeNull();
    expect(validatePublicImageUrl("https://10.0.0.1/secret.png")).toBeNull();
    expect(validatePublicImageUrl("https://[::1]/a.png")).toBeNull();
    expect(validatePublicImageUrl("https://images.example.com/pic.png")).not.toBeNull();
  });

  it("extracts HTTPS URLs from JSON, TXT, and Markdown manifests", () => {
    const jsonImgs = extractImageUrlsFromManifest(
      JSON.stringify({ images: ["https://cdn.example.com/1.jpg", "http://insecure.com/bad.jpg"] }),
    );
    expect(jsonImgs).toHaveLength(1);

    const mdImgs = extractImageUrlsFromManifest(`
# My gallery
![Space](https://cdn.example.com/space.png)
- https://cdn.example.com/forest.webp
https://127.0.0.1/blocked.png
`);
    expect(mdImgs).toHaveLength(2);
    expect(mdImgs[0].name).toBe("Space");
    expect(mdImgs[1].downloadUrl).toBe("https://cdn.example.com/forest.webp");
  });

  it("supports GitHub manifest file, Gist, Releases, and Direct URLs end-to-end", async () => {
    const mockFetch: typeof fetch = (async (input) => {
      const url = typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;

      if (url.includes("/contents/images.txt")) {
        const manifestB64 = btoa("https://cdn.example.com/m1.jpg\nhttps://cdn.example.com/m2.png\n");
        return new Response(
          JSON.stringify({ type: "file", name: "images.txt", encoding: "base64", content: manifestB64 }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }

      if (url === "https://api.github.com/gists/abcdef123456") {
        return new Response(
          JSON.stringify({
            files: {
              "list.txt": {
                filename: "list.txt",
                content: "https://cdn.example.com/g1.jpg\nhttps://cdn.example.com/g2.jpg\n",
              },
            },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }

      if (url.includes("/repos/acme/app/releases/latest")) {
        return new Response(
          JSON.stringify({
            tag_name: "v1.0.0",
            assets: [
              { name: "app.dmg", size: 50_000_000, browser_download_url: "https://github.com/acme/app/releases/download/v1.0.0/app.dmg" },
              { name: "shot.png", size: 20_000, browser_download_url: "https://github.com/acme/app/releases/download/v1.0.0/shot.png" },
            ],
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }

      return new Response(new Uint8Array([0x89, 0x50, 0x4e, 0x47]), {
        status: 200,
        headers: { "Content-Type": "image/png" },
      });
    }) as typeof fetch;

    // 1. GitHub Manifest
    const manifestRes = await handleRequest(
      new Request("https://example.workers.dev/acme/app/images.txt/list"),
      env,
      undefined,
      { fetchImpl: mockFetch },
    );
    expect(manifestRes.status).toBe(200);
    expect(manifestRes.headers.get("x-source")).toBe("github-manifest");
    expect((await manifestRes.json()) as string[]).toHaveLength(2);

    // 2. GitHub Gist
    const gistRes = await handleRequest(
      new Request("https://example.workers.dev/gist/abcdef123456?mode=slideshow&effect=none&count=2"),
      env,
      undefined,
      { fetchImpl: mockFetch },
    );
    expect(gistRes.status).toBe(200);
    expect(gistRes.headers.get("x-source")).toBe("github-gist");
    expect(gistRes.headers.get("x-slideshow-effect")).toBe("none");

    // 3. GitHub Releases
    const relRes = await handleRequest(
      new Request("https://example.workers.dev/releases/acme/app/latest/list"),
      env,
      undefined,
      { fetchImpl: mockFetch },
    );
    expect(relRes.status).toBe(200);
    expect(relRes.headers.get("x-source")).toBe("github-releases");
    const relUrls = (await relRes.json()) as string[];
    expect(relUrls).toEqual(["https://github.com/acme/app/releases/download/v1.0.0/shot.png"]);

    // 4. Direct URLs + exclude + CORS exposed headers
    const directRes = await handleRequest(
      new Request(
        "https://example.workers.dev/urls?u=https://cdn.example.com/1.png,https://cdn.example.com/2.png,https://cdn.example.com/3.png&mode=slideshow&effect=filmstrip&exclude=2.png",
      ),
      env,
      undefined,
      { fetchImpl: mockFetch },
    );
    expect(directRes.status).toBe(200);
    expect(directRes.headers.get("x-source")).toBe("direct-urls");
    expect(directRes.headers.get("x-slideshow-effect")).toBe("filmstrip");
    expect(directRes.headers.get("x-slideshow-count")).toBe("2");
    expect(directRes.headers.get("x-slideshow-images")).not.toContain("2.png");
    expect(directRes.headers.get("access-control-expose-headers")).toContain("X-Slideshow-Images");
  });

  it("supports multi-scene subdirectories for random parallax and multi-scene cycling", async () => {
    const sceneFetch: typeof fetch = (async (input) => {
      const url = typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;
      if (url.endsWith("/contents/sample_scenes")) {
        return new Response(
          JSON.stringify([
            { type: "dir", name: "scene-a", path: "sample_scenes/scene-a" },
            { type: "dir", name: "scene-b", path: "sample_scenes/scene-b" },
          ]),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      if (url.includes("/contents/sample_scenes/scene-a")) {
        return new Response(
          JSON.stringify([
            { type: "file", name: "01-bg.webp", path: "sample_scenes/scene-a/01-bg.webp", size: 5000, sha: "1", download_url: "https://raw.githubusercontent.com/acme/repo/main/a1.webp" },
            { type: "file", name: "02-fg.webp", path: "sample_scenes/scene-a/02-fg.webp", size: 5000, sha: "2", download_url: "https://raw.githubusercontent.com/acme/repo/main/a2.webp" },
          ]),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      if (url.includes("/contents/sample_scenes/scene-b")) {
        return new Response(
          JSON.stringify([
            { type: "file", name: "01-bg.webp", path: "sample_scenes/scene-b/01-bg.webp", size: 5000, sha: "3", download_url: "https://raw.githubusercontent.com/acme/repo/main/b1.webp" },
            { type: "file", name: "02-fg.webp", path: "sample_scenes/scene-b/02-fg.webp", size: 5000, sha: "4", download_url: "https://raw.githubusercontent.com/acme/repo/main/b2.webp" },
          ]),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      return new Response(new Uint8Array([0x52, 0x49, 0x46, 0x46]), {
        status: 200,
        headers: { "Content-Type": "image/webp" },
      });
    }) as typeof fetch;

    // 1. Multi-scene cycling (?scenes=2&transition=wipe)
    const multiRes = await handleRequest(
      new Request("https://example.workers.dev/acme/repo/sample_scenes?mode=parallax&scenes=2&transition=wipe&effect=dolly"),
      env,
      undefined,
      { fetchImpl: sceneFetch },
    );
    expect(multiRes.status).toBe(200);
    expect(multiRes.headers.get("x-available-scenes")).toBe("scene-a, scene-b");
    expect(multiRes.headers.get("x-parallax-scene")).toBe("scene-a, scene-b");
    expect(multiRes.headers.get("x-slideshow-count")).toBe("4");
    const svg = await multiRes.text();
    expect(svg).toContain("@keyframes rri-scene-switch");
    expect(svg).toContain("rri-scene-0");
    expect(svg).toContain("rri-scene-1");

    // 2. Single pinned scene (?scene=scene-b)
    const pinnedRes = await handleRequest(
      new Request("https://example.workers.dev/acme/repo/sample_scenes?mode=parallax&scene=scene-b"),
      env,
      undefined,
      { fetchImpl: sceneFetch },
    );
    expect(pinnedRes.status).toBe(200);
    expect(pinnedRes.headers.get("x-parallax-scene")).toBe("scene-b");

    // 3. Built-in /demo/scenes/list endpoint
    const demoList = await handleRequest(
      new Request("https://example.workers.dev/demo/scenes/list?details=1"),
      env,
    );
    expect(demoList.status).toBe(200);
    expect(demoList.headers.get("x-source")).toBe("demo-scenes");
    expect(demoList.headers.get("x-available-scenes")).toContain("blender-adventure");
    expect(((await demoList.json()) as unknown[]).length).toBe(20);
  });
});

describe("covercn v2 engines (generate, data-art, kinetic, universal FX & frames)", () => {
  const env: Env = { CACHE_TTL_SECONDS: "600" };

  beforeEach(() => {
    clearMemoryCache();
    clearRenderCache();
  });

  it("renders all 8 procedural patterns in /generate (animated & static) with FX and frames", async () => {
    const patterns = ["topo", "circuit", "grid", "bauhaus", "waves", "matrix", "stars", "mesh"];
    for (const pat of patterns) {
      const res = await handleRequest(
        new Request(
          `https://example.workers.dev/generate?pattern=${pat}&theme=mint&title=covercn&subtitle=Edge+SVG&badge=v2.0&fx=fireflies,grain&frame=blueprint`,
        ),
        env,
      );
      expect(res.status).toBe(200);
      expect(res.headers.get("content-type")).toContain("image/svg+xml");
      expect(res.headers.get("x-source")).toBe("generate");
      const svg = await res.text();
      expect(svg).toContain("<svg");
      expect(svg).toContain("covercn");
      expect(svg).toContain("ccn-firefly");
      expect(svg).toContain("ccn-grain-flt");
      expect(svg).toContain("900×360px");
    }

    // Static mode (?animate=0) omits pattern animation keyframes
    const staticRes = await handleRequest(
      new Request("https://example.workers.dev/gen?pattern=topo&animate=0&title=Static+Cover"),
      env,
    );
    expect(staticRes.status).toBe(200);
    const staticSvg = await staticRes.text();
    expect(staticSvg).not.toContain("@keyframes ccn-topo-dash");
    expect(staticSvg).toContain("Static Cover");
  });

  it("renders live GitHub repo data-art (skyline, strata, seed) and /stats JSON with 202 fallback", async () => {
    const mockFetch: typeof fetch = (async (input) => {
      const u = typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;
      if (u.endsWith("/repos/acme/awesome")) {
        return new Response(
          JSON.stringify({
            description: "Awesome edge toolkit",
            stargazers_count: 1520,
            forks_count: 84,
            open_issues_count: 5,
            language: "TypeScript",
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      if (u.endsWith("/languages")) {
        return new Response(JSON.stringify({ TypeScript: 80000, CSS: 15000, HTML: 5000 }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }
      if (u.endsWith("/stats/commit_activity")) {
        // Simulate GitHub's 202 Accepted computing state to verify graceful fallback
        return new Response("{}", { status: 202 });
      }
      if (u.endsWith("/releases/latest")) {
        return new Response(JSON.stringify({ tag_name: "v2.4.0" }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }
      return new Response("Not found", { status: 404 });
    }) as typeof fetch;

    for (const style of ["skyline", "strata", "seed"]) {
      const res = await handleRequest(
        new Request(`https://example.workers.dev/data/acme/awesome?style=${style}&fx=snow&frame=window`),
        env,
        undefined,
        { fetchImpl: mockFetch },
      );
      expect(res.status).toBe(200);
      expect(res.headers.get("x-source")).toBe("github-data");
      const svg = await res.text();
      expect(svg).toContain("awesome");
      expect(svg).toContain("v2.4.0");
      expect(svg).toContain("ccn-snow-flake");
    }

    const statsRes = await handleRequest(
      new Request("https://example.workers.dev/data/acme/awesome/stats"),
      env,
      undefined,
      { fetchImpl: mockFetch },
    );
    expect(statsRes.status).toBe(200);
    expect(statsRes.headers.get("x-cache")).toBe("HIT-MEMORY");
    const stats = (await statsRes.json()) as { stars: number; weeklyCommits: number[] };
    expect(stats.stars).toBe(1520);
    expect(stats.weeklyCommits.length).toBe(52);
  });

  it("renders kinetic terminal and headline covers at /kinetic", async () => {
    const termRes = await handleRequest(
      new Request("https://example.workers.dev/kinetic?style=terminal&cmd=bunx+covercn+init&lines=OK+1|OK+2"),
      env,
    );
    expect(termRes.status).toBe(200);
    expect(termRes.headers.get("x-source")).toBe("kinetic");
    const termSvg = await termRes.text();
    expect(termSvg).toContain("bunx covercn init");
    expect(termSvg).toContain("OK 1");
    expect(termSvg).toContain("ccn-cmd-reveal");

    const hlRes = await handleRequest(
      new Request("https://example.workers.dev/kinetic?style=headline&lines=Fast.|Clean.|Edge.&fx=sheen"),
      env,
    );
    expect(hlRes.status).toBe(200);
    const hlSvg = await hlRes.text();
    expect(hlSvg).toContain("Fast.");
    expect(hlSvg).toContain("Edge.");
    expect(hlSvg).toContain("ccn-sheen-beam");
  });

  it("wraps single-image responses in SVG when ?fx= or ?frame= is supplied", async () => {
    const mockFetch: typeof fetch = (async () =>
      new Response(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a]), {
        status: 200,
        headers: { "Content-Type": "image/png" },
      })) as unknown as typeof fetch;

    const res = await handleRequest(
      new Request(
        "https://example.workers.dev/urls?url=https://cdn.example.com/hero.png&fx=rain,crt,duotone,glitch,halftone&frame=film",
      ),
      env,
      undefined,
      { fetchImpl: mockFetch },
    );
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("image/svg+xml");
    const svg = await res.text();
    expect(svg).toContain("ccn-rain-drop");
    expect(svg).toContain("ccn-crt-pat");
    expect(svg).toContain("ccn-duotone");
    expect(svg).toContain("ccn-fx-glitch");
    expect(svg).toContain("ccn-halftone-pat");
  });

  it("serves SPA HTML cleanly at /showcase", async () => {
    const res = await handleRequest(new Request("https://example.workers.dev/showcase"), env);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("text/html");
  });
});

describe("security hardening & render cache", () => {
  const env: Env = { CACHE_TTL_SECONDS: "600" };
  const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47]);

  beforeEach(() => {
    clearMemoryCache();
    clearRenderCache();
  });

  it("adds a strict CSP and nosniff to rendered SVGs", async () => {
    const res = await handleRequest(new Request("https://example.workers.dev/generate"), env);
    expect(res.headers.get("content-type")).toContain("image/svg+xml");
    expect(res.headers.get("content-security-policy")).toContain("sandbox");
    expect(res.headers.get("content-security-policy")).toContain("default-src 'none'");
    expect(res.headers.get("x-content-type-options")).toBe("nosniff");
  });

  it("sandboxes third-party SVGs passed through the image proxy", async () => {
    const fetchImpl: typeof fetch = (async () =>
      new Response('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>', {
        status: 200,
        headers: { "Content-Type": "image/svg+xml" },
      })) as unknown as typeof fetch;
    const res = await handleRequest(
      new Request("https://example.workers.dev/urls?u=https://evil.example.com/x.svg"),
      env,
      undefined,
      { fetchImpl, edgeCache: null },
    );
    expect(res.status).toBe(200);
    expect(res.headers.get("content-security-policy")).toContain("sandbox");
  });

  it("blocks redirects to private hosts but follows public ones", async () => {
    const calls: string[] = [];
    const fetchImpl: typeof fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      calls.push(url);
      expect(init?.redirect).toBe("manual");
      if (url === "https://cdn.example.com/to-metadata.png") {
        return new Response(null, { status: 302, headers: { Location: "https://169.254.169.254/latest/meta-data" } });
      }
      if (url === "https://cdn.example.com/to-public.png") {
        return new Response(null, { status: 301, headers: { Location: "/final.png" } });
      }
      if (url === "https://cdn.example.com/final.png") {
        return new Response(PNG, { status: 200, headers: { "Content-Type": "image/png" } });
      }
      return new Response("nope", { status: 404 });
    }) as unknown as typeof fetch;

    const blocked = await handleRequest(
      new Request("https://example.workers.dev/urls?u=https://cdn.example.com/to-metadata.png"),
      env,
      undefined,
      { fetchImpl, edgeCache: null },
    );
    expect(blocked.status).toBe(502);
    expect(calls).not.toContain("https://169.254.169.254/latest/meta-data");

    const ok = await handleRequest(
      new Request("https://example.workers.dev/urls?u=https://cdn.example.com/to-public.png"),
      env,
      undefined,
      { fetchImpl, edgeCache: null },
    );
    expect(ok.status).toBe(200);
    expect(ok.headers.get("content-type")).toBe("image/png");
    expect(calls).toContain("https://cdn.example.com/final.png");
  });

  it("rate limits upstream routes per IP and skips local routes", async () => {
    const keys: string[] = [];
    const limitedEnv: Env = {
      ...env,
      RATE_LIMITER: {
        limit: async ({ key }: { key: string }) => {
          keys.push(key);
          return { success: false };
        },
      } as RateLimit,
    };
    const { fn } = createMockFetch();
    const headers = { "cf-connecting-ip": "203.0.113.7" };

    const limited = await handleRequest(
      new Request("https://example.workers.dev/agmmnn/random-repo-img/sample_imgs", { headers }),
      limitedEnv,
      undefined,
      { fetchImpl: fn, edgeCache: null },
    );
    expect(limited.status).toBe(429);
    expect(limited.headers.get("retry-after")).toBe("60");
    expect(keys).toEqual(["203.0.113.7"]);

    const procedural = await handleRequest(
      new Request("https://example.workers.dev/generate", { headers }),
      limitedEnv,
    );
    expect(procedural.status).toBe(200);
    expect(keys).toHaveLength(1);
  });

  it("gives Camo-identified requests a higher per-IP bucket, never an exemption", async () => {
    const mainKeys: string[] = [];
    const camoKeys: string[] = [];
    let camoAllowed = true;
    const limiterEnv: Env = {
      ...env,
      RATE_LIMITER: {
        limit: async ({ key }: { key: string }) => {
          mainKeys.push(key);
          return { success: true };
        },
      } as RateLimit,
      CAMO_RATE_LIMITER: {
        limit: async ({ key }: { key: string }) => {
          camoKeys.push(key);
          return { success: camoAllowed };
        },
      } as RateLimit,
    };
    const { fn } = createMockFetch();
    const camoHeaders = { "cf-connecting-ip": "198.51.100.1", "user-agent": "github-camo (876de43e)" };
    const url = "https://example.workers.dev/agmmnn/random-repo-img/sample_imgs?index=0";

    const ok = await handleRequest(new Request(url, { headers: camoHeaders }), limiterEnv, undefined, {
      fetchImpl: fn,
      edgeCache: null,
    });
    expect(ok.status).toBe(200);
    expect(camoKeys).toEqual(["camo:198.51.100.1"]);
    expect(mainKeys).toHaveLength(0);

    camoAllowed = false;
    const spoofed = await handleRequest(new Request(url, { headers: camoHeaders }), limiterEnv, undefined, {
      fetchImpl: fn,
      edgeCache: null,
    });
    expect(spoofed.status).toBe(429);

    // Without a dedicated binding, Camo falls back to the main limiter, still per IP
    const fallbackEnv: Env = { ...limiterEnv, CAMO_RATE_LIMITER: undefined };
    await handleRequest(new Request(url, { headers: camoHeaders }), fallbackEnv, undefined, {
      fetchImpl: fn,
      edgeCache: null,
    });
    expect(mainKeys).toEqual(["camo:198.51.100.1"]);
  });

  it("ignores ?nocache for Camo-identified requests", async () => {
    const { fn, calls } = createMockFetch();
    const url = "https://example.workers.dev/agmmnn/random-repo-img/sample_imgs?mode=slideshow&count=2";
    const camoHeaders = { "user-agent": "github-camo (876de43e)" };

    const first = await handleRequest(new Request(url), env, undefined, { fetchImpl: fn, edgeCache: null });
    expect(first.headers.get("x-render-cache")).toBe("MISS");
    const imageCalls = () => calls.filter((c) => !c.startsWith("https://api.github.com/meta")).length;
    const callsAfterFirst = imageCalls();

    const camo = await handleRequest(new Request(`${url}&nocache=1`, { headers: camoHeaders }), env, undefined, {
      fetchImpl: fn,
      edgeCache: null,
    });
    expect(camo.headers.get("x-render-cache")).toBe("HIT-MEMORY");
    expect(imageCalls()).toBe(callsAfterFirst);
  });

  it("serves repeated slideshow renders from the render cache", async () => {
    const { fn, calls } = createMockFetch();
    const url = "https://example.workers.dev/agmmnn/random-repo-img/sample_imgs?mode=slideshow&count=2&effect=fade";

    const first = await handleRequest(new Request(url), env, undefined, { fetchImpl: fn, edgeCache: null });
    expect(first.status).toBe(200);
    expect(first.headers.get("x-render-cache")).toBe("MISS");
    const firstBody = await first.text();
    const callsAfterFirst = calls.length;

    // Same params in a different order hit the same entry
    const second = await handleRequest(
      new Request("https://example.workers.dev/agmmnn/random-repo-img/sample_imgs?effect=fade&count=2&mode=slideshow"),
      env,
      undefined,
      { fetchImpl: fn, edgeCache: null },
    );
    expect(second.headers.get("x-render-cache")).toBe("HIT-MEMORY");
    expect(second.headers.get("content-security-policy")).toContain("sandbox");
    expect(second.headers.get("cache-control")).toContain("no-cache");
    expect(await second.text()).toBe(firstBody);
    expect(calls.length).toBe(callsAfterFirst);

    const bypass = await handleRequest(new Request(`${url}&nocache=1`), env, undefined, {
      fetchImpl: fn,
      edgeCache: null,
    });
    expect(bypass.headers.get("x-render-cache")).toBe("MISS");
    expect(calls.length).toBeGreaterThan(callsAfterFirst);
  });

  it("does not cache when the TTL is 0 or for random single-image responses", async () => {
    const { fn } = createMockFetch();
    const single = await handleRequest(
      new Request("https://example.workers.dev/agmmnn/random-repo-img/sample_imgs?index=0"),
      env,
      undefined,
      { fetchImpl: fn, edgeCache: null },
    );
    expect(single.headers.get("x-render-cache")).toBeNull();

    const noTtlEnv: Env = { ...env, RENDER_CACHE_TTL_SECONDS: "0" };
    const url = "https://example.workers.dev/agmmnn/random-repo-img/sample_imgs?mode=slideshow&count=2";
    await handleRequest(new Request(url), noTtlEnv, undefined, { fetchImpl: fn, edgeCache: null });
    const again = await handleRequest(new Request(url), noTtlEnv, undefined, { fetchImpl: fn, edgeCache: null });
    expect(again.headers.get("x-render-cache")).toBeNull();
  });
});

describe("Camo source-IP verification", () => {
  const META = {
    hooks: ["192.30.252.0/22"],
    web: ["140.82.112.0/20", "2a0a:a440::/29"],
    api: ["185.199.108.0/22"],
    actions: ["4.148.0.0/16"],
  };
  const camoUa = "github-camo (876de43e)";

  function metaFetch() {
    const calls: string[] = [];
    const fn: typeof fetch = (async (input: RequestInfo | URL) => {
      const url = String(input instanceof Request ? input.url : input);
      calls.push(url);
      if (url === "https://api.github.com/meta") {
        return new Response(JSON.stringify(META), { status: 200 });
      }
      return new Response(new Uint8Array([0xff, 0xd8]), { status: 200, headers: { "Content-Type": "image/jpeg" } });
    }) as unknown as typeof fetch;
    return { fn, calls };
  }

  function limiterEnv(mode: string) {
    const mainKeys: string[] = [];
    const camoKeys: string[] = [];
    const env: Env = {
      CACHE_TTL_SECONDS: "600",
      CAMO_IP_VERIFY: mode,
      RATE_LIMITER: { limit: async ({ key }: { key: string }) => (mainKeys.push(key), { success: true }) } as RateLimit,
      CAMO_RATE_LIMITER: { limit: async ({ key }: { key: string }) => (camoKeys.push(key), { success: true }) } as RateLimit,
    };
    return { env, mainKeys, camoKeys };
  }

  const req = (ip: string) =>
    new Request("https://example.workers.dev/urls?u=https://cdn.example.com/a.jpg", {
      headers: { "user-agent": camoUa, "cf-connecting-ip": ip },
    });

  beforeEach(() => {
    clearMemoryCache();
    clearRenderCache();
    clearGitHubIpCache();
    clearCamoLogDedupe();
  });

  it("matches IPv4 and IPv6 CIDRs", () => {
    const ranges = ["140.82.112.0/20", "2a0a:a440::/29", "10.0.0.1"].map((c) => parseCidr(c)!);
    expect(ipInRanges("140.82.115.7", ranges)).toBe(true);
    expect(ipInRanges("140.82.128.1", ranges)).toBe(false);
    expect(ipInRanges("2a0a:a447:ffff::1", ranges)).toBe(true);
    expect(ipInRanges("2a0a:a448::1", ranges)).toBe(false);
    expect(ipInRanges("10.0.0.1", ranges)).toBe(true);
    expect(ipInRanges("not-an-ip", ranges)).toBe(false);
    expect(parseCidr("1.2.3.4/33")).toBeNull();
  });

  it("observe mode logs the check but still treats spoofed Camo as Camo", async () => {
    const { fn, calls } = metaFetch();
    const { env, mainKeys, camoKeys } = limiterEnv("observe");
    const logs: string[] = [];
    const orig = console.log;
    console.log = (msg: string) => logs.push(msg);
    try {
      await handleRequest(req("203.0.113.9"), env, undefined, { fetchImpl: fn, edgeCache: null });
      await handleRequest(req("140.82.115.7"), env, undefined, { fetchImpl: fn, edgeCache: null });
    } finally {
      console.log = orig;
    }
    expect(camoKeys).toEqual(["camo:203.0.113.9", "camo:140.82.115.7"]);
    expect(mainKeys).toHaveLength(0);
    const events = logs.map((l) => JSON.parse(l) as { event: string; ip: string; verified: boolean });
    expect(events).toEqual([
      { event: "camo_ip_check", ip: "203.0.113.9", verified: false, mode: "observe" },
      { event: "camo_ip_check", ip: "140.82.115.7", verified: true, mode: "observe" },
    ] as never);
    // Ranges are fetched once and reused
    expect(calls.filter((c) => c === "https://api.github.com/meta")).toHaveLength(1);
  });

  it("enforce mode treats non-GitHub Camo User-Agents as normal traffic", async () => {
    const { fn } = metaFetch();
    const { env, mainKeys, camoKeys } = limiterEnv("enforce");
    const orig = console.log;
    console.log = () => {};
    try {
      await handleRequest(req("203.0.113.9"), env, undefined, { fetchImpl: fn, edgeCache: null });
      await handleRequest(req("140.82.115.7"), env, undefined, { fetchImpl: fn, edgeCache: null });
    } finally {
      console.log = orig;
    }
    expect(mainKeys).toEqual(["203.0.113.9"]);
    expect(camoKeys).toEqual(["camo:140.82.115.7"]);
  });

  it("enforce mode fails open when GitHub's ranges can't be loaded", async () => {
    const fn: typeof fetch = (async (input: RequestInfo | URL) =>
      String(input).startsWith("https://api.github.com/meta")
        ? new Response("down", { status: 503 })
        : new Response(new Uint8Array([0xff]), { status: 200, headers: { "Content-Type": "image/jpeg" } })) as unknown as typeof fetch;
    const { env, mainKeys, camoKeys } = limiterEnv("enforce");
    const orig = console.log;
    console.log = () => {};
    try {
      await handleRequest(req("203.0.113.9"), env, undefined, { fetchImpl: fn, edgeCache: null });
    } finally {
      console.log = orig;
    }
    expect(camoKeys).toEqual(["camo:203.0.113.9"]);
    expect(mainKeys).toHaveLength(0);
  });
});

describe("repo folder tree", () => {
  const env: Env = { CACHE_TTL_SECONDS: "600" };

  beforeEach(() => {
    clearMemoryCache();
    clearRepoTreeCache();
    clearRenderCache();
  });

  it("summarizes image folders and spots scene roots", () => {
    const folders = summarizeTree(
      [
        { path: "README.md", type: "blob", size: 10 },
        { path: "logo.png", type: "blob", size: 5 },
        { path: "art/scenes/a/01-bg.webp", type: "blob", size: 100 },
        { path: "art/scenes/a/02-fg.webp", type: "blob", size: 50 },
        { path: "art/scenes/b/01-bg.webp", type: "blob", size: 70 },
        { path: "art/scenes", type: "tree" },
        { path: "docs/notes.txt", type: "blob", size: 1 },
      ],
      (p) => `raw:${p}`,
    );
    expect(folders.map((f) => f.path)).toEqual(["", "art/scenes", "art/scenes/a", "art/scenes/b"]);
    const root = folders.find((f) => f.path === "art/scenes")!;
    expect(root.scenes).toBe(2);
    expect(root.images).toBe(0);
    const a = folders.find((f) => f.path === "art/scenes/a")!;
    expect(a.images).toBe(2);
    expect(a.bytes).toBe(150);
    expect(a.previews).toEqual(["raw:art/scenes/a/01-bg.webp", "raw:art/scenes/a/02-fg.webp"]);
  });

  it("serves /tree/:owner/:repo from GitHub's tree, meta and branches", async () => {
    const calls: string[] = [];
    const fetchImpl = (async (input: RequestInfo | URL) => {
      const url = String(input);
      calls.push(url);
      if (url.endsWith("/repos/me/site")) {
        return Response.json({ default_branch: "main", description: "hi", owner: { avatar_url: "https://avatars/me" } });
      }
      if (url.includes("/branches")) return Response.json([{ name: "main" }, { name: "dev" }]);
      if (url.includes("/git/trees/main")) {
        return Response.json({ tree: [{ path: "img/a.png", type: "blob", size: 3 }], truncated: false });
      }
      return new Response("nope", { status: 404 });
    }) as typeof fetch;

    const res = await handleRequest(new Request("https://example.workers.dev/tree/me/site"), env, undefined, { fetchImpl });
    expect(res.status).toBe(200);
    const body = (await res.json()) as { ref: string; branches: string[]; avatarUrl: string; folders: { path: string; previews: string[] }[] };
    expect(body.ref).toBe("main");
    expect(body.branches).toEqual(["main", "dev"]);
    expect(body.avatarUrl).toBe("https://avatars/me");
    expect(body.folders).toEqual([
      expect.objectContaining({ path: "img", images: 1, previews: ["https://raw.githubusercontent.com/me/site/main/img/a.png"] }),
    ]);

    const again = await handleRequest(new Request("https://example.workers.dev/tree/me/site"), env, undefined, { fetchImpl });
    expect(again.headers.get("X-Cache")).toBe("HIT-MEMORY");
    expect(calls.length).toBe(3);
  });

  it("rejects bad refs and reports missing repos", async () => {
    const bad = await handleRequest(new Request("https://example.workers.dev/tree/me/site?ref=../x"), env);
    expect(bad.status).toBe(400);
    const fetchImpl = (async () => new Response("", { status: 404 })) as unknown as typeof fetch;
    const missing = await handleRequest(new Request("https://example.workers.dev/tree/me/none"), env, undefined, { fetchImpl });
    expect(missing.status).toBe(404);
  });
});

describe("layered scene transitions", () => {
  const slide = (name: string) => ({ name, mimeType: "image/png", base64: "AA==" });
  const scene = (name: string) => ({
    name,
    slides: [slide("01-bg.png"), slide("02-mid.png"), slide("03-front.png"), slide("04-hud.png")],
  });
  const render = (transition: string, count = 3) =>
    renderMultiSceneParallaxSvg(
      Array.from({ length: count }, (_, i) => scene(`s${i}`)),
      parseSlideshowOptions(new URLSearchParams(`mode=parallax&transition=${transition}&w=800&h=400`)),
    );

  it("defaults to relay and accepts truck, push and varied", () => {
    expect(parseSlideshowOptions(new URLSearchParams("mode=parallax")).sceneTransition).toBe("relay");
    for (const t of ["truck", "push", "sweep", "drop", "focus", "varied"] as const) {
      expect(parseSlideshowOptions(new URLSearchParams(`transition=${t}`)).sceneTransition).toBe(t);
    }
    expect(parseSlideshowOptions(new URLSearchParams("transition=pan")).sceneTransition).toBe("truck");
    expect(parseSlideshowOptions(new URLSearchParams("transition=rack-focus")).sceneTransition).toBe("focus");
  });

  it("draws backdrops, then objects, then overlays across all scenes", () => {
    const svg = render("relay");
    const order = [...svg.matchAll(/class="rri-t rri-ts(\d) rri-t\d-(\d)"/g)].map((m) => `${m[1]}:${m[2]}`);
    expect(order).toEqual(["0:0", "1:0", "2:0", "0:1", "0:2", "1:1", "1:2", "2:1", "2:2", "0:3", "1:3", "2:3"]);
    expect(svg).not.toContain("rri-scene-switch");
  });

  it("writes rising keyframes that loop back to the first scene", () => {
    for (const t of ["relay", "truck", "push", "sweep", "drop", "focus", "varied"]) {
      const svg = render(t, t === "varied" ? 4 : 3);
      const blocks = [...svg.matchAll(/@keyframes (rri-t\d-\d) \{([^}]*\}[^@]*?)\n\}/g)];
      expect(blocks.length).toBe(t === "varied" ? 16 : 12);
      for (const [, name, body] of blocks) {
        const pcts = [...body.matchAll(/([\d.]+)% \{/g)].map((m) => Number(m[1]));
        expect(pcts[0]).toBe(0);
        expect(pcts[pcts.length - 1]).toBe(100);
        for (let i = 1; i < pcts.length; i++) expect(pcts[i]).toBeGreaterThan(pcts[i - 1]);
        // Scene 0 is fully on stage at the first frame, the others are hidden.
        const firstOpacity = Number(/0% \{ opacity: ([\d.]+)/.exec(body)![1]);
        expect(firstOpacity).toBe(name.startsWith("rri-t0-") ? 1 : 0);
      }
    }
  });

  it("adds blur only for rack focus and clipping only for the sweep", () => {
    expect(render("focus")).toContain("filter: blur(");
    expect(render("sweep")).toContain("clip-path: inset(");
    expect(render("relay")).not.toContain("filter: blur(");
    expect(render("relay")).not.toContain("clip-path: inset(");
    // The sweep's nearest object travels across the frame instead of being clipped.
    expect(render("sweep")).toMatch(/translate\(760px, 0px\)/);
  });

  it("keeps the old whole-scene transitions working", () => {
    expect(render("fade")).toContain("rri-scene-switch");
    expect(render("wipe")).toContain("clip-path");
  });
});

describe("exclude by extension", () => {
  const img = (name: string) => ({ name, downloadUrl: `https://x/${name}`, size: 1 }) as never;
  const list = [img("a.png"), img("logo.svg"), img("b.webp"), img("icon.SVG")];

  it("drops whole file types from exclude_ext and *.ext", () => {
    for (const q of ["exclude_ext=svg", "exclude_ext=.svg", "exclude=*.svg", "exclude-ext=SVG"]) {
      const names = filterExcluded(list, parseExcludeSet(new URLSearchParams(q))).map((i: { name: string }) => i.name);
      expect(names).toEqual(["a.png", "b.webp"]);
    }
  });

  it("combines with name excludes and never empties the pool", () => {
    const set = parseExcludeSet(new URLSearchParams("exclude=a.png&exclude_ext=svg"));
    expect(filterExcluded(list, set).map((i: { name: string }) => i.name)).toEqual(["b.webp"]);
    const all = parseExcludeSet(new URLSearchParams("exclude_ext=png,svg,webp"));
    expect(filterExcluded(list, all).length).toBe(4);
  });
});
