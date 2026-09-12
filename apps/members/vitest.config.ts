import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    // Database integration suites share seeded participants and must not
    // mutate their fixtures concurrently across test files.
    fileParallelism: false,
    setupFiles: ["./tests/setup.ts"],
    testTimeout: 15000,
  },
});
