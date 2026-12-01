/// <reference types="vitest/config" />
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const apiMode = process.env.VITE_API_MODE ?? (process.env.VITEST ? "mock" : undefined);

export default defineConfig(({ command }) => {
  const mode = apiMode ?? (command === "serve" ? "mock" : "live");
  return {
    plugins: [react()],
    define: {
      __BIBDLE_API_MODE__: JSON.stringify(mode),
    },
    server: {
      port: 5173,
      strictPort: true,
    },
    test: {
      environment: "jsdom",
      include: ["tests/**/*.test.ts"],
    },
  };
});
