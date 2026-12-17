import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import mkcert from "vite-plugin-mkcert";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  plugins: [
    react(),
    mkcert(),

    VitePWA({
      registerType: "autoUpdate",
      injectRegister: "auto",

      manifest: {
        id: "/",
        name: "Kasoa.pl",
        short_name: "Kasoa",
        description: "Kupuj – Sprzedawaj. Kup teraz, zapłać później.",

        lang: "pl",
        theme_color: "#66704A",
        background_color: "#ffffff",

        display: "standalone",
        start_url: "/",
        scope: "/",

        icons: [
          {
            src: "/icons/pwa-192x192.png",
            sizes: "192x192",
            type: "image/png",
            purpose: "any",
          },
          {
            src: "/icons/pwa-512x512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "any",
          },
          {
            src: "/icons/pwa-maskable-512x512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "maskable",
          },
        ],
      },
      workbox: {
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        skipWaiting: true,

        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,

        globPatterns: [
          "**/*.{js,css,html,ico,png,jpg,jpeg,svg,webp,avif,woff2}",
        ],

        globIgnores: [
          "**/.well-known/**",
          "**/*.apk",
          "**/*.aab",
        ],

        navigateFallback: "index.html",

        navigateFallbackDenylist: [
          /^\/api\//,
          /^\/\.well-known\//,
          /^\/downloads\//,
        ],

        runtimeCaching: [],
      },

      devOptions: {
        enabled: true,
        type: "module",
      },
    }),
  ],

  base: "/",

  build: {
    outDir: "dist",
    assetsDir: "assets",
  },

  server: {
    host: "localhost",
    port: 5173,
    strictPort: true,

    headers: {
      "Cross-Origin-Opener-Policy": "same-origin-allow-popups",
    },
  },

  define: {
    __APP_VERSION__: JSON.stringify(
      process.env.RAILWAY_GIT_COMMIT_SHA || "local"
    ),
  },
});