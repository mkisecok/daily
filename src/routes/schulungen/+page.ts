import { browser } from '$app/env';
import { getStore } from '#lib/records/store/index.js';
import { overview, type Overview } from '#lib/tools/schulungen-overview.js';
import type { PageLoad } from './$types';

/** sessions come from the store, so the page renders on the client only */
export const ssr = false;

export const load: PageLoad = async ({ data, parent, depends }) => {
	depends('records:data');
	const { user } = await parent();
	const withRecords = data.preview || !!user;
	// prerendering still calls load; the browser loads again
	if (!browser || !withRecords) {
		return { ...data, withRecords, overview: null as Overview | null, total: 0 };
	}
	const store = getStore();
	const [sessions, deadlines, vvt, ki] = await Promise.all([
		store.list('schulungsnachweis'),
		store.deadlines(),
		store.list('vvt'),
		store.list('ki-register')
	]);
	return {
		...data,
		withRecords,
		overview: overview(sessions, deadlines, vvt, ki) as Overview | null,
		total: sessions.length
	};
};
