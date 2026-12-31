import { defineConfig } from "astro/config";

export default defineConfig({
  output: "static",
  base: "/le-bay-beach-resorts",
  trailingSlash: "always",
  devToolbar: {
    enabled: false,
  },
});
