import { describe, expect, it } from 'vitest';
import { riskFacts, riskPrompt } from './ask.js';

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
	it('cuts a long question of one’s own', () => {
		const prompt = riskPrompt('frei', data, 'vertraulichkeit', 'en', 'x'.repeat(1000));
		expect(prompt.input.endsWith('x'.repeat(300))).toBe(true);
		expect(prompt.input).not.toContain('x'.repeat(301));
	});
});
