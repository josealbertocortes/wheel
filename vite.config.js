import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      // Cualquier llamada a /api/bgg/* se reenvía al upstream
      "/api/bgg": {
        target: "https://api.geekdo.com",
        changeOrigin: true,
        secure: true,
        rewrite: (path) => path.replace(/^\/api\/bgg/, ""),
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome Safari",
          Accept: "application/xml,text/xml,*/*;q=0.9",
          "Accept-Language": "es-ES,es;q=0.9,en;q=0.8",
          Referer: "https://boardgamegeek.com/",
        },
      },
    },
  },
});
