import type { RecordData } from '../../records/types.js';
import type { AdviceTopic, Locale } from '../_shared/advice.js';
import { gapsTopic } from '../_shared/gap-advice.js';
import { checklist } from '../_shared/occasion.js';
import { BLOCKS, definition } from './definition.js';

const INTRO =
	'Du berätst Datenschutzbeauftragte, die eine Organisation gerade erst kennenlernen. Du bekommst Lücken aus der Bestandsaufnahme und wählst, welche zuerst zu schließen sind: zuerst, was Menschen schon heute schaden kann oder eine gesetzliche Pflicht verletzt, dann, worauf andere Schritte aufbauen. "schritt" sagt, was als Erstes zu tun ist und mit wem in der Organisation.';

/** the gaps the stocktake found, among the points that apply */
export const stocktakeTopic = (data: RecordData, _id: string, locale: Locale): AdviceTopic | null =>
	gapsTopic(
		definition,
		data,
		{
			intro: INTRO,
			points: checklist(data, BLOCKS).gaps.map(({ item }) => item),
			facts: ['beschaeftigte', 'umfang']
		},
		locale
	);
