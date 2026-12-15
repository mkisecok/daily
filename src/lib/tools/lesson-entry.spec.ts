import { describe, expect, it } from 'vitest';
import { getRecordTool, tools } from './registry.js';
import { validateRecord } from '../records/validate.js';
import { lessonEntry, LESSON_REGISTER, sessionEntry } from './lesson-entry.js';

describe('a session of a lesson', () => {
	it('pre-fills a valid Schulungsnachweis entry with topic, date and the module', () => {
		const data = lessonEntry('schulung-datenpanne', 'de', new Date(2026, 10, 16))!;
		expect(data).toMatchObject({
			titel: 'Datenpannen erkennen und melden',
			themen: ['pannen'],
			datum: '2026-11-16',
			form: 'praesenz',
			zielgruppe: 'Alle Beschäftigten'
		});
		expect(data.notizen).toContain('Stand 1');
		const { definition } = getRecordTool(LESSON_REGISTER)!;
		expect(validateRecord(definition, data).errors).toEqual({});
	});

	it('is nothing for a slug that is not a lesson', () => {
		expect(lessonEntry('vvt', 'de')).toBeNull();
		expect(sessionEntry({ modules: ['vvt'] }, 'de')).toBeNull();
	});

	it('records the module it showed', () => {
		expect(lessonEntry('schulung-anfragen', 'de')?.module).toEqual(['schulung-anfragen']);
	});

	it('fills the AI literacy part for the AI module, and every lesson gives a valid entry', () => {
		expect(lessonEntry('schulung-ki', 'de')).toMatchObject({
			themen: ['ki'],
			ki_befassung: 'anwendung',
			ki_inhalte: expect.arrayContaining(['risiken', 'daten', 'richtlinie'])
		});
		const { definition } = getRecordTool(LESSON_REGISTER)!;
		for (const tool of tools.filter((t) => t.shape === 'lesson')) {
			expect(validateRecord(definition, lessonEntry(tool.slug, 'de')!).errors, tool.slug).toEqual(
				{}
			);
		}
	});

	describe('of several modules', () => {
		const now = new Date(2026, 11, 15);
		const { definition } = getRecordTool(LESSON_REGISTER)!;

		it('orders the modules as a session presents them and lists every one in the notes', () => {
			const data = sessionEntry(
				{ modules: ['schulung-ki', 'schulung-grundlagen', 'vvt'] },
				'de',
				now
			)!;
			expect(data).toMatchObject({
				titel: 'Datenschutz-Grundlagen, KI im Arbeitsalltag',
				module: ['schulung-grundlagen', 'schulung-ki'],
				themen: ['grundlagen', 'ki'],
				ki_befassung: 'anwendung',
				datum: '2026-12-15'
			});
			expect(String(data.notizen).split('\n')).toHaveLength(2);
			expect(validateRecord(definition, data).errors).toEqual({});
		});

		it('names the department and what its slides showed, with the date', () => {
			const data = sessionEntry(
				{
					modules: ['schulung-grundlagen', 'schulung-ki'],
					bereich: ' Personal ',
					shown: { vvt: 4, ki: 2 }
				},
				'de',
				now
			)!;
			expect(data).toMatchObject({
				titel: 'Datenschutz-Grundlagen, KI im Arbeitsalltag für Personal',
				bereich: 'Personal',
				themen: ['grundlagen', 'ki', 'fachbereich']
			});
			expect(data.notizen).toContain(
				'Für den Bereich Personal: 4 Verarbeitungen aus dem Verzeichnis und 2 KI-Systeme aus dem KI-Register, Stand 15.12.2026.'
			);
			expect(validateRecord(definition, data).errors).toEqual({});
		});

		it('counts no department topic when its slides showed nothing', () => {
			const data = sessionEntry(
				{ modules: ['schulung-anfragen'], bereich: 'Buchhaltung', shown: { vvt: 0, ki: 0 } },
				'de',
				now
			)!;
			expect(data.themen).toEqual(['betroffenenrechte']);
			expect(data.bereich).toBe('Buchhaltung');
			expect(data.notizen).not.toContain('Für den Bereich');
		});
	});
});
