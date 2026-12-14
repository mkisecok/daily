import { describe, expect, it } from 'vitest';
import { documentReadings } from '../readings.js';
import { TEMPLATES } from './definition.js';
import { noteFor, pointsFor } from './evidence.js';

describe('evidence for a checklist', () => {
	it('turns every question of a template into a point that may be met in part', () => {
		const points = pointsFor('datenpannen')!;
		expect(points).toHaveLength(TEMPLATES.datenpannen.questions.length);
		expect(points[0]).toMatchObject({ id: 'q_datenpannen_1', kind: 'check', partial: true });
		expect(points[0].ask).toBe(TEMPLATES.datenpannen.questions[0].en);
		expect(pointsFor('unbekannt')).toBeNull();
		expect(pointsFor()).toBeNull();
	});

	it('is offered once a template is chosen and asks that template', () => {
		const reading = documentReadings.pruefkatalog!;
		expect(reading.when?.({ vorlage: null })).toBe(false);
		expect(reading.when?.({ vorlage: 'kivo' })).toBe(true);
		expect(reading.variantsOf?.({ vorlage: 'kivo' })).toEqual(['kivo']);
		expect(reading.variantsOf?.({ vorlage: null })).toEqual([]);
	});

	it('notes the document, the place and the quote', () => {
		const suggestion = {
			field: 'q_dsgvo_5',
			value: 'ja',
			where: '4.2',
			quote: 'Löschläufe werden jährlich protokolliert',
			backed: true
		};
		expect(noteFor(suggestion, 'de', 'Loeschkonzept.pdf')).toBe(
			'KI-Vorschlag aus Loeschkonzept.pdf (4.2): „Löschläufe werden jährlich protokolliert“'
		);
		expect(noteFor({ ...suggestion, where: null }, 'en')).toBe(
			'AI suggestion: „Löschläufe werden jährlich protokolliert“'
		);
	});
});
