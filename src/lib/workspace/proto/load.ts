/**
 * PROTOTYPE: the data the alternative start pages show, read like "Heute"
 * reads it. Only for comparing designs; not merged as it is.
 */
import { getStore } from '../../records/store/index.js';
import type { Deadline } from '../../records/types.js';
import { getRecordTool, getTool } from '../../tools/registry.js';
import { GAP_TOOLS, registerGaps, type Gap } from '../gaps.js';
import { CASE_TOOLS, openCases, sortCases, type OpenCase } from '../today.js';

export type TodayData = { deadlines: Deadline[]; cases: OpenCase[]; gaps: Gap[] };

export async function loadToday(): Promise<TodayData> {
	const store = getStore();
	const deadlines = await store.deadlines();
	const lists = await Promise.all(
		CASE_TOOLS.map(async (slug) => {
			const tool = getRecordTool(slug);
			return tool ? openCases(tool.definition, await store.list(slug)) : [];
		})
	);
	const registers = await Promise.all(GAP_TOOLS.map((slug) => store.list(slug)));
	return {
		deadlines,
		cases: sortCases(lists.flat(), deadlines),
		gaps: registerGaps(Object.fromEntries(GAP_TOOLS.map((slug, i) => [slug, registers[i]])))
	};
}

/** the area colours of a tool, as CSS variables for a card */
export function areaStyle(slug: string): string {
	const area = getTool(slug)?.category ?? 'datenschutz';
	return `--area: var(--area-${area}); --area-soft: var(--area-${area}-soft);`;
}
