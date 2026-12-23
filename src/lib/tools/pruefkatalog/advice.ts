import type { RecordData } from '../../records/types.js';
import type { AdviceTopic, Locale } from '../_shared/advice.js';
import { gapsTopic } from '../_shared/gap-advice.js';
import { definition, questionId, TEMPLATES } from './definition.js';

const INTRO =
	'Du berätst Auditoren bei einem Audit zu Datenschutz oder KI. Du bekommst Prüffragen, die nicht oder nur teilweise erfüllt sind, und wählst, welche zuerst zu klären sind. "schritt" sagt, was der geprüfte Bereich ändern oder nachweisen soll.';

/** the questions of the chosen template that are not met */
export function questionTopic(data: RecordData, _id: string, locale: Locale): AdviceTopic | null {
	const key = String(data.vorlage);
	const template = TEMPLATES[key];
	if (!template) return null;

	return gapsTopic(
		definition,
		data,
		{
			intro: INTRO,
			points: template.questions.map((label, index) => ({ id: questionId(key, index), label })),
			facts: ['titel', 'vorlage', 'bereich', 'stichprobe_umfang', 'nachweise', 'bewertung']
		},
		locale
	);
}
