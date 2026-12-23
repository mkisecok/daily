import { describe, expect, it } from 'vitest';
import { fieldById } from '../../records/validate.js';
import { toSuggestions } from '../_shared/local-reading.js';
import { questionsFor } from '../_shared/reading.js';
import { buildRun, detect } from '../pseudonymisierer/detect.js';
import { DEFAULT_OFF, RULE_KEYS } from '../pseudonymisierer/rules.js';
import { definition } from './definition.js';
import { isSupported, POINTS, suggestionsFrom } from './reading.js';

const point = (id: string) => POINTS.find((p) => p.id === id)!;

describe('reading a description of a processing activity', () => {
	it('asks only about fields of the record, with their own option values', () => {
		for (const { id, values } of POINTS) {
			const field = fieldById(definition, id);
			expect(field, id).toBeDefined();
			// a field that shows only for some entries could be filled without the user seeing it
			expect(field?.when, id).toBeUndefined();
			if (values) {
				expect(values).toEqual(field?.type === 'multiselect' && field.options.map((o) => o.value));
				expect(values.length).toBeGreaterThan(0);
			}
		}
	});

	it('has questions that reach the model on the server without placeholders', () => {
		const questions = questionsFor(POINTS);
		const rules = new Set(RULE_KEYS.filter((key) => !DEFAULT_OFF.has(key)));
		expect(buildRun(questions, detect(questions, rules, new Map(), new Set())).text).toBe(
			questions
		);
	});

	it('never asks for what is a legal judgement', () => {
		const ids = POINTS.map(({ id }) => id);
		for (const id of ['rolle', 'rechtsgrundlagen', 'herkunft', 'garantien', 'dsfa', 'status']) {
			expect(ids).not.toContain(id);
		}
	});

	it('takes "no transfer" only from a sentence that speaks of other countries', () => {
		const answer = (saetze: number[]) =>
			toSuggestions(
				JSON.stringify({ drittland: { saetze, wert: 'nein' } }),
				['Der Rekorder steht im Keller.', 'In ein Land außerhalb der EU geht nichts.'],
				POINTS
			)!.filter(isSupported);
		expect(answer([1])).toEqual([]);
		expect(answer([2])).toMatchObject([{ field: 'drittland', value: 'false' }]);
	});

	it.each([
		['loeschfristen', 'Lohnkonten bewahren wir sechs Jahre auf.', 'Geräte fordern wir zurück.'],
		['tom', 'Die Tabelle liegt verschlüsselt auf dem Laptop.', 'Die Server stehen in den USA.'],
		['schnittstellen', 'Die Stunden gehen automatisch ans Lohnprogramm.', 'Wir nutzen TalentBox.'],
		['ansprechpartner', 'Rückfragen bitte an Frau Yildirim.', 'Das Steuerbüro prüft alles.']
	])('knows which sentence speaks of %s', (id, yes, no) => {
		expect(point(id).mentions!.test(yes)).toBe(true);
		expect(point(id).mentions!.test(no)).toBe(false);
	});

	it('applies the same check to the model on the server', () => {
		const text = 'Bewerbungen liegen in TalentBox. Sechs Monate nach der Absage löschen wir alles.';
		const suggestions = suggestionsFrom(
			JSON.stringify({
				loeschfristen: { value: 'Sechs Monate', quote: 'Sechs Monate nach der Absage löschen wir' },
				drittland: { value: 'nein', quote: 'Bewerbungen liegen in TalentBox' }
			}),
			text
		);
		expect(suggestions?.map(({ field }) => field)).toEqual(['loeschfristen']);
	});
});
