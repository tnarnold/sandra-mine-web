import { defineConfig } from "astro/config";

export default defineConfig({
  site: process.env.SITE_URL || "https://tnarnold.github.io",
  base: process.env.BASE_PATH || "/",
  output: "static",
  i18n: {
    defaultLocale: "pt",
    locales: ["pt", "en"],
    routing: {
      prefixDefaultLocale: true,
      redirectToDefaultLocale: false,
    },
  },
});
