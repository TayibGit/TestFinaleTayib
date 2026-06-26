import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // Vitest gere uniquement les tests unitaires et d'integration.
    // Les tests E2E (tests/e2e) sont executes par Playwright.
    include: ["tests/unit/**/*.test.js", "tests/integration/**/*.test.js"],
    environment: "node",
    coverage: {
      provider: "v8",
      include: ["src/**/*.js"],
      exclude: ["src/server.js"],
    },
  },
});
