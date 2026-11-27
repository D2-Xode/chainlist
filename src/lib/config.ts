// Point this at the GitHub repo that hosts chains.json.
export const REPO_URL = 'https://github.com/D2-Xode/chainlist';
export const REPO_BRANCH = 'main';

export const ADD_RPC_URL = `${REPO_URL}/edit/${REPO_BRANCH}/chains.json`;
export const ADD_NETWORK_URL = ADD_RPC_URL;
export const CHAINS_JSON_URL = `${REPO_URL}/blob/${REPO_BRANCH}/chains.json`;

export const appsUrl = (rpc: string, page = 'explorer') =>
	`https://polkadot.js.org/apps/?rpc=${encodeURIComponent(rpc)}#/${page}`;
