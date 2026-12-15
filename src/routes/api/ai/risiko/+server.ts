import { error, json } from '@sveltejs/kit';
import { ai } from '#lib/server/ai/index.js';
import { AiUnavailableError, complete } from '#lib/server/ai/gateway.js';
import { db } from '#lib/server/db/index.js';
import { readBody } from '#lib/server/record-api.js';
import { validateRecord } from '#lib/records/validate.js';
import { parseAnswer, QUESTIONS, riskPrompt, type Question } from '#lib/tools/dsfa/ask.js';
import { definition, RISKS } from '#lib/tools/dsfa/definition.js';
import { treatmentsFor } from '#lib/tools/dsfa/treatment.js';
import type { RequestHandler } from './$types';

/** needs the database and a signed-in user; never part of a static build */
export const prerender = false;

const MAX_ANSWER = 2000;

/**
 * `POST /api/ai/risiko` with `{ data, risk, question, inPlace, text, locale }`:
 * an answer about one risk of a DPIA, from the record as it stands. For
 * `massnahmen` the answer also names catalogue measures not yet in place.
 * Nothing is stored here.
 */
export const POST: RequestHandler = async ({ request, locals }) => {
	if (!locals.user) error(401, 'Not signed in');
	if (!locals.organisation) error(403, 'No organisation');
	const body = await readBody(request);
	const risk = RISKS.find((r) => r.id === body.risk);
	const question = QUESTIONS.find((q) => q === body.question) as Question | undefined;
	if (!risk || !question) error(404, 'No such question');
	if (!body.data || typeof body.data !== 'object' || Array.isArray(body.data))
		error(400, 'data missing');
	const own = typeof body.text === 'string' ? body.text.trim() : '';
	if (question === 'frei' && !own) error(400, 'question missing');
	const locale = body.locale === 'en' ? 'en' : 'de';

	// only known fields in their types reach the model
	const data = validateRecord(definition, body.data as Record<string, unknown>, {
		draft: true
	}).data;
	const inPlace = new Set(Array.isArray(body.inPlace) ? body.inPlace.map(String) : []);
	const open = treatmentsFor(risk.goal, null).filter((t) => !inPlace.has(t.key));
	const prompt = riskPrompt(question, data, risk.id, open, locale, own);

	try {
		const result = await complete(
			{ db, config: ai },
			{
				purpose: `risk-dsfa-${question}`,
				system: prompt.system,
				input: prompt.input,
				organisationId: locals.organisation.id,
				userId: locals.user.id
			}
		);
		const answer = parseAnswer(result.text, open);
		if (!answer.text || answer.text.length > MAX_ANSWER)
			return json({ ok: false, error: 'unusable' }, { status: 422 });
		return json({ ok: true, ...answer, leftover: result.leftover });
	} catch (cause) {
		if (cause instanceof AiUnavailableError) error(403, 'AI is switched off');
		error(502, 'The AI model did not answer');
	}
};
