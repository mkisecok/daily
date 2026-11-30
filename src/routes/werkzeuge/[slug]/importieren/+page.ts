import { error } from '@sveltejs/kit';
import { importable } from '#lib/records/import.js';
import { getRecordTool, getTool, tools } from '#lib/tools/registry.js';
import type { EntryGenerator, PageLoad } from './$types';

/** the file is read and the entries are created in the browser */
export const ssr = false;

/** every register a spreadsheet can fill, so static builds can prerender its import page */
export const entries: EntryGenerator = () =>
	tools
		.filter((tool) => {
			const recordTool = getRecordTool(tool.slug);
			return tool.status !== 'planned' && recordTool && importable(recordTool.definition);
		})
		.map((tool) => ({ slug: tool.slug }));

export const load: PageLoad = ({ params, data }) => {
	const tool = getTool(params.slug);
	const recordTool = getRecordTool(params.slug);
	if (!tool || tool.status === 'planned' || !recordTool || !importable(recordTool.definition)) {
		error(404, 'Werkzeug nicht gefunden');
	}
	return { ...data, tool, definition: recordTool.definition };
};
