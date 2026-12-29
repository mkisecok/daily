import { describe, expect, it } from 'vitest';
import { readAnswer, riskFacts, riskPrompt } from './ask.js';

const data = {
	bezeichnung: 'Videoüberwachung Lager',
	vertraulichkeit_beschreibung: 'Unbefugte sehen Aufnahmen ein.',
	vertraulichkeit_w: '3',
	vertraulichkeit_s: '4',
	transparenz_beschreibung: 'gehört nicht hierher'
};

describe('riskFacts', () => {
	it('says how long the data is kept, so the model need not guess', () => {
		const facts = riskFacts({ ...data, umfang: 'Speicherung 72 Stunden' }, 'vertraulichkeit', 'de');
		expect(facts).toContain('Speicherung 72 Stunden');
	});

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

describe('readAnswer', () => {
	it('drops Markdown and keeps the gender star', () => {
		expect(
			readAnswer('## Kurz\n\n**Mitarbeiter*innen** sehen *alles*.\n- `Zugriff` begrenzen.', '')
		).toBe('Kurz\n\nMitarbeiter*innen sehen alles.\nZugriff begrenzen.');
	});

	it('drops a bracket or a sentence with a provision or period of its own', () => {
		const reply =
			'Die Daten sind heikel (Art. 9 Abs. 1 lit. a GDPR). Löschen Sie nach 30 Tagen. Der Zugriff ist begrenzt.';
		expect(readAnswer(reply, 'Speicherung 72 Stunden')).toBe(
			'Die Daten sind heikel. Der Zugriff ist begrenzt.'
		);
	});

	it.each([
		['Nach 72 Stunden wird gelöscht.', 'Speicherung 72 Stunden'],
		['Footage is kept for 72 hours.', 'Speicherung 72 Stunden'],
		['Nach 6 Monaten wird gelöscht.', 'Löschung sechs Monate nach der Absage'],
		['Artikel 32 verlangt mehr.', 'Question: Reicht das für Art. 32?']
	])('keeps what the facts or the question name: %s', (reply, input) => {
		expect(readAnswer(reply, input)).toBe(reply);
	});

	it('is null when nothing is left', () => {
		expect(readAnswer('Es gilt Art. 99 DSGVO.', '')).toBeNull();
	});
});
