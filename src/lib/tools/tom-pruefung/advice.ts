import type { RecordData } from '../../records/types.js';
import { shortFact, type AdviceStep, type AdviceTopic, type Locale } from '../_shared/advice.js';
import { adviceId } from './definition.js';
import { percent, review, target, type AreaStats, type SectionStats } from './model.js';

const INTRO =
	'Du berätst Datenschutzbeauftragte bei der Prüfung technischer und organisatorischer Maßnahmen (Art. 32 DSGVO, bei Auftragsverarbeitern auch Art. 28). Du bekommst die Fragen eines Abschnitts, die nicht oder nur teilweise erfüllt sind, und wählst, welche zuerst zu klären sind. "schritt" sagt, was die geprüfte Stelle ändern oder nachweisen soll.';

/** more would not fit the context of the local model */
const MAX_GAPS = 12;

const ANSWER = {
	nein: { de: 'nicht erfüllt', en: 'not met' },
	teilweise: { de: 'teilweise erfüllt', en: 'partly met' }
};

const written = (value: unknown) => (typeof value === 'string' ? value.trim() : '');

/** the section or sub-area with this number, with the section it belongs to */
function find(data: RecordData, id: string) {
	const sections = review(data);
	for (const section of sections) {
		if (section.section.id === id) return { section, scope: section };
		const area = section.areas.find(({ ref }) => ref === id);
		if (area) return { section, scope: area };
	}
	return null;
}

const titleOf = (section: SectionStats, scope: SectionStats | AreaStats, locale: Locale) =>
	'title' in scope
		? `${section.section.title[locale]}, ${scope.title[locale]}`
		: section.section.title[locale];

/** the unmet questions of a section or sub-area, those not met at all first; null without any */
export function gapTopic(data: RecordData, id: string, locale: Locale): AdviceTopic | null {
	const found = find(data, id);
	if (!found) return null;

	const { section, scope } = found;
	const gaps = (['nein', 'teilweise'] as const)
		.flatMap((answer) => scope.entries.filter((entry) => entry.answer === answer))
		.slice(0, MAX_GAPS);
	if (gaps.length === 0) return null;

	const facts = [
		['Geprüfte Stelle', written(data.auftragnehmer)],
		['Verarbeitung', written(data.verarbeitung)],
		['Abschnitt', titleOf(section, scope, locale)],
		['Erfüllungsgrad', `${percent(scope.tally.rate)}, Ziel ${target(data)} %`],
		...gaps.filter(({ note }) => note).map(({ ref, note }) => [`Notiz zu ${ref}`, note])
	];
	return {
		intro: INTRO,
		facts: facts
			.filter(([, value]) => value)
			.map(([label, value]) => `${label}: ${shortFact(value)}`)
			.join('\n'),
		options: gaps.map(({ ref, text, answer }) => ({
			key: ref,
			label: text[locale],
			status: ANSWER[answer as keyof typeof ANSWER][locale]
		}))
	};
}

/** the section's recommendations with the chosen steps added, each naming its question */
export function recommendSteps(
	data: RecordData,
	sectionId: string,
	steps: AdviceStep[],
	locale: Locale
): Record<string, string> {
	const field = adviceId(sectionId);
	const current = written(data[field]);
	const added = steps
		.map(({ key, how, why }) => `${locale === 'en' ? 'On' : 'Zu'} ${key}: ${how || why}`)
		.filter((line) => !current.includes(line));
	return { [field]: [current, ...added].filter(Boolean).join('\n') };
}
