<script lang="ts">
	import '../app.css';
	import { onMount } from 'svelte';
	import Hero from '$lib/components/Hero.svelte';
	import { initTheme } from '$lib/theme.svelte';

	let { children } = $props();
	onMount(initTheme);
</script>

<div class="mx-auto grid max-w-[1600px] gap-8 px-4 py-6 sm:px-6 lg:grid-cols-[minmax(320px,2fr)_5fr] lg:gap-12 lg:px-10 lg:py-0">
	<Hero />
	<main class="min-w-0 lg:py-10">
		{@render children()}
	</main>
</div>
