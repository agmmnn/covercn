import { resolve } from "node:path"
import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": resolve(import.meta.dirname, "./src"),
    },
  },
  server: {
    proxy: {
      "/health": "http://127.0.0.1:8787",
      "/favicon.ico": "http://127.0.0.1:8787",
      "/llms.txt": "http://127.0.0.1:8787",
      "/docs.md": "http://127.0.0.1:8787",
      "/gist": "http://127.0.0.1:8787",
      "/releases": "http://127.0.0.1:8787",
      "/urls": "http://127.0.0.1:8787",
      "/demo": "http://127.0.0.1:8787",
      "/generate": "http://127.0.0.1:8787",
      "/kinetic": "http://127.0.0.1:8787",
      // Proxy /:owner/:repo/* API calls to local Wrangler dev server during Vite dev
      "^/[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+": {
        target: "http://127.0.0.1:8787",
        changeOrigin: true,
        bypass(req) {
          const url = req.url ?? ""
          if (
            url.startsWith("/src/") ||
            url.startsWith("/node_modules/") ||
            url.startsWith("/@")
          ) {
            return url
          }
        },
      },
    },
  },
})
