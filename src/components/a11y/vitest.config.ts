/**
 * Lane-local vitest config. The root config only collects tests/unit/**, so
 * the a11y kit's co-located tests are run explicitly:
 *
 *   npx vitest run --config src/components/a11y/vitest.config.ts
 */
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const repoRoot = fileURLToPath(new URL("../../..", import.meta.url));

export default defineConfig({
  root: repoRoot,
  test: {
    environment: "node",
    include: ["src/components/a11y/__tests__/**/*.test.{ts,tsx}"],
  },
});
