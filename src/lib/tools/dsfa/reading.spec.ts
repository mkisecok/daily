import { describe, expect, it } from 'vitest';
import { fieldById } from '../../records/validate.js';
import { documentReadings } from '../readings.js';
import { definition } from './definition.js';
import { PART_IDS, pointsFor } from './reading.js';

/** the field types a point of each kind fills */
const FILLS: Record<string, string[]> = {
	text: ['text', 'textarea'],
	boolean: ['boolean'],
	multiselect: ['multiselect']
};

describe('reading an existing DPIA', () => {
	it('fills real fields of the DSFA, each once, in three parts', () => {
		expect(documentReadings.dsfa?.variantsOf?.({})).toEqual(['vorhaben', 'bewertung', 'risiken']);
		const points = PART_IDS.flatMap((part) => pointsFor(part)!);
		expect(new Set(points.map((p) => p.id)).size).toBe(points.length);
		for (const point of points) {
			const field = fieldById(definition, point.id);
			expect(field, point.id).toBeDefined();
			expect(FILLS[point.kind], point.id).toContain(field!.type);
		}
		expect(pointsFor('beschluss')).toBeNull();
	});

	it('leaves ratings, decision and sign-off to the people responsible', () => {
		const ids = PART_IDS.flatMap((part) => pointsFor(part)!.map((p) => p.id));
		for (const kept of [
			'beschluss',
			'freigegeben_von',
			'freigegeben_am',
			'vertraulichkeit_w',
			'vertraulichkeit_s'
		])
			expect(ids).not.toContain(kept);
	});

	it('offers the legal bases of the form as values', () => {
		const basis = pointsFor('bewertung')!.find((p) => p.id === 'rechtsgrundlagen')!;
		const field = fieldById(definition, 'rechtsgrundlagen');
		expect(field?.type === 'multiselect' && field.options.map((o) => o.value)).toEqual(
			basis.values
		);
	});
});
