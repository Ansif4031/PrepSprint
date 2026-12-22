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
  plugins: [react(), tailwind()],
});
