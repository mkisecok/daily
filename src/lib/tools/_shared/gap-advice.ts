import { checkStatus, gap, noteId, type CheckStatus } from '../../records/checks.js';
import { formatValue } from '../../records/format.js';
import type { RecordData, RecordToolDefinition } from '../../records/types.js';
import { fieldById, isEmpty } from '../../records/validate.js';
import type { Localized } from '../types.js';
import type { AdviceStep, AdviceTopic, Locale } from './advice.js';

/** the one topic of a checklist: all its gaps together */
export const GAPS = 'luecken';

/** more would not fit the context of the local model */
const MAX_GAPS = 12;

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
	}: { intro: string; points: { id: string; label: Localized }[]; facts: string[] },
	locale: Locale
): AdviceTopic | null {
	const gaps = points
		.map((point) => ({ ...point, status: checkStatus(data[point.id]) }))
		.filter(({ status }) => gap(status))
		.toSorted((a, b) => Number(a.status !== 'nein') - Number(b.status !== 'nein'))
		.slice(0, MAX_GAPS);
	if (gaps.length === 0) return null;

	const described = facts.flatMap((id) => {
		const field = fieldById(definition, id);
		return field && !isEmpty(data[id])
			? [`${field.label[locale]}: ${formatValue(field, data[id], locale)}`]
			: [];
	});
	const notes = gaps.flatMap(({ id }) => {
		const note = data[noteId(id)];
		return typeof note === 'string' && note.trim() ? [`Notiz zu ${id}: ${note.trim()}`] : [];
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

/** the first steps in the notes of their points, after what is noted there */
export function noteSteps(
	data: RecordData,
	steps: AdviceStep[],
	locale: Locale
): Record<string, string> {
	const lead = locale === 'en' ? 'Next step' : 'Nächster Schritt';
	return Object.fromEntries(
		steps.map(({ key, how, why }) => {
			const id = noteId(key);
			const before = typeof data[id] === 'string' ? data[id].trim() : '';
			const line = `${lead}: ${how || why}`;
			return [id, before.includes(line) ? before : [before, line].filter(Boolean).join(' · ')];
		})
	);
}
