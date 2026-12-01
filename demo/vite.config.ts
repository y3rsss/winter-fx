import { defineConfig } from "vite";

export default defineConfig({
	base: "./",
	build: {
		// older targets make the css minifier rewrite light-dark(), which breaks the theme switch
		target: ["chrome123", "edge123", "firefox120", "safari17.5"],
	},
});
