import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
export default defineConfig({
  plugins: [react()],
  server: { port: 5187, strictPort: true },
  build: {
    chunkSizeWarningLimit: 750,
    rollupOptions: { output: { manualChunks: { three: ["three"] } } },
  },
});
