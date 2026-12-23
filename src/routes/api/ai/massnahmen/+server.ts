import { error, json } from '@sveltejs/kit';
import { ai } from '#lib/server/ai/index.js';
import { AiUnavailableError, complete } from '#lib/server/ai/gateway.js';
import { db } from '#lib/server/db/index.js';
import { readBody } from '#lib/server/record-api.js';
import { validateRecord } from '#lib/records/validate.js';
import { advicePrompt, readAdvice } from '#lib/tools/_shared/advice.js';
import { adviceTopics } from '#lib/tools/advice.js';
import { getRecordTool } from '#lib/tools/registry.js';
import type { RequestHandler } from './$types';

/** needs the database and a signed-in user; never part of a static build */
export const prerender = false;

/**
 * `POST /api/ai/massnahmen` with `{ tool, topic, data, inPlace, locale }`:
 * measures the AI recommends for one weak spot of a record, picked from those
 * the tool offers. Nothing is stored here.
 */
export const POST: RequestHandler = async ({ request, locals }) => {
	if (!locals.user) error(401, 'Not signed in');
	if (!locals.organisation) error(403, 'No organisation');
	const body = await readBody(request);
	const tool = typeof body.tool === 'string' ? getRecordTool(body.tool) : undefined;
	const topicFor = adviceTopics[String(body.tool)];
	if (!tool || !topicFor) error(404, 'No such tool');
	if (!body.data || typeof body.data !== 'object' || Array.isArray(body.data))
		error(400, 'data missing');
	const locale = body.locale === 'en' ? 'en' : 'de';

	// only known fields in their types reach the model
	const data = validateRecord(tool.definition, body.data as Record<string, unknown>, {
		draft: true
	}).data;
	const inPlace = Array.isArray(body.inPlace) ? body.inPlace.map(String) : [];
	const topic = topicFor(data, String(body.topic), locale, inPlace);
	if (!topic) return json({ ok: false, error: 'nothing-to-advise' }, { status: 422 });

	const prompt = advicePrompt(topic, locale);
	try {
		const result = await complete(
			{ db, config: ai },
			{
				purpose: `advice-${body.tool}`,
				system: prompt.system,
				input: prompt.input,
				organisationId: locals.organisation.id,
				userId: locals.user.id
			}
		);
		const advice = readAdvice(result.text, topic);
		if (!advice) return json({ ok: false, error: 'unusable' }, { status: 422 });
		return json({ ok: true, advice });
	} catch (cause) {
		if (cause instanceof AiUnavailableError) error(403, 'AI is switched off');
		error(502, 'The AI model did not answer');
	}
};
