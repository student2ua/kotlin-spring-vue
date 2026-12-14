import { fileURLToPath, URL } from "node:url";

import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";
import vuetify from "vite-plugin-vuetify";

// Dev:  http://localhost:5173/  (API proxied to Spring Boot /openAPI)
// Prod: served by backend under /openAPI/
export default defineConfig(({ command }) => ({
  base: command === "build" ? "/openAPI/" : "/",
  plugins: [vue(), vuetify({ autoImport: true })],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  server: {
    port: 5173,
    proxy: {
      "/api": {
        target: "http://localhost:8080/openAPI",
        changeOrigin: true,
      },
    },
  },
  build: {
    outDir: "target/dist",
    emptyOutDir: true,
  },
}));
