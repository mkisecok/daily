import { error } from '@sveltejs/kit';
import { filesFor } from '#lib/server/record-api.js';
import type { RequestHandler } from './$types';

/**
 * the file itself, always as a download with the type Daily checked on
 * upload, so a stored file never runs as a page of this site
 */
export const GET: RequestHandler = async ({ params, locals }) => {
	const file = await filesFor(locals).get(params.id);
	if (!file) error(404, 'Not found');
	return new Response(new Uint8Array(file.content), {
		headers: {
			'content-type': file.type,
			'content-length': String(file.size),
			'content-disposition': `attachment; filename*=UTF-8''${encodeURIComponent(file.name)}`,
			'x-content-type-options': 'nosniff',
			'content-security-policy': "default-src 'none'; sandbox",
			'cache-control': 'private, no-store'
		}
	});
};

/** deletes the file; the entry's history keeps that it was filed and removed */
export const DELETE: RequestHandler = async ({ params, locals }) => {
	if (!(await filesFor(locals).remove(params.id))) error(404, 'Not found');
	return new Response(null, { status: 204 });
};
