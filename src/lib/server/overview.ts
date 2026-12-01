import { TIME } from '../time/tool.js';
import { getRecordTool } from '../tools/registry.js';
import { overview, type ClientInput, type Overview } from '../workspace/clients.js';
import { GAP_TOOLS, registerGaps } from '../workspace/gaps.js';
import { CASE_TOOLS, openCases } from '../workspace/today.js';
import type { OrganisationSummary } from './org.js';
import type { RecordStore } from '../records/store/types.js';

/** the records of one organisation, as the user sees them */
export type StoreOf = (organisationId: string) => Pick<RecordStore, 'deadlines' | 'list'>;

/**
 * deadlines, open cases, gaps and this month's time of every organisation the user belongs to,
 * read organisation by organisation through the same store as the app. The
 * caller passes the store, so the worker can gather it without a request.
 */
export async function clientOverview(
	organisations: OrganisationSummary[],
	storeOf: StoreOf,
	now = new Date()
): Promise<Overview> {
	const clients = await Promise.all(
		organisations.map(async (org): Promise<ClientInput> => {
			const store = storeOf(org.id);
			const [deadlines, cases, registers, time] = await Promise.all([
				store.deadlines(),
				Promise.all(
					CASE_TOOLS.map(async (slug) => {
						const tool = getRecordTool(slug);
						return tool ? openCases(tool.definition, await store.list(slug)) : [];
					})
				),
				Promise.all(GAP_TOOLS.map((slug) => store.list(slug))),
				store.list(TIME)
			]);
			return {
				id: org.id,
				name: org.name,
				kind: org.kind,
				deadlines,
				cases: cases.flat(),
				gaps: registerGaps(Object.fromEntries(GAP_TOOLS.map((slug, i) => [slug, registers[i]]))),
				time
			};
		})
	);
	return overview(clients, now);
}
