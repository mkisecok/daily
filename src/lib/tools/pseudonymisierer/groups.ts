import { detect } from './detect.js';
import type { Span, TokenType } from './types.js';

/** what a finding is about, in the words of the filter above the text */
export type FindingGroup = 'person' | 'contact' | 'firm' | 'number' | 'sensitive' | 'date' | 'own';

export const GROUP_ORDER: FindingGroup[] = [
	'person',
	'contact',
	'firm',
	'number',
	'sensitive',
	'date',
	'own'
];

const TYPE_GROUP: Record<TokenType, FindingGroup> = {
	NAME: 'person',
	EMAIL: 'contact',
	PHONE: 'contact',
	ADDRESS: 'contact',
	DATE: 'date',
	NUMBER: 'number',
	HEALTH_DATA: 'sensitive',
	RELIGION: 'sensitive',
	POLITICAL: 'sensitive',
	SEXUAL_ORIENT: 'sensitive',
	ETHNIC_ORIGIN: 'sensitive',
	TRADE_UNION: 'sensitive',
	GENETIC_DATA: 'sensitive',
	BIOMETRIC_DATA: 'sensitive',
	ORGANISATION: 'firm',
	SENSITIVE: 'sensitive',
	CUSTOM: 'own'
};

/** a date of birth identifies its person, any other date is only a date */
export const groupOf = ({ type, ruleKey }: Pick<Span, 'type' | 'ruleKey'>): FindingGroup =>
	ruleKey === 'date' ? 'person' : TYPE_GROUP[type];

/**
 * the findings with every date the text still holds. Dates are looked up
 * apart and only fill gaps: a date that stays readable must not take the
 * place of a finding it overlaps.
 */
export function withDates(text: string, spans: Span[]): Span[] {
	const dates = detect(text, new Set(['anydate']), new Map(), new Set()).filter(
		(date) => !spans.some((span) => date.start < span.end && span.start < date.end)
	);
	return [...spans, ...dates]
		.sort((a, b) => a.start - b.start)
		.map((span, id) => ({ ...span, id }));
}

/**
 * the findings with their switches applied: the user's choice for a value
 * (true replaces it, false leaves it readable) wins over its group
 */
export function withChoices(
	spans: Span[],
	groupsOff: ReadonlySet<FindingGroup>,
	choices: ReadonlyMap<string, boolean>
): Span[] {
	return spans.map((span) => ({
		...span,
		muted: !(choices.get(span.value) ?? !groupsOff.has(groupOf(span)))
	}));
}
