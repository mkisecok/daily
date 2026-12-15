import { PUBLIC_PREVIEW } from '$app/env/public';
import type { PageServerLoad } from './$types';

/** open without signing in: the modules need no records, the sessions show once signed in */
export const load: PageServerLoad = () => ({ preview: PUBLIC_PREVIEW });
