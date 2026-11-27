<script lang="ts">
	let { family, size = 'md' }: { family: string; size?: 'md' | 'lg' } = $props();
	const isX1 = $derived(family === 'X1');
</script>

<div
	class={[
		'flex shrink-0 items-center justify-center rounded-full font-bold text-white shadow-sm',
		isX1 ? 'bg-linear-to-br from-sky-500 to-indigo-600' : 'bg-linear-to-br from-violet-600 to-pink-dot',
		size === 'lg' ? 'size-12 text-lg' : 'size-9 text-sm'
	]}
	aria-hidden="true"
>
	{isX1 ? 'X1' : 'X'}
</div>
