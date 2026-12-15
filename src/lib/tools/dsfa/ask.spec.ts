import { describe, expect, it } from 'vitest';
import { parseAnswer, riskFacts, riskPrompt } from './ask.js';
import { treatmentsFor } from './treatment.js';

const data = {
	bezeichnung: 'Videoüberwachung Lager',
	vertraulichkeit_beschreibung: 'Unbefugte sehen Aufnahmen ein.',
	vertraulichkeit_w: '3',
	vertraulichkeit_s: '4',
	transparenz_beschreibung: 'gehört nicht hierher'
};

describe('riskFacts', () => {
	it('gives the goal, the level and only this risk’s fields', () => {
		const facts = riskFacts(data, 'vertraulichkeit', 'de');
		expect(facts).toContain('Gewährleistungsziel: Unbefugte Offenlegung');
		expect(facts).toContain('Stufe vor Maßnahmen: hohes Risiko');
		expect(facts).toContain('Unbefugte sehen Aufnahmen ein.');
		expect(facts).not.toContain('gehört nicht hierher');
	});
});

describe('riskPrompt', () => {
	it('offers only the measures not in place and asks for their keys', () => {
		const open = treatmentsFor('vertraulichkeit', null).filter(
			(t) => t.key !== 'vertraulichkeit:mfa'
		);
		const prompt = riskPrompt('massnahmen', data, 'vertraulichkeit', open, 'de');
		expect(prompt.system).toContain('KEYS:');
		expect(prompt.input).toContain('vertraulichkeit:rollen');
		expect(prompt.input).not.toContain('vertraulichkeit:mfa');
	});

	it('cuts a long question of one’s own', () => {
		const prompt = riskPrompt('frei', data, 'vertraulichkeit', [], 'en', 'x'.repeat(1000));
		expect(prompt.input.endsWith('x'.repeat(300))).toBe(true);
		expect(prompt.input).not.toContain('x'.repeat(301));
	});
});

describe('parseAnswer', () => {
	const open = treatmentsFor('vertraulichkeit', null);

	it('takes the keys on offer off the last line', () => {
		const result = parseAnswer(
			'MFA hilft am meisten.\nKEYS: vertraulichkeit:mfa, erfunden:x, vertraulichkeit:rollen',
			open
		);
		expect(result).toEqual({
			text: 'MFA hilft am meisten.',
			keys: ['vertraulichkeit:mfa', 'vertraulichkeit:rollen']
		});
	});

	it('leaves an answer without keys as it is', () => {
		expect(parseAnswer(' Weil die Daten heikel sind. ', open)).toEqual({
			text: 'Weil die Daten heikel sind.',
			keys: []
		});
	});
});
