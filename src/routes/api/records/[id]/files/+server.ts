import { error, json } from '@sveltejs/kit';
import { MAX_BYTES } from '#lib/files/rules.js';
import { filesFor } from '#lib/server/record-api.js';
import type { RequestHandler } from './$types';

/** the evidence files of the entry, without content */
export const GET: RequestHandler = async ({ params, locals }) =>
	json(await filesFor(locals).list(params.id));

const STATUS = {
	empty: 400,
	'too-large': 413,
	type: 415,
	content: 415,
	'not-found': 404,
	archived: 409,
	full: 409
} as const;

/** files one piece of evidence: multipart with a `file` field */
export const POST: RequestHandler = async ({ params, request, locals }) => {
	const files = filesFor(locals);
	const length = Number(request.headers.get('content-length') ?? 0);
	// the form around the file adds a little; anything far beyond the limit is refused unread
	if (length > MAX_BYTES + 64 * 1024) return json({ error: 'too-large' }, { status: 413 });
	const form = await request.formData().catch(() => error(400, 'Expected a form with a file'));
	const file = form.get('file');
	if (!(file instanceof File)) error(400, 'file missing');
	const result = await files.add(params.id, file.name, new Uint8Array(await file.arrayBuffer()));
	if (!result.ok) return json({ error: result.error }, { status: STATUS[result.error] });
	return json(result.value, { status: 201 });
};
