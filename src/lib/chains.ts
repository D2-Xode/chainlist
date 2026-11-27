import raw from '../../chains.json';

export type NetworkType = 'mainnet' | 'testnet' | 'devnet';

export interface RpcEntry {
	url: string;
	label?: string;
	archive?: boolean;
	/** Defaults to "substrate". "eth" = Ethereum JSON-RPC endpoint. */
	type?: 'substrate' | 'eth';
}

export interface Explorer {
	name: string;
	url: string;
}

export interface Chain {
	name: string;
	slug: string;
	family: string;
	network: NetworkType;
	kind: 'parachain' | 'solochain';
	relay: string | null;
	explorers: Explorer[];
	rpc: RpcEntry[];
}

export const chains = raw as Chain[];
export const families = [...new Set(chains.map((c) => c.family))];

export const getChain = (slug: string) => chains.find((c) => c.slug === slug);
