import { describe, expect, it } from 'vitest';
import type { RecordData, StoredRecord } from '../records/types.js';
import { departments, departmentSlides } from './lesson-department.js';

let next = 0;
function entry(toolSlug: string, data: RecordData, archivedAt: string | null = null): StoredRecord {
	next += 1;
	return {
		id: `r${next}`,
		toolSlug,
		definitionVersion: 1,
		state: null,
		title: String(data.bezeichnung ?? data.name ?? `Eintrag ${next}`),
		data,
		version: 1,
		createdAt: '2026-12-01T00:00:00.000Z',
		updatedAt: '2026-12-01T00:00:00.000Z',
		archivedAt
	};
}

const vvt = (data: RecordData, archivedAt: string | null = null) => entry('vvt', data, archivedAt);
const ki = (data: RecordData, archivedAt: string | null = null) =>
	entry('ki-register', data, archivedAt);

const personnel = [
	vvt({
		bezeichnung: 'Personalakte',
		fachbereich: 'Personal',
		datenkategorien: ['vertrag', 'art9'],
		empfaenger: ['intern'],
		loeschfristen: '3 Jahre nach Austritt (§ 195 BGB)\nKrankmeldungen 1 Jahr'
	}),
	vvt({
		bezeichnung: 'Bewerbungsverfahren',
		fachbereich: ' personal ',
		datenkategorien: ['stammdaten', 'kontakt'],
		empfaenger: ['auftragsverarbeiter', 'intern'],
		loeschfristen: '6 Monate nach Absage'
	}),
	vvt({ bezeichnung: 'Arbeitszeiterfassung', fachbereich: 'Personal' }),
	vvt({ bezeichnung: 'Alte Lohnliste', fachbereich: 'Personal' }, '2026-06-01T00:00:00.000Z'),
	vvt({ bezeichnung: 'CRM', fachbereich: 'Vertrieb' })
];

const aiSystems = [
	ki({
		name: 'Bewerber-Vorauswahl',
		abteilung: 'Personal',
		status: 'pruefung',
		risikoklasse: 'hochriskant'
	}),
	ki({
		name: 'Textassistent',
		abteilung: 'Personal',
		status: 'aktiv',
		zweck: 'Stellenanzeigen und Briefe'
	}),
	ki({
		name: 'Stimmungsanalyse',
		abteilung: 'Personal',
		status: 'aktiv',
		risikoklasse: 'verboten'
	}),
	ki({ name: 'Altes Chat-Tool', abteilung: 'Personal', status: 'ausser_betrieb' }),
	ki({ name: 'Angebotsentwürfe', abteilung: 'HR', status: 'aktiv' })
];

describe('departments', () => {
	it('groups spellings that differ in case and spaces, counts live entries, keeps synonyms apart', () => {
		expect(departments(personnel, aiSystems)).toEqual([
			{ name: 'HR', vvt: 0, ki: 1 },
			{ name: 'Personal', vvt: 3, ki: 4 },
			{ name: 'Vertrieb', vvt: 1, ki: 0 }
		]);
	});

	it('leaves out entries without a department', () => {
		expect(departments([vvt({ bezeichnung: 'Ohne Bereich' })], [])).toEqual([]);
	});
});

describe('the slides for one department', () => {
	const slides = departmentSlides('PERSONAL', personnel, aiSystems, 'de');

	it('lists live processing activities, special categories first, then by name', () => {
		expect(slides.processing.map((row) => row.name)).toEqual([
			'Personalakte',
			'Arbeitszeiterfassung',
			'Bewerbungsverfahren'
		]);
	});

	it('shows data and recipients by their labels and the first line of the deletion periods', () => {
		expect(slides.processing[0]).toMatchObject({
			special: true,
			keep: '3 Jahre nach Austritt (§ 195 BGB)',
			recipients: ['Interne Stellen']
		});
		expect(slides.processing[0].data).not.toContain('Besondere Kategorien (Art. 9)');
		expect(slides.processing[0].special).toBe(true);
	});

	it('keeps a missing deletion period as a gap', () => {
		expect(slides.processing[1]).toMatchObject({ name: 'Arbeitszeiterfassung', keep: null });
	});

	it('says how each AI system may be used, without retired ones', () => {
		expect(slides.ai).toEqual([
			expect.objectContaining({ name: 'Bewerber-Vorauswahl', use: 'pruefung', highRisk: true }),
			expect.objectContaining({ name: 'Stimmungsanalyse', use: 'nicht-verwenden' }),
			expect.objectContaining({
				name: 'Textassistent',
				use: 'im-einsatz',
				highRisk: false,
				purpose: 'Stellenanzeigen und Briefe'
			})
		]);
	});

	it('shortens a long purpose at a word', () => {
		const long = 'Entwürfe '.repeat(30).trim();
		const [row] = departmentSlides(
			'X',
			[],
			[ki({ name: 'A', abteilung: 'x', zweck: long })],
			'de'
		).ai;
		expect(row.purpose.length).toBeLessThanOrEqual(122);
		expect(row.purpose.endsWith('Entwürfe …')).toBe(true);
	});

	it('is empty for a department without entries or without a name', () => {
		expect(departmentSlides('Buchhaltung', personnel, aiSystems, 'de')).toEqual({
			processing: [],
			ai: []
		});
		expect(departmentSlides('  ', personnel, aiSystems, 'de')).toEqual({ processing: [], ai: [] });
	});

	it('uses the English labels in English', () => {
		const [first] = departmentSlides('Personal', personnel, [], 'en').processing;
		expect(first.recipients).toEqual(['Internal departments']);
	});
});
