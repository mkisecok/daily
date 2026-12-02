import { describe, expect, it } from 'vitest';
import type { RecordData, StoredRecord } from '../../records/types.js';
import { change, history, signed } from './trend.js';

const stored = (id: string, toolSlug: string, data: RecordData): StoredRecord => ({
	id,
	toolSlug,
	definitionVersion: 2,
	state: null,
	title: id,
	data,
	version: 1,
	createdAt: '2026-12-01T00:00:00Z',
	updatedAt: '2026-12-01T00:00:00Z',
	archivedAt: null
});
const audit = (id: string, date: string, previous?: string) =>
	stored(id, 'auditprogramm', { durchgefuehrt_am: date, vorheriges_audit: previous ?? null });
/** a checklist of `audit` with `met` questions answered yes and `unmet` no */
const checklist = (id: string, of: string, met: number, unmet: number) =>
	stored(id, 'pruefkatalog', {
		audit: of,
		vorlage: 'tom',
		...Object.fromEntries(
			Array.from({ length: met + unmet }, (_, i) => [`q_tom_${i + 1}`, i < met ? 'ja' : 'nein'])
		)
	});

describe('Erfüllungsgrad im Verlauf', () => {
	const audits = [
		audit('2024', '2024-11-20'),
		audit('2025', '2025-11-20', '2024'),
		audit('2026', '2026-11-20', '2025')
	];
	const checklists = [
		checklist('k24', '2024', 4, 3),
		checklist('k25', '2025', 5, 2),
		checklist('k26a', '2026', 6, 1),
		checklist('k26b', '2026', 7, 0)
	];

	it('follows the links back, oldest first, with each audit’s rate across its checklists', () => {
		const points = history(audits[2]!, audits, checklists);
		expect(points.map((p) => [p.id, p.date, p.rate])).toEqual([
			['2024', '2024-11-20', 57],
			['2025', '2025-11-20', 71],
			['2026', '2026-11-20', 92]
		]);
		expect(change(points)).toBe(21);
	});

	it('stops at a loop of links and leaves the change open without two rates', () => {
		const loop = [audit('a', '2025-01-01', 'b'), audit('b', '2024-01-01', 'a')];
		expect(history(loop[0]!, loop, []).map((p) => p.id)).toEqual(['b', 'a']);
		expect(change(history(loop[0]!, loop, []))).toBeNull();
		expect(change(history(audits[0]!, audits, checklists))).toBeNull();
	});

	it('writes the change with its sign', () => {
		expect([signed(11), signed(-4), signed(0)]).toEqual(['+11', '−4', '±0']);
	});
});
