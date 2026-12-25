import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const proxy = {
  "/api": {
    target: "https://dummyjson.com",
    changeOrigin: true,
    rewrite: (path) => path.replace(/^\/api/, ""),
    proxyTimeout: 10000,
  },
};

export default defineConfig({
  plugins: [react()],
  resolve: { preserveSymlinks: true },
  server: { proxy },
  preview: { proxy },
});
