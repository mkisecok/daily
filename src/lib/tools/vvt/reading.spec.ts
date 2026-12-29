import { describe, expect, it } from 'vitest';
import { fieldById } from '../../records/validate.js';
import { toSuggestions } from '../_shared/local-reading.js';
import { questionsFor } from '../_shared/reading.js';
import { buildRun, detect } from '../pseudonymisierer/detect.js';
import { DEFAULT_OFF, RULE_KEYS } from '../pseudonymisierer/rules.js';
import { definition } from './definition.js';
import { POINTS, suggestionsFrom, supported } from './reading.js';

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
			)!.flatMap((suggestion) => supported(suggestion) ?? []);
		expect(answer([1])).toEqual([]);
		expect(answer([2])).toMatchObject([{ field: 'drittland', value: 'false' }]);
	});

	const checked = (field: string, value: string | string[], quote: string) =>
		supported({ field, value, quote, where: null, backed: true })?.value ?? null;

	it.each([
		['The provider hosts the data in Ireland.', null],
		['Die Server stehen in den Niederlanden.', null],
		['The servers are in the European Union, in Finland.', null],
		['Die Server stehen in Irland, der Support in Serbien.', 'true'],
		['Our support team is in the UK, the servers are in Germany.', 'true'],
		['Das Rechenzentrum liegt in Nordirland.', 'true'],
		['Von Polen aus gehen die Daten in ein Land außerhalb der EU.', 'true'],
		['Der Anbieter sitzt in Bangalore.', 'true']
	])('takes a country of the EEA for no third country: %s', (quote, value) => {
		expect(checked('drittland', 'true', quote)).toBe(value);
		expect(checked('drittland_details', quote, quote)).toBe(value && quote);
	});

	it('leaves out images where the passage names none', () => {
		const kinds = ['stammdaten', 'bild'];
		expect(checked('datenkategorien', kinds, 'Wir speichern Lebenslauf und Ausbildung.')).toEqual([
			'stammdaten'
		]);
		expect(checked('datenkategorien', kinds, 'Dazu kommt ein Bewerbungsfoto.')).toEqual(kinds);
		expect(checked('datenkategorien', ['bild'], 'Wir speichern Zeugnisse.')).toBeNull();
	});

	it.each([
		['datenkategorien_details', 'Lebenslauf, Fotos', 'Wir speichern den Lebenslauf.'],
		['loeschfristen', '6 Jahre nach Ende des Kalenderjahres', 'Lohnkonten: sechs Jahre.'],
		['loeschfristen', '30 Tage', 'Nach 3 Tagen wird gelöscht.']
	])('suggests the passage where %s adds to it', (field, value, quote) => {
		expect(checked(field, value, quote)).toBe(quote);
	});

	it.each([
		['loeschfristen', '6 Monate nach Absage', 'Sechs Monate nach der Absage löschen wir alles.'],
		['empfaenger_details', 'Führungskräfte', 'Zugriff hat nur die jeweilige Führungskraft.']
	])('keeps a short answer in %s that only restates the passage', (field, value, quote) => {
		expect(checked(field, value, quote)).toBe(value);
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
