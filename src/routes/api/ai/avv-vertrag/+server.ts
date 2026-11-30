import { error, json } from '@sveltejs/kit';
import { ai } from '#lib/server/ai/index.js';
import { AiUnavailableError } from '#lib/server/ai/gateway.js';
import { readContract } from '#lib/server/ai/contract.js';
import { db } from '#lib/server/db/index.js';
import { readBody } from '#lib/server/record-api.js';
import type { RequestHandler } from './$types';

/** needs the database and a signed-in user; never part of a static build */
export const prerender = false;

/**
 * `POST /api/ai/avv-vertrag` with `{ text }`: suggestions for the AVV check
 * from a contract's text, for the active organisation. 403 while AI is off
 * for it; nothing is stored here, the form saves what the user takes over.
 */
export const POST: RequestHandler = async ({ request, locals }) => {
	if (!locals.user) error(401, 'Not signed in');
	if (!locals.organisation) error(403, 'No organisation');
	const body = await readBody(request);
	if (typeof body.text !== 'string') error(400, 'text missing');
	try {
		const result = await readContract(
			{ db, config: ai },
			{ organisationId: locals.organisation.id, userId: locals.user.id },
			body.text
		);
		return json(result, { status: result.ok ? 200 : 422 });
	} catch (cause) {
		if (cause instanceof AiUnavailableError) error(403, 'AI is switched off');
		error(502, 'The AI model did not answer');
	}
};
