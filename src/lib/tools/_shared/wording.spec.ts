import { describe, expect, it } from 'vitest';
import { loadedWords, wordingNote } from './wording.js';

describe('loaded words in audit texts', () => {
	it('finds judging and generalising words with their endings, once each', () => {
		expect(
			loadedWords(
				'Eine umfassende, gute Regelung; die Rechtsabteilung ist umfassend und pflichtbewusst.'
			)
		).toEqual(['umfassende', 'gute', 'umfassend', 'pflichtbewusst']);
		expect(loadedWords('The policy is comprehensive and exemplary.')).toEqual([
			'comprehensive',
			'exemplary'
		]);
	});

	it('leaves words that only contain them alone, and facts without them', () => {
		expect(loadedWords('Gutachten liegt vor; Guthaben geprüft.')).toEqual([]);
		expect(loadedWords('3 von 10 geprüften Konten waren aktiv.')).toEqual([]);
		expect(loadedWords(undefined)).toEqual([]);
	});

	it('names the field and the words in the note', () => {
		expect(wordingNote('ok', { de: 'Sachverhalt', en: 'Facts' })).toBeNull();
		expect(wordingNote('vorbildlich', { de: 'Sachverhalt', en: 'Facts' })!.de).toContain(
			'in „Sachverhalt“: „vorbildlich“'
		);
	});
});
