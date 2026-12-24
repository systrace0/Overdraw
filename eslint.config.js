import js from "@eslint/js";
import prettier from "eslint-config-prettier";
import reactHooks from "eslint-plugin-react-hooks";
import { defineConfig, globalIgnores } from "eslint/config";
import globals from "globals";
import tseslint from "typescript-eslint";

/** Blocks imports that would go against the layer order in docs/architecture.md. */
function forbidLayers(layers, message) {
  return ["error", { patterns: [{ group: layers.map((layer) => `**/${layer}/**`), message }] }];
}

export default defineConfig([
  globalIgnores(["dist", "coverage", "playwright-report", "test-results"]),
  js.configs.recommended,
  tseslint.configs.strict,
  {
    files: ["src/**/*.{ts,tsx}"],
    extends: [reactHooks.configs.flat.recommended],
    languageOptions: { globals: globals.browser },
  },
  {
    files: ["sim/**"],
    languageOptions: { globals: globals.node },
  },
  {
    files: ["src/store/**"],
    rules: {
      "no-restricted-imports": forbidLayers(
        ["scene", "ui"],
        "The store must not import the client.",
      ),
    },
  },
  {
    files: ["src/art/**"],
    rules: {
      "no-restricted-imports": forbidLayers(
        ["scene", "ui", "store"],
        "The art only knows the types of the engine.",
      ),
    },
  },
  {
    files: ["src/engine/**"],
    languageOptions: { globals: {} },
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              regex: "^(react|react-dom|three|zustand|@react-three)(/|$)",
              message: "The engine is pure TypeScript.",
            },
            {
              group: ["**/scene/**", "**/ui/**", "**/store/**", "**/art/**"],
              message: "The engine must not import other layers.",
            },
          ],
        },
      ],
      "no-restricted-globals": [
        "error",
        ...[
          "window",
          "document",
          "localStorage",
          "sessionStorage",
          "fetch",
          "performance",
          "crypto",
        ],
      ],
      "no-restricted-properties": [
        "error",
        { object: "Math", property: "random", message: "Use the seeded generator." },
        { object: "Date", property: "now", message: "The engine must be deterministic." },
      ],
    },
  },
  prettier,
]);
