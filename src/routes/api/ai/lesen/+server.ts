import { error, json } from '@sveltejs/kit';
import { ai } from '#lib/server/ai/index.js';
import { AiUnavailableError } from '#lib/server/ai/gateway.js';
import { readDocument } from '#lib/server/ai/reading.js';
import { db } from '#lib/server/db/index.js';
import { readBody } from '#lib/server/record-api.js';
import { documentReadings } from '#lib/tools/readings.js';
import type { RequestHandler } from './$types';

/** needs the database and a signed-in user; never part of a static build */
export const prerender = false;

/**
 * `POST /api/ai/lesen` with `{ tool, text, variant? }`: suggestions for a record form
 * from a document's text, such as a processor contract for the AVV check,
 * for the active organisation. 403 while AI is off for it; nothing is
 * stored here, the form saves what the user takes over.
 */
export const POST: RequestHandler = async ({ request, locals }) => {
	if (!locals.user) error(401, 'Not signed in');
	if (!locals.organisation) error(403, 'No organisation');
	const body = await readBody(request);
	const reading = typeof body.tool === 'string' ? documentReadings[body.tool] : undefined;
	if (!reading) error(404, 'No such reading');
	if (typeof body.text !== 'string') error(400, 'text missing');
	try {
		const result = await readDocument(
			{ db, config: ai },
			{ organisationId: locals.organisation.id, userId: locals.user.id },
			reading,
			body.text,
			typeof body.variant === 'string' ? body.variant : undefined
		);
		return json(result, { status: result.ok ? 200 : 422 });
	} catch (cause) {
		if (cause instanceof AiUnavailableError) error(403, 'AI is switched off');
		error(502, 'The AI model did not answer');
	}
};
