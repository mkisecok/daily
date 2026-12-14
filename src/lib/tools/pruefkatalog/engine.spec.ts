import { describe, expect, it } from 'vitest';
import type { RecordData } from '../../records/types.js';
import { fieldById, validateRecord } from '../../records/validate.js';
import { definition, engine, TEMPLATES } from './engine.js';
import { questionId } from './definition.js';

const view = (data: RecordData) => ({ state: null, data: validateRecord(definition, data).data });
const assess = (data: RecordData) => engine.assess!(view(data))!;
const notes = (data: RecordData) =>
	assess(data)
		.notes!.map((n) => n.de)
		.join('\n');
/** every question of a template answered `answer` */
const answered = (template: string, answer: string): RecordData =>
	Object.fromEntries(
		TEMPLATES[template]!.questions.map((_, i) => [questionId(template, i), answer])
	);

describe('Prüfkatalog', () => {
	it('offers question sets for data protection and AI only', () => {
		expect(Object.keys(TEMPLATES)).toEqual([
			'dsgvo',
			'tom',
			'begehung',
			'awareness',
			'betroffenenrechte',
			'auftragsverarbeitung',
			'datenpannen',
			'kivo',
			'isms',
			'aims',
			'kitest'
		]);
		expect(Object.values(TEMPLATES).every((t) => t.questions.length >= 4)).toBe(true);
	});

	it('has a set for testing AI systems, every question in German and English', () => {
		const set = TEMPLATES.kitest!;
		expect(set.label.en).toBe('Testing AI systems');
		expect(set.questions).toHaveLength(15);
		expect(set.questions.every((q) => q.de.length > 10 && q.en.length > 10)).toBe(true);
	});

	it('shows only the chosen template’s questions, each with note and due date', () => {
		const visible = (data: RecordData) =>
			definition.sections
				.filter((s) => !s.when || s.when(data))
				.flatMap((s) => s.fields)
				.filter((f) => !f.when || f.when(data))
				.map((f) => f.id);
		expect(visible({ vorlage: 'kivo' })).toEqual(
			expect.arrayContaining(['q_kivo_1', 'q_kivo_1_notiz', 'q_kivo_1_frist'])
		);
		expect(visible({ vorlage: 'kivo' }).some((id) => id.startsWith('q_tom_'))).toBe(false);
		expect(visible({}).some((id) => id.startsWith('q_'))).toBe(false);
	});

	it('lists each question answered "no" with its note, and counts the open ones', () => {
		const result = assess({
			titel: 'TOM',
			vorlage: 'tom',
			...answered('tom', 'ja'),
			q_tom_4: 'nein',
			q_tom_4_notiz: 'Kein Wiederherstellungstest seit 2024',
			q_tom_6: ''
		});
		expect(result).toMatchObject({ verdict: 'positive', outcome: 'offen' });
		expect(result.headline.de).toBe('Prüfung offen, 1 Anforderung nicht erfüllt.');
		expect(result.reasons).toEqual([
			expect.objectContaining({
				questionId: 'q_tom_4',
				text: expect.objectContaining({
					de: expect.stringContaining('Kein Wiederherstellungstest seit 2024')
				})
			})
		]);
		expect(result.notes!.map((n) => n.de)).toEqual(
			expect.arrayContaining(['1 von 17 Prüffragen sind noch offen.'])
		);
	});

	it('lists a question met only in part, and offers "partly" on every template question', () => {
		const result = assess({
			titel: 'Begehung',
			vorlage: 'begehung',
			...answered('begehung', 'ja'),
			q_begehung_7: 'teilweise',
			q_begehung_7_notiz: 'Soll: Sperre beim Verlassen; Ist: 3 von 12 Plätzen ungesperrt'
		});
		expect(result.reasons).toEqual([
			expect.objectContaining({
				questionId: 'q_begehung_7',
				text: expect.objectContaining({ de: expect.stringContaining('(teilweise) – Soll') })
			})
		]);
		expect(notes({ vorlage: 'begehung', ...answered('begehung', 'teilweise') })).toContain(
			'Erfüllungsgrad 0 %: 0 von 12 bewerteten Prüffragen erfüllt, 12 teilweise.'
		);
		expect(validateRecord(definition, { titel: 'A', q_awareness_1: 'teilweise' }).errors).toEqual(
			{}
		);
	});

	it('has walk-through and staff interview sets, every question in German and English', () => {
		for (const key of ['begehung', 'awareness', 'tom']) {
			const set = TEMPLATES[key]!;
			expect(set.questions.every((q) => q.de.length > 10 && q.en.length > 10)).toBe(true);
		}
		expect(TEMPLATES.tom!.questions).toHaveLength(17);
	});

	it('says when the overall result contradicts the answers', () => {
		const data = {
			titel: 'X',
			vorlage: 'aims',
			...answered('aims', 'ja'),
			q_aims_5: 'nein',
			ergebnis: 'erfuellt',
			nachweise: 'Protokoll Managementbewertung'
		};
		expect(notes(data)).toContain('obwohl Prüffragen nicht erfüllt sind');
		expect(assess(data).verdict).toBe('conditional');
	});

	it('dates a question answered "no" that has a due date', () => {
		const deadlines = engine.deadlines!(
			view({ vorlage: 'kivo', q_kivo_2: 'nein', q_kivo_2_frist: '2027-01-31' })
		);
		expect(deadlines.map((d) => d.kind)).toEqual(['luecke-q_kivo_2']);
		// answers to another template, left from before a change, are no deadline
		expect(
			engine.deadlines!(view({ vorlage: 'dsgvo', q_kivo_2: 'nein', q_kivo_2_frist: '2027-01-31' }))
		).toEqual([]);
	});

	it('grades the result and asks for evidence', () => {
		expect(assess({ titel: 'X', ergebnis: 'nicht_erfuellt' })).toMatchObject({
			verdict: 'positive',
			outcome: 'nicht-erfuellt'
		});
		expect(assess({ titel: 'X', ergebnis: 'teilweise' }).verdict).toBe('conditional');
		expect(assess({ titel: 'X', ergebnis: 'erfuellt' }).headline.de).toBe(
			'Erfüllt, aber ohne Nachweis.'
		);
		expect(assess({ titel: 'X', ergebnis: 'erfuellt', stichproben: '5 Akten' }).verdict).toBe(
			'negative'
		);
		expect(assess({ titel: 'X', ergebnis: 'erfuellt', nachweise: 'Richtlinie v3' })).toMatchObject({
			verdict: 'negative',
			outcome: 'erfuellt'
		});
	});

	it('asks how the sample was drawn and, if statistical, its size', () => {
		expect(notes({ titel: 'X', stichproben: '10 Akten' })).toContain('wie die Stichprobe gezogen');
		expect(notes({ titel: 'X', stichprobe_art: 'statistisch' })).toContain('Grundgesamtheit');
		expect(
			notes({ titel: 'X', stichprobe_art: 'statistisch', stichprobe_umfang: '30 von 400' })
		).not.toContain('Grundgesamtheit');
	});

	it('asks for a template or own questions while nothing is chosen', () => {
		const result = assess({ titel: 'X' });
		expect(result).toMatchObject({ verdict: 'conditional', outcome: 'offen' });
		expect(result.notes).toEqual([]);
		expect(result.explanation.de).toContain('Vorlage wählen');
		expect(result.citations!.map((c) => c.law)).toEqual(['ISO 19011', 'ISO 27001']);
	});
});

describe('the retired TOM template', () => {
	it('is no longer offered, but checklists that chose it keep it', () => {
		const field = fieldById(definition, 'vorlage');
		const tom = field?.type === 'select' ? field.options.find((o) => o.value === 'tom') : undefined;
		expect(tom?.retired).toBe(true);
		const kept = validateRecord(definition, { titel: 'Alt', vorlage: 'tom' }, { draft: true });
		expect(kept.errors).toEqual({});
		expect(kept.data.vorlage).toBe('tom');
	});
});
