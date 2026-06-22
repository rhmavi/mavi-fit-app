import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["icons/*.png"],
      manifest: {
        name: "Maví Fit",
        short_name: "Maví Fit",
        description: "Competição de atividades físicas · 2º Semestre 2026",
        theme_color: "#00C9B1",
        background_color: "#080808",
        display: "standalone",
        orientation: "portrait",
        start_url: "/",
        icons: [
          { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any maskable" },
          { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any maskable" }
        ]
      },
      workbox: {
        // arquivos que ficam em cache
        globPatterns: ["**/*.{js,css,html,ico,png,svg,woff2}"],
        // chamadas de API nunca ficam em cache
        navigateFallback: "/index.html",
        runtimeCaching: [
          {
            // fotos do Cloudinary: cache por 7 dias
            urlPattern: /^https:\/\/res\.cloudinary\.com\/.*/i,
            handler: "CacheFirst",
            options: {
              cacheName: "cloudinary-photos",
              expiration: { maxEntries: 200, maxAgeSeconds: 60 * 60 * 24 * 7 }
            }
          },
          {
            // API do Railway: sempre da rede
            urlPattern: /^https:\/\/.*\.railway\.app\/.*/i,
            handler: "NetworkOnly"
          }
        ]
      }
    })
  ],
  server: {
    port: 3001,
    // proxy para o backend em desenvolvimento local
    proxy: {
      "/api": {
        target: "http://localhost:3000",
        changeOrigin: true,
        rewrite: path => path.replace(/^\/api/, "")
      }
    }
  }
});
