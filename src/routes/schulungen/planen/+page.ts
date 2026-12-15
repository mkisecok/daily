import { browser } from '$app/env';
import { getStore } from '#lib/records/store/index.js';
import type { StoredRecord } from '#lib/records/types.js';
import type { PageLoad } from './$types';

/** the departments come from the store, so the page renders on the client only */
export const ssr = false;

export const load: PageLoad = async ({ data }) => {
	if (!browser) return { ...data, vvt: [] as StoredRecord[], ki: [] as StoredRecord[] };
	const store = getStore();
	const [vvt, ki] = await Promise.all([store.list('vvt'), store.list('ki-register')]);
	return { ...data, vvt, ki };
};
