import { resolve } from '$app/paths';
import type { Provision } from './types.js';

const cache = new Map<string, Promise<Provision | null>>();

/** one provision's text from its static file, fetched once per page load */
export function loadProvision(law: string, id: string): Promise<Provision | null> {
	const key = `${law}/${id}`;
	let pending = cache.get(key);
	if (!pending) {
		pending = fetch(resolve('/normen/[law]/[id].json', { law, id }))
			.then((response) => (response.ok ? (response.json() as Promise<Provision>) : null))
			.catch(() => null);
		pending.then((p) => p ?? cache.delete(key));
		cache.set(key, pending);
	}
	return pending;
}
