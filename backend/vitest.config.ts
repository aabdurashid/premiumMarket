import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    globalSetup: ["./tests/global-setup.ts"],
    setupFiles: ["./tests/setup-env.ts"],
    // Testlar bitta bazani ishlatadi — ketma-ket bajariladi
    fileParallelism: false,
    testTimeout: 20000,
    hookTimeout: 60000,
  },
});
