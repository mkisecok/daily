import { describe, expect, it } from 'vitest';
import { fieldById } from '../../records/validate.js';
import { partsOf } from '../_shared/local-reading.js';
import { definition } from './definition.js';
import { MEASURES, measuresIn, readLocally, suggestionsFrom } from './reading.js';

const SENTENCES = [
	'Jede Nacht läuft eine Datensicherung.',
	'Wir prüfen unsere Maßnahmen in regelmäßigen Audits.',
	'Die Anmeldung mit zweitem Faktor kommt im Frühjahr.'
];
const reply = (...finds: [satz: number, stand: string, massnahme: string][]) =>
	JSON.stringify({ funde: finds.map(([satz, stand, massnahme]) => ({ satz, stand, massnahme })) });

describe('the measures of the catalogue', () => {
	it('are the options of its lists, each with an id of its own', () => {
		for (const { id, field } of MEASURES) {
			const list = fieldById(definition, field);
			expect(list?.type === 'multiselect' && list.options.some(({ value }) => value === id)).toBe(
				true
			);
		}
		expect(MEASURES.length).toBeGreaterThan(50);
		expect(new Set(MEASURES.map(({ id }) => id)).size).toBe(MEASURES.length);
	});

	it('are not mentioned where a word only contains theirs', () => {
		const mentions = (id: string, text: string) =>
			MEASURES.find((measure) => measure.id === id)!.mentions.test(text);
		expect(mentions('zutritt', 'Die Schlüssel zum Archiv verwaltet die Leitung.')).toBe(true);
		expect(mentions('zutritt', 'Alle Datenbanken sind verschlüsselt.')).toBe(false);
		expect(mentions('austritt', 'Ausgetretene Mitglieder löschen wir jährlich.')).toBe(false);
	});
});

describe('measuresIn', () => {
	it('adds a measure to its list, with the sentence that shows it', () => {
		expect(measuresIn(reply([1, 'vorhanden', 'backup']), SENTENCES)).toEqual([
			{
				field: 'verfuegbarkeit_massnahmen',
				value: ['backup'],
				where: null,
				quote: SENTENCES[0],
				backed: true,
				adds: true
			}
		]);
	});

	it('leaves out what is only planned, or what the sentence does not mention', () => {
		const answer = reply([3, 'geplant', 'mfa'], [2, 'vorhanden', 'schulung']);
		expect(measuresIn(answer, SENTENCES)).toEqual([]);
	});

	it('reads a sentence that says "they" together with the one before', () => {
		const sentences = ['Die Berechtigungen folgen Rollen.', 'Sie werden jährlich überprüft.'];
		expect(measuresIn(reply([2, 'vorhanden', 'rechtepruefung']), sentences)).toMatchObject([
			{ value: ['rechtepruefung'], quote: sentences.join(' ') }
		]);
		const afterHeading = ['3. Berechtigungen', sentences[1]];
		expect(measuresIn(reply([2, 'vorhanden', 'rechtepruefung']), afterHeading)).toEqual([]);
	});

	it('takes no definition of a kind of control for a measure', () => {
		const sentences = [
			'Maßnahmen, die gewährleisten, dass Daten durch Backups gegen Verlust geschützt sind.',
			'Zur Sicherung können Backups eingesetzt werden.',
			'1.3. Zugriffskontrolle'
		];
		const answer = reply(
			[1, 'vorhanden', 'backup'],
			[2, 'vorhanden', 'backup'],
			[3, 'vorhanden', 'rollen']
		);
		expect(measuresIn(answer, sentences)).toEqual([]);
	});

	it('leaves out unknown measures and sentences', () => {
		const answer = reply([1, 'vorhanden', 'zauberei'], [9, 'vorhanden', 'backup']);
		expect(measuresIn(answer, SENTENCES)).toEqual([]);
	});

	it('is null when the answer is cut off or no list', () => {
		expect(measuresIn('{"funde": [{"satz"', SENTENCES)).toBeNull();
		expect(measuresIn('null', SENTENCES)).toBeNull();
	});
});

describe('partsOf', () => {
	it('splits a long document between sentences and loses none', () => {
		const document = Array.from({ length: 70 }, (_, i) => `Satz ${i} beschreibt etwas.`).join('\n');
		const parts = partsOf(document);
		expect(parts.length).toBe(3);
		expect(parts.join('\n')).toBe(document);
		expect(partsOf('Kurz.')).toEqual(['Kurz.']);
	});
});

describe('readLocally', () => {
	it('asks this computer about one part, with its sentences numbered', async () => {
		let asked = '';
		const suggestions = await readLocally(SENTENCES.join('\n'), {
			signal: new AbortController().signal,
			fetchFn: async (_, init) => {
				asked = String(init?.body);
				return Response.json({ message: { content: reply([1, 'vorhanden', 'backup']) } });
			}
		});
		expect(asked).toContain('[2] Wir prüfen');
		expect(suggestions).toHaveLength(1);
	});
});

describe('suggestionsFrom, the answer of a model on the server', () => {
	it('backs a measure only with a quote from the document', () => {
		const answer = JSON.stringify({
			backup: { value: 'ja', where: null, quote: SENTENCES[0] },
			schulung: { value: 'ja', where: null, quote: 'Alle werden jährlich geschult.' },
			mfa: { value: 'nein', where: null, quote: SENTENCES[2] }
		});
		expect(suggestionsFrom(answer, SENTENCES.join(' '))).toMatchObject([
			{ field: 'verfuegbarkeit_massnahmen', value: ['backup'], backed: true, adds: true },
			{ field: 'organisation_massnahmen', value: ['schulung'], backed: false }
		]);
	});
});
