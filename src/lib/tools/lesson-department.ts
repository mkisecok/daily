import { groupNames, nameKey } from '../records/names.js';
import type { RecordToolDefinition, StoredRecord } from '../records/types.js';
import { fieldById } from '../records/validate.js';
import { text } from './i18n.js';
import { definition as vvt } from './vvt/definition.js';

/** processing activities on the department slide; the handout lists them all */
export const PROCESSING_ON_SLIDE = 6;

/** a department as the registers name it, with how many entries each has for it */
export type Department = { name: string; vvt: number; ki: number };

export type ProcessingRow = {
	name: string;
	/** labels of the data categories */
	data: string[];
	/** labels of the recipient categories */
	recipients: string[];
	/** the first line of the deletion periods; null when none is given, shown as a gap */
	keep: string | null;
	/** holds special categories of data (Art. 9 DSGVO) */
	special: boolean;
};

/**
 * what the slide may say about an AI system, from the register's status and
 * risk class: in use, wait for the review, or not to be used at all
 */
export type AiUse = 'im-einsatz' | 'pruefung' | 'nicht-verwenden';

export type AiRow = {
	name: string;
	use: AiUse;
	/** high-risk under Art. 6 KI-VO: whoever oversees it needs the competence expressly (Art. 26 Abs. 2) */
	highRisk: boolean;
	/** the first line of the purpose, shortened */
	purpose: string;
};

export type DepartmentSlides = { processing: ProcessingRow[]; ai: AiRow[] };

const live = (records: StoredRecord[]) => records.filter((record) => !record.archivedAt);

const words = (value: unknown) => (typeof value === 'string' ? value : '');

/** the labels of a multiselect's stored values, in the order of its options */
function labels(definition: RecordToolDefinition, id: string, value: unknown, locale: string) {
	const field = fieldById(definition, id);
	if (field?.type !== 'multiselect' || !Array.isArray(value)) return [];

	return field.options
		.filter((option) => value.includes(option.value))
		.map((option) => text(option.label, locale));
}

const firstLine = (value: unknown) =>
	words(value)
		.split('\n')
		.map((line) => line.trim())
		.find(Boolean) ?? null;

/** a line cut at a word before `max` characters, with an ellipsis */
function shorten(line: string, max = 120): string {
	if (line.length <= max) return line;

	const cut = line.slice(0, max);
	return cut.slice(0, cut.lastIndexOf(' ') > 0 ? cut.lastIndexOf(' ') : max).trimEnd() + ' …';
}

/**
 * the departments of the organisation, as written in the VVT (`fachbereich`)
 * and the AI system register (`abteilung`), with their number of live
 * entries in each; sorted by name. Spellings that differ only in case and
 * spaces count as one.
 */
export function departments(vvtRecords: StoredRecord[], kiRecords: StoredRecord[]): Department[] {
	const fromVvt = live(vvtRecords).map((record) => record.data.fachbereich);
	const fromKi = live(kiRecords).map((record) => record.data.abteilung);
	const count = (values: unknown[], key: string) =>
		values.filter((value) => typeof value === 'string' && nameKey(value) === key).length;

	return groupNames([...fromVvt, ...fromKi]).map(({ name, key }) => ({
		name,
		vvt: count(fromVvt, key),
		ki: count(fromKi, key)
	}));
}

function aiUse(record: StoredRecord): AiUse {
	if (record.data.risikoklasse === 'verboten') return 'nicht-verwenden';
	return record.data.status === 'aktiv' ? 'im-einsatz' : 'pruefung';
}

/**
 * what the slides for one department show: its processing activities, those
 * with special categories first and then by name, and its AI systems that
 * are not retired. Only live entries count; the department matches as in
 * `departments`.
 */
export function departmentSlides(
	bereich: string,
	vvtRecords: StoredRecord[],
	kiRecords: StoredRecord[],
	locale: string
): DepartmentSlides {
	const key = nameKey(bereich);
	if (!key) return { processing: [], ai: [] };

	const processing = live(vvtRecords)
		.filter((record) => nameKey(words(record.data.fachbereich)) === key)
		.map((record) => {
			const categories = Array.isArray(record.data.datenkategorien)
				? record.data.datenkategorien
				: [];
			return {
				name: words(record.data.bezeichnung).trim() || record.title,
				// special categories show as their own mark, not again among the data
				data: labels(
					vvt,
					'datenkategorien',
					categories.filter((category) => category !== 'art9'),
					locale
				),
				recipients: labels(vvt, 'empfaenger', record.data.empfaenger, locale),
				keep: firstLine(record.data.loeschfristen),
				special: categories.includes('art9')
			};
		})
		.sort((a, b) => Number(b.special) - Number(a.special) || a.name.localeCompare(b.name, 'de'));

	const ai = live(kiRecords)
		.filter((record) => nameKey(words(record.data.abteilung)) === key)
		.filter((record) => record.data.status !== 'ausser_betrieb')
		.map((record) => ({
			name: words(record.data.name).trim() || record.title,
			use: aiUse(record),
			highRisk: record.data.risikoklasse === 'hochriskant',
			purpose: shorten(firstLine(record.data.zweck) ?? '')
		}))
		.sort((a, b) => a.name.localeCompare(b.name, 'de'));

	return { processing, ai };
}
