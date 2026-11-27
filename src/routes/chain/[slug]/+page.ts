import { error } from '@sveltejs/kit';
import { chains, getChain } from '$lib/chains';
import type { EntryGenerator, PageLoad } from './$types';

export const entries: EntryGenerator = () => chains.map((c) => ({ slug: c.slug }));

export const load: PageLoad = ({ params }) => {
	const chain = getChain(params.slug);
	if (!chain) error(404, 'Network not found');
	return { chain };
};
