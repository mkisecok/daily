import { describe, expect, it } from 'vitest';
import { fieldById } from '../../records/validate.js';
import { sentencesOf, toSuggestions } from '../_shared/local-reading.js';
import { definition } from './definition.js';
import { check, POINTS, suggestionsFrom } from './reading.js';

const read = (text: string, answer: object) =>
	Object.fromEntries(
		check(toSuggestions(JSON.stringify(answer), sentencesOf(text), POINTS)!).map((found) => [
			found.field,
			found.value
		])
	);

const LETTER = `Aktenzeichen: 43.2.1-8812/26
Ich bitte um Antwort auf folgende Fragen:
1. Ist die Anfrage vom 3. September 2026 bei Ihnen eingegangen?
2. Warum wurde sie nicht beantwortet?
Ihre Antwort erwarte ich bis zum 18. Januar 2027.`;

describe('reading a letter from the authority', () => {
	it('fills only fields of the entry and leaves the date of service to the user', () => {
		for (const { id } of POINTS) expect(fieldById(definition, id), id).toBeDefined();
		expect(POINTS.map(({ id }) => id)).not.toContain('bescheid_am');
	});

	it('keeps the questions word for word and in order', () => {
		expect(read(LETTER, { fragen: { saetze: [4, 2, 3] } })).toEqual({
			fragen:
				'1. Ist die Anfrage vom 3. September 2026 bei Ihnen eingegangen?\n2. Warum wurde sie nicht beantwortet?'
		});
	});

	it('takes the deadline only when the sentence names that date', () => {
		expect(read(LETTER, { frist: { saetze: [5], wert: '2027-01-18' } })).toEqual({
			frist: '2027-01-18'
		});
		expect(read(LETTER, { frist: { saetze: [5], wert: '2027-01-08' } }).frist).toBeUndefined();
	});

	it('puts a period without a date first among the demands, so it is not lost', () => {
		const text = `Bitte nennen Sie alle Dienstleister.\nAntworten Sie binnen drei Wochen nach Zugang.`;
		expect(
			read(text, { frist: { saetze: [2], wert: 'drei Wochen' }, fragen: { saetze: [1, 2] } })
		).toEqual({
			fragen: 'Antworten Sie binnen drei Wochen nach Zugang.\nBitte nennen Sie alle Dienstleister.'
		});
	});

	it('drops a reference that is not in the letter', () => {
		const answer = (wert: string) => ({ aktenzeichen: { saetze: [1], wert } });
		expect(read(LETTER, answer('43.2.1-8812/26'))).toEqual({ aktenzeichen: '43.2.1-8812/26' });
		expect(read(LETTER, answer('43.2.1-8813/26'))).toEqual({});
	});

	it('looks up every passage the model on the server copies', () => {
		const reply = JSON.stringify({
			fragen: {
				value: ['2. Warum wurde sie nicht beantwortet?', 'Wer ist Ihr Datenschutzbeauftragter?']
			}
		});
		expect(suggestionsFrom(reply, LETTER)).toMatchObject([
			{ field: 'fragen', value: '2. Warum wurde sie nicht beantwortet?', backed: true }
		]);
	});
});
