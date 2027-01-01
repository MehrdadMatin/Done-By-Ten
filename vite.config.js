import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import pages from "./pages.js";

export default defineConfig({
  plugins: [react(), pages()],
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: "./src/tests/setup.js",
  },
});
