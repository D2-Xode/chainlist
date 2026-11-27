# XodeList

A ChainList-style directory of **Xode Parachain** and **X1** networks and their public RPC endpoints.
Each endpoint is checked live in the browser with `@polkadot/api`: block height, finalized height, latency, peers and a health score.

- **SvelteKit** + `adapter-static`: every page is prerendered to plain HTML in `build/`
- **Tailwind CSS v4**: responsive layout with light and dark themes
- **@polkadot/api**: live checks over `wss://` (an `https://` endpoint falls back to `HttpProvider`)
- **`chains.json`**: the only data source. "Add your RPC" opens a GitHub edit of this file, which becomes a pull request.

## Develop

```sh
npm install
npm run dev        # http://localhost:5173
npm run build      # static site in build/
npm run preview
```

For a GitHub Pages project site, build with `BASE_PATH=/<repo-name> npm run build`.

Set the repository link used by "Add Your RPC", "View Code" and similar buttons in [src/lib/config.ts](src/lib/config.ts).

## Adding a network or RPC

Edit [chains.json](chains.json) and open a pull request.

```jsonc
{
  "name": "X1 Testnet",          // display name
  "slug": "x1-testnet",          // URL: /chain/x1-testnet
  "family": "X1",                // filter chip on the home page
  "network": "testnet",          // mainnet | testnet | devnet ("Include Testnets" hides non-mainnet)
  "kind": "solochain",           // parachain | solochain
  "relay": null,                 // e.g. "Polkadot" for parachains
  "explorers": [{ "name": "…", "url": "https://…" }],
  "rpc": [
    { "url": "wss://…", "label": "optional", "archive": false },
    { "url": "https://eth-rpc…", "type": "eth" }  // Ethereum JSON-RPC endpoint (ETH badge, "Add to Wallet")
  ]
}
```

`type` defaults to `substrate`. An `eth` endpoint is checked with `eth_blockNumber`, `eth_chainId` and `net_peerCount` instead of the Substrate RPC methods.

The chain name, token symbol, decimals, SS58 prefix, runtime version, genesis hash and Para ID are not stored in the file. The page reads them live from the first healthy endpoint.
