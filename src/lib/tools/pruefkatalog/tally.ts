import { checkStatus } from '../../records/checks.js';
import type { RecordData } from '../../records/types.js';
import { questionId, TEMPLATES } from './definition.js';

/** the answers of a checklist's template questions, counted */
export interface Tally {
	ja: number;
	teilweise: number;
	nein: number;
	entfaellt: number;
	offen: number;
}

/** the field ids of the checklist's template questions */
export function templateKeys(data: RecordData): string[] {
	const key = typeof data.vorlage === 'string' ? data.vorlage : '';
	const template = TEMPLATES[key];
	return template ? template.questions.map((_, index) => questionId(key, index)) : [];
}

export function tally(data: RecordData): Tally {
	const count: Tally = { ja: 0, teilweise: 0, nein: 0, entfaellt: 0, offen: 0 };
	for (const id of templateKeys(data)) count[checkStatus(data[id]) ?? 'offen']++;
	return count;
}

/** the sum of several tallies, for an audit with more than one checklist */
export const sum = (tallies: Tally[]): Tally =>
	tallies.reduce(
		(total, t) => ({
			ja: total.ja + t.ja,
			teilweise: total.teilweise + t.teilweise,
			nein: total.nein + t.nein,
			entfaellt: total.entfaellt + t.entfaellt,
			offen: total.offen + t.offen
		}),
		{ ja: 0, teilweise: 0, nein: 0, entfaellt: 0, offen: 0 }
	);

/** the questions rated yes, partly or no: the base of the fulfilment rate */
export const rated = (count: Tally) => count.ja + count.teilweise + count.nein;

/**
 * the fulfilment rate in whole percent: questions met out of those rated
 * yes, partly or no; partly met does not count as met. Not applicable and
 * open ones do not count; null while none is rated. Rounded down, so a
 * single "no" never shows as 100 %.
 */
export function rate(count: Tally): number | null {
	const rated = count.ja + count.teilweise + count.nein;
	return rated === 0 ? null : Math.floor((count.ja / rated) * 100);
}
