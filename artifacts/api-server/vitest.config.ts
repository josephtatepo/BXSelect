import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["src/**/*.test.ts"],
    environment: "node",
    testTimeout: 20000,
    hookTimeout: 30000,
    // The suite seeds and tears down rows in a shared database, so run files
    // serially to avoid cross-file interference.
    fileParallelism: false,
  },
});
