import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import path from "node:path";
import { reviewHarnessBridgePlugin } from "./scripts/review-harness-plugin";

export default defineConfig({
  // Tests exercise production surfaces: the review bridge resolves to stubs.
  plugins: [react(), reviewHarnessBridgePlugin({ stub: true })],
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./src/test/setup.ts"],
    include: ["src/**/*.{test,spec}.{ts,tsx}"],
  },
  resolve: {
    alias: { "@": path.resolve(__dirname, "./src") },
  },
});
