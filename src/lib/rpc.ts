// Live RPC checks via @polkadot/api. Imported lazily so nothing runs during prerender.
import type { WsProvider, HttpProvider } from '@polkadot/api';

type Provider = WsProvider | HttpProvider;

const withTimeout = <T>(p: Promise<T>, ms: number, msg = 'Timeout'): Promise<T> =>
	Promise.race([p, new Promise<T>((_, rej) => setTimeout(() => rej(new Error(msg)), ms))]);

export interface ProbeResult {
	height: number | null;
	finalized: number | null;
	latency: number | null;
	peers: number | null;
	syncing: boolean | null;
	error: string | null;
}

/** Keeps one connection open per endpoint and re-checks it on demand. */
export class RpcProbe {
	#provider: Provider | null = null;
	#connecting: Promise<Provider> | null = null;

	url: string;

	constructor(url: string) {
		this.url = url;
	}

	async #connect(): Promise<Provider> {
		if (this.#provider?.isConnected) return this.#provider;
		if (this.#connecting) return this.#connecting;
		this.#connecting = (async () => {
			const { WsProvider, HttpProvider } = await import('@polkadot/api');
			if (this.url.startsWith('http')) {
				this.#provider = new HttpProvider(this.url);
				return this.#provider;
			}
			// autoConnect disabled: we decide when to reconnect (on next probe).
			const ws = new WsProvider(this.url, false, {}, 10_000);
			ws.on('error', () => {}); // swallow noisy reconnect logs
			this.#provider = ws;
			await ws.connect();
			await withTimeout(ws.isReady, 10_000, 'Connection timeout');
			return ws;
		})();
		try {
			return await this.#connecting;
		} catch (e) {
			await this.disconnect();
			throw e;
		} finally {
			this.#connecting = null;
		}
	}

	async probe(): Promise<ProbeResult> {
		try {
			const p = await this.#connect();
			const t0 = performance.now();
			const header = await withTimeout(p.send<{ number: string }>('chain_getHeader', []), 10_000);
			const latency = (performance.now() - t0) / 1000;

			const [finHash, health] = await Promise.all([
				p.send<string>('chain_getFinalizedHead', []).catch(() => null),
				p
					.send<{ peers: number; isSyncing: boolean }>('system_health', [])
					.catch(() => null)
			]);
			let finalized: number | null = null;
			if (finHash) {
				const fh = await p.send<{ number: string }>('chain_getHeader', [finHash]).catch(() => null);
				finalized = fh ? parseInt(fh.number, 16) : null;
			}
			return {
				height: parseInt(header.number, 16),
				finalized,
				latency,
				peers: health?.peers ?? null,
				syncing: health?.isSyncing ?? null,
				error: null
			};
		} catch (e) {
			await this.disconnect();
			return {
				height: null,
				finalized: null,
				latency: null,
				peers: null,
				syncing: null,
				error: e instanceof Error ? e.message : String(e)
			};
		}
	}

	async disconnect() {
		const p = this.#provider;
		this.#provider = null;
		try {
			await p?.disconnect();
		} catch {}
	}
}

export interface ChainInfo {
	chain: string;
	tokenSymbol: string;
	tokenDecimals: number;
	ss58: number;
	genesisHash: string;
	specName: string;
	specVersion: number;
	paraId: number | null;
}

/** Full ApiPromise connection to read chain metadata-derived info. */
export async function fetchChainInfo(url: string): Promise<ChainInfo> {
	const { ApiPromise, WsProvider, HttpProvider } = await import('@polkadot/api');
	const provider = url.startsWith('http') ? new HttpProvider(url) : new WsProvider(url, false);
	if (provider instanceof WsProvider) {
		provider.on('error', () => {});
		await provider.connect();
	}
	const api = await withTimeout(ApiPromise.create({ provider, noInitWarn: true }), 20_000);
	try {
		const chain = (await api.rpc.system.chain()).toString();
		const paraQuery = api.query.parachainInfo?.parachainId;
		const paraId = paraQuery ? Number((await paraQuery()).toString()) : null;
		return {
			chain,
			tokenSymbol: api.registry.chainTokens[0] ?? 'Unit',
			tokenDecimals: api.registry.chainDecimals[0] ?? 12,
			ss58: api.registry.chainSS58 ?? 42,
			genesisHash: api.genesisHash.toHex(),
			specName: api.runtimeVersion.specName.toString(),
			specVersion: api.runtimeVersion.specVersion.toNumber(),
			paraId
		};
	} finally {
		await api.disconnect().catch(() => {});
	}
}
