import { describe, expect, it } from 'vitest';
import type { StoredRecord } from '../records/types.js';
import { composeKiTests, readTestRun } from './ki-tests.js';

const record = (
	id: string,
	slug: string,
	title: string,
	data: StoredRecord['data'],
	createdAt = '2026-03-01T10:00:00.000Z'
): StoredRecord => ({
	id,
	toolSlug: slug,
	definitionVersion: 1,
	state: null,
	title,
	data,
	version: 1,
	createdAt,
	updatedAt: createdAt,
	archivedAt: null
});

const system = (id: string, name: string, data: Record<string, unknown> = {}) =>
	record(id, 'ki-register', name, { name, status: 'aktiv', ...data });

const run = (id: string, kind: string, area: string | null, day: string, ergebnis = 'erfuellt') =>
	record(
		id,
		'pruefkatalog',
		`${kind} ${area ?? ''}`.trim(),
		{
			titel: `${kind} ${area ?? ''}`.trim(),
			bereich: area,
			ergebnis
		},
		`${day}T10:00:00.000Z`
	);

const period = { from: '2026-01-01', to: '2026-12-31' };
const now = new Date('2026-06-15T09:00:00.000Z');

describe('recognising test runs', () => {
	it('reads both tests in both languages and ignores other entries', () => {
		expect(readTestRun(run('a', 'Guardrail-Test', 'Bot', '2026-02-01'))?.kind).toBe('guardrail');
		expect(readTestRun(run('b', 'Fairness test', 'Bot', '2026-02-01'))?.kind).toBe('fairness');
		expect(readTestRun(run('c', 'Datenschutzprüfung', 'Bot', '2026-02-01'))).toBeNull();
		expect(readTestRun(run('d', 'Guardrail-Testplan', 'Bot', '2026-02-01'))).toBeNull();
	});

	it('falls back to the title for the system and drops unknown results', () => {
		const r = record('e', 'pruefkatalog', 'Guardrail-Test Helpdesk', {
			titel: 'Guardrail-Test Helpdesk',
			ergebnis: 'unklar'
		});
		expect(readTestRun(r)).toMatchObject({ system: 'Helpdesk', result: null });
	});
});

describe('KI test section', () => {
	it('counts filled acceptance criteria and skips retired systems', () => {
		const result = composeKiTests({
			systems: [
				system('1', 'Bot', { ak_korrektheit: '95 %', ak_fairness: ' ', ak_robustheit: 'ok' }),
				system('2', 'Alt', { status: 'ausser_betrieb' })
			],
			checklists: [],
			period,
			now
		});
		expect(result.systems.map((s) => [s.name, s.criteria])).toEqual([['Bot', 2]]);
		expect(result.totals).toEqual({ systems: 1, withCriteria: 1, tests: 0, overdue: 0 });
	});

	it('marks a past next test as overdue and warns about a changing system without one', () => {
		const result = composeKiTests({
			systems: [
				system('1', 'A', { aenderung: 'updates', nachtest: '2026-06-14' }),
				system('2', 'B', { aenderung: 'lernt' }),
				system('3', 'C', { aenderung: 'fest' }),
				system('4', 'D', { aenderung: 'updates', nachtest: '2026-06-15' })
			],
			checklists: [],
			period,
			now
		});
		const by = Object.fromEntries(result.systems.map((s) => [s.name, s]));
		expect(by.A).toMatchObject({ overdue: true, noRetest: false });
		expect(by.B).toMatchObject({ overdue: false, noRetest: true, nextTest: null });
		expect(by.C).toMatchObject({ overdue: false, noRetest: false });
		expect(by.D.overdue).toBe(false);
		expect(result.totals.overdue).toBe(1);
	});

	it('matches runs to systems by name, ignoring case, and lists the rest apart', () => {
		const result = composeKiTests({
			systems: [system('1', 'Kunden-Bot')],
			checklists: [
				run('a', 'Guardrail-Test', 'kunden-bot ', '2026-03-01'),
				run('b', 'Fairness-Test', 'Kunden-Bot', '2026-04-01', 'nicht_erfuellt'),
				run('c', 'Guardrail-Test', 'Fremdsystem', '2026-05-01')
			],
			period,
			now
		});
		expect(result.systems[0].tests.map((t) => t.id).sort()).toEqual(['a', 'b']);
		expect(result.unmatched.map((t) => t.id)).toEqual(['c']);
		expect(result.totals.tests).toBe(3);
	});

	it('keeps the latest run per kind and system, and only runs in the period', () => {
		const result = composeKiTests({
			systems: [system('1', 'Bot')],
			checklists: [
				run('old', 'Guardrail-Test', 'Bot', '2026-02-01'),
				run('new', 'Guardrail-Test', 'Bot', '2026-05-01'),
				run('before', 'Guardrail-Test', 'Bot', '2025-12-31'),
				run('after', 'Fairness-Test', 'Bot', '2027-01-01')
			],
			period,
			now
		});
		expect(result.systems[0].tests.map((t) => t.id)).toEqual(['new']);
		expect(result.totals.tests).toBe(2);
	});
});
