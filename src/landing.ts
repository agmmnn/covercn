function escapeHtml(str: string): string {
  return str
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function renderLandingPage(origin: string): string {
  const safeOrigin = escapeHtml(origin.replace(/\/+$/, ""));
  const sampleSingle = `${safeOrigin}/agmmnn/random-repo-img/sample_imgs`;
  const sampleSlideshow = `${safeOrigin}/agmmnn/random-repo-img/sample_imgs?mode=slideshow&amp;count=4&amp;duration=3&amp;effect=fade`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>🧤 random-repo-img — Edge Random Image &amp; Slideshow for GitHub READMEs</title>
  <style>
    :root {
      color-scheme: dark;
      --bg: #0b0f14;
      --surface: #121821;
      --surface-2: #18202c;
      --border: #253041;
      --text: #e6edf3;
      --muted: #8b949e;
      --accent: #3fb950;
      --accent-soft: rgba(63, 185, 80, 0.14);
      --blue: #58a6ff;
      --mono: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      --sans: -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: var(--sans);
      background: radial-gradient(circle at top center, #142230 0%, var(--bg) 52%);
      color: var(--text);
      line-height: 1.55;
      min-height: 100vh;
    }
    .wrap {
      max-width: 920px;
      margin: 0 auto;
      padding: 40px 20px 72px;
    }
    header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 16px;
      margin-bottom: 32px;
    }
    .brand {
      display: flex;
      align-items: center;
      gap: 12px;
    }
    .brand-icon { font-size: 32px; }
    h1 { margin: 0; font-size: 26px; letter-spacing: -0.02em; }
    .sub { margin: 4px 0 0; color: var(--muted); font-size: 14px; }
    .gh-link {
      color: var(--text);
      text-decoration: none;
      font-size: 13px;
      font-weight: 500;
      padding: 8px 14px;
      border: 1px solid var(--border);
      border-radius: 8px;
      background: var(--surface);
      white-space: nowrap;
      transition: border-color 0.15s ease;
    }
    .gh-link:hover { border-color: var(--blue); }
    .card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 14px;
      padding: 22px;
      margin-bottom: 20px;
    }
    .row {
      display: flex;
      gap: 10px;
      flex-wrap: wrap;
    }
    input[type="text"], input[type="number"], select {
      background: var(--surface-2);
      border: 1px solid var(--border);
      border-radius: 8px;
      color: var(--text);
      padding: 10px 12px;
      font-size: 14px;
      outline: none;
    }
    input[type="text"]:focus, input[type="number"]:focus, select:focus {
      border-color: var(--blue);
    }
    .url-input { flex: 1; min-width: 240px; font-family: var(--mono); font-size: 13px; }
    .btn {
      background: var(--accent);
      color: #061309;
      border: none;
      border-radius: 8px;
      padding: 10px 16px;
      font-size: 14px;
      font-weight: 600;
      cursor: pointer;
      transition: opacity 0.15s ease;
    }
    .btn:hover { opacity: 0.9; }
    .btn-ghost {
      background: var(--surface-2);
      color: var(--text);
      border: 1px solid var(--border);
      font-weight: 500;
    }
    .tabs {
      display: inline-flex;
      background: var(--surface-2);
      border: 1px solid var(--border);
      border-radius: 10px;
      padding: 4px;
      margin: 16px 0;
    }
    .tab {
      background: transparent;
      border: none;
      color: var(--muted);
      padding: 7px 14px;
      border-radius: 7px;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
    }
    .tab.active {
      background: var(--accent-soft);
      color: var(--accent);
    }
    .opts {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
      gap: 12px;
      margin-bottom: 16px;
    }
    .opts.hidden { display: none; }
    label.field {
      display: flex;
      flex-direction: column;
      gap: 5px;
      font-size: 12px;
      color: var(--muted);
    }
    .checks {
      display: flex;
      gap: 16px;
      flex-wrap: wrap;
      align-items: center;
      grid-column: 1 / -1;
      font-size: 13px;
      color: var(--text);
    }
    .checks label { display: flex; align-items: center; gap: 6px; cursor: pointer; }
    .snippet-group { display: grid; gap: 10px; }
    .snippet {
      display: flex;
      align-items: center;
      gap: 10px;
      background: var(--surface-2);
      border: 1px solid var(--border);
      border-radius: 9px;
      padding: 10px 12px;
    }
    .snippet-label {
      font-size: 11px;
      font-weight: 700;
      text-transform: uppercase;
      color: var(--muted);
      width: 72px;
      flex-shrink: 0;
    }
    .snippet code {
      flex: 1;
      font-family: var(--mono);
      font-size: 12px;
      color: var(--blue);
      overflow-x: auto;
      white-space: nowrap;
    }
    .copy-btn {
      background: transparent;
      border: 1px solid var(--border);
      color: var(--text);
      border-radius: 6px;
      padding: 5px 10px;
      font-size: 12px;
      cursor: pointer;
      flex-shrink: 0;
    }
    .copy-btn:hover { border-color: var(--accent); color: var(--accent); }
    .preview-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 14px;
    }
    .preview-head h2 { margin: 0; font-size: 16px; }
    .preview-frame {
      background: #070a0e;
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 12px;
      display: flex;
      justify-content: center;
      align-items: center;
      min-height: 220px;
      overflow: hidden;
    }
    .preview-frame img {
      max-width: 100%;
      height: auto;
      border-radius: 8px;
      display: block;
    }
    .hint {
      font-size: 12px;
      color: var(--muted);
      margin-top: 8px;
    }
    .err { color: #f85149; font-size: 13px; margin-top: 8px; display: none; }
    .grid-2 {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
      gap: 14px;
      font-size: 13px;
      color: var(--muted);
    }
    .grid-2 code {
      font-family: var(--mono);
      color: var(--text);
      background: var(--surface-2);
      padding: 2px 6px;
      border-radius: 5px;
      font-size: 12px;
    }
  </style>
</head>
<body>
  <div class="wrap">
    <header>
      <div class="brand">
        <span class="brand-icon">🧤</span>
        <div>
          <h1>random-repo-img</h1>
          <p class="sub">Edge-fast random image &amp; animated SVG slideshow for GitHub READMEs.</p>
        </div>
      </div>
      <a class="gh-link" href="https://github.com/agmmnn/random-repo-img" target="_blank" rel="noreferrer">GitHub Repo ↗</a>
    </header>

    <section class="card">
      <div class="row">
        <input
          id="repoInput"
          class="url-input"
          type="text"
          value="https://github.com/agmmnn/random-repo-img/tree/master/sample_imgs"
          placeholder="https://github.com/owner/repo/tree/main/folder  or  owner/repo/folder"
        />
        <button id="buildBtn" class="btn" type="button">Generate</button>
      </div>
      <div id="errBox" class="err"></div>

      <div class="tabs" role="tablist">
        <button class="tab active" data-mode="slideshow" type="button">✨ Animated SVG Slideshow</button>
        <button class="tab" data-mode="single" type="button">🖼️ Single Random Image</button>
      </div>

      <div id="slideshowOpts" class="opts">
        <label class="field">
          Effect
          <select id="optEffect">
            <option value="fade" selected>Crossfade (fade)</option>
            <option value="kenburns">Ken Burns (kenburns)</option>
            <option value="slide">Horizontal Slide (slide)</option>
          </select>
        </label>
        <label class="field">
          Slides (2–8)
          <input id="optCount" type="number" min="2" max="8" value="4" />
        </label>
        <label class="field">
          Seconds / slide
          <input id="optDuration" type="number" min="1" max="15" value="3" />
        </label>
        <label class="field">
          Width (px)
          <input id="optWidth" type="number" min="160" max="1920" value="800" />
        </label>
        <label class="field">
          Height (px)
          <input id="optHeight" type="number" min="90" max="1080" value="450" />
        </label>
        <label class="field">
          Fit
          <select id="optFit">
            <option value="cover" selected>Cover (crop)</option>
            <option value="contain">Contain (fit)</option>
          </select>
        </label>
        <div class="checks">
          <label><input id="optBar" type="checkbox" checked /> Progress bar</label>
          <label><input id="optDots" type="checkbox" checked /> Indicator dots</label>
          <label><input id="optCaption" type="checkbox" /> Filename caption</label>
        </div>
      </div>

      <div class="snippet-group">
        <div class="snippet">
          <span class="snippet-label">URL</span>
          <code id="outUrl">${sampleSlideshow}</code>
          <button class="copy-btn" data-target="outUrl" type="button">Copy</button>
        </div>
        <div class="snippet">
          <span class="snippet-label">Markdown</span>
          <code id="outMd">![random-repo-img](${sampleSlideshow})</code>
          <button class="copy-btn" data-target="outMd" type="button">Copy</button>
        </div>
        <div class="snippet">
          <span class="snippet-label">HTML</span>
          <code id="outHtml">&lt;img src=&quot;${sampleSlideshow}&quot; alt=&quot;random-repo-img&quot; /&gt;</code>
          <button class="copy-btn" data-target="outHtml" type="button">Copy</button>
        </div>
      </div>
    </section>

    <section class="card">
      <div class="preview-head">
        <h2>Live Preview</h2>
        <button id="refreshBtn" class="btn btn-ghost" type="button">↻ Roll Again</button>
      </div>
      <div class="preview-frame">
        <img id="previewImg" src="${sampleSlideshow}" alt="Live preview" />
      </div>
      <p class="hint">
        Single mode streams raw bytes with zero re-encoding. Slideshow mode embeds selected images in a self-contained CSS-animated SVG compatible with GitHub READMEs (Camo proxy).
      </p>
    </section>

    <section class="card">
      <div class="grid-2">
        <div>
          <strong>Single random image</strong><br />
          <code>${safeOrigin}/owner/repo/folder</code><br />
          Supports nested paths, optional <code>?ref=branch</code>, and <code>?redirect=1</code>.
        </div>
        <div>
          <strong>Animated SVG slideshow</strong><br />
          <code>${safeOrigin}/owner/repo/folder?mode=slideshow</code><br />
          Options: <code>effect</code>, <code>count</code>, <code>duration</code>, <code>w</code>, <code>h</code>, <code>fit</code>, <code>radius</code>, <code>bar</code>, <code>dots</code>, <code>caption</code>.
        </div>
        <div>
          <strong>JSON folder listing</strong><br />
          <code>${safeOrigin}/owner/repo/folder/list</code><br />
          Add <code>?details=1</code> for file sizes and MIME types.
        </div>
        <div>
          <strong>Legacy Fly.io endpoint</strong><br />
          Example: <code>${sampleSingle}</code><br />
          100% URL-compatible with v1.
        </div>
      </div>
    </section>
  </div>

  <script>
    const origin = window.location.origin;
    let mode = "slideshow";

    const repoInput = document.getElementById("repoInput");
    const errBox = document.getElementById("errBox");
    const slideshowOpts = document.getElementById("slideshowOpts");
    const outUrl = document.getElementById("outUrl");
    const outMd = document.getElementById("outMd");
    const outHtml = document.getElementById("outHtml");
    const previewImg = document.getElementById("previewImg");

    function parseTarget(raw) {
      const value = raw.trim().replace(/\\/+$/, "");
      if (!value) return null;

      if (value.startsWith("http://") || value.startsWith("https://")) {
        try {
          const u = new URL(value);
          if (u.hostname !== "github.com" && u.hostname !== "www.github.com") return null;
          const parts = u.pathname.split("/").filter(Boolean);
          if (parts.length < 2) return null;
          const [owner, repo, ...rest] = parts;
          if (rest[0] === "tree" && rest.length >= 2) {
            return { owner, repo, ref: rest[1], path: rest.slice(2).join("/") };
          }
          return { owner, repo, ref: "", path: rest.join("/") };
        } catch {
          return null;
        }
      }

      const parts = value.replace(/^\\/+/, "").split("/").filter(Boolean);
      if (parts.length < 2) return null;
      return { owner: parts[0], repo: parts[1], ref: "", path: parts.slice(2).join("/") };
    }

    function buildUrl(bust = false) {
      const parsed = parseTarget(repoInput.value);
      if (!parsed) {
        errBox.textContent = "Enter a GitHub folder URL (e.g. https://github.com/owner/repo/tree/main/images) or owner/repo/folder.";
        errBox.style.display = "block";
        return null;
      }
      errBox.style.display = "none";

      const pathPart = parsed.path ? "/" + parsed.path : "";
      const url = new URL(origin + "/" + parsed.owner + "/" + parsed.repo + pathPart);

      if (parsed.ref) url.searchParams.set("ref", parsed.ref);

      if (mode === "slideshow") {
        url.searchParams.set("mode", "slideshow");
        const effect = document.getElementById("optEffect").value;
        const count = document.getElementById("optCount").value;
        const duration = document.getElementById("optDuration").value;
        const w = document.getElementById("optWidth").value;
        const h = document.getElementById("optHeight").value;
        const fit = document.getElementById("optFit").value;
        const bar = document.getElementById("optBar").checked;
        const dots = document.getElementById("optDots").checked;
        const caption = document.getElementById("optCaption").checked;

        if (effect !== "fade") url.searchParams.set("effect", effect);
        if (count !== "4") url.searchParams.set("count", count);
        if (duration !== "3") url.searchParams.set("duration", duration);
        if (w !== "800") url.searchParams.set("w", w);
        if (h !== "450") url.searchParams.set("h", h);
        if (fit !== "cover") url.searchParams.set("fit", fit);
        if (!bar) url.searchParams.set("bar", "0");
        if (!dots) url.searchParams.set("dots", "0");
        if (caption) url.searchParams.set("caption", "1");
      }

      const clean = url.toString();
      outUrl.textContent = clean;
      outMd.textContent = "![random-repo-img](" + clean + ")";
      outHtml.textContent = '<img src="' + clean + '" alt="random-repo-img" />';

      const preview = new URL(clean);
      if (bust) preview.searchParams.set("_t", String(Date.now()));
      previewImg.src = preview.toString();
      return clean;
    }

    document.querySelectorAll(".tab").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll(".tab").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        mode = btn.dataset.mode;
        slideshowOpts.classList.toggle("hidden", mode !== "slideshow");
        buildUrl(true);
      });
    });

    document.getElementById("buildBtn").addEventListener("click", () => buildUrl(true));
    document.getElementById("refreshBtn").addEventListener("click", () => buildUrl(true));
    slideshowOpts.querySelectorAll("input, select").forEach((el) => {
      el.addEventListener("change", () => buildUrl(true));
    });

    document.querySelectorAll(".copy-btn").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const text = document.getElementById(btn.dataset.target).textContent;
        try {
          await navigator.clipboard.writeText(text);
          const orig = btn.textContent;
          btn.textContent = "Copied!";
          setTimeout(() => (btn.textContent = orig), 1200);
        } catch {}
      });
    });
  </script>
</body>
</html>`;
}
