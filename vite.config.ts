import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  build: {
    // Three.js alone exceeds the default limit. It is loaded separately from the UI.
    chunkSizeWarningLimit: 1200,
  },
  test: {
    include: ["src/**/*.test.ts"],
    // The first unit tests arrive with the engine in M2.
    passWithNoTests: true,
  },
});
