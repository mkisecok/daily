import { describe, expect, it } from 'vitest';
import type { Overview } from './clients.js';
import { composeDigest } from './digest.js';

const now = new Date('2026-11-16T06:00:00Z');
const toolName = (slug: string) =>
	slug === 'datenpanne' ? { de: 'Datenpanne', en: 'Data breach' } : undefined;

const deadline = (dueAt: string, organisationName: string) => ({
	kind: 'meldung-aufsicht',
	label: { de: 'Meldung an die Aufsichtsbehörde', en: 'Notification to the authority' },
	dueAt,
	recordId: 'r1',
	toolSlug: 'datenpanne',
	recordTitle: 'Fehlversand an Max Mustermann',
	organisationId: 'o1',
	organisationName
});

const none = { minutes: 0, billable: 0 };
const overview: Overview = {
	rows: [
		{
			id: 'o1',
			name: 'Muster GmbH',
			kind: 'mandant',
			overdue: 1,
			soon: 1,
			cases: 2,
			gaps: 1,
			time: none
		},
		{
			id: 'o2',
			name: 'Eigene Kanzlei',
			kind: 'eigene',
			overdue: 0,
			soon: 0,
			cases: 0,
			gaps: 0,
			time: none
		}
	],
	pressing: [
		deadline('2026-11-14T08:00:00.000Z', 'Muster GmbH'),
		deadline('2026-11-18T08:00:00.000Z', 'Muster GmbH')
	],
	month: '2026-11',
	time: none
};

const input = {
	overview,
	name: 'Alex',
	locale: 'de',
	origin: 'https://daily.example.de/',
	now,
	toolName
};

describe('the weekly email', () => {
	it('lists what is due by client, tool and kind, the overdue marked', () => {
		const digest = composeDigest(input)!;
		expect(digest.subject).toBe('Daily: 1 überfällig, 1 diese Woche fällig');
		expect(digest.text).toContain(
			'- 14.11.2026 · Muster GmbH · Datenpanne: Meldung an die Aufsichtsbehörde (überfällig)'
		);
		expect(digest.text).toContain(
			'- 18.11.2026 · Muster GmbH · Datenpanne: Meldung an die Aufsichtsbehörde\n'
		);
		expect(digest.text).toContain(
			'- Muster GmbH: 1 überfällig, 1 diese Woche fällig, 2 offene Vorgänge, 1 Lücke zwischen Registern'
		);
		expect(digest.text).not.toContain('Eigene Kanzlei:');
		expect(digest.text).toContain('Öffnen: https://daily.example.de/mandanten');
		expect(digest.text).toContain('Abbestellen unter Konto: https://daily.example.de/konto');
	});

	it('never names an entry, which may name a person', () => {
		expect(composeDigest(input)!.text).not.toContain('Mustermann');
	});

	it('speaks English and links the English pages', () => {
		const digest = composeDigest({ ...input, locale: 'en' })!;
		expect(digest.subject).toBe('Daily: 1 overdue, 1 due this week');
		expect(digest.text).toContain('Open: https://daily.example.de/en/mandanten');
	});

	it('leaves out the client name with one organisation only', () => {
		const one = { ...overview, rows: [overview.rows[0]!] };
		const digest = composeDigest({ ...input, overview: one })!;
		expect(digest.text).toContain('- 18.11.2026 · Datenpanne:');
		expect(digest.text).toContain('Öffnen: https://daily.example.de/\n');
	});

	it('sends nothing when nothing is due and no register has a gap', () => {
		const calm: Overview = {
			rows: [
				{
					id: 'o1',
					name: 'Muster GmbH',
					kind: 'mandant',
					overdue: 0,
					soon: 0,
					cases: 3,
					gaps: 0,
					time: none
				}
			],
			pressing: [],
			month: '2026-11',
			time: none
		};
		expect(composeDigest({ ...input, overview: calm })).toBeNull();
	});

	it('counts the deadlines beyond the first twenty', () => {
		const many = {
			...overview,
			pressing: Array.from({ length: 23 }, () =>
				deadline('2026-11-18T08:00:00.000Z', 'Muster GmbH')
			)
		};
		expect(composeDigest({ ...input, overview: many })!.text).toContain('… und 3 weitere');
	});
});
