import { PUBLIC_PREVIEW } from '$app/env/public';
import { ai } from '#lib/server/ai/index.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals }) => ({
	/** the deployment has a model and the active organisation switched AI on */
	aiDrafts: !PUBLIC_PREVIEW && ai !== null && locals.organisation?.aiEnabled === true
});
