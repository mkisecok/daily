import { error, redirect } from '@sveltejs/kit';
import { resolve } from '$app/paths';
import { and, desc, eq, sql } from 'drizzle-orm';
import { db } from '#lib/server/db/index.js';
import { asTenant } from '#lib/server/db/tenant.js';
import { toolRuns } from '#lib/server/db/schema.js';
import { localized } from '#lib/i18n/links.js';
import { lessonTools } from '#lib/tools/lesson-tools.js';
import { getLesson, getTool } from '#lib/tools/registry.js';
import type { Localized, VerdictLevel } from '#lib/tools/types.js';
import type { EntryGenerator, PageServerLoad } from './$types';

type RunSummary = {
	id: string;
	createdAt: Date;
	verdict: VerdictLevel | null;
	headline: Localized | null;
};

/** the training modules moved to Schulungen; static builds prerender their old addresses as redirects */
export const entries: EntryGenerator = () =>
	lessonTools.map((lesson) => ({ slug: lesson.manifest.slug }));

/** public tool page; lists the signed-in user's previous runs for this tool */
export const load: PageServerLoad = async ({ params, locals }) => {
	if (getLesson(params.slug)) redirect(301, resolve(localized(`/schulungen/modul/${params.slug}`)));
	const tool = getTool(params.slug);
	if (!tool || tool.status === 'planned') error(404, 'Werkzeug nicht gefunden');

	let runs: RunSummary[] = [];
	if (locals.user) {
		const organisationId = locals.organisation?.id;
		if (organisationId) {
			runs = await asTenant(db, [organisationId], (tx) =>
				tx
					.select({
						id: toolRuns.id,
						createdAt: toolRuns.createdAt,
						verdict: sql<VerdictLevel | null>`${toolRuns.verdict}`,
						// each tool words its own result; show that, not a generic label
						headline: sql<Localized | null>`${toolRuns.result} -> 'headline'`
					})
					.from(toolRuns)
					.where(and(eq(toolRuns.organisationId, organisationId), eq(toolRuns.toolSlug, tool.slug)))
					.orderBy(desc(toolRuns.createdAt))
					.limit(20)
			);
		}
	}

	return { tool, runs };
};
