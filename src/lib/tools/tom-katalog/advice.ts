import type { RecordData } from '../../records/types.js';
import { shortFact, type AdviceStep, type AdviceTopic, type Locale } from '../_shared/advice.js';
import { EBENEN, LEVEL_STATUS, REQUIREMENTS, VORGAENGE } from './cube.js';
import { definition, GOALS } from './definition.js';

const INTRO =
	'Du berätst Datenschutzbeauftragte zu technischen und organisatorischen Maßnahmen (Art. 32 DSGVO, Standard-Datenschutzmodell). Du bekommst eine Schwachstelle in einem System und Maßnahmen, die sie schließen können.';

const list = (value: unknown): string[] => (Array.isArray(value) ? value.map(String) : []);
const written = (value: unknown) => (typeof value === 'string' ? value.trim() : '');

/** a weak spot of the cube: a goal on one level, e.g. `datenminimierung_e2` */
export const cellTopicId = (goal: string, level: string) => `${goal}_${level}`;

/** the measures of a goal that the entry does not record as in place */
function openMeasures(data: RecordData, goalId: string) {
	const field = GOALS.find(({ id }) => id === goalId)?.fields[0];
	if (field?.type !== 'multiselect') return { open: [], inPlace: [] };

	const chosen = list(data[field.id]);
	return {
		open: field.options.filter(({ value }) => !chosen.includes(value)),
		inPlace: field.options.filter(({ value }) => chosen.includes(value))
	};
}

/**
 * what the AI may recommend for a goal on one level. Null where the level is
 * not weak and no operation has a gap, or every typical measure is in place.
 */
export function cellTopic(data: RecordData, id: string, locale: Locale): AdviceTopic | null {
	const [goalId, levelId] = id.split('_');
	const goal = GOALS.find((section) => section.id === goalId);
	const index = EBENEN.findIndex((level) => level.id === levelId);
	if (!goal || index === -1) return null;

	const status = LEVEL_STATUS.find(({ value }) => value === data[id]);
	const active = list(data.vorgaenge);
	const gaps = VORGAENGE.filter(
		(operation) =>
			active.includes(operation.id) && list(data[`${goalId}_luecken`]).includes(operation.id)
	);
	const isWeak = status?.value === 'luecke' || status?.value === 'teilweise';
	const { open, inPlace } = openMeasures(data, goal.id);
	if (!isWeak && (gaps.length === 0 || status)) return null;
	if (open.length === 0) return null;

	const need = definition.sections[0].fields.find((field) => field.id === 'schutzbedarf');
	const needLabel =
		need?.type === 'select'
			? need.options.find(({ value }) => value === data.schutzbedarf)?.label[locale]
			: undefined;
	const facts: [string, string][] = [
		['System', written(data.system)],
		['Beschreibung', written(data.beschreibung)],
		['Schutzbedarf', needLabel ?? ''],
		['Gewährleistungsziel', goal.title[locale]],
		['Ebene', `${EBENEN[index].title[locale]}, ${status?.label[locale] ?? 'offen'}`],
		['Diese Ebene verlangt', REQUIREMENTS[goal.id][index][locale]],
		['Vorgänge mit Lücke', gaps.map(({ title }) => title[locale]).join(', ')],
		['Schon umgesetzt', inPlace.map(({ label }) => label[locale]).join(', ')],
		['Einzelheiten', written(data[`${goal.id}_details`])],
		['Schon geplant', written(data.offene_massnahmen)]
	];
	return {
		intro: INTRO,
		facts: facts
			.filter(([, value]) => value)
			.map(([label, value]) => `${label}: ${shortFact(value)}`)
			.join('\n'),
		options: open.map(({ value, label }) => ({ key: value, label: label[locale] }))
	};
}

/** the entry's planned measures with the chosen steps added, one per line */
export function planSteps(data: RecordData, steps: AdviceStep[]): Record<string, string> {
	const planned = written(data.offene_massnahmen);
	const added = steps
		.map(({ label, how }) => (how ? `${label}: ${how}` : label))
		.filter((line) => !planned.includes(line));
	return { offene_massnahmen: [planned, ...added].filter(Boolean).join('\n') };
}
