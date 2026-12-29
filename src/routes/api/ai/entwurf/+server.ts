import { error, json } from '@sveltejs/kit';
import { ai } from '#lib/server/ai/index.js';
import { AiUnavailableError, complete } from '#lib/server/ai/gateway.js';
import { citedIn, provisionsFor } from '#lib/normen/ask.js';
import { findProvisions } from '#lib/server/ai/provisions.js';
import { db } from '#lib/server/db/index.js';
import { readBody, storeFor } from '#lib/server/record-api.js';
import { validateRecord } from '#lib/records/validate.js';
import {
	factsOf,
	missing,
	strayFigures,
	systemFor,
	withoutMarkup
} from '#lib/tools/_shared/letters.js';
import { letterDrafts } from '#lib/tools/drafts.js';
import { getRecordTool } from '#lib/tools/registry.js';
import type { RequestHandler } from './$types';

/** needs the database and a signed-in user; never part of a static build */
export const prerender = false;

const MAX_BODY = 6000;

/**
 * `POST /api/ai/entwurf` with `{ tool, draft, data, locale }`: a letter's
 * body or a field's text, drafted from the record's facts as they stand in
 * the form, for the active organisation. Facts from linked records and the
 * provisions a draft rests on are looked up here. Returns the model's text,
 * the provisions it cites and what it names without a basis; the browser
 * adds a letter's fixed paragraphs. Nothing is stored here.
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

	const linked = draft.linked ? await draft.linked(data, await storeFor(locals), locale) : [];
	if (!linked) return json({ ok: false, error: 'incomplete' }, { status: 422 });

	try {
		const passages = draft.sources
			? await findProvisions(
					{ db, config: ai },
					{
						question: draft.sources(data),
						locale,
						organisationId: locals.organisation.id,
						userId: locals.user.id
					}
				)
			: [];
		const input = [
			factsOf(tool.definition, draft, data, locale),
			...linked,
			...(draft.sources ? ['', provisionsFor(passages)] : [])
		].join('\n');
		const result = await complete(
			{ db, config: ai },
			{
				purpose: `${draft.close ? 'letter' : 'text'}-${body.tool}-${draft.id}`,
				system: systemFor(draft, locale),
				input,
				organisationId: locals.organisation.id,
				userId: locals.user.id
			}
		);
		const text = withoutMarkup(result.text);
		const { cites, unbacked } = citedIn(text, passages);
		if (!text || text.length > MAX_BODY || (draft.sources && cites.length === 0))
			return json({ ok: false, error: 'unusable' }, { status: 422 });
		return json({
			ok: true,
			text,
			leftover: result.leftover,
			// a letter or finding names provisions from its own facts, so only a draft with sources is held to them
			cites,
			unbacked: draft.sources ? unbacked : [],
			stray: strayFigures(text, input)
		});
	} catch (cause) {
		if (cause instanceof AiUnavailableError) error(403, 'AI is switched off');
		error(502, 'The AI model did not answer');
	}
};
