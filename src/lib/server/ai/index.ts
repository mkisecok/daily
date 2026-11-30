import { AI_KEY, AI_MODEL, AI_URL } from '$app/env/private';
import { aiConfig } from './gateway.js';

/** the model endpoint of this deployment, or null while AI is not set up */
export const ai = aiConfig({ AI_URL, AI_MODEL, AI_KEY });
