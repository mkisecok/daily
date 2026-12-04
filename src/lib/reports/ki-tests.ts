import type { StoredRecord } from '../records/types.js';
import type { Period } from './compose.js';

export const CRITERIA_FIELDS = [
	'ak_korrektheit',
	'ak_eingreifen',
	'ak_transparenz',
	'ak_robustheit',
	'ak_fairness'
] as const;

export type TestKind = 'guardrail' | 'fairness';
export type TestResult = 'erfuellt' | 'teilweise' | 'nicht_erfuellt';

/** a saved run of the guardrail or fairness test, as read from its Prüfkatalog record */
export type TestRun = {
	id: string;
	kind: TestKind;
	/** day the run was saved, `YYYY-MM-DD` */
	day: string;
	/** the tested system as typed into the test */
	system: string;
	result: TestResult | null;
};

export type SystemTests = {
	id: string;
	name: string;
	/** acceptance criteria that are filled in, of five */
	criteria: number;
	change: 'fest' | 'updates' | 'lernt' | null;
	nextTest: string | null;
	overdue: boolean;
	/** the system changes, yet no re-test is planned */
	noRetest: boolean;
	/** latest run per test kind in the period */
	tests: TestRun[];
};

export type KiTests = {
	systems: SystemTests[];
	/** runs that name no register system */
	unmatched: TestRun[];
	totals: { systems: number; withCriteria: number; tests: number; overdue: number };
};

/**
 * Both tests save their run as a Prüfkatalog record whose title starts with
 * the test's name. The record framework drops data fields a definition does
 * not declare, so no hidden marker can be stored; the title is the marker.
 */
const TEST_TITLE = /^(guardrail|fairness)[- ]test\b/i;

const RESULTS: TestResult[] = ['erfuellt', 'teilweise', 'nicht_erfuellt'];

const text = (value: unknown) => (typeof value === 'string' ? value.trim() : '');

/** the run behind a Prüfkatalog record, or null when the record is something else */
export function readTestRun(record: StoredRecord): TestRun | null {
	const match = TEST_TITLE.exec(text(record.data.titel) || record.title);
	if (!match) return null;
	const title = text(record.data.titel) || record.title;
	const result = text(record.data.ergebnis) as TestResult;
	return {
		id: record.id,
		kind: match[1].toLowerCase() === 'fairness' ? 'fairness' : 'guardrail',
		day: record.createdAt.slice(0, 10),
		system: text(record.data.bereich) || title.slice(match[0].length).trim(),
		result: RESULTS.includes(result) ? result : null
	};
}

const norm = (name: string) => name.trim().toLowerCase();

/**
 * the KI report's test section: per register system (not retired) the
 * acceptance criteria, the change mode and the next test, plus the latest
 * guardrail and fairness run in the period matched to it by name.
 */
export function composeKiTests(input: {
	systems: StoredRecord[];
	checklists: StoredRecord[];
	period: Period;
	now: Date;
}): KiTests {
	const today = input.now.toISOString().slice(0, 10);
	const runs = input.checklists
		.map(readTestRun)
		.filter((run): run is TestRun => run !== null)
		.filter((run) => run.day >= input.period.from && run.day <= input.period.to)
		.sort((a, b) => b.day.localeCompare(a.day));

	const live = input.systems
		.filter((r) => r.data.status !== 'ausser_betrieb')
		.sort((a, b) => a.title.localeCompare(b.title));
	const names = new Set(live.map((r) => norm(r.title)));

	const latest = (list: TestRun[]) =>
		list.filter(
			(run, i) =>
				list.findIndex((o) => o.kind === run.kind && norm(o.system) === norm(run.system)) === i
		);

	const systems = live.map((r): SystemTests => {
		const change = r.data.aenderung;
		const next = text(r.data.nachtest) || null;
		return {
			id: r.id,
			name: r.title,
			criteria: CRITERIA_FIELDS.filter((field) => text(r.data[field]) !== '').length,
			change: change === 'fest' || change === 'updates' || change === 'lernt' ? change : null,
			nextTest: next,
			overdue: next !== null && next < today,
			noRetest: (change === 'updates' || change === 'lernt') && next === null,
			tests: latest(runs.filter((run) => norm(run.system) === norm(r.title)))
		};
	});
	const unmatched = latest(runs.filter((run) => !names.has(norm(run.system))));

	return {
		systems,
		unmatched,
		totals: {
			systems: systems.length,
			withCriteria: systems.filter((s) => s.criteria > 0).length,
			tests: runs.length,
			overdue: systems.filter((s) => s.overdue).length
		}
	};
}
