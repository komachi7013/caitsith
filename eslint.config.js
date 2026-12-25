import js from "@eslint/js";
import globals from "globals";

export default [
  { ignores: ["dist/**"] },
  js.configs.recommended,
  {
    languageOptions: { globals: globals.browser },
    rules: {
      // Japanese UI templates use full-width spaces for punctuation and layout.
      "no-irregular-whitespace": ["error", { skipTemplates: true }],
      "no-unused-vars": "warn",
    },
  },
  {
    files: ["**/*.mjs", "*.config.js"],
    languageOptions: { globals: globals.node },
  },
  {
    files: ["offline-worker.js"],
    // pwa.mjs prepends these constants when building the worker.
    languageOptions: { globals: { VERSION: "readonly", FILES: "readonly" } },
  },
  {
    files: ["*-test.mjs", "pc-profile.mjs", "title-shot.mjs"],
    // Playwright scripts inject these bindings into the page.
    languageOptions: {
      globals: {
        play: "readonly", probe: "readonly", rigs: "readonly", studioFloor: "readonly",
        frame: "readonly", pose: "readonly", profileFrame: "readonly", person: "readonly",
        humans: "readonly", motion: "readonly", landed: "readonly", offering: "readonly",
        take: "readonly", step: "readonly", level: "readonly", track: "readonly",
        stats: "readonly", misses: "readonly",
      },
    },
  },
];
