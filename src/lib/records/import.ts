import { fromBerlinInput } from '../i18n/date.js';
import type { Localized } from '../tools/types.js';
import type { FieldDef, FieldValue, RecordToolDefinition, StoredRecord } from './types.js';
import { allFields, validateRecord } from './validate.js';

/** a cell as a spreadsheet gives it: Excel keeps numbers, dates and booleans typed */
export type Cell = string | number | boolean | Date | null;

/** the rows of one sheet or CSV file, the first one being the column titles */
export type Table = { name: string; rows: Cell[][] };

/** a column read into nothing, or into one field of the register */
export type Mapping = (string | null)[];

/** something about one row the person should know before importing */
export type RowNote = { field: string; value: string; kind: 'unknown' | 'invalid' };

export type PlannedRow = {
	/** the row number as the spreadsheet counts it, header being row 1 */
	line: number;
	title: string;
	input: Record<string, FieldValue>;
	notes: RowNote[];
	/** why the row is left out, or null when it is imported */
	skip: { kind: 'required'; fields: string[] } | { kind: 'duplicate' } | { kind: 'empty' } | null;
};

/** registers a spreadsheet can fill: lists without a workflow and without a composed report */
export function importable(definition: RecordToolDefinition): boolean {
	return !definition.workflow && !definition.composes;
}

/** fields a column can be read into; an assessment is the result of a questionnaire */
export function importFields(definition: RecordToolDefinition): FieldDef[] {
	return allFields(definition).filter((field) => field.type !== 'assessment');
}

/* ---------- reading files ---------- */

/**
 * CSV as Excel saves it in Germany (semicolon) or elsewhere (comma or tab):
 * the separator is the one found most often in the first line outside quotes.
 */
export function parseCsv(source: string): string[][] {
	const text = source.replace(/^\uFEFF/, '');
	const firstLine = text.slice(0, text.search(/\r?\n|$/));
	const separator = [';', ',', '\t']
		.map((s) => ({ s, count: firstLine.split(s).length }))
		.sort((a, b) => b.count - a.count)[0]!.s;
	const rows: string[][] = [];
	let row: string[] = [];
	let value = '';
	let quoted = false;
	for (let i = 0; i < text.length; i++) {
		const char = text[i]!;
		if (quoted) {
			if (char === '"' && text[i + 1] === '"') {
				value += '"';
				i++;
			} else if (char === '"') quoted = false;
			else value += char;
		} else if (char === '"' && value === '') quoted = true;
		else if (char === separator) {
			row.push(value);
			value = '';
		} else if (char === '\n' || char === '\r') {
			if (char === '\r' && text[i + 1] === '\n') i++;
			row.push(value);
			rows.push(row);
			row = [];
			value = '';
		} else value += char;
	}
	if (value !== '' || row.length > 0) {
		row.push(value);
		rows.push(row);
	}
	return rows;
}

/** the sheets of an Excel workbook, or the one table of a CSV file */
export async function readTables(file: File): Promise<Table[]> {
	if (/\.xlsx$/i.test(file.name)) {
		const { default: readXlsxFile } = await import('read-excel-file/universal');
		const sheets = await readXlsxFile(file);
		return sheets.map((sheet) => ({ name: sheet.sheet, rows: sheet.data as Cell[][] }));
	}
	return [{ name: file.name, rows: parseCsv(await file.text()) }];
}

/** the column titles and the data rows, from the first row with any content on */
export function splitTable(table: Table): { header: string[]; rows: Cell[][]; offset: number } {
	const start = table.rows.findIndex((row) => row.some((cell) => !blank(cell)));
	if (start === -1) return { header: [], rows: [], offset: 0 };
	const header = table.rows[start]!.map((cell) => (blank(cell) ? '' : String(cell).trim()));
	return { header, rows: table.rows.slice(start + 1), offset: start + 2 };
}

function blank(cell: Cell | undefined): boolean {
	return cell === null || cell === undefined || (typeof cell === 'string' && cell.trim() === '');
}

/* ---------- matching columns to fields ---------- */

/** lower case, umlauts spelt out, without punctuation: "Löschfrist (Monate)" → "loeschfristmonate" */
function normalise(text: string): string {
	return text
		.toLowerCase()
		.replace(/ä/g, 'ae')
		.replace(/ö/g, 'oe')
		.replace(/ü/g, 'ue')
		.replace(/ß/g, 'ss')
		.normalize('NFD')
		.replace(/[^a-z0-9]/g, '');
}

/** the names a field or option goes by: id and labels, also without a reference in brackets */
function names(id: string, label: Localized): string[] {
	const bare = (text: string) => text.replace(/\s*\([^)]*\)/g, '');
	return [id, label.de, label.en, bare(label.de), bare(label.en)].map(normalise);
}

/**
 * a field for each column: first where the title is a field's label
 * (German or English) or id, as in Daily's own CSV export; then where the
 * title is part of exactly one label still free, so "Zweck" finds "Zwecke
 * der Verarbeitung". Each field is taken once.
 */
export function guessMapping(definition: RecordToolDefinition, header: string[]): Mapping {
	const fields = importFields(definition).map((field) => ({
		id: field.id,
		names: names(field.id, field.label)
	}));
	const keys = header.map(normalise);
	const mapping: Mapping = keys.map(() => null);
	const taken = new Set<string>();
	// an exact name takes the first free field, as in an export with repeated labels; a part must be unique
	const assign = (match: (key: string, name: string) => boolean, unique: boolean) =>
		keys.forEach((key, column) => {
			if (key === '' || mapping[column]) return;
			const candidates = fields.filter(
				(f) => !taken.has(f.id) && f.names.some((name) => match(key, name))
			);
			if (candidates.length === 0 || (unique && candidates.length > 1)) return;
			mapping[column] = candidates[0]!.id;
			taken.add(candidates[0]!.id);
		});
	assign((key, name) => key === name, false);
	assign((key, name) => key.length >= 5 && name.includes(key), true);
	return mapping;
}

/* ---------- reading values ---------- */

const YES = new Set(['ja', 'j', 'yes', 'y', 'x', 'true', 'wahr', '1', 'erfuellt', 'vorhanden']);
const NO = new Set(['nein', 'n', 'no', 'false', 'falsch', '0', 'nichterfuellt', 'fehlt']);
const NOT_APPLICABLE = new Set(['entfaellt', 'na', 'notapplicable', 'nichtzutreffend']);
const PARTLY = new Set(['teilweise', 'teilweiseerfuellt', 'partly', 'partial', 'partlymet']);

/** text of a cell; Daily's own export marks text that starts like a formula with an apostrophe */
function cellText(cell: Cell): string {
	if (cell instanceof Date) return dateOf(cell);
	const text = String(cell).trim();
	return /^'[=+\-@]/.test(text) ? text.slice(1) : text;
}

/** an Excel date cell holds the day as written, read as midnight UTC */
function dateOf(date: Date): string {
	return date.toISOString().slice(0, 10);
}

function pad(n: string): string {
	return n.padStart(2, '0');
}

/** 31.12.2026, 31.12.26, 2026-12-31 or 31/12/2026 */
function parseDate(text: string): string | null {
	const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(text);
	if (iso) return `${iso[1]}-${pad(iso[2]!)}-${pad(iso[3]!)}`;
	const german = /^(\d{1,2})[./](\d{1,2})[./](\d{2}|\d{4})\b/.exec(text);
	if (!german) return null;
	const year = german[3]!.length === 2 ? `20${german[3]}` : german[3]!;
	return `${year}-${pad(german[2]!)}-${pad(german[1]!)}`;
}

/** a date, optionally with a time, read as German time */
function parseDateTime(cell: Cell, text: string): string | null {
	if (cell instanceof Date) return fromBerlinInput(cell.toISOString().slice(0, 16)) || null;
	const day = parseDate(text);
	if (!day) return null;
	const time = /(\d{1,2}):(\d{2})\s*(?:uhr)?$/i.exec(text);
	return fromBerlinInput(`${day}T${time ? `${pad(time[1]!)}:${time[2]}` : '00:00'}`) || null;
}

/** "1.234,5", "1,234.5", "12 Monate" */
function parseNumber(text: string): number | null {
	const digits = /-?[\d.,]+/.exec(text.replace(/\s/g, ''))?.[0];
	if (!digits) return null;
	const comma = digits.lastIndexOf(',');
	const dot = digits.lastIndexOf('.');
	const normal =
		comma > dot ? digits.replace(/\./g, '').replace(',', '.') : digits.replace(/,/g, '');
	const number = Number(normal);
	return Number.isFinite(number) ? number : null;
}

function optionOf(field: { options: { value: string; label: Localized }[] }, text: string) {
	const key = normalise(text);
	return field.options.find((o) => names(o.value, o.label).includes(key))?.value;
}

/**
 * the options named in one cell: separated by semicolons, lines or commas.
 * Labels may contain commas themselves, so the longest run of pieces that
 * names an option wins. Returns the values and the pieces left over.
 */
function optionsIn(
	field: { options: { value: string; label: Localized }[] },
	text: string
): { values: string[]; unknown: string[] } {
	const values: string[] = [];
	const unknown: string[] = [];
	for (const chunk of text.split(/[;\n]/)) {
		const pieces = chunk.split(',');
		let start = 0;
		while (start < pieces.length) {
			let end = pieces.length;
			let value: string | undefined;
			for (; end > start && !value; end--)
				value = optionOf(field, pieces.slice(start, end).join(','));
			if (value) {
				values.push(value);
				start = end + 1;
			} else {
				if (pieces[start]!.trim() !== '') unknown.push(pieces[start]!.trim());
				start++;
			}
		}
	}
	return { values, unknown };
}

/**
 * one cell as a stored value. A value that does not fit the field is left
 * out and named in a note, so nothing is guessed silently.
 */
export function readValue(
	field: FieldDef,
	cell: Cell,
	references: Record<string, string> = {}
): { value: FieldValue; note?: RowNote['kind']; rest?: string } {
	if (blank(cell)) return { value: null };
	const text = cellText(cell);
	switch (field.type) {
		case 'text':
		case 'textarea':
			return { value: text };
		case 'select': {
			const value = optionOf(field, text);
			return value ? { value } : { value: null, note: 'unknown' };
		}
		case 'multiselect': {
			const { values, unknown } = optionsIn(field, text);
			return unknown.length > 0
				? { value: values, note: 'unknown', rest: unknown.join(', ') }
				: { value: values };
		}
		case 'date': {
			const value = cell instanceof Date ? dateOf(cell) : parseDate(text);
			return value ? { value } : { value: null, note: 'invalid' };
		}
		case 'datetime': {
			const value = parseDateTime(cell, text);
			return value ? { value } : { value: null, note: 'invalid' };
		}
		case 'number': {
			const value = typeof cell === 'number' ? cell : parseNumber(text);
			return value === null ? { value: null, note: 'invalid' } : { value };
		}
		case 'boolean': {
			const key = cell === true ? 'true' : cell === false ? 'false' : normalise(text);
			if (YES.has(key)) return { value: true };
			if (NO.has(key)) return { value: false };
			return { value: null, note: 'invalid' };
		}
		case 'check': {
			const key = cell === true ? 'true' : cell === false ? 'false' : normalise(text);
			if (YES.has(key)) return { value: 'ja' };
			if (NO.has(key)) return { value: 'nein' };
			if (field.na && NOT_APPLICABLE.has(key)) return { value: 'entfaellt' };
			if (field.partial && PARTLY.has(key)) return { value: 'teilweise' };
			return { value: null, note: 'invalid' };
		}
		case 'reference': {
			const id = references[normalise(text)];
			return id ? { value: id } : { value: null, note: 'unknown' };
		}
		case 'assessment':
			return { value: null };
	}
}

/** two columns read into one field: texts are joined, lists merged, otherwise the first counts */
function combine(field: FieldDef, before: FieldValue, next: FieldValue): FieldValue {
	if (before === null || before === undefined) return next;
	if (next === null) return before;
	if ((field.type === 'text' || field.type === 'textarea') && typeof before === 'string') {
		return `${before}\n${String(next)}`;
	}
	if (Array.isArray(before) && Array.isArray(next)) return [...new Set([...before, ...next])];
	return before;
}

/**
 * what an import would do with each row: the values read, what could not
 * be read, and which rows are left out because a required field is empty
 * or an entry of the same title exists.
 */
export function planImport(
	definition: RecordToolDefinition,
	table: Table,
	mapping: Mapping,
	existing: StoredRecord[],
	/** titles of the records reference fields can point to, by tool */
	targets: Record<string, StoredRecord[]> = {}
): PlannedRow[] {
	const fields = new Map(importFields(definition).map((field) => [field.id, field]));
	const references = Object.fromEntries(
		Object.entries(targets).map(([tool, records]) => [
			tool,
			Object.fromEntries(records.map((r) => [normalise(r.title), r.id]))
		])
	);
	const known = new Set(existing.map((record) => normalise(record.title)));
	const { rows, offset } = splitTable(table);
	return rows.map((row, index): PlannedRow => {
		const input: Record<string, FieldValue> = {};
		const notes: RowNote[] = [];
		mapping.forEach((fieldId, column) => {
			const field = fieldId ? fields.get(fieldId) : undefined;
			const cell = row[column] ?? null;
			if (!field) return;
			const { value, note, rest } = readValue(
				field,
				cell,
				field.type === 'reference' ? references[field.tool] : undefined
			);
			if (note) notes.push({ field: field.id, value: rest ?? cellText(cell!), kind: note });
			input[field.id] = combine(field, input[field.id] ?? null, value);
		});
		const line = offset + index;
		const titleValue = input[definition.titleField];
		const title = typeof titleValue === 'string' ? titleValue : '';
		if (row.every((cell) => blank(cell)))
			return { line, title, input, notes, skip: { kind: 'empty' } };
		// a value the register does not accept, e.g. below a field's minimum, is left out
		const invalid = validateRecord(definition, input).errors;
		for (const [id, error] of Object.entries(invalid)) {
			if (error !== 'invalid') continue;
			notes.push({ field: id, value: String(input[id]), kind: 'invalid' });
			input[id] = null;
		}
		// a title already there says most: the row needs no fixing, it is in the register
		if (title !== '' && known.has(normalise(title))) {
			return { line, title, input, notes, skip: { kind: 'duplicate' } };
		}
		const { errors } = validateRecord(definition, input);
		const missing = Object.keys(errors).filter((id) => errors[id] === 'required');
		if (missing.length > 0) {
			return { line, title, input, notes, skip: { kind: 'required', fields: missing } };
		}
		// two rows of the same title in one file are imported once
		if (title !== '') known.add(normalise(title));
		return { line, title, input, notes, skip: null };
	});
}
