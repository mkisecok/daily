import { PUBLIC_PREVIEW } from '$app/env/public';
import { LAWS } from '#lib/normen/laws.js';
import { ai } from '#lib/server/ai/index.js';
import { lawText } from '#lib/server/normen.js';
import type { PageServerLoad } from './$types';

/** the laws with their size; the search index loads in the browser on demand */
export const load: PageServerLoad = ({ locals }) => ({
	laws: LAWS.map((law) => ({ ...law, count: lawText(law.id).provisions.length })),
	/** the deployment has a model and the active organisation switched AI on */
	aiAsk: !PUBLIC_PREVIEW && ai !== null && locals.organisation?.aiEnabled === true
});
