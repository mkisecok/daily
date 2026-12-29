import { describe, expect, it } from 'vitest';
import { fieldById } from '../../records/validate.js';
import { sentencesOf, toSuggestions } from '../_shared/local-reading.js';
import { definition, RIGHTS } from './definition.js';
import { check, POINTS, suggestionsFrom } from './reading.js';

const MAIL = `Von: Sabine Krause <s.krause@example.org>
Gesendet: Montag, 28. Dezember 2026 09:14
Betreff: Meine Daten

Bitte teilen Sie mir mit, welche Daten Sie über mich gespeichert haben.
Danach sollen Sie alles löschen.`;

const read = (text: string, answer: object) => {
	const sentences = sentencesOf(text);
	return check(toSuggestions(JSON.stringify(answer), sentences, POINTS)!, text);
};

describe('reading a request', () => {
	it('asks for every right on its own', () => {
		const asked = POINTS.map(({ id }) => id).filter((id) => id.startsWith('recht_'));
		expect(asked).toEqual(RIGHTS.map((right) => `recht_${right}`));
		expect(fieldById(definition, 'rechte')?.type).toBe('multiselect');
	});

	it('suggests each right with its own sentence, to be ticked one by one', () => {
		const found = read(MAIL, {
			recht_auskunft: { saetze: [4], wert: 'ja' },
			recht_loeschung: { saetze: [5], wert: 'ja' },
			recht_widerruf: { saetze: [5], wert: 'nein' }
		}).filter(({ field }) => field === 'rechte');
		expect(found).toMatchObject([
			{ value: ['auskunft'], adds: true, quote: expect.stringContaining('welche Daten') },
			{ value: ['loeschung'], adds: true, quote: 'Danach sollen Sie alles löschen.' }
		]);
	});

	it('drops a right whose sentence does not speak of it', () => {
		expect(read(MAIL, { recht_widerruf: { saetze: [4], wert: 'ja' } })).not.toContainEqual(
			expect.objectContaining({ field: 'rechte' })
		);
	});

	it('takes receipt and channel from the header, not from the model', () => {
		expect(read(MAIL, {})).toMatchObject([
			{ field: 'eingang', value: '2026-12-28T09:14' },
			{ field: 'kanal', value: 'email' }
		]);
		expect(read('Bitte löschen Sie meine Daten.', {})).toEqual([]);
	});

	it('reads the answer of the model on the server the same way', () => {
		const reply = JSON.stringify({
			recht_loeschung: { value: 'ja', quote: 'Danach sollen Sie alles löschen.' },
			recht_auskunft: { value: 'ja', quote: 'Diese Stelle steht nicht im Text.' }
		});
		const rights = suggestionsFrom(reply, MAIL)!.filter(({ field }) => field === 'rechte');
		expect(rights.map(({ value, backed }) => [value, backed])).toEqual([
			[['auskunft'], false],
			[['loeschung'], true]
		]);
	});
});
