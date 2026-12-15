import { browser } from '$app/env';
import { getLocale } from '#lib/paraglide/runtime.js';
import { loadSession, type LoadedSession } from '#lib/tools/session-load.js';
import type { PageLoad } from './$types';

/** the session is named in the query and lives in the store, so the page renders on the client only */
export const ssr = false;

export const load: PageLoad = async ({ data, url, depends }) => {
	depends('records:data');
	if (!browser) return { ...data, session: null as LoadedSession | null };
	return {
		...data,
		session: await loadSession(url.searchParams.get('schulung') ?? '', getLocale())
	};
};
