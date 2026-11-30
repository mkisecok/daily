import { error, json } from '@sveltejs/kit';
import { ai } from '#lib/server/ai/index.js';
import { AiUnavailableError, complete } from '#lib/server/ai/gateway.js';
import { db } from '#lib/server/db/index.js';
import { readBody } from '#lib/server/record-api.js';
import { SUMMARY_SYSTEM, summaryFacts } from '#lib/reports/summary.js';
import type { RequestHandler } from './$types';

/** needs the database and a signed-in user; never part of a static build */
export const prerender = false;

const MAX_SUMMARY = 3000;

/**
 * `POST /api/ai/bericht` with `{ report, kind, from, to, locale }`: a
 * management summary of the period report as the browser composed it, for
 * the active organisation. Nothing is stored here.
 */
export const POST: RequestHandler = async ({ request, locals }) => {
	if (!locals.user) error(401, 'Not signed in');
	if (!locals.organisation) error(403, 'No organisation');
	const body = await readBody(request);
	const locale = body.locale === 'en' ? 'en' : 'de';
	const facts = summaryFacts(
		body.report,
		{ kind: String(body.kind ?? ''), from: String(body.from ?? ''), to: String(body.to ?? '') },
		locale
	);
	if (!facts) return json({ ok: false, error: 'empty' }, { status: 422 });

	try {
		const result = await complete(
			{ db, config: ai },
			{
				purpose: 'report-summary',
				system: `${SUMMARY_SYSTEM}\n- Write in ${locale === 'en' ? 'English' : 'German'}.`,
				input: facts,
				organisationId: locals.organisation.id,
				userId: locals.user.id
			}
		);
		const text = result.text.trim();
		if (!text || text.length > MAX_SUMMARY)
			return json({ ok: false, error: 'unusable' }, { status: 422 });
		return json({ ok: true, text, leftover: result.leftover });
	} catch (cause) {
		if (cause instanceof AiUnavailableError) error(403, 'AI is switched off');
		error(502, 'The AI model did not answer');
	}
};
