import { defineConfig } from "vitest/config";

// Unit tests cover the pure presentation and configuration code; screens are checked on a device.
export default defineConfig({
  test: {
    include: ["test/**/*.test.ts"],
    coverage: {
      provider: "v8",
      include: ["src/presentation/**/*.ts", "src/config.ts"],
      thresholds: { lines: 80, functions: 80, branches: 80, statements: 80 },
    },
  },
});
