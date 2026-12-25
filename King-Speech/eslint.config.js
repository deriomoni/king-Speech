const { defineConfig } = require("eslint/config");
const expoConfig = require("eslint-config-expo/flat");
const globals = require("globals");

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ["dist/*", "server_dist/*", "design/*", "ios/*", "android/*"],
  },
  {
    // Node-side code: build scripts and the speech server.
    files: ["scripts/**/*.{js,mjs,cjs}", "server/**/*.ts", "*.config.js"],
    languageOptions: { globals: globals.node },
  },
]);
