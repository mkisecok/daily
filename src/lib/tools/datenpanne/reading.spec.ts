import { describe, expect, it } from 'vitest';
import { fieldById } from '../../records/validate.js';
import { sentencesOf, toSuggestions } from '../_shared/local-reading.js';
import { definition } from './definition.js';
import { check, POINTS } from './reading.js';

const REPORT = `Gesendet: Montag, 28. Dezember 2026 10:05
Heute um 8:40 Uhr rief eine Bewerberin an, sie hat eine Liste mit 43 Bewerbern bekommen.
Darin stehen Name und Anschrift.`;

const read = (text: string, answer: object) =>
	Object.fromEntries(
		check(toSuggestions(JSON.stringify(answer), sentencesOf(text), POINTS)!, text).map((found) => [
			found.field,
			found.value
		])
	);

describe('reading the report of a breach', () => {
	it('leaves the judgements to the user', () => {
		const asked = POINTS.map(({ id }) => id);
		for (const id of asked) expect(fieldById(definition, id), id).toBeDefined();
		for (const id of ['risiko', 'begruendung', 'folgen', 'verschluesselt', 'ausnahme']) {
			expect(asked).not.toContain(id);
		}
	});

	it('takes the day of "heute" from the line that says when the report was sent', () => {
		expect(read(REPORT, { kenntnis: { saetze: [2], wert: '2026-12-28T08:40' } })).toEqual({
			kenntnis: '2026-12-28T08:40'
		});
	});

	it('never takes the time the report was sent for awareness', () => {
		expect(read(REPORT, { kenntnis: { saetze: [1], wert: '2026-12-28T10:05' } })).toEqual({});
	});

	it('suggests no awareness without a time, since 72 hours run from the minute', () => {
		const text = 'Am 21.12.2026 fiel uns auf, dass ein Laptop fehlt.';
		expect(read(text, { kenntnis: { saetze: [1], wert: '2026-12-21' } })).toEqual({});
	});

	it('finds the sentence that names the number of people', () => {
		expect(read(REPORT, { anzahl_betroffene: { saetze: [3], wert: 43 } })).toEqual({
			anzahl_betroffene: 43
		});
		expect(read(REPORT, { anzahl_betroffene: { saetze: [3], wert: 44 } })).toEqual({});
	});

	it('tells records from people', () => {
		const text = 'Auf dem Laptop lagen rund 1.200 Datensätze.';
		const answer = { saetze: [1], wert: 1200 };
		expect(read(text, { anzahl_betroffene: answer, anzahl_datensaetze: answer })).toEqual({
			anzahl_datensaetze: 1200
		});
	});

	it.each([
		['Unser Hoster hat gemeldet, dass sein Server angegriffen wurde.', 'true'],
		['Der Vorfall geschah bei unserem Dienstleister.', 'true'],
		['Der IT-Dienstleister versucht, die Daten zu retten.', undefined]
	])('knows a breach at a processor from one it helps with: %s', (text, value) => {
		const answer = { auftragsverarbeiter: { saetze: [1], wert: 'ja' } };
		expect(read(text, answer).auftragsverarbeiter).toBe(value);
	});

	it('suggests kinds of data only where the sentence names them', () => {
		expect(
			read(REPORT, {
				datenkategorien: { saetze: [3], wert: ['identifikation', 'finanz', 'art9'] }
			})
		).toEqual({ datenkategorien: ['identifikation'] });
	});
});
