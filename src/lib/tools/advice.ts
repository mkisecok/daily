import type { RecordData } from '../records/types.js';
import type { AdviceTopic, Locale } from './_shared/advice.js';
import { clauseTopic } from './avv-pruefung/advice.js';
import { riskTopic } from './dsfa/advice.js';
import { questionTopic } from './pruefkatalog/advice.js';
import { cellTopic } from './tom-katalog/advice.js';
import { gapTopic } from './tom-pruefung/advice.js';

/**
 * the weak spots the AI recommends measures for, by tool slug: `id` names the
 * spot within the record, `inPlace` the measures a linked entry already has.
 * Null when there is nothing to recommend.
 */
export const adviceTopics: Partial<
	Record<
		string,
		(data: RecordData, id: string, locale: Locale, inPlace?: string[]) => AdviceTopic | null
	>
> = {
	'avv-pruefung': clauseTopic,
	dsfa: riskTopic,
	pruefkatalog: questionTopic,
	'tom-katalog': cellTopic,
	'tom-pruefung': gapTopic
};
