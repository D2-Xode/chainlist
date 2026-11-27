<script lang="ts">
	import { base } from '$app/paths';
	import { onMount } from 'svelte';
	import { chains, families } from '$lib/chains';
	import { appsUrl } from '$lib/config';
	import ChainLogo from '$lib/components/ChainLogo.svelte';
	import NetworkBadge from '$lib/components/NetworkBadge.svelte';

	let query = $state('');
	let includeTestnets = $state(true);
	let family = $state<string>('All');

	onMount(() => {
		try {
			const v = localStorage.getItem('includeTestnets');
			if (v !== null) includeTestnets = v === '1';
		} catch {}
	});
	$effect(() => {
		try {
			localStorage.setItem('includeTestnets', includeTestnets ? '1' : '0');
		} catch {}
	});

	const filtered = $derived(
		chains.filter((c) => {
			if (!includeTestnets && c.network !== 'mainnet') return false;
			if (family !== 'All' && c.family !== family) return false;
			const q = query.trim().toLowerCase();
			if (!q) return true;
			return [c.name, c.family, c.network, c.kind, c.relay ?? '', ...c.rpc.map((r) => r.url)]
				.join(' ')
				.toLowerCase()
				.includes(q);
		})
	);
</script>

<svelte:head><title>XodeList – Xode Parachain & X1 RPC list</title></svelte:head>

<div class="sticky top-0 z-10 -mx-4 mb-6 flex flex-col gap-3 bg-gray-50/90 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6 lg:mx-0 lg:rounded-2xl lg:px-0 dark:bg-[#0d0e12]/90">
	<div class="flex flex-col gap-3 sm:flex-row sm:items-center">
		<label class="relative flex-1">
			<span class="sr-only">Search Networks</span>
			<svg class="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-gray-400" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M9 3.5a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11ZM2 9a7 7 0 1 1 12.45 4.39l3.08 3.08a.75.75 0 1 1-1.06 1.06l-3.08-3.08A7 7 0 0 1 2 9Z" clip-rule="evenodd"/></svg>
			<input
				bind:value={query}
				type="search"
				placeholder="Search Networks — Xode, X1, devnet…"
				class="w-full rounded-xl border border-gray-200 bg-white py-3 pr-4 pl-10 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 dark:border-white/10 dark:bg-white/5"
			/>
		</label>
		<label class="flex cursor-pointer items-center gap-2 text-sm font-medium select-none">
			<input type="checkbox" bind:checked={includeTestnets} class="size-4 accent-brand-600" />
			Include Testnets
		</label>
	</div>
	<div class="flex flex-wrap gap-2">
		{#each ['All', ...families] as f (f)}
			<button
				type="button"
				onclick={() => (family = f)}
				class={[
					'rounded-full border px-3 py-1 text-xs font-medium transition',
					family === f
						? 'border-brand-600 bg-brand-600 text-white'
						: 'border-gray-200 bg-white hover:border-brand-500 dark:border-white/10 dark:bg-white/5'
				]}
			>
				{f}
			</button>
		{/each}
	</div>
</div>

{#if filtered.length === 0}
	<p class="py-16 text-center text-sm text-gray-500">No networks match “{query}”.</p>
{:else}
	<div class="grid gap-4 sm:grid-cols-2 2xl:grid-cols-3">
		{#each filtered as c (c.slug)}
			<article class="flex flex-col gap-4 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm transition hover:shadow-md dark:border-white/10 dark:bg-white/[0.03]">
				<a href="{base}/chain/{c.slug}" class="flex items-center gap-3">
					<ChainLogo family={c.family} />
					<div class="min-w-0">
						<h2 class="truncate font-semibold hover:text-brand-600">{c.name}</h2>
						<p class="text-xs text-gray-500">{c.family}</p>
					</div>
					<span class="ml-auto"><NetworkBadge network={c.network} /></span>
				</a>
				<table class="w-full text-left text-sm">
					<thead class="text-xs text-gray-500">
						<tr><th class="font-normal">Type</th><th class="font-normal">Relay</th><th class="font-normal">RPCs</th></tr>
					</thead>
					<tbody class="font-semibold">
						<tr>
							<td class="capitalize">{c.kind}</td>
							<td>{c.relay ?? '—'}</td>
							<td>{c.rpc.length}</td>
						</tr>
					</tbody>
				</table>
				<div class="mt-auto flex gap-2">
					<a
						href="{base}/chain/{c.slug}"
						class="flex-1 rounded-xl bg-brand-600 px-4 py-2 text-center text-sm font-medium text-white transition hover:bg-brand-700"
					>
						View RPCs
					</a>
					<a
						href={appsUrl(c.rpc[0].url)}
						target="_blank"
						rel="noreferrer"
						class="rounded-xl border border-gray-200 px-4 py-2 text-sm font-medium transition hover:border-brand-500 hover:text-brand-600 dark:border-white/10"
					>
						Polkadot.js
					</a>
				</div>
			</article>
		{/each}
	</div>
{/if}
