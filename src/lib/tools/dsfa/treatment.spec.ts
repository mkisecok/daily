import { describe, expect, it } from 'vitest';
import type { RecordData } from '../../records/types.js';
import { applyTreatment, shortestPath, simulate, treatmentsFor } from './treatment.js';

const tom = (data: RecordData) => ({ data, state: 'entwurf' });

describe('treatmentsFor', () => {
	it('lists the measures of the goal with their labels, severity first', () => {
		const list = treatmentsFor('vertraulichkeit', null);
		expect(list[0].key).toBe('datenminimierung:pseudonymisierung');
		expect(list[0].effect.axis).toBe('s');
		expect(list.find((t) => t.key === 'vertraulichkeit:mfa')?.label.de).toBe(
			'Mehr-Faktor-Authentisierung'
		);
		expect(list.every((t) => !t.inPlace)).toBe(true);
	});

	it('marks the measures the linked TOM entry has', () => {
		const list = treatmentsFor(
			'vertraulichkeit',
			tom({ vertraulichkeit_massnahmen: ['rollen'], datenminimierung_massnahmen: [] })
		);
		expect(list.filter((t) => t.inPlace).map((t) => t.key)).toEqual(['vertraulichkeit:rollen']);
	});

	it('knows every goal of the catalogue', () => {
		for (const goal of [
			'vertraulichkeit',
			'integritaet',
			'verfuegbarkeit',
			'datenminimierung',
			'nichtverkettung',
			'transparenz',
			'intervenierbarkeit'
		] as const) {
			expect(treatmentsFor(goal, null).length).toBeGreaterThan(2);
		}
	});
});

describe('simulate', () => {
	const list = treatmentsFor('vertraulichkeit', null);

	it('moves left for likelihood, down for severity, whole steps only', () => {
		const start = { likelihood: 3, severity: 4 };
		expect(simulate(start, list, new Set(['vertraulichkeit:mfa']))).toEqual({
			likelihood: 2,
			severity: 4
		});
		expect(simulate(start, list, new Set(['vertraulichkeit:ruhe']))).toEqual(start);
		expect(
			simulate(start, list, new Set(['vertraulichkeit:ruhe', 'vertraulichkeit:transport']))
		).toEqual({ likelihood: 2, severity: 4 });
		expect(simulate(start, list, new Set(['datenminimierung:pseudonymisierung']))).toEqual({
			likelihood: 3,
			severity: 3
		});
	});

	it('stops at the lowest step', () => {
		const all = new Set(list.map((t) => t.key));
		expect(simulate({ likelihood: 2, severity: 1 }, list, all)).toEqual({
			likelihood: 1,
			severity: 1
		});
	});
});

describe('shortestPath', () => {
	it('takes a high risk out of the red with as few new measures as will do', () => {
		const list = treatmentsFor('vertraulichkeit', null);
		const path = shortestPath({ likelihood: 3, severity: 4 }, list);
		// one strong measure is enough: pseudonymisation lowers the severity to 3
		expect(path?.size).toBe(1);
	});

	it('counts what is in place and adds nothing when it already suffices', () => {
		const list = treatmentsFor(
			'vertraulichkeit',
			tom({ vertraulichkeit_massnahmen: ['mfa', 'rollen'] })
		);
		const path = shortestPath({ likelihood: 3, severity: 4 }, list);
		expect([...(path ?? [])].sort()).toEqual(['vertraulichkeit:mfa', 'vertraulichkeit:rollen']);
	});

	it('is null when the catalogue cannot lower the band', () => {
		const list = treatmentsFor('transparenz', null);
		// severity 4 stays; no transparency measure lowers it, so risk cannot become low
		expect(shortestPath({ likelihood: 1, severity: 4 }, list)).toBeNull();
		expect(shortestPath({ likelihood: 1, severity: 1 }, list)).toBeNull();
	});
});

describe('applyTreatment', () => {
	it('adds the new measures to the text and sets the rating after measures', () => {
		const list = treatmentsFor('vertraulichkeit', null);
		const record = {
			data: { vertraulichkeit_massnahmen: 'Mehr-Faktor-Authentisierung für alle Admins' },
			state: 'entwurf'
		};
		const patch = applyTreatment(
			record,
			'vertraulichkeit',
			list,
			new Set(['vertraulichkeit:mfa', 'vertraulichkeit:rollen']),
			{ likelihood: 1, severity: 4 },
			'de'
		);
		expect(patch).toEqual({
			vertraulichkeit_massnahmen:
				'Mehr-Faktor-Authentisierung für alle Admins\n- Rollen- und Berechtigungskonzept',
			vertraulichkeit_rw: '1',
			vertraulichkeit_rs: '4'
		});
	});
});
