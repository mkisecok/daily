import { describe, expect, it } from 'vitest';
import type { RecordData, StoredRecord } from '../../records/types.js';
import { auditprogramm } from '../auditprogramm/tool.js';
import { feststellungen } from '../feststellungen/tool.js';
import { pruefkatalog } from '../pruefkatalog/tool.js';
import { auditParts } from './print.js';

const stored = (toolSlug: string, title: string, data: RecordData): StoredRecord => ({
	id: title,
	toolSlug,
	definitionVersion: 2,
	state: null,
	title,
	data,
	version: 1,
	createdAt: '2026-12-01T00:00:00Z',
	updatedAt: '2026-12-01T00:00:00Z',
	archivedAt: null
});

/** the rows of the report's checklist part for an audit with these checklists */
function checklistRows(checklists: RecordData[]) {
	const audit = stored('auditprogramm', 'Audit', { titel: 'Audit' });
	const records = checklists.map((data, i) => stored('pruefkatalog', `Katalog ${i + 1}`, data));
	const parts = auditParts(
		stored('auditbericht', 'Bericht', { audit: 'Audit' }),
		[
			{
				tool: auditprogramm,
				record: audit,
				backlinks: [{ tool: pruefkatalog, records }]
			}
		],
		'de'
	);
	return parts.find((part) => part.id === 'pruefkatalog')!.rows;
}

describe('Auditbericht: Prüfkataloge', () => {
	it('shows each checklist’s fulfilment rate next to its answers', () => {
		const [row] = checklistRows([
			{ vorlage: 'tom', q_tom_1: 'ja', q_tom_2: 'ja', q_tom_3: 'ja', q_tom_4: 'nein' }
		]);
		expect(row!.value).toContain('3 ja, 1 nein, 13 offen · 75 % erfüllt');
	});

	it('adds an overall rate across the audit’s checklists', () => {
		const rows = checklistRows([
			{ vorlage: 'tom', q_tom_1: 'ja', q_tom_2: 'nein' },
			{ vorlage: 'dsgvo', q_dsgvo_1: 'ja', q_dsgvo_2: 'ja', q_dsgvo_3: 'entfaellt' }
		]);
		expect(rows[0]).toMatchObject({
			label: 'Erfüllungsgrad gesamt',
			value: '75 % (3 von 4 bewerteten Prüffragen erfüllt)'
		});
		expect(rows).toHaveLength(3);
	});

	it('compares the rate with the previous audit of the same area', () => {
		const audit = stored('auditprogramm', 'Audit', { titel: 'Audit' });
		const parts = auditParts(
			stored('auditbericht', 'Bericht', { audit: 'Audit' }),
			[
				{
					tool: auditprogramm,
					record: audit,
					backlinks: [
						{
							tool: pruefkatalog,
							records: [
								stored('pruefkatalog', 'K', {
									vorlage: 'tom',
									q_tom_1: 'ja',
									q_tom_2: 'ja',
									q_tom_3: 'ja',
									q_tom_4: 'nein'
								})
							]
						}
					]
				}
			],
			'de',
			{ id: 'v', title: 'Audit 2025', date: '2025-11-20', rate: 60 }
		);
		const rows = parts.find((part) => part.id === 'pruefkatalog')!.rows;
		expect(rows[0]).toMatchObject({ label: 'Erfüllungsgrad gesamt' });
		expect(rows[1]).toMatchObject({
			label: 'Vergleich mit dem vorherigen Audit',
			value: '+15 Prozentpunkte; 60 % in „Audit 2025“ (20.11.2025)'
		});
	});

	it('gives no overall rate for a single checklist', () => {
		const rows = checklistRows([{ vorlage: 'tom', q_tom_1: 'ja' }]);
		expect(rows).toHaveLength(1);
	});

	it('marks repeat nonconformities and counts them in the overview', () => {
		const audit = stored('auditprogramm', 'Audit', { titel: 'Audit' });
		const finding = (title: string, data: RecordData) =>
			stored('feststellungen', title, { titel: title, sachverhalt: 's', ...data });
		const parts = auditParts(
			stored('auditbericht', 'Bericht', { audit: 'Audit' }),
			[
				{
					tool: auditprogramm,
					record: audit,
					backlinks: [
						{
							tool: feststellungen,
							records: [
								finding('Konten', { kategorie: 'gering', wiederholung: 'frueher' }),
								finding('Backup', { kategorie: 'wesentlich' })
							]
						}
					]
				}
			],
			'de'
		);
		const rows = parts.find((part) => part.id === 'feststellungen')!.rows;
		expect(rows[0]!.value).toContain('; davon 1 Wiederholung');
		expect(rows[2]!.value).toContain('Einstufung: Geringfügige Abweichung (Wiederholung)');
		expect(rows[1]!.value).not.toContain('Wiederholung');
	});
});
