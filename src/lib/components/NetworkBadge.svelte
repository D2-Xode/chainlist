<script lang="ts">
	import type { NetworkType } from '$lib/chains';
	let { network }: { network: NetworkType } = $props();
	const styles: Record<NetworkType, string> = {
		mainnet: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300',
		testnet: 'bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300',
		devnet: 'bg-sky-100 text-sky-800 dark:bg-sky-500/15 dark:text-sky-300'
	};
</script>

<span class="rounded-full px-2 py-0.5 text-xs font-medium capitalize {styles[network]}">{network}</span>
