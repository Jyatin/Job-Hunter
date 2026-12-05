import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    proxy: {
      "/cv": "http://localhost:8000",
      "/jobs": "http://localhost:8000",
      "/chat": "http://localhost:8000",
      "/cover": "http://localhost:8000",
      "/github": "http://localhost:8000",
      "/health": "http://localhost:8000",
    },
  },
});
