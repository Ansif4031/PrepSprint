import { randomBytes } from "node:crypto";
import { writeFileSync } from "node:fs";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwind from "@tailwindcss/vite";
export default defineConfig({
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: "firebase", test: /node_modules\/(firebase|@firebase)\// },
            {
              name: "charts",
              test: /node_modules\/(recharts|d3-|victory-|@reduxjs|react-redux)/,
            },
          ],
        },
      },
    },
  },
  plugins: [
    react(),
    tailwind(),
    {
      name: "connector-key",
      apply: "build",
      buildStart() {
        if (process.env.VERCEL)
          writeFileSync("mcp/connector.key", randomBytes(32), { mode: 0o600 });
      },
    },
  ],
});
