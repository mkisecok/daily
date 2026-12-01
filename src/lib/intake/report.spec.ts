import { describe, expect, it } from 'vitest';
import { getRecordTool } from '../tools/registry.js';
import { validateRecord } from '../records/validate.js';
import { readReport, toRecord, type Report } from './report.js';

const now = new Date('2026-12-01T09:15:00Z');
const form = (fields: Record<string, string | string[]>) => ({
	get: (name: string) => {
		const value = fields[name];
		return Array.isArray(value) ? value[0] : (value ?? null);
	},
	getAll: (name: string) => {
		const value = fields[name];
		return Array.isArray(value) ? value : value === undefined ? [] : [value];
	}
});

const breach = {
	kind: 'panne',
	name: 'Jana Beispiel',
	abteilung: 'Lohnbuchhaltung',
	kontakt: 'j.beispiel@krume.de',
	was: 'Gehaltsabrechnung an falsche Adresse geschickt\nDer Umschlag ging an einen anderen Mitarbeiter.',
	wann: '2026-12-01T08:30',
	daten: 'Name, Gehalt, Bankverbindung einer Beschäftigten'
};

describe('reading a report', () => {
	it('names what is missing, too long or in the future', () => {
		const read = readReport(
			form({
				kind: 'anfrage',
				name: '',
				kontakt: 'x',
				was: 'a'.repeat(5001),
				wann: '2027-01-01T10:00'
			}),
			now
		);
		expect(read.ok).toBe(false);
		expect(!read.ok && read.errors).toEqual({
			name: 'required',
			person: 'required',
			was: 'long',
			wann: 'invalid'
		});
	});

	it('titles an entry with the first sentence of what was reported', () => {
		const read = readReport(
			form({ ...breach, was: 'Laptop im Zug liegen lassen. Er war nicht verschlüsselt.' }),
			now
		);
		const placed = toRecord((read as { report: Report }).report, { label: 'Intranet', now });
		expect(placed.data.bezeichnung).toBe('Gemeldet: Laptop im Zug liegen lassen');
	});

	it('keeps only known rights and channels', () => {
		const read = readReport(
			form({
				...breach,
				kind: 'anfrage',
				person: 'Max M.',
				rechte: ['auskunft', 'alles'],
				kanal: 'fax'
			}),
			now
		);
		expect(read.ok && read.report).toMatchObject({ rechte: ['auskunft'], kanal: '' });
	});
});

describe('the entry a report becomes', () => {
	const valid = (placed: ReturnType<typeof toRecord>) =>
		validateRecord(getRecordTool(placed.tool)!.definition, placed.data).errors;

	it('turns a breach into a Datenpanne whose 72 hours run from the moment it was noticed', () => {
		const read = readReport(form(breach), now);
		const placed = toRecord((read as { report: Report }).report, { label: 'Intranet', now });
		expect(placed.tool).toBe('datenpanne');
		expect(placed.data).toMatchObject({
			bezeichnung: 'Gemeldet: Gehaltsabrechnung an falsche Adresse geschickt',
			kenntnis: '2026-12-01T07:30:00.000Z',
			entdeckt_durch: 'Jana Beispiel, Lohnbuchhaltung'
		});
		expect(placed.data.beschreibung).toContain('Betroffene Daten und Personen: Name, Gehalt');
		expect(placed.data.beschreibung).toContain(
			'Eingegangen über den Meldelink „Intranet“ am 01.12.2026 um 10:15 Uhr. Gemeldet von Jana Beispiel, Lohnbuchhaltung; Kontakt: j.beispiel@krume.de.'
		);
		expect(valid(placed)).toEqual({});
	});

	it('turns a forwarded request into a Betroffenenanfrage with its rights', () => {
		const read = readReport(
			form({
				...breach,
				kind: 'anfrage',
				person: 'Max Mustermann',
				rechte: ['auskunft', 'loeschung'],
				kanal: 'email',
				was: 'Will wissen, was wir speichern, und dann gelöscht werden.'
			}),
			now
		);
		const placed = toRecord((read as { report: Report }).report, { label: 'Intranet', now });
		expect(placed).toMatchObject({
			tool: 'betroffenenanfrage',
			data: {
				bezeichnung: 'Anfrage von Max Mustermann',
				kanal: 'email',
				rechte: ['auskunft', 'loeschung']
			}
		});
		expect(valid(placed)).toEqual({});
	});

	it('turns a question into a Vorgang with the next number', () => {
		const read = readReport(
			form({
				kind: 'frage',
				name: 'Tom',
				kontakt: '0170 123',
				was: 'Dürfen wir Teams-Meetings aufzeichnen?'
			}),
			now
		);
		const placed = toRecord((read as { report: Report }).report, {
			label: 'Aushang',
			now,
			nummer: '2026-12-001'
		});
		expect(placed.data).toMatchObject({
			nummer: '2026-12-001',
			bezeichnung: 'Dürfen wir Teams-Meetings aufzeichnen?',
			fuer_wen: 'Tom',
			begonnen_am: '2026-12-01'
		});
		expect(valid(placed)).toEqual({});
	});
});
