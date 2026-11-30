import { browser } from '$app/env';
import { dayKey } from '#lib/i18n/date.js';
import { getStore } from '#lib/records/store/index.js';
import type { StoredRecord } from '#lib/records/types.js';
import { TIME } from '#lib/time/tool.js';
import type { PageLoad } from './$types';

/** time comes from the store, so the page renders on the client only */
export const ssr = false;

const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;

/** `?monat=YYYY-MM` picks the month; this month otherwise */
export const load: PageLoad = async ({ data, url, depends }) => {
	depends('records:data');
	const asked = url.searchParams.get('monat') ?? '';
	const month = MONTH.test(asked) ? asked : dayKey(new Date().toISOString()).slice(0, 7);
	const base = { ...data, month, entries: [] as StoredRecord[], matters: [] as StoredRecord[] };
	// prerendering still calls load; the browser loads again
	if (!browser) return base;
	const store = getStore();
	// a matter closed and archived since still names its time
	const [entries, live, archived] = await Promise.all([
		store.list(TIME),
		store.list('vorgang'),
		store.list('vorgang', { archived: true })
	]);
	return { ...base, entries, matters: [...live, ...archived] };
};
