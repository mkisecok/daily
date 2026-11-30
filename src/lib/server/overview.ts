import { getRecordTool } from '../tools/registry.js';
import { overview, type ClientInput, type Overview } from '../workspace/clients.js';
import { GAP_TOOLS, registerGaps } from '../workspace/gaps.js';
import { CASE_TOOLS, openCases } from '../workspace/today.js';
import type { OrganisationSummary } from './org.js';
import { storeOf } from './record-api.js';

/**
 * deadlines, open cases and gaps of every organisation the user belongs to,
 * read organisation by organisation through the same store as the app
 */
export async function clientOverview(
	organisations: OrganisationSummary[],
	userId: string,
	now = new Date()
): Promise<Overview> {
	const clients = await Promise.all(
		organisations.map(async (org): Promise<ClientInput> => {
			const store = storeOf(org.id, userId);
			const [deadlines, cases, registers] = await Promise.all([
				store.deadlines(),
				Promise.all(
					CASE_TOOLS.map(async (slug) => {
						const tool = getRecordTool(slug);
						return tool ? openCases(tool.definition, await store.list(slug)) : [];
					})
				),
				Promise.all(GAP_TOOLS.map((slug) => store.list(slug)))
			]);
			return {
				id: org.id,
				name: org.name,
				kind: org.kind,
				deadlines,
				cases: cases.flat(),
				gaps: registerGaps(Object.fromEntries(GAP_TOOLS.map((slug, i) => [slug, registers[i]])))
			};
		})
	);
	return overview(clients, now);
}
