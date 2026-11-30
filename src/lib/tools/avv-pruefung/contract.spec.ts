import { describe, expect, it } from 'vitest';
import { definition } from './definition.js';
import { fieldById } from '../../records/validate.js';
import { POINTS, normalise, noteFor, questions, suggestionsFrom } from './contract.js';

const CONTRACT = `Vertrag zur Auftragsverarbeitung zwischen der Muster GmbH und der Cloud AG.
§ 3 Weisungen
(1) Der Auftragnehmer verarbeitet personenbezogene Daten ausschließlich auf dokumentierte Weisung des Auftraggebers.
§ 5 Vertraulichkeit
Der Auftragnehmer verpflichtet alle Beschäftigten, die Zugang zu den Daten haben, zur Ver-
traulichkeit.
§ 9 Unterauftragsverhältnisse
Der Auftraggeber erteilt eine allgemeine schriftliche Genehmigung für Unterauftragnehmer gemäß Anlage 3.`;

const reply = (answers: Record<string, unknown>) => JSON.stringify(answers);

describe('points', () => {
	it('name only fields of the AVV check', () => {
		for (const point of POINTS) expect(fieldById(definition, point.id), point.id).toBeDefined();
	});

	it('ask every Art. 28(3) clause', () => {
		const text = questions();
		for (const id of ['grundlagen', 'lit_a', 'lit_h', 'hinweis']) expect(text).toContain(`${id}:`);
	});
});

describe('normalise', () => {
	it('joins broken words and evens out quotes, dashes and spaces', () => {
		expect(normalise('zur Ver-\ntraulichkeit')).toBe('zur vertraulichkeit');
		expect(normalise('„Weisung“ –  jetzt')).toBe('"weisung" - jetzt');
	});
});

describe('suggestionsFrom', () => {
	it('backs answers whose quote is in the contract, across line breaks and case', () => {
		const out = suggestionsFrom(
			reply({
				lit_a: {
					value: 'ja',
					where: '§ 3 Abs. 1',
					quote: 'verarbeitet personenbezogene Daten ausschließlich auf dokumentierte Weisung'
				},
				lit_b: {
					value: 'Ja',
					where: '§ 5',
					quote:
						'verpflichtet alle Beschäftigten, die Zugang zu den Daten haben, zur Vertraulichkeit'
				},
				genehmigung: {
					value: 'allgemein',
					where: '§ 9',
					quote: 'erteilt eine allgemeine schriftliche Genehmigung'
				}
			}),
			CONTRACT
		);
		expect(out?.map((s) => [s.field, s.value, s.backed])).toEqual([
			['lit_a', 'ja', true],
			['lit_b', 'ja', true],
			['genehmigung', 'allgemein', true]
		]);
	});

	it('does not back a quote the contract does not contain', () => {
		const [s] = suggestionsFrom(
			reply({
				lit_h: {
					value: 'ja',
					where: '§ 12',
					quote: 'Der Auftraggeber darf jederzeit Vor-Ort-Kontrollen durchführen.'
				}
			}),
			CONTRACT
		)!;
		expect(s).toMatchObject({ field: 'lit_h', value: 'ja', backed: false });
	});

	it('does not back a "yes" without a quote or with a few words only', () => {
		const out = suggestionsFrom(
			reply({ lit_c: { value: 'ja', quote: null }, lit_e: { value: 'ja', quote: 'Der' } }),
			CONTRACT
		);
		expect(out?.every((s) => !s.backed)).toBe(true);
	});

	it('takes a "no" without a quote', () => {
		const [s] = suggestionsFrom(reply({ lit_g: { value: 'nein', quote: null } }), CONTRACT)!;
		expect(s).toMatchObject({ field: 'lit_g', value: 'nein', backed: true });
	});

	it('maps booleans and drops unknown points, nulls and values that do not fit', () => {
		const out = suggestionsFrom(
			reply({
				meldung_pannen: { value: 'nein' },
				sitz: { value: 'usa' },
				vertragsdatum: { value: '12.03.2025' },
				lit_d: { value: null },
				erfunden: { value: 'ja' }
			}),
			CONTRACT
		);
		expect(out).toEqual([
			{ field: 'meldung_pannen', value: 'false', where: null, quote: null, backed: true }
		]);
	});

	it('reads a code fence and rejects prose', () => {
		expect(suggestionsFrom('```json\n{}\n```', CONTRACT)).toEqual([]);
		expect(suggestionsFrom('The contract looks fine.', CONTRACT)).toBeNull();
		expect(suggestionsFrom('[1]', CONTRACT)).toBeNull();
	});
});

describe('noteFor', () => {
	it('names the source, section and quote', () => {
		const note = noteFor(
			{ field: 'lit_a', value: 'ja', where: '§ 3', quote: 'nur auf Weisung', backed: true },
			'de'
		);
		expect(note).toBe('KI-Vorschlag aus dem Vertrag (§ 3): „nur auf Weisung“');
		expect(
			noteFor({ field: 'lit_g', value: 'nein', where: null, quote: null, backed: true }, 'en')
		).toBe('AI suggestion: not covered by the contract');
	});
});
