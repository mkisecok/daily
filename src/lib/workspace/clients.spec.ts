import { describe, expect, it } from 'vitest';
import type { Deadline, StoredRecord } from '../records/types.js';
import { overview, safeTarget } from './clients.js';

const now = new Date('2026-11-30T09:00:00Z');
const deadline = (recordId: string, dueAt: string): Deadline =>
	({
		recordId,
		toolSlug: 'datenpanne',
		recordTitle: recordId,
		kind: 'meldung',
		label: { de: 'Meldung', en: 'Notification' },
		dueAt
	}) as Deadline;
const open = { id: 'c' } as StoredRecord;
const spent = (datum: string, minuten: number, abrechenbar = true) =>
	({ data: { vorgang: 'v', datum, minuten, abrechenbar } }) as unknown as StoredRecord;

describe('overview of all clients', () => {
	const clients = [
		{
			id: 'own',
			name: 'Eigene',
			kind: 'eigene' as const,
			deadlines: [],
			cases: [],
			gaps: [],
			time: []
		},
		{
			id: 'a',
			name: 'Bäckerei',
			kind: 'mandant' as const,
			deadlines: [
				deadline('soon', '2026-12-03T09:00:00Z'),
				deadline('later', '2027-02-01T09:00:00Z')
			],
			cases: [open],
			gaps: [],
			time: [spent('2026-11-03', 90), spent('2026-11-20', 30, false), spent('2026-10-31', 600)]
		},
		{
			id: 'b',
			name: 'Praxis',
			kind: 'mandant' as const,
			deadlines: [deadline('late', '2026-11-28T09:00:00Z')],
			cases: [open, open],
			gaps: [{ id: 'x' }, { id: 'y' }] as never,
			time: [spent('2026-11-30', 45)]
		}
	];

	it('counts per client and puts the client with most overdue first', () => {
		const { rows } = overview(clients, now);
		expect(rows.map((r) => [r.name, r.overdue, r.soon, r.cases, r.gaps])).toEqual([
			['Praxis', 1, 0, 2, 2],
			['Bäckerei', 0, 1, 1, 0],
			['Eigene', 0, 0, 0, 0]
		]);
	});

	it('lists what presses across clients, earliest first, each with its client', () => {
		const { pressing } = overview(clients, now);
		expect(pressing.map((d) => [d.recordId, d.organisationName])).toEqual([
			['late', 'Praxis'],
			['soon', 'Bäckerei']
		]);
	});

	it('adds up this month’s time per client and across all of them', () => {
		const result = overview(clients, now);
		expect(result.month).toBe('2026-11');
		expect(result.rows.map((r) => [r.name, r.time])).toEqual([
			['Praxis', { minutes: 45, billable: 45 }],
			['Bäckerei', { minutes: 120, billable: 90 }],
			['Eigene', { minutes: 0, billable: 0 }]
		]);
		expect(result.time).toEqual({ minutes: 165, billable: 135 });
	});

	it('lets the own organisation lead a tie', () => {
		const { rows } = overview(
			[clients[1]!, clients[0]!].map((c) => ({ ...c, deadlines: [] })),
			now
		);
		expect(rows[0]!.name).toBe('Eigene');
	});
});

describe('the target after switching', () => {
	it('keeps paths inside Daily and drops anything else', () => {
		expect(safeTarget('/werkzeuge/datenpanne/eintraege?eintrag=1')).toBe(
			'/werkzeuge/datenpanne/eintraege?eintrag=1'
		);
		for (const bad of ['//evil.example', 'https://evil.example', '/\\evil', null, 3]) {
			expect(safeTarget(bad)).toBe('/');
		}
	});
});
