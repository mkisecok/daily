import type { LegalBasis, Localized } from '../tools/types.js';
import { dayAt } from './deadlines.js';
import { formatValue } from './format.js';
import type {
	DeadlineSpec,
	FieldDef,
	FieldValue,
	RecordData,
	RecordToolDefinition,
	RecordView
} from './types.js';
import { allFields } from './validate.js';

/** the answer to a checklist point */
export type CheckStatus = 'ja' | 'teilweise' | 'nein' | 'entfaellt';

/** a stored checklist value; true/false from before the check type count as ja/nein */
export function checkStatus(value: FieldValue | undefined): CheckStatus | null {
	if (value === true || value === 'ja') return 'ja';
	if (value === false || value === 'nein') return 'nein';
	if (value === 'entfaellt') return 'entfaellt';
	if (value === 'teilweise') return 'teilweise';
	return null;
}

/** not done: not met, or met only in part */
export const gap = (status: CheckStatus | null) => status === 'nein' || status === 'teilweise';

/** done: met, or not applicable */
export const settled = (status: CheckStatus | null) => status === 'ja' || status === 'entfaellt';

export const noteId = (id: string) => `${id}_notiz`;
export const dueId = (id: string) => `${id}_frist`;

export type CheckItem = {
	id: string;
	label: Localized;
	cite?: LegalBasis;
	help?: Localized;
	/** whether "Entfällt" is offered; false for points that always apply */
	na?: boolean;
	/** whether "Teilweise" is offered, for audit questions rated by degree */
	partial?: boolean;
	/** the slug of a tool that settles the point */
	opens?: string;
	/** a text field whose value is the point's wording, for questions the user writes */
	labelFrom?: string;
	/** the name of the note, when "Notiz" does not fit */
	noteLabel?: Localized;
	/** a heading above the point, opening a group */
	heading?: Localized;
	/** the label and heading open with a reference number, shown bold */
	numbered?: boolean;
	/** whether the point applies to the record as entered so far */
	when?: (data: RecordData) => boolean;
};

const L = (de: string, en: string): Localized => ({ de, en });

/** a checklist point with its note and due date, as three fields */
export function checkFields(item: CheckItem): FieldDef[] {
	return [
		{
			id: item.id,
			type: 'check',
			label: item.label,
			cite: item.cite,
			help: item.help,
			na: item.na ?? true,
			...(item.partial ? { partial: true } : {}),
			...(item.opens ? { opens: item.opens } : {}),
			...(item.labelFrom ? { labelFrom: item.labelFrom } : {}),
			...(item.noteLabel ? { noteLabel: item.noteLabel } : {}),
			...(item.heading ? { heading: item.heading } : {}),
			...(item.numbered ? { numbered: true } : {}),
			...(item.when ? { when: item.when } : {})
		},
		{
			id: noteId(item.id),
			type: 'text',
			label: L(
				`${item.label.de} – ${item.noteLabel?.de ?? 'Notiz'}`,
				`${item.label.en} – ${item.noteLabel?.en ?? 'note'}`
			),
			partOf: item.id
		},
		{
			id: dueId(item.id),
			type: 'date',
			label: L(`${item.label.de} – Frist`, `${item.label.en} – due`),
			partOf: item.id
		}
	];
}

/** a field's label as shown: a check's own wording once the user wrote it, else its label */
export function shownLabel(field: FieldDef, data: RecordData): Localized {
	if (field.type !== 'check' || !field.labelFrom) return field.label;
	const own = data[field.labelFrom];
	return typeof own === 'string' && own.trim() ? { de: own.trim(), en: own.trim() } : field.label;
}

/** a check's value with its due date and note, for reading and print */
export function formatCheck(
	field: FieldDef,
	data: RecordData,
	locale: string,
	fields: FieldDef[]
): string {
	return [formatValue(field, data[field.id], locale), ...checkDetails(field, data, locale, fields)]
		.filter(Boolean)
		.join(' · ');
}

/** what a check carries besides its answer: the due date, then the note */
export function checkDetails(
	field: FieldDef,
	data: RecordData,
	locale: string,
	fields: FieldDef[]
): string[] {
	const parts: string[] = [];
	const due = fields.find((f) => f.id === dueId(field.id));
	const note = data[noteId(field.id)];
	if (due && data[due.id]) {
		parts.push(`${locale === 'en' ? 'due' : 'Frist'} ${formatValue(due, data[due.id], locale)}`);
	}
	if (typeof note === 'string' && note) parts.push(note);
	return parts;
}

/** every point answered "nein" or "teilweise" that has a due date becomes a deadline */
export function gapDeadlines(
	definition: RecordToolDefinition,
	record: RecordView,
	applies: (field: FieldDef) => boolean = () => true
): DeadlineSpec[] {
	return allFields(definition)
		.filter((field) => field.type === 'check' && applies(field))
		.flatMap((field) => {
			const due = record.data[dueId(field.id)];
			if (!gap(checkStatus(record.data[field.id])) || typeof due !== 'string' || !due) return [];
			return [
				{
					kind: `luecke-${field.id}`,
					label: L(`Lücke schließen: ${field.label.de}`, `Close the gap: ${field.label.en}`),
					dueAt: dayAt(due),
					cite: field.cite
				}
			];
		});
}
