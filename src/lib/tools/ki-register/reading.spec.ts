import { describe, expect, it } from 'vitest';
import { fieldById } from '../../records/validate.js';
import { definition } from './definition.js';
import { POINTS, suggestionsFrom } from './reading.js';

describe('reading a system description', () => {
	it('asks only about fields of the register, with their own option values', () => {
		for (const point of POINTS) {
			const field = fieldById(definition, point.id);
			expect(field, point.id).toBeDefined();
			if (point.values) {
				expect(point.values).toEqual(
					(field as { options: { value: string }[] }).options.map((o) => o.value)
				);
			}
		}
	});

	it('never asks for the role, the responsible person or the risk class', () => {
		const ids = POINTS.map((p) => p.id);
		for (const id of ['rolle', 'verantwortlich', 'risikoklasse', 'status']) {
			expect(ids).not.toContain(id);
		}
	});

	it('takes the quote of a name from the text', () => {
		const text = 'Der Schreibassistent Pro der Muster AI GmbH formuliert Antworten.';
		const suggestions = suggestionsFrom(
			JSON.stringify({
				anbieter: { value: 'Muster AI GmbH', quote: 'Schreibassistent Pro der Muster AI GmbH' },
				modell: { value: 'GPT-9', quote: 'nutzt das Modell GPT-9' }
			}),
			text
		)!;
		expect(suggestions.map((s) => [s.field, s.backed])).toEqual([
			['anbieter', true],
			['modell', false]
		]);
	});
});
