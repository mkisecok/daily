import { describe, expect, it } from 'vitest';
import {
	advicePrompt,
	adviceSchema,
	closeJson,
	readAdvice,
	shortFact,
	withoutInventedPeriods,
	type AdviceTopic
} from './advice.js';

const topic: AdviceTopic = {
	intro: 'Du berätst.',
	facts: 'System: CRM\nEinzelheiten: Löschung nach 30 Tagen vereinbart',
	options: [
		{ key: 'mfa', label: 'Mehr-Faktor-Authentisierung' },
		{ key: '301.3', label: 'Wird pseudonymisiert?', status: 'nicht erfüllt' }
	]
};
const reply = (...steps: { massnahme: string; warum?: string; schritt?: string }[]) =>
	JSON.stringify({ lage: 'Zugriff ist zu weit.', empfehlungen: steps });

describe('the prompt', () => {
	it('lists the measures by key, with how they stand', () => {
		const { input } = advicePrompt(topic, 'de');
		expect(input).toContain('mfa = Mehr-Faktor-Authentisierung\n');
		expect(input).toContain('301.3 = Wird pseudonymisiert? (nicht erfüllt)');
	});

	it('shortens what would not fit the local model', () => {
		expect(shortFact(` ${'x'.repeat(5000)}`)).toHaveLength(700);
		const { input } = advicePrompt({ ...topic, facts: 'x'.repeat(50_000) }, 'de');
		expect(input.length).toBeLessThan(8000);
		expect(input).toContain('mfa = ');
	});

	it('lets the model name only measures on offer', () => {
		const { empfehlungen } = adviceSchema(topic).properties;
		expect(empfehlungen.items.properties.massnahme.enum).toEqual(['mfa', '301.3']);
		expect(empfehlungen.maxItems).toBe(2);
	});
});

describe('readAdvice', () => {
	it('keeps measures on offer once, each with a reason', () => {
		const advice = readAdvice(
			reply(
				{ massnahme: 'mfa', warum: 'Schützt das Konto.', schritt: 'Schalten Sie sie ein.' },
				{ massnahme: 'mfa', warum: 'Noch einmal.' },
				{ massnahme: 'erfunden', warum: 'Hilft.' },
				{ massnahme: '301.3' }
			),
			topic
		);
		expect(advice?.summary).toBe('Zugriff ist zu weit.');
		expect(advice?.steps).toEqual([
			{
				key: 'mfa',
				label: 'Mehr-Faktor-Authentisierung',
				why: 'Schützt das Konto.',
				how: 'Schalten Sie sie ein.'
			}
		]);
	});

	it('is null for an answer without a usable measure', () => {
		expect(readAdvice(reply(), topic)).toBeNull();
		expect(readAdvice('Gern! Hier sind', topic)).toBeNull();
		expect(readAdvice('null', topic)).toBeNull();
	});

	it('finds the answer between other words, with a line break inside', () => {
		const json =
			'{"lage": "Gilt für\nHauptstr. 1.", "empfehlungen": [{"massnahme": "mfa", "warum": "Hilft."}]}';
		const advice = readAdvice(
			`Hier ist die Antwort:\n\`\`\`json\n${json}\n\`\`\`\nViel Erfolg!`,
			topic
		);
		expect(advice?.summary).toBe('Gilt für Hauptstr. 1.');
		expect(advice?.steps).toHaveLength(1);
	});

	it('keeps a period that a point on the list names', () => {
		const review = { ...topic, options: [{ key: 'r', label: 'Rechte alle 12 Monate geprüft?' }] };
		const how = 'Prüfen Sie die Rechte mindestens alle 12 Monate.';
		expect(
			readAdvice(reply({ massnahme: 'r', warum: how, schritt: how }), review)?.steps[0].how
		).toBe(how);
	});

	it('reads an answer still being written at every length', () => {
		const whole = reply({ massnahme: 'mfa', warum: 'Schützt "alle" Konten.', schritt: 'Los.' });
		const read = [...whole].map((_, end) => readAdvice(whole.slice(0, end), topic, true));
		expect(read.some((advice) => advice?.summary && advice.steps.length === 0)).toBe(true);
		expect(read.at(-1)?.steps).toHaveLength(1);
	});
});

describe('closeJson', () => {
	it('closes what is open and drops a half-written escape', () => {
		expect(closeJson('{"a": [{"b": "c')).toBe('{"a": [{"b": "c"}]}');
		expect(closeJson('{"a": "b\\')).toBe('{"a": "b"}');
		expect(closeJson('{"a": 1}')).toBe('{"a": 1}');
	});
});

describe('withoutInventedPeriods', () => {
	it('drops a period the facts do not give and keeps one they do', () => {
		expect(withoutInventedPeriods('Prüfen Sie die Rechte alle sechs Monate.', topic.facts)).toBe(
			'Prüfen Sie die Rechte.'
		);
		expect(withoutInventedPeriods('Löschen Sie nach 30 Tagen.', topic.facts)).toBe(
			'Löschen Sie nach 30 Tagen.'
		);
	});
});
