<script lang="ts">
	import { base } from '$app/paths';
	import { ADD_NETWORK_URL, ADD_RPC_URL, REPO_URL, CHAINS_JSON_URL } from '$lib/config';
	import { theme, toggleTheme } from '$lib/theme.svelte';

	const btn =
		'flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium transition hover:border-brand-500 hover:text-brand-600 dark:border-white/10 dark:bg-white/5 dark:hover:border-brand-500 dark:hover:text-brand-500';
</script>

<aside class="flex flex-col gap-6 lg:sticky lg:top-0 lg:h-screen lg:justify-center lg:py-10">
	<a href="{base}/" class="flex items-center gap-3">
		<img src="{base}/favicon.svg" alt="" class="size-10" />
		<span class="text-2xl font-bold tracking-tight">Xode<span class="text-brand-600">List</span></span>
	</a>
	<div class="space-y-3">
		<h1 class="text-2xl leading-tight font-semibold sm:text-3xl">
			Helping users connect to Xode networks
		</h1>
		<p class="max-w-md text-sm leading-relaxed text-gray-600 dark:text-gray-400">
			XodeList is a list of Xode Parachain and X1 networks with public RPC endpoints. Use it to
			pick a healthy endpoint for your wallet, dApp or Polkadot.js tooling. Every endpoint is
			checked live from your browser.
		</p>
	</div>
	<div class="grid grid-cols-2 gap-2 sm:max-w-md">
		<a href={ADD_NETWORK_URL} target="_blank" rel="noreferrer" class={btn}>＋ Add Your Network</a>
		<a href={ADD_RPC_URL} target="_blank" rel="noreferrer" class={btn}>＋ Add Your RPC</a>
		<a href={REPO_URL} target="_blank" rel="noreferrer" class={btn}>&lt;/&gt; View Code</a>
		<button type="button" onclick={toggleTheme} class={btn}>
			{theme.dark ? '☀ Light Theme' : '☾ Dark Theme'}
		</button>
		<a href={CHAINS_JSON_URL} target="_blank" rel="noreferrer" class="{btn} col-span-2 justify-center">
			chains.json
		</a>
	</div>
</aside>
