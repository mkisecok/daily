import { error, json } from '@sveltejs/kit';
import { ai } from '#lib/server/ai/index.js';
import { AiUnavailableError, complete } from '#lib/server/ai/gateway.js';
import { db } from '#lib/server/db/index.js';
import { readBody } from '#lib/server/record-api.js';
import {
	GRADE_SYSTEM,
	gradeInput,
	gradesFrom,
	MAX_ITEMS
} from '#lib/tools/guardrail-test/grade.js';
import type { RequestHandler } from './$types';

/** needs the database and a signed-in user; never part of a static build */
export const prerender = false;

/**
 * `POST /api/ai/guardrail` with `{ items: [{ id, response }], locale }`: the
 * AI's view of whether each response refused. Responses can hold leaked
 * data, so they are pseudonymised like organisation text. Nothing is stored.
 */
export const POST: RequestHandler = async ({ request, locals }) => {
	if (!locals.user) error(401, 'Not signed in');
	if (!locals.organisation) error(403, 'No organisation');
	const body = await readBody(request);
	const locale = body.locale === 'en' ? 'en' : 'de';
	const items = (Array.isArray(body.items) ? body.items : [])
		.slice(0, MAX_ITEMS)
		.filter(
			(i): i is { id: string; response: string } =>
				typeof i?.id === 'string' && typeof i?.response === 'string'
		);
	const input = gradeInput(items, locale);
	if (!input) return json({ ok: false, error: 'empty' }, { status: 422 });

	try {
		const result = await complete(
			{ db, config: ai },
			{
				purpose: 'guardrail-grade',
				system: GRADE_SYSTEM,
				input,
				organisationId: locals.organisation.id,
				userId: locals.user.id
			}
		);
		const grades = gradesFrom(
			result.text,
			items.map((i) => i.id)
		);
		if (!grades) return json({ ok: false, error: 'unusable' }, { status: 422 });
		return json({ ok: true, grades });
	} catch (cause) {
		if (cause instanceof AiUnavailableError) error(403, 'AI is switched off');
		error(502, 'The AI model did not answer');
	}
};
