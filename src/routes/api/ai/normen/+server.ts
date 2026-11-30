import { error, json } from '@sveltejs/kit';
import { answerFrom, askInput, askSystem, retrieve } from '#lib/normen/ask.js';
import { ai } from '#lib/server/ai/index.js';
import { AiUnavailableError, complete } from '#lib/server/ai/gateway.js';
import { db } from '#lib/server/db/index.js';
import { searchIndex, type SearchEntry } from '#lib/server/normen.js';
import { readBody } from '#lib/server/record-api.js';
import type { RequestHandler } from './$types';

/** needs the database and a signed-in user; never part of a static build */
export const prerender = false;

const index: Partial<Record<'de' | 'en', SearchEntry[]>> = {};

/**
 * `POST /api/ai/normen` with `{ question, locale }`: an answer from the
 * provisions Daily finds for the question, each one cited and linked. The
 * question is pseudonymised like any organisation text. Nothing is stored.
 */
export const POST: RequestHandler = async ({ request, locals }) => {
	if (!locals.user) error(401, 'Not signed in');
	if (!locals.organisation) error(403, 'No organisation');
	const body = await readBody(request);
	const locale = body.locale === 'en' ? 'en' : 'de';
	const question = typeof body.question === 'string' ? body.question.trim() : '';
	if (question.length < 8 || question.length > 500) {
		return json({ ok: false, error: 'length' }, { status: 422 });
	}

	const passages = retrieve((index[locale] ??= searchIndex(locale)), question);
	if (passages.length === 0) return json({ ok: true, answer: null, cites: [], unbacked: [] });

	try {
		const result = await complete(
			{ db, config: ai },
			{
				purpose: 'norm-question',
				system: askSystem(locale),
				input: askInput(question, passages),
				organisationId: locals.organisation.id,
				userId: locals.user.id
			}
		);
		const answer = answerFrom(result.text, passages);
		if (!answer) return json({ ok: false, error: 'unusable' }, { status: 422 });
		return json({ ok: true, ...answer });
	} catch (cause) {
		if (cause instanceof AiUnavailableError) error(403, 'AI is switched off');
		error(502, 'The AI model did not answer');
	}
};
