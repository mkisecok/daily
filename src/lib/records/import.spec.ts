import { describe, expect, it } from 'vitest';
import writeXlsxFile from 'write-excel-file/node';
import { definition as avv } from '../tools/avv-pruefung/definition.js';
import { definition as training } from '../tools/schulungsnachweis/definition.js';
import { definition as vvt } from '../tools/vvt/definition.js';
import { toCsv } from './csv.js';
import {
	guessMapping,
	importable,
	importFields,
	parseCsv,
	planImport,
	readTables,
	readValue,
	splitTable
} from './import.js';
import type { FieldDef, RecordData, StoredRecord } from './types.js';
import { validateRecord } from './validate.js';

const stored = (toolSlug: string, data: RecordData, title: string): StoredRecord => ({
	id: `${toolSlug}-${title}`,
	toolSlug,
	definitionVersion: 1,
	state: null,
	title,
	data,
	version: 1,
	createdAt: '2026-11-01T09:00:00.000Z',
	updatedAt: '2026-11-01T09:00:00.000Z',
	archivedAt: null
});

const field = (def: Partial<FieldDef> & Pick<FieldDef, 'type'>): FieldDef =>
	({ id: 'f', label: { de: 'F', en: 'F' }, ...def }) as FieldDef;

describe('reading a CSV file', () => {
	it('finds the separator and keeps quoted separators, quotes and line breaks', () => {
		expect(parseCsv('﻿a;b\r\n"x;y";"sagte ""ja""\nund ging"\r\n')).toEqual([
			['a', 'b'],
			['x;y', 'sagte "ja"\nund ging']
		]);
		expect(parseCsv('a,b\n1,2')).toEqual([
			['a', 'b'],
			['1', '2']
		]);
		expect(parseCsv('a\tb\n1\t2\n')).toEqual([
			['a', 'b'],
			['1', '2']
		]);
	});

	it('reads every sheet of an Excel workbook, dates and numbers typed', async () => {
		const buffer = await writeXlsxFile([
			{ sheet: 'Hinweise', data: [[{ value: 'Stand November' }]] },
			{
				sheet: 'Schulungen',
				data: [
					[{ value: 'Titel' }, { value: 'Datum' }, { value: 'Teilnehmende' }],
					[
						{ value: 'Grundlagen' },
						{ value: new Date('2026-11-10T00:00:00Z'), format: 'dd.mm.yyyy' },
						{ value: 12 }
					]
				]
			}
		]).toBuffer();
		const tables = await readTables(new File([new Uint8Array(buffer)], 'liste.xlsx'));
		expect(tables.map((t) => t.name)).toEqual(['Hinweise', 'Schulungen']);
		const [row] = planImport(
			training,
			tables[1]!,
			guessMapping(training, ['Titel', 'Datum', 'Teilnehmende']),
			[]
		);
		expect(row!.input).toMatchObject({ titel: 'Grundlagen', datum: '2026-11-10' });
		expect(row!.skip).toBeNull();
	});

	it('starts at the first row with content', () => {
		const { header, rows, offset } = splitTable({
			name: 'x',
			rows: [
				[null, ''],
				['Bezeichnung', 'Zweck'],
				['Lohn', 'Abrechnung']
			]
		});
		expect(header).toEqual(['Bezeichnung', 'Zweck']);
		expect(rows).toEqual([['Lohn', 'Abrechnung']]);
		expect(offset).toBe(3);
	});
});

describe('reading values', () => {
	const options = [
		{ value: 'name', label: { de: 'Name, Anschrift', en: 'Name, address' } },
		{ value: 'bank', label: { de: 'Bankdaten', en: 'Bank details' } }
	];

	it('reads options by label, in either language, also when labels hold commas', () => {
		const multi = field({ type: 'multiselect', options });
		expect(readValue(multi, 'Name, Anschrift, bankdaten')).toEqual({ value: ['name', 'bank'] });
		expect(readValue(multi, 'Bank details; Gesundheit')).toEqual({
			value: ['bank'],
			note: 'unknown',
			rest: 'Gesundheit'
		});
		expect(readValue(field({ type: 'select', options }), 'Telefon')).toEqual({
			value: null,
			note: 'unknown'
		});
	});

	it('reads German dates, numbers and yes/no answers', () => {
		expect(readValue(field({ type: 'date' }), '1.2.26')).toEqual({ value: '2026-02-01' });
		expect(readValue(field({ type: 'date' }), new Date('2026-03-05T00:00:00Z'))).toEqual({
			value: '2026-03-05'
		});
		expect(readValue(field({ type: 'date' }), 'bald')).toEqual({ value: null, note: 'invalid' });
		expect(readValue(field({ type: 'datetime' }), '12.11.2026 08:00')).toEqual({
			value: '2026-11-12T07:00:00.000Z'
		});
		expect(readValue(field({ type: 'number' }), '1.234,5 Stunden')).toEqual({ value: 1234.5 });
		expect(readValue(field({ type: 'check', na: true }), 'n/a')).toEqual({ value: 'entfaellt' });
		expect(readValue(field({ type: 'check' }), 'X')).toEqual({ value: 'ja' });
		expect(readValue(field({ type: 'boolean' }), false)).toEqual({ value: false });
	});

	it('takes back the apostrophe the export puts before formula-like text', () => {
		expect(readValue(field({ type: 'text' }), "'=SUMME(A1)")).toEqual({ value: '=SUMME(A1)' });
	});

	it('links a reference by the title of the target entry', () => {
		const reference = field({ type: 'reference', tool: 'vvt' });
		expect(readValue(reference, 'Lohnabrechnung', { lohnabrechnung: 'vvt-1' })).toEqual({
			value: 'vvt-1'
		});
		expect(readValue(reference, 'Unbekannt', {})).toEqual({ value: null, note: 'unknown' });
	});
});

describe('importing a register', () => {
	it('offers registers only, not workflows or composed reports', () => {
		expect(importable(vvt)).toBe(true);
		expect(
			importable({ ...vvt, workflow: { states: [], initialState: 'x', transitions: [] } })
		).toBe(false);
	});

	it('reads back its own CSV export unchanged', () => {
		const example = validateRecord(vvt, vvt.example!).data;
		const table = {
			name: 'vvt.csv',
			rows: parseCsv(toCsv(vvt, [stored('vvt', example, 'x')], 'de'))
		};
		const { header } = splitTable(table);
		const mapping = guessMapping(vvt, header);
		expect(mapping.filter(Boolean)).toHaveLength(importFields(vvt).length);
		const [row] = planImport(vvt, table, mapping, []);
		expect(row!.skip).toBeNull();
		expect(row!.notes).toEqual([]);
		expect(validateRecord(vvt, row!.input).data).toEqual(example);
	});

	it('matches columns by part of a label when only one field fits', () => {
		expect(guessMapping(vvt, ['Zweck', 'Betroffene', 'Rolle', 'Daten'])).toEqual([
			'zwecke',
			'betroffene',
			'rolle',
			null
		]);
	});

	it('reads an option without the reference in brackets', () => {
		const rolle = vvt.sections.flatMap((s) => s.fields).find((f) => f.id === 'rolle')!;
		expect(readValue(rolle, 'Verantwortlicher')).toEqual({ value: 'verantwortlicher' });
	});

	it('matches columns by English label or field id', () => {
		expect(guessMapping(vvt, ['Name', 'zwecke', 'Spalte X'])).toEqual([
			'bezeichnung',
			'zwecke',
			null
		]);
	});

	it('leaves out empty rows, rows missing a required field and titles already there', () => {
		const table = {
			name: 'liste.csv',
			rows: [
				['Titel', 'Datum', 'Teilnehmende'],
				['Grundlagen 2026', '10.11.2026', '12'],
				['', '', ''],
				['Ohne Datum', '', ''],
				['Bestand', '01.10.2026', '3'],
				['Grundlagen 2026', '11.11.2026', '4']
			]
		};
		const { header } = splitTable(table);
		const rows = planImport(training, table, guessMapping(training, header), [
			stored('schulungsnachweis', {}, 'Bestand')
		]);
		expect(rows.map((r) => [r.line, r.skip?.kind ?? 'ok'])).toEqual([
			[2, 'ok'],
			[3, 'empty'],
			[4, 'required'],
			[5, 'duplicate'],
			[6, 'duplicate']
		]);
		expect(rows[2]!.skip).toEqual({ kind: 'required', fields: ['datum'] });
	});

	it('links a contract check to its processing by title', () => {
		const payroll = stored('vvt', {}, 'Lohnabrechnung');
		const table = {
			name: 'avv.csv',
			rows: [
				['Dienstleister', 'Verarbeitungstätigkeit'],
				['DATEV', 'lohnabrechnung']
			]
		};
		const mapping = guessMapping(avv, splitTable(table).header);
		expect(mapping[0]).toBe('dienstleister');
		const [row] = planImport(avv, table, ['dienstleister', 'vvt'], [], { vvt: [payroll] });
		expect(row!.input.vvt).toBe(payroll.id);
	});
});
