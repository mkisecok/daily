import { formatShortDate } from '../../i18n/date.js';
import type { Details } from '../../organisation/slots.js';
import type { PrintRow as HeadRow } from '../../print/meta.js';
import type { PrintPart, PrintRow } from '../../print/parts.js';
import { formatValue } from '../../records/format.js';
import type { RecordData, StoredRecord } from '../../records/types.js';
import { fieldById } from '../../records/validate.js';
import { text } from '../i18n.js';
import type { Localized } from '../types.js';
import { definition } from './definition.js';
import { noticeParts, noticeReady } from './notice.js';

/**
 * the privacy notice for one group of data subjects, such as all
 * employees: what organisations hand out or publish is one document per
 * audience, not one per processing. The controller and the DPO come once,
 * then every processing of the group with its own information under Art.
 * 13 or 14, then the rights once, with the right to object and the
 * withdrawal of consent where any of the processing calls for them.
 */

const L = (de: string, en: string): Localized => ({ de, en });

/** rows every processing shares, printed once at the top or the end instead */
const SHARED_TOP = [
	L('Verantwortlicher und Kontakt', 'Controller and contact'),
	L('Datenschutzbeauftragte: Kontakt', 'Data protection officer: contact')
];
const SHARED_END = [
	L('Ihre Rechte', 'Your rights'),
	L('Widerspruchsrecht', 'Right to object'),
	L('Widerruf der Einwilligung', 'Withdrawing consent'),
	L('Beschwerderecht', 'Right to complain')
];

const groups = (data: RecordData) => (Array.isArray(data.betroffene) ? data.betroffene : []);

/** the entries a group's notice covers: live, of a controller, naming the group; by name */
export const audienceRecords = (records: StoredRecord[], group: string) =>
	records
		.filter(
			(r) => !r.archivedAt && noticeReady(r.data) && (groups(r.data) as string[]).includes(group)
		)
		.sort((a, b) => a.title.localeCompare(b.title, 'de'));

/** the groups of data subjects the entries name, in the order of the form */
export function audiences(records: StoredRecord[], locale: string) {
	const field = fieldById(definition, 'betroffene');
	const options = field?.type === 'multiselect' ? field.options : [];
	return options
		.filter((option) => audienceRecords(records, option.value).length > 0)
		.map((option) => ({ value: option.value, label: text(option.label, locale) }));
}

/** the name of a group, as the form calls it */
export function audienceLabel(group: string, locale: string) {
	const field = fieldById(definition, 'betroffene');
	return field ? formatValue(field, [group], locale) : group;
}

export function audienceHead(
	group: string,
	count: number,
	organisation: string | null | undefined,
	locale: string,
	now = new Date()
): HeadRow[] {
	return [
		...(organisation
			? [{ label: text(L('Verantwortlicher', 'Controller'), locale), value: organisation }]
			: []),
		{ label: text(L('Für', 'For'), locale), value: audienceLabel(group, locale) },
		{ label: text(L('Verarbeitungen', 'Processing activities'), locale), value: String(count) },
		{ label: text(L('Stand', 'As of'), locale), value: formatShortDate(now.toISOString(), locale) }
	];
}

export function audienceParts(
	records: StoredRecord[],
	group: string,
	locale: string,
	organisation: string | null | undefined,
	details: Details = {}
): PrintPart[] {
	const covered = audienceRecords(records, group);
	const top = SHARED_TOP.map((l) => text(l, locale));
	const end = SHARED_END.map((l) => text(l, locale));
	const shared = new Set([...top, ...end]);
	/** a shared row once, the first time any processing has it; the letters belong to one notice only */
	const once = new Map<string, PrintRow>();

	const processing = covered.map((record, index): PrintPart => {
		const rows = noticeParts(record.data, locale, organisation, details).flatMap((p) => p.rows);
		for (const row of rows) {
			if (shared.has(row.label) && !once.has(row.label))
				once.set(row.label, { ...row, letter: '' });
		}
		return {
			id: record.id,
			title: `${index + 1}. ${record.title}`,
			rows: rows.filter((row) => !shared.has(row.label)).map((row) => ({ ...row, letter: '' }))
		};
	});

	const pick = (labels: string[]) =>
		labels.map((label) => once.get(label)).filter((row): row is PrintRow => !!row);
	return [
		{
			id: 'verantwortlich',
			title: text(
				L('Verantwortlicher und Datenschutzbeauftragte', 'Controller and data protection officer'),
				locale
			),
			rows: pick(top)
		},
		...processing,
		{
			id: 'rechte',
			title: text(L('Ihre Rechte', 'Your rights'), locale),
			rows: pick(end)
		}
	];
}
