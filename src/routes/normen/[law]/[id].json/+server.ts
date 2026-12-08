import { error, json } from '@sveltejs/kit';
import { lawById } from '#lib/normen/laws.js';
import { allProvisionIds, lawText } from '#lib/server/normen.js';
import type { EntryGenerator, RequestHandler } from './$types';

/** a static file per provision, both languages, for the preview card on citations */
export const prerender = true;

export const entries: EntryGenerator = () => allProvisionIds();

export const GET: RequestHandler = ({ params }) => {
	const law = lawById(params.law);
	const provision = law && lawText(law.id).provisions.find((p) => p.id === params.id);
	if (!provision) error(404, 'Not found');
	return json(provision);
};
