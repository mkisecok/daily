import { browser } from '$app/env';
import { resolve } from '$app/paths';
import { NOTES } from '#lib/notes/tool.js';
import { getLocale } from '#lib/paraglide/runtime.js';
import {
	composeReport,
	KIND_CATEGORIES,
	type Report,
	type ReportKind,
	type RunSummary
} from '#lib/reports/compose.js';
import { composeKiTests, type KiTests } from '#lib/reports/ki-tests.js';
import { getStore } from '#lib/records/store/index.js';
import { periodSheet, totals, type Totals } from '#lib/time/time.js';
import { TIME } from '#lib/time/tool.js';
import type { StoredRecord } from '#lib/records/types.js';
import { getQuestionnaire, getRecordTool, tools } from '#lib/tools/registry.js';
import { GAP_TOOLS, registerGaps, type Gap, type GapArea } from '#lib/workspace/gaps.js';
import type { PageLoad } from './$types';

/** records come from the store, so the page renders on the client only */
export const ssr = false;

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const KINDS: ReportKind[] = ['gesamt', 'datenschutz', 'ki', 'audit'];

/** the gaps between registers each kind of report names */
const GAP_AREAS: Record<ReportKind, GapArea[]> = {
	gesamt: ['datenschutz', 'ki'],
	datenschutz: ['datenschutz'],
	ki: ['ki'],
	audit: []
};

/** one matter's time in the report period */
export type MatterTime = { id: string; title: string; number: string } & Totals;

/** `?art=datenschutz&von=2026-01-01&bis=2026-12-31`; defaults to this year's overall report */
export const load: PageLoad = async ({ data, url, fetch, depends }) => {
	depends('records:data');
	const year = new Date().getFullYear();
	const kindParam = url.searchParams.get('art') as ReportKind | null;
	const kind: ReportKind = kindParam && KINDS.includes(kindParam) ? kindParam : 'gesamt';
	const from = url.searchParams.get('von') ?? '';
	const to = url.searchParams.get('bis') ?? '';
	const period = {
		from: DAY.test(from) ? from : `${year}-01-01`,
		to: DAY.test(to) ? to : `${year}-12-31`
	};
	const base = {
		...data,
		kind,
		period,
		report: null as Report | null,
		gaps: [] as Gap[],
		kiTests: null as KiTests | null,
		time: null as { matters: MatterTime[]; total: Totals } | null
	};
	// prerendering still calls load; the browser loads again
	if (!browser) return base;

	const categories = KIND_CATEGORIES[kind];
	const inScope = tools.filter((t) => categories.includes(t.category) && t.status !== 'planned');
	const recordTools = inScope.flatMap((t) => {
		const tool = getRecordTool(t.slug);
		return tool && t.slug !== NOTES ? [tool] : [];
	});
	const questionnaires = inScope
		.filter((t) => getQuestionnaire(t.slug))
		.map((t) => ({ slug: t.slug, name: t.name }));

	const store = getStore();
	const lists = await Promise.all(recordTools.map((t) => store.list(t.manifest.slug)));
	const records: Record<string, StoredRecord[]> = Object.fromEntries(
		recordTools.map((t, i) => [t.manifest.slug, lists[i]])
	);
	let runs: RunSummary[] = [];
	if (!data.preview) {
		const response = await fetch(`${resolve('/api/runs')}?from=${period.from}&to=${period.to}`);
		if (response.ok) runs = (await response.json()) as RunSummary[];
	}
	const report = composeReport({
		tools: recordTools,
		questionnaires,
		records,
		deadlines: await store.deadlines(),
		runs,
		period,
		locale: getLocale(),
		now: new Date()
	});
	// gaps are a state of today, not of the period: they read every live entry
	const registers = await Promise.all(GAP_TOOLS.map((slug) => store.list(slug)));
	const gaps = registerGaps(
		Object.fromEntries(GAP_TOOLS.map((slug, i) => [slug, registers[i]]))
	).filter((gap) => GAP_AREAS[kind].includes(gap.area));
	// the tests of the AI systems: the KI and the overall report carry them
	let kiTests: KiTests | null = null;
	if (kind === 'ki' || kind === 'gesamt') {
		const [systems, checklists] = await Promise.all([
			store.list('ki-register'),
			store.list('pruefkatalog')
		]);
		kiTests = composeKiTests({ systems, checklists, period, now: new Date() });
	}
	// the time spent on matters in the period; an audit report leaves it out
	let time: typeof base.time = null;
	if (kind !== 'audit') {
		const [entries, matters] = await Promise.all([store.list(TIME), store.list('vorgang')]);
		const sheet = periodSheet(entries, period.from, period.to);
		if (sheet.length > 0) {
			const byId = new Map(matters.map((matter) => [matter.id, matter]));
			time = {
				matters: sheet.map((row) => ({
					id: row.matter,
					title: byId.get(row.matter)?.title ?? '',
					number: String(byId.get(row.matter)?.data.nummer ?? ''),
					minutes: row.minutes,
					billable: row.billable
				})),
				total: totals(sheet.flatMap((row) => row.entries))
			};
		}
	}
	return { ...base, report, gaps, kiTests, time };
};
