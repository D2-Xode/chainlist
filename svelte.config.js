import adapter from '@sveltejs/adapter-static';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';

/** @type {import('@sveltejs/kit').Config} */
const config = {
	preprocess: vitePreprocess(),
	kit: {
		adapter: adapter({ fallback: '404.html' }),
		// Set BASE_PATH=/repo-name when deploying to GitHub Pages project sites.
		paths: { base: process.env.BASE_PATH ?? '' }
	}
};

export default config;
