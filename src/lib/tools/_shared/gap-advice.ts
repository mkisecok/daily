import { checkStatus, gap, noteId, type CheckStatus } from '../../records/checks.js';
import { formatValue } from '../../records/format.js';
import type { RecordData, RecordToolDefinition } from '../../records/types.js';
import { fieldById, isEmpty } from '../../records/validate.js';
import type { Localized } from '../types.js';
import { shortFact, type AdviceStep, type AdviceTopic, type Locale } from './advice.js';

/** the one topic of a checklist: all its gaps together */
export const GAPS = 'luecken';

/** with their notes, more would not fit the context of the local model */
const MAX_GAPS = 30;

const STATUS: Partial<Record<CheckStatus, Localized>> = {
	nein: { de: 'nicht erfüllt', en: 'not met' },
	teilweise: { de: 'teilweise erfüllt', en: 'partly met' }
};

/**
 * the points of a checklist answered "no" or "partly", for the AI to say
 * which to settle first; null without any. `facts` are fields that describe
 * what is checked; the notes of the gaps join them.
 */
export function gapsTopic(
	definition: RecordToolDefinition,
	data: RecordData,
	{
		intro,
		points,
		facts
	}: {
		intro: string;
		/** `status` where the point is no checklist answer */
		points: { id: string; label: Localized; status?: CheckStatus }[];
		facts: string[];
	},
	locale: Locale
): AdviceTopic | null {
	const gaps = points
		.map((point) => ({ ...point, status: point.status ?? checkStatus(data[point.id]) }))
		.filter(({ status }) => gap(status))
		.toSorted((a, b) => Number(a.status !== 'nein') - Number(b.status !== 'nein'))
		.slice(0, MAX_GAPS);
	if (gaps.length === 0) return null;

	const described = facts.flatMap((id) => {
		const field = fieldById(definition, id);
		return field && !isEmpty(data[id])
			? [`${field.label[locale]}: ${shortFact(formatValue(field, data[id], locale))}`]
			: [];
	});
	const notes = gaps.flatMap(({ id }) => {
		const note = data[noteId(id)];
		return typeof note === 'string' && note.trim() ? [`Notiz zu ${id}: ${shortFact(note)}`] : [];
	});
	return {
		intro,
		facts: [...described, ...notes].join('\n'),
		options: gaps.map(({ id, label, status }) => ({
			key: id,
			label: label[locale],
			status: STATUS[status!]?.[locale]
		}))
	};
}

/** the entry's own notes, for a point without a note of its own */
const NOTES = 'notizen';

/** the first steps in the notes of their points, after what is noted there */
export function noteSteps(
	definition: RecordToolDefinition,
	data: RecordData,
	steps: AdviceStep[],
	locale: Locale
): Record<string, string> {
	const lead = locale === 'en' ? 'Next step' : 'Nächster Schritt';
	const change: Record<string, string> = {};
	for (const { key, label, how, why } of steps) {
		const own = !!fieldById(definition, noteId(key));
		const id = own ? noteId(key) : NOTES;
		const stored = data[id];
		const before = change[id] ?? (typeof stored === 'string' ? stored.trim() : '');
		const line = `${own ? '' : `${label} – `}${lead}: ${how || why}`;
		change[id] = before.includes(line)
			? before
			: [before, line].filter(Boolean).join(own ? ' · ' : '\n');
	}
	return change;
}
