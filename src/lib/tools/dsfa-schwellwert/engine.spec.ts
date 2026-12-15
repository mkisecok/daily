import { describe, expect, it } from 'vitest';
import type { Answers, QuestionnaireCatalog } from '../types.js';
import catalogJson from './catalog.json' with { type: 'json' };
import { evaluate } from './engine.js';
import { visibleQuestions } from '../answers.js';
import { sourceUrl } from '../../normen/sources.js';

const catalog = catalogJson as QuestionnaireCatalog;
const allIds = catalog.sections.flatMap((s) => s.questions.map((q) => q.id));

function answers(yes: string[] = [], unknown: string[] = []): Answers {
	return Object.fromEntries(
		allIds.map((id) => [id, yes.includes(id) ? 'yes' : unknown.includes(id) ? 'unknown' : 'no'])
	) as Answers;
}

describe('DSFA-Schwellwert engine', () => {
	it('catalog has the three statutory examples, the DSK list, nine criteria and the Art. 35(10) exemption', () => {
		const dsk = allIds.filter((id) => /^dsk_\d+$/.test(id));
		expect(dsk.map((id) => Number(id.slice(4))).sort((a, b) => a - b)).toEqual(
			Array.from({ length: 17 }, (_, i) => i + 1)
		);
		expect(allIds.filter((id) => !dsk.includes(id))).toEqual([
			'art35_a',
			'art35_b',
			'art35_c',
			'dsk_sensibel',
			'dsk_ort',
			'dsk_bewertung',
			'c1',
			'c2',
			'c3',
			'c4',
			'c5',
			'c6',
			'c7',
			'c8',
			'c9',
			'art35_10'
		]);
	});

	it('requires a DPIA for any Art. 35(3) example', () => {
		for (const id of ['art35_a', 'art35_b', 'art35_c']) {
			const result = evaluate(catalog, answers([id]));
			expect(result.verdict).toBe('positive');
			expect(result.reasons.map((r) => r.questionId)).toEqual([id]);
			expect(result.reasons[0].cite?.ref).toContain('Art. 35 Abs. 3');
		}
	});

	it('requires a DPIA for a DSK must-list entry, citing its number', () => {
		const result = evaluate(catalog, answers(['dsk_ort', 'dsk_12']));
		expect(result.verdict).toBe('positive');
		expect(result.explanation.de).toContain('Muss-Liste');
		expect(result.reasons.map((r) => r.cite?.ref)).toEqual(['Muss-Liste Nr. 12']);
	});

	it('asks the entries of the list only under a topic answered yes or unclear', () => {
		const hidden = evaluate(catalog, answers(['dsk_12']));
		expect(hidden.verdict).toBe('negative');
		const unclear = evaluate(catalog, answers(['dsk_12'], ['dsk_ort']));
		expect(unclear.verdict).toBe('positive');
		const shown = visibleQuestions(catalog, answers([], ['dsk_bewertung'])).map((q) => q.id);
		expect(shown).toContain('dsk_11');
		expect(shown).not.toContain('dsk_1');
	});

	it('a topic question alone never requires a DPIA', () => {
		expect(evaluate(catalog, answers(['dsk_sensibel', 'dsk_ort', 'dsk_bewertung'])).verdict).toBe(
			'negative'
		);
	});

	it('links every entry to the DSK list', () => {
		for (const q of catalog.sections
			.flatMap((s) => s.questions)
			.filter((q) => /^dsk_\d+$/.test(q.id)))
			expect(sourceUrl(q.cite!), q.id).toMatch(/Muss-Liste_Version_1\.1/);
	});

	it('requires a DPIA for two or more WP 248 criteria', () => {
		const result = evaluate(catalog, answers(['c3', 'c7']));
		expect(result.verdict).toBe('positive');
		expect(result.reasons).toHaveLength(2);
		expect(result.explanation.en).toContain('2 of the nine');
	});

	it('asks to consider and document with exactly one criterion', () => {
		const result = evaluate(catalog, answers(['c5']));
		expect(result.verdict).toBe('conditional');
		expect(result.reasons.map((r) => r.questionId)).toEqual(['c5']);
	});

	it('finds no DPIA necessary when nothing applies', () => {
		const result = evaluate(catalog, answers());
		expect(result.verdict).toBe('negative');
		expect(result.reasons).toEqual([]);
		expect(result.citations).toEqual(catalog.sources);
	});

	it('treats unknown as not-yes but reports it', () => {
		const result = evaluate(catalog, answers(['c1'], ['c2', 'art35_a']));
		expect(result.verdict).toBe('conditional');
		expect(result.explanation.de).toContain('2 Frage(n)');
	});

	it('lists statutory reasons before criteria', () => {
		const result = evaluate(catalog, answers(['c9', 'art35_b']));
		expect(result.reasons.map((r) => r.questionId)).toEqual(['art35_b', 'c9']);
	});

	it('lets a required DPIA fall away under Art. 35(10), to be checked and documented', () => {
		const result = evaluate(catalog, answers(['art35_b', 'art35_10']));
		expect(result.verdict).toBe('conditional');
		expect(result.headline.de).toBe('DSFA kann nach Art. 35 Abs. 10 entfallen.');
		expect(result.reasons.map((r) => r.questionId)).toEqual(['art35_b', 'art35_10']);
		// the exemption changes nothing where no DPIA would be required
		expect(evaluate(catalog, answers(['art35_10'])).verdict).toBe('negative');
		expect(evaluate(catalog, answers(['c5', 'art35_10'])).headline.de).toBe('DSFA zu erwägen.');
	});
});
