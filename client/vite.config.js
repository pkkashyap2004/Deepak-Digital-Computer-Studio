import { defineConfig } from "vite";

export default defineConfig({
  css: {
    postcss: {}
  },
  server: {
    host: "127.0.0.1",
    proxy: {
      "/api": {
        target: "http://127.0.0.1:5000",
        changeOrigin: true
      }
    }
  }
});
