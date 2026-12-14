import { describe, expect, it } from 'vitest';
import { fieldById } from '../../records/validate.js';
import { documentReadings } from '../readings.js';
import { pointsFor, PARTS } from './annex.js';
import { definition, SECTIONS } from './definition.js';

describe('reading a TOM annex', () => {
	it('asks every question of the review once, one section per call', () => {
		const reading = documentReadings['tom-pruefung']!;
		expect(reading.variantsOf?.({})).toEqual(PARTS);
		const points = PARTS.flatMap((part) => pointsFor(part)!);
		const questions = SECTIONS.flatMap((s) => s.groups.flatMap((g) => g.questions));
		expect(points).toHaveLength(questions.length);
		expect(new Set(points.map((p) => p.id)).size).toBe(points.length);
		for (const point of points) {
			expect(fieldById(definition, point.id)?.type, point.id).toBe('check');
			expect(point).toMatchObject({ kind: 'check', partial: true });
		}
		expect(pointsFor('99')).toBeNull();
		expect(pointsFor()).toBeNull();
	});

	it('names each question with its reference number in English', () => {
		const [first] = pointsFor('01')!;
		expect(first.id).toBe('q_101_1');
		expect(first.ask).toMatch(/^101\.1 [A-Z]/);
	});
});
