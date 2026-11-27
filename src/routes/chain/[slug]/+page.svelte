<script lang="ts">
	import { base } from '$app/paths';
	import { onDestroy, onMount } from 'svelte';
	import { appsUrl, ADD_RPC_URL } from '$lib/config';
	import { RpcProbe, fetchChainInfo, type ProbeResult, type ChainInfo } from '$lib/rpc';
	import ChainLogo from '$lib/components/ChainLogo.svelte';
	import NetworkBadge from '$lib/components/NetworkBadge.svelte';

	let { data } = $props();
	const chain = $derived(data.chain);

	const INTERVAL = 10_000;

	type Row = {
		url: string;
		label?: string;
		archive?: boolean;
		type?: 'substrate' | 'eth';
		result: ProbeResult | null;
		checking: boolean;
	};

	let rows = $state<Row[]>([]);
	let paused = $state(false);
	let sorted = $state(true);
	let info = $state<ChainInfo | null>(null);
	let infoState = $state<'idle' | 'loading' | 'error'>('idle');
	let copied = $state<string | null>(null);

	let probes: RpcProbe[] = [];
	let timer: ReturnType<typeof setInterval> | undefined;

	const maxHeight = $derived(Math.max(0, ...rows.map((r) => r.result?.height ?? 0)));

	type Score = 'good' | 'warn' | 'bad' | 'pending';
	function score(r: Row): Score {
		if (!r.result) return 'pending';
		if (r.result.error || r.result.height === null) return 'bad';
		const lag = maxHeight - r.result.height;
		if (lag > 3 || (r.result.latency ?? 0) > 1.5 || r.result.syncing) return 'warn';
		return 'good';
	}
	const rank: Record<Score, number> = { good: 0, warn: 1, pending: 2, bad: 3 };

	const view = $derived(
		sorted
			? [...rows].sort(
					(a, b) =>
						rank[score(a)] - rank[score(b)] ||
						(a.result?.latency ?? 99) - (b.result?.latency ?? 99)
				)
			: rows
	);

	const isEth = (r: { type?: string }) => r.type === 'eth';
	const substrateRpcs = $derived(chain.rpc.filter((r) => !isEth(r)));
	const hasEth = $derived(chain.rpc.some(isEth));
	const evmChainId = $derived(rows.find((r) => isEth(r) && r.result?.evmChainId != null)?.result?.evmChainId ?? null);

	const bestUrl = $derived(
		view.find((r) => !isEth(r) && score(r) === 'good')?.url ?? substrateRpcs[0]?.url ?? chain.rpc[0].url
	);

	const facts = $derived<[string, string | null][]>([
		[
			'Para ID',
			chain.kind === 'parachain'
				? info?.paraId != null
					? String(info.paraId)
					: info
						? '—'
						: null
				: 'Solochain'
		],
		['Currency', info?.tokenSymbol ?? null],
		['Decimals', info ? String(info.tokenDecimals) : null],
		['SS58 Prefix', info ? String(info.ss58) : null],
		['Runtime', info ? `${info.specName} v${info.specVersion}` : null],
		['Relay', chain.relay ?? '—'],
		...(hasEth
			? [['EVM Chain ID', evmChainId != null ? `${evmChainId} (0x${evmChainId.toString(16)})` : null] as [string, string | null]]
			: [])
	]);

	let walletMsg = $state<string | null>(null);

	async function addToWallet(url: string, chainId: number | null | undefined) {
		const eth = (window as unknown as { ethereum?: { request: (a: unknown) => Promise<unknown> } }).ethereum;
		if (!eth) {
			walletMsg = 'No EVM wallet found. Install MetaMask or a similar browser wallet.';
			return;
		}
		if (chainId == null) {
			walletMsg = 'This endpoint has not reported its chain ID yet.';
			return;
		}
		try {
			await eth.request({
				method: 'wallet_addEthereumChain',
				params: [
					{
						chainId: `0x${chainId.toString(16)}`,
						chainName: chain.name,
						nativeCurrency: { name: info?.tokenSymbol ?? 'XON', symbol: info?.tokenSymbol ?? 'XON', decimals: 18 },
						rpcUrls: [url],
						...(chain.explorers.length ? { blockExplorerUrls: chain.explorers.map((e) => e.url) } : {})
					}
				]
			});
			walletMsg = null;
		} catch (e) {
			walletMsg = e instanceof Error ? e.message : 'Wallet request was rejected.';
		}
	}

	async function check(i: number) {
		const row = rows[i];
		if (!row || row.checking) return;
		row.checking = true;
		row.result = await probes[i].probe();
		row.checking = false;
		if (!info && infoState === 'idle' && !row.result.error && !isEth(row)) loadInfo(row.url);
	}

	async function loadInfo(url: string) {
		infoState = 'loading';
		try {
			info = await fetchChainInfo(url);
			infoState = 'idle';
		} catch {
			infoState = 'error';
		}
	}

	const checkAll = () => rows.forEach((_, i) => check(i));

	function togglePause() {
		paused = !paused;
		if (!paused) checkAll();
	}

	async function copy(text: string) {
		try {
			await navigator.clipboard.writeText(text);
			copied = text;
			setTimeout(() => copied === text && (copied = null), 1200);
		} catch {}
	}

	onMount(() => {
		rows = chain.rpc.map((r) => ({ ...r, result: null, checking: false }));
		probes = chain.rpc.map((r) => new RpcProbe(r.url, r.type));
		checkAll();
		timer = setInterval(() => !paused && checkAll(), INTERVAL);
	});

	onDestroy(() => {
		clearInterval(timer);
		probes.forEach((p) => p.disconnect());
	});

	const fmt = (n: number | null | undefined) => (n == null ? '' : n.toLocaleString('en-US'));
	const short = (h: string) => `${h.slice(0, 10)}…${h.slice(-8)}`;

	const card =
		'rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-white/10 dark:bg-white/[0.03]';
	const th = 'px-4 py-3 text-xs font-medium whitespace-nowrap text-gray-500';
	const pill =
		'rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-medium transition hover:border-brand-500 hover:text-brand-600 dark:border-white/10';
</script>

<svelte:head><title>{chain.name} RPC and Chain settings | XodeList</title></svelte:head>

<a href="{base}/" class="mb-4 inline-flex items-center gap-1 text-sm text-gray-500 hover:text-brand-600">
	← All networks
</a>

<div class="flex flex-col gap-6">
	<!-- Chain card -->
	<section class="{card} flex flex-col gap-5 p-5 sm:p-6">
		<div class="flex flex-wrap items-center gap-3">
			<ChainLogo family={chain.family} size="lg" />
			<div class="min-w-0">
				<h1 class="text-xl font-semibold">{chain.name}</h1>
				<p class="text-sm text-gray-500">{info?.chain ?? chain.family}</p>
			</div>
			<span class="ml-auto"><NetworkBadge network={chain.network} /></span>
		</div>

		<dl class="grid grid-cols-2 gap-4 text-sm sm:grid-cols-3 xl:grid-cols-6">
			{#each facts as [k, v] (k)}
				<div class="min-w-0">
					<dt class="text-xs text-gray-500">{k}</dt>
					<dd class="mt-0.5 truncate font-semibold">
						{#if v != null}
							{v}
						{:else if infoState === 'error'}
							<span class="font-normal text-gray-400">Unknown</span>
						{:else}
							<span class="inline-block h-4 w-14 animate-pulse rounded bg-gray-200 dark:bg-white/10"></span>
						{/if}
					</dd>
				</div>
			{/each}
		</dl>

		{#if info}
			{@const gh = info.genesisHash}
			<div class="flex flex-wrap items-center gap-2 text-xs text-gray-500">
				Genesis hash
				<button
					type="button"
					onclick={() => copy(gh)}
					title={gh}
					class="rounded bg-gray-100 px-2 py-1 font-mono text-gray-700 hover:text-brand-600 dark:bg-white/5 dark:text-gray-300"
				>
					{copied === gh ? 'Copied!' : short(gh)}
				</button>
			</div>
		{/if}

		<a
			href={appsUrl(bestUrl, 'accounts')}
			target="_blank"
			rel="noreferrer"
			class="self-start rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-brand-700"
		>
			Connect Wallet (Polkadot.js Apps)
		</a>
	</section>

	<!-- Explorers -->
	<section class={card}>
		<h2 class="border-b border-gray-200 px-5 py-4 font-semibold dark:border-white/10">
			{chain.name} Explorer URL List
		</h2>
		<div class="overflow-x-auto">
			<table class="w-full text-left text-sm">
				<thead>
					<tr><th class={th}>Explorer Name</th><th class={th}>Explorer URL</th></tr>
				</thead>
				<tbody class="divide-y divide-gray-100 dark:divide-white/5">
					{#each chain.explorers as e (e.url)}
						<tr>
							<td class="px-4 py-3">{e.name}</td>
							<td class="px-4 py-3 break-all">
								<a href={e.url} target="_blank" rel="noreferrer" class="text-brand-600 hover:underline">{e.url}</a>
							</td>
						</tr>
					{/each}
					<tr>
						<td class="px-4 py-3 whitespace-nowrap">Polkadot.js Apps</td>
						<td class="px-4 py-3 break-all">
							<a href={appsUrl(bestUrl)} target="_blank" rel="noreferrer" class="text-brand-600 hover:underline">
								https://polkadot.js.org/apps/?rpc={bestUrl}
							</a>
						</td>
					</tr>
				</tbody>
			</table>
		</div>
	</section>

	<!-- RPCs -->
	<section class={card}>
		<div class="flex flex-wrap items-center gap-2 border-b border-gray-200 px-5 py-4 dark:border-white/10">
			<h2 class="mr-auto font-semibold">{chain.name} RPC URL List</h2>
			<button type="button" onclick={togglePause} class={pill}>
				{paused ? '▶ Resume' : '❚❚ Pause'}
			</button>
			<button
				type="button"
				onclick={() => (sorted = !sorted)}
				class={[pill, sorted && 'border-brand-500! text-brand-600']}
			>
				⇅ Sorting
			</button>
			<a href={ADD_RPC_URL} target="_blank" rel="noreferrer" class={pill}>＋ Add RPC</a>
		</div>
		<div class="overflow-x-auto">
			<table class="w-full min-w-[760px] text-left text-sm">
				<thead>
					<tr>
						<th class={th}>RPC Server Address</th>
						<th class={th}>Height</th>
						<th class={th}>Finalized</th>
						<th class={th}>Latency</th>
						<th class={th}>Peers</th>
						<th class={th}>Score</th>
						<th class={th}><span class="sr-only">Actions</span></th>
					</tr>
				</thead>
				<tbody class="divide-y divide-gray-100 dark:divide-white/5">
					{#each view as r (r.url)}
						{@const s = score(r)}
						<tr class="hover:bg-gray-50 dark:hover:bg-white/[0.02]">
							<td class="px-4 py-3">
								<div class="flex flex-wrap items-center gap-2">
									<span class="font-mono text-[13px] break-all">{r.url}</span>
									{#if isEth(r)}
										<span class="rounded bg-sky-100 px-1.5 py-0.5 text-[10px] font-semibold text-sky-700 uppercase dark:bg-sky-500/15 dark:text-sky-300" title="Ethereum JSON-RPC endpoint">ETH</span>
									{/if}
									{#if r.archive}
										<span class="rounded bg-violet-100 px-1.5 py-0.5 text-[10px] font-semibold text-violet-700 uppercase dark:bg-violet-500/15 dark:text-violet-300">archive</span>
									{/if}
								</div>
								{#if r.label}<div class="text-xs text-gray-500">{r.label}</div>{/if}
								{#if r.result?.error}<div class="text-xs text-red-500">{r.result.error}</div>{/if}
							</td>
							<td class="px-4 py-3 font-mono tabular-nums">{fmt(r.result?.height)}</td>
							<td class="px-4 py-3 font-mono text-gray-500 tabular-nums">{fmt(r.result?.finalized)}</td>
							<td class="px-4 py-3 font-mono tabular-nums">
								{r.result?.latency != null ? `${r.result.latency.toFixed(3)}s` : ''}
							</td>
							<td class="px-4 py-3 tabular-nums">{r.result?.peers ?? ''}</td>
							<td class="px-4 py-3">
								{#if s === 'pending'}
									<span class="inline-block size-4 animate-spin rounded-full border-2 border-gray-300 border-t-brand-600" title="Checking"></span>
								{:else if s === 'good'}
									<span class="text-lg text-emerald-500" title="Healthy">●</span>
								{:else if s === 'warn'}
									<span class="text-lg text-amber-500" title={r.result?.syncing ? 'Syncing' : 'Lagging or slow'}>●</span>
								{:else}
									<span class="text-lg text-red-500" title="Unreachable">●</span>
								{/if}
							</td>
							<td class="px-4 py-3">
								<div class="flex justify-end gap-2">
									<button type="button" onclick={() => copy(r.url)} class={pill}>
										{copied === r.url ? 'Copied!' : 'Copy'}
									</button>
									{#if isEth(r)}
										<button type="button" onclick={() => addToWallet(r.url, r.result?.evmChainId)} class="{pill} whitespace-nowrap">Add to Wallet</button>
									{:else}
										<a href={appsUrl(r.url)} target="_blank" rel="noreferrer" class="{pill} whitespace-nowrap">Connect</a>
									{/if}
								</div>
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
		{#if walletMsg}
			<p class="border-t border-gray-200 px-5 py-3 text-sm text-amber-600 dark:border-white/10">{walletMsg}</p>
		{/if}
		<p class="px-5 py-3 text-xs text-gray-500">
			ETH endpoints speak Ethereum JSON-RPC and work with MetaMask and other EVM tools.
			Checked from your browser every {INTERVAL / 1000}s with <code>@polkadot/api</code>. Green: in
			sync and responsive. Amber: more than 3 blocks behind, slower than 1.5s, or syncing. Red:
			unreachable.
		</p>
	</section>
</div>
