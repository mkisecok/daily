import { describe, expect, it } from 'vitest';
import type { Deadline, RecordData, StoredRecord } from '../records/types.js';
import { lacksEvidence, overview, sessionFacts } from './schulungen-overview.js';

let next = 0;
function entry(toolSlug: string, data: RecordData, archivedAt: string | null = null): StoredRecord {
	next += 1;
	return {
		id: `r${next}`,
		toolSlug,
		definitionVersion: 2,
		state: null,
		title: String(data.titel ?? data.name ?? data.bezeichnung ?? `Eintrag ${next}`),
		data,
		version: 1,
		createdAt: '2026-01-01T00:00:00.000Z',
		updatedAt: '2026-01-01T00:00:00.000Z',
		archivedAt
	};
}

const session = (data: RecordData, archivedAt: string | null = null) =>
	entry('schulungsnachweis', data, archivedAt);
const repetition = (record: StoredRecord, dueAt: string): Deadline => ({
	kind: 'wiederholung',
	label: { de: 'Wiederholung', en: 'Refresher' },
	dueAt,
	recordId: record.id,
	toolSlug: 'schulungsnachweis',
	recordTitle: record.title
});

const now = new Date('2026-12-15T10:00:00.000Z');
const aiSystem = (abteilung: string) => entry('ki-register', { name: 'System', abteilung });

describe('the Schulungen overview', () => {
	const reception = session({ titel: 'Empfang', datum: '2025-12-02', nachweis: 'liste' });
	const later = session({ titel: 'Buchhaltung', datum: '2026-11-20', nachweis: 'liste' });
	const soon = session({ titel: 'Seminar Vertrieb', datum: '2027-01-15', status: 'geplant' });
	const sooner = session({ titel: 'Einstieg Personal', datum: '2026-12-18', status: 'geplant' });
	const old = session({ titel: 'Archiviert', datum: '2026-10-01' }, '2026-11-01T00:00:00.000Z');

	it('splits planned and held sessions, the next planned and the latest held first', () => {
		const result = overview([reception, soon, later, sooner, old], [], [], [], now);
		expect(result.planned.map((r) => r.title)).toEqual(['Einstieg Personal', 'Seminar Vertrieb']);
		expect(result.held.map((r) => r.title)).toEqual(['Buchhaltung', 'Empfang']);
	});

	it('names repetitions that are overdue or due within 30 days, not later ones', () => {
		const result = overview(
			[reception, later],
			[
				repetition(reception, '2026-12-02T08:00:00.000Z'),
				repetition(later, '2027-11-20T08:00:00.000Z')
			],
			[],
			[],
			now
		);
		expect(result.due).toEqual([
			{ kind: 'wiederholung', record: reception, dueAt: '2026-12-02T08:00:00.000Z' }
		]);
	});

	it('names departments with AI systems but no AI literacy session in 24 months', () => {
		const ai = [aiSystem('Vertrieb'), aiSystem('vertrieb '), aiSystem('Personal')];
		const personnel = session({
			titel: 'KI',
			datum: '2025-06-01',
			themen: ['ki'],
			bereich: 'Personal'
		});
		expect(overview([personnel], [], [], ai, now).due).toEqual([
			{ kind: 'ki-kompetenz', department: 'Vertrieb', systems: 2 }
		]);

		const tooOld = session({
			titel: 'KI',
			datum: '2024-06-01',
			themen: ['ki'],
			bereich: 'Personal'
		});
		expect(
			overview([tooOld], [], [], ai, now).due.map((d) => d.kind === 'ki-kompetenz' && d.department)
		).toEqual(['Personal', 'Vertrieb']);
	});

	it('counts an AI literacy session for all staff for every department, but not a planned one', () => {
		const ai = [aiSystem('Vertrieb')];
		const everyone = session({ titel: 'KI für alle', datum: '2026-03-01', themen: ['ki'] });
		expect(overview([everyone], [], [], ai, now).due).toEqual([]);

		const planned = session({
			titel: 'KI',
			datum: '2027-01-15',
			themen: ['ki'],
			status: 'geplant'
		});
		expect(overview([planned], [], [], ai, now).due).toHaveLength(1);
	});

	it('marks a held session without evidence', () => {
		expect(lacksEvidence(session({ titel: 'x', nachweis: 'keiner' }))).toBe(true);
		expect(lacksEvidence(session({ titel: 'x' }))).toBe(true);
		expect(lacksEvidence(session({ titel: 'x', nachweis: 'liste' }))).toBe(false);
	});

	it('words format, people and topics of a session for its row', () => {
		const record = session({
			titel: 'x',
			form: 'praesenz',
			anzahl: 6,
			themen: ['ki', 'grundlagen']
		});
		expect(sessionFacts(record, 'de')).toEqual({
			form: 'Präsenz',
			people: 6,
			topics: ['Datenschutz-Grundlagen', 'Umgang mit KI-Systemen']
		});
		expect(sessionFacts(session({ titel: 'x', anzahl: 0 }), 'en')).toEqual({
			form: null,
			people: null,
			topics: []
		});
	});
});
