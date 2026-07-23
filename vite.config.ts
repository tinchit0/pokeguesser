import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      injectRegister: "auto",
      includeAssets: ["img/Pokeball.png"],
      workbox: {
        // Allow caching the relatively large PNG sprite atlas under /img.
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
        globPatterns: ["**/*.{js,css,html,png,svg,webmanifest}"],
      },
      manifest: {
        name: "PokéGuesser · SVD edition",
        short_name: "PokéGuesser",
        description:
          "Guess the Pokémon from its low-rank SVD approximation.",
        theme_color: "#0c0e1f",
        background_color: "#0c0e1f",
        display: "standalone",
        orientation: "portrait",
        start_url: "/",
        scope: "/",
        icons: [
          {
            src: "/img/Pokeball.png",
            sizes: "any",
            type: "image/png",
            purpose: "any",
          },
          {
            src: "/img/Pokeball.png",
            sizes: "any",
            type: "image/png",
            purpose: "maskable",
          },
        ],
      },
    }),
  ],
  server: {
    host: "0.0.0.0",
    port: 5173,
  },
  worker: {
    format: "es",
  },
});
