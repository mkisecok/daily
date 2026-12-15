import { error } from '@sveltejs/kit';
import { lessonTools } from '#lib/tools/lesson-tools.js';
import type { EntryGenerator, PageLoad } from './$types';

/** every module, so static builds prerender its page */
export const entries: EntryGenerator = () =>
	lessonTools.map((tool) => ({ slug: tool.manifest.slug }));

export const load: PageLoad = ({ params }) => {
	const module = lessonTools.find((tool) => tool.manifest.slug === params.slug);
	if (!module) error(404, 'Modul nicht gefunden');
	return { tool: module.manifest, lesson: module.lesson };
};
