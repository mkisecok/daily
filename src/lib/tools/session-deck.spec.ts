import { describe, expect, it } from 'vitest';
import type { AiRow, ProcessingRow } from './lesson-department.js';
import { lessonTools } from './lesson-tools.js';
import { lessonDeck, sessionDeck, type DeckStep } from './session-deck.js';

const [grundlagen, anfragen, , ki] = lessonTools;
const row = (name: string): ProcessingRow => ({
	name,
	data: [],
	recipients: [],
	keep: null,
	special: false
});
const system: AiRow = { name: 'Übersetzer', use: 'im-einsatz', highRisk: false, purpose: '' };
const kinds = (steps: DeckStep[]) => steps.map((step) => step.kind);
const after = (steps: DeckStep[], kind: DeckStep['kind']) => {
	const index = steps.findIndex((step) => step.kind === kind);
	const before = steps[index - 1];
	return before.kind === 'slide' ? before.slide.department : before.kind;
};

describe('a presentation deck', () => {
	it('presents one module as before: cover, slides, questions, end', () => {
		const steps = lessonDeck(ki);
		expect(steps).toHaveLength(1 + ki.lesson.slides.length + ki.lesson.quiz.length + 1);
		expect(steps[0].kind).toBe('cover');
		expect(steps.at(-1)?.kind).toBe('end');
	});

	it('puts the department slides after the slides marked for them', () => {
		const rows = Array.from({ length: 8 }, (_, i) => row(`V${i}`));
		const { steps, shown } = sessionDeck('Seminar', [grundlagen, ki], 'Personal', {
			processing: rows,
			ai: [system]
		});
		expect(after(steps, 'processing')).toBe('processing');
		expect(after(steps, 'ai')).toBe('ai');
		const processing = steps.find((step) => step.kind === 'processing');
		expect(processing).toMatchObject({ rows: rows.slice(0, 6), more: 2 });
		expect(shown).toEqual({ vvt: 6, ki: 1 });
		// each module opens with its title and closes with its questions
		expect(kinds(steps).filter((kind) => kind === 'module')).toHaveLength(2);
		const second = kinds(steps).lastIndexOf('module');
		expect(steps[second - 1].kind).toBe('question');
	});

	it('opens with the processing slide without Grundlagen, and leaves out AI without its module', () => {
		const { steps, shown } = sessionDeck('Anfragen', [anfragen], 'Empfang', {
			processing: [row('Besucherliste')],
			ai: [system]
		});
		expect(kinds(steps).slice(0, 3)).toEqual(['cover', 'processing', 'module']);
		expect(kinds(steps)).not.toContain('ai');
		expect(shown).toEqual({ vvt: 1, ki: 0 });
	});

	it('adds nothing for all staff or a department without entries', () => {
		const all = sessionDeck('Alle', [grundlagen], '', { processing: [row('x')], ai: [system] });
		expect(kinds(all.steps)).not.toContain('processing');
		const none = sessionDeck('Leer', [grundlagen, ki], 'Lager', { processing: [], ai: [] });
		expect(none.shown).toEqual({ vvt: 0, ki: 0 });
		expect(kinds(none.steps)).not.toContain('ai');
	});
});
