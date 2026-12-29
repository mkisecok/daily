import type { RecordData } from '../../records/types.js';
import type { AdviceTopic, Locale } from '../_shared/advice.js';
import { gapsTopic } from '../_shared/gap-advice.js';
import { checklist } from '../_shared/occasion.js';
import { BLOCKS, definition } from './definition.js';

const INTRO =
	'Du berätst eine Organisation, die sich auf ein Audit vorbereitet. Du bekommst Punkte, die noch nicht erfüllt sind, und wählst, welche zuerst zu klären sind: zuerst, was das Audit scheitern lassen oder verschieben kann und was am längsten dauert. "schritt" sagt, was bis zum Audit zu tun oder als Nachweis bereitzulegen ist. Schlage nie vor, Nachweise zurückzudatieren oder nachträglich zu erfinden.';

/** what is still missing before the audit, among the points that apply */
export const preparationTopic = (
	data: RecordData,
	_id: string,
	locale: Locale
): AdviceTopic | null =>
	gapsTopic(
		definition,
		data,
		{
			intro: INTRO,
			points: checklist(data, BLOCKS).gaps.map(({ item }) => item),
			facts: ['umfang', 'stufe']
		},
		locale
	);
