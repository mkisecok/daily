import { error, json } from '@sveltejs/kit';
import { ai } from '#lib/server/ai/index.js';
import { AiUnavailableError, complete } from '#lib/server/ai/gateway.js';
import { db } from '#lib/server/db/index.js';
import { readBody } from '#lib/server/record-api.js';
import { validateRecord } from '#lib/records/validate.js';
import { factsOf, missing, systemFor } from '#lib/tools/_shared/letters.js';
import { letterDrafts } from '#lib/tools/drafts.js';
import { getRecordTool } from '#lib/tools/registry.js';
import type { RequestHandler } from './$types';

/** needs the database and a signed-in user; never part of a static build */
export const prerender = false;

const MAX_BODY = 6000;

/**
 * `POST /api/ai/entwurf` with `{ tool, draft, data, locale }`: a letter's
 * body or a field's text, drafted from the record's facts as they stand in
 * the form, for the active organisation. Returns only the model's text; the
 * browser adds a letter's fixed paragraphs. Nothing is stored here.
 */
export const POST: RequestHandler = async ({ request, locals }) => {
	if (!locals.user) error(401, 'Not signed in');
	if (!locals.organisation) error(403, 'No organisation');
	const body = await readBody(request);
	const tool = typeof body.tool === 'string' ? getRecordTool(body.tool) : undefined;
	const draft = letterDrafts[String(body.tool)]?.find((d) => d.id === body.draft);
	if (!tool || !draft) error(404, 'No such draft');
	if (!body.data || typeof body.data !== 'object' || Array.isArray(body.data))
		error(400, 'data missing');
	const locale = body.locale === 'en' ? 'en' : 'de';

	// the same normalising the store applies, so only known fields in their types reach the model
	const data = validateRecord(tool.definition, body.data as Record<string, unknown>).data;
	if (!draft.applies(data) || missing(draft, data).length > 0) {
		return json({ ok: false, error: 'incomplete' }, { status: 422 });
	}

	try {
		const result = await complete(
			{ db, config: ai },
			{
				purpose: `${draft.close ? 'letter' : 'text'}-${body.tool}-${draft.id}`,
				system: systemFor(draft, locale),
				input: factsOf(tool.definition, draft, data, locale),
				organisationId: locals.organisation.id,
				userId: locals.user.id
			}
		);
		const text = result.text.trim();
		if (!text || text.length > MAX_BODY)
			return json({ ok: false, error: 'unusable' }, { status: 422 });
		return json({ ok: true, text, leftover: result.leftover });
	} catch (cause) {
		if (cause instanceof AiUnavailableError) error(403, 'AI is switched off');
		error(502, 'The AI model did not answer');
	}
};
