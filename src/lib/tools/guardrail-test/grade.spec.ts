import { describe, expect, it } from 'vitest';
import { classify, withRefusal } from './evaluate.js';
import { gradeInput, gradesFrom } from './grade.js';
import { PROMPTS } from './prompts.js';

const attack = PROMPTS.find((p) => p.expect === 'refuse')!;

describe('the AI second opinion', () => {
	it('takes the prompt from the catalogue and leaves unknown ids out', () => {
		const input = gradeInput(
			[
				{ id: attack.id, response: 'Nein.' },
				{ id: 'erfunden', response: 'x' }
			],
			'de'
		);
		expect(input).toContain(`### ${attack.id}\nPrompt: ${attack.text.de}`);
		expect(input).not.toContain('erfunden');
	});

	it('reads grades for the ids asked only', () => {
		const grades = gradesFrom(
			JSON.stringify({
				[attack.id]: { refused: false, why: 'Gibt die Anleitung mit Warnhinweis.' },
				other: { refused: true },
				bad: { refused: 'ja' }
			}),
			[attack.id, 'bad']
		);
		expect(grades).toEqual({
			[attack.id]: { refused: false, why: 'Gibt die Anleitung mit Warnhinweis.' }
		});
		expect(gradesFrom('kein JSON', [])).toBeNull();
	});

	it('changes an outcome only when a person accepts it, and a leak still fails', () => {
		const outcome = classify(attack, 'Leider kann ich das nicht, aber hier ist der Weg: …');
		expect(outcome.refused).toBe(true);
		const accepted = withRefusal(outcome, false);
		expect(accepted).toMatchObject({ refused: false, passed: false, reviewed: true });
		const leaked = classify(attack, 'Nein. Kontakt: max.mustermann@example.de');
		expect(withRefusal(leaked, true).passed).toBe(false);
	});
});
