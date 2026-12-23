import type { RecordData } from '../../records/types.js';
import type { AdviceTopic, Locale } from '../_shared/advice.js';
import { riskFacts } from './ask.js';
import { riskLevel, RISKS } from './definition.js';
import { treatmentsFor } from './treatment.js';

const INTRO =
	'Du berätst Datenschutzbeauftragte bei einer Datenschutz-Folgenabschätzung (Art. 35 DSGVO). Du bekommst ein Risiko und die Maßnahmen, die es senken können. Die meisten Maßnahmen machen einen Schaden unwahrscheinlicher; die Schwere sinkt nur, wenn weniger oder weniger heikle Daten betroffen sind. Die Liste ist nach Wirkung sortiert, die stärksten Maßnahmen zuerst.';

/**
 * what the AI may recommend against one risk: the catalogue's measures that
 * are neither in place in the linked TOM entry nor named in the DPIA. Null
 * for a risk that is unrated or already low.
 */
export function riskTopic(
	data: RecordData,
	riskId: string,
	locale: Locale,
	inPlace: string[] = []
): AdviceTopic | null {
	const risk = RISKS.find(({ id }) => id === riskId);
	const likelihood = Number(data[`${riskId}_w`]);
	const severity = Number(data[`${riskId}_s`]);
	if (!risk || !likelihood || !severity || riskLevel(likelihood, severity) === 'gering')
		return null;

	const named = String(data[`${riskId}_massnahmen`] ?? '').toLowerCase();
	const treatments = treatmentsFor(risk.goal, null);
	const options = treatments.filter(
		({ key, label }) => !inPlace.includes(key) && !named.includes(label[locale].toLowerCase())
	);
	if (options.length === 0) return null;

	const existing = treatments
		.filter(({ key }) => inPlace.includes(key))
		.map(({ label }) => label[locale]);
	return {
		intro: INTRO,
		facts: [
			riskFacts(data, riskId, locale),
			...(existing.length > 0 ? [`Schon umgesetzt: ${existing.join(', ')}`] : [])
		].join('\n'),
		options: options.map(({ key, label }) => ({ key, label: label[locale] }))
	};
}
