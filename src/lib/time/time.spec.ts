import { describe, expect, it } from 'vitest';
import type { RecordData, StoredRecord } from '../records/types.js';
import {
	decimalHours,
	entriesOf,
	formatDuration,
	monthSheet,
	periodSheet,
	berlinMonth,
	parseDuration,
	sheetRows,
	shiftMonth,
	totals
} from './time.js';

let n = 0;
const entry = (data: RecordData): StoredRecord => ({
	id: `zeit-${++n}`,
	toolSlug: 'zeiten',
	definitionVersion: 1,
	state: null,
	title: String(data.taetigkeit ?? ''),
	data,
	version: 1,
	createdAt: '2026-11-01T09:00:00.000Z',
	updatedAt: '2026-11-01T09:00:00.000Z',
	archivedAt: null
});

describe('durations', () => {
	it('reads minutes, clock time and hours as people type them', () => {
		expect(parseDuration('90')).toBe(90);
		expect(parseDuration('1:30')).toBe(90);
		expect(parseDuration('1,5 h')).toBe(90);
		expect(parseDuration('1.25h')).toBe(75);
		expect(parseDuration('2 Std')).toBe(120);
		expect(parseDuration('45 min')).toBe(45);
		expect(parseDuration('')).toBeNull();
		expect(parseDuration('0')).toBeNull();
		expect(parseDuration('bald')).toBeNull();
		expect(parseDuration('1:75')).toBeNull();
	});

	it('shows hours and minutes, and decimal hours for an invoice', () => {
		expect(formatDuration(90)).toBe('1:30');
		expect(formatDuration(5)).toBe('0:05');
		expect(decimalHours(90, 'de')).toBe('1,50');
		expect(decimalHours(20, 'en')).toBe('0.33');
	});
});

describe('time per matter', () => {
	const a1 = entry({ vorgang: 'a', datum: '2026-11-03', minuten: 60, abrechenbar: true });
	const a2 = entry({ vorgang: 'a', datum: '2026-11-20', minuten: 30, abrechenbar: false });
	const b1 = entry({ vorgang: 'b', datum: '2026-11-10', minuten: 120, abrechenbar: true });
	const old = entry({ vorgang: 'a', datum: '2026-10-31', minuten: 45, abrechenbar: true });

	it('adds up all time and the billable part', () => {
		expect(totals([a1, a2, old])).toEqual({ minutes: 135, billable: 105 });
		expect(entriesOf([a1, a2, b1], 'a').map((e) => e.id)).toEqual([a2.id, a1.id]);
	});

	it('sums a month per matter, the most time first', () => {
		const sheet = monthSheet([a1, a2, b1, old], '2026-11');
		expect(sheet.map((r) => [r.matter, r.minutes, r.billable])).toEqual([
			['b', 120, 120],
			['a', 90, 60]
		]);
	});

	it('lists every entry of the month for the invoice, oldest first', () => {
		const matter = {
			...entry({ nummer: '2026-11-001', fuer_wen: 'Muster GmbH' }),
			id: 'a',
			title: 'Videoüberwachung Lager'
		};
		const rows = sheetRows(monthSheet([a1, a2, old], '2026-11'), [matter], 'de');
		expect(rows[0]![0]).toBe('Datum');
		expect(rows.slice(1)).toEqual([
			[
				'2026-11-03',
				'2026-11-001',
				'Videoüberwachung Lager',
				'Muster GmbH',
				'',
				'1:00',
				'1,00',
				'ja'
			],
			[
				'2026-11-20',
				'2026-11-001',
				'Videoüberwachung Lager',
				'Muster GmbH',
				'',
				'0:30',
				'0,50',
				'nein'
			]
		]);
	});

	it('steps between months across the year', () => {
		expect(shiftMonth('2026-01', -1)).toBe('2025-12');
		expect(shiftMonth('2026-12', 1)).toBe('2027-01');
	});

	it('sums a report period per matter, both days included, and knows the German month', () => {
		const sheet = periodSheet([a1, a2, b1, old], '2026-11-01', '2026-11-30');
		expect(sheet.map((row) => row.matter)).toEqual(
			monthSheet([a1, a2, b1, old], '2026-11').map((r) => r.matter)
		);
		expect(periodSheet([old], String(old.data.datum), String(old.data.datum))).toHaveLength(1);
		expect(berlinMonth(new Date('2026-11-30T23:30:00Z'))).toBe('2026-12');
		expect(berlinMonth(new Date('2026-11-30T22:30:00Z'))).toBe('2026-11');
	});
});
