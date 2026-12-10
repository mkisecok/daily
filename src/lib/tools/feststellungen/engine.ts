import { dayAt } from '../../records/deadlines.js';
import type { DeadlineSpec, RecordEngine, RecordView } from '../../records/types.js';
import { isEmpty } from '../../records/validate.js';
import { wordingNote } from '../_shared/wording.js';
import type { LegalBasis, Localized, QuestionnaireResult } from '../types.js';
import { definition, isNonconformity, isRepeat } from './definition.js';

const L = (de: string, en: string): Localized => ({ de, en });

/** the action deadline until implemented, then the effectiveness check */
function deadlines(record: RecordView): DeadlineSpec[] {
	const specs: DeadlineSpec[] = [];
	if (
		(record.state === 'offen' || record.state === 'massnahme') &&
		typeof record.data.frist === 'string'
	) {
		specs.push({
			kind: 'massnahme',
			label: L('Korrekturmaßnahme umsetzen', 'Implement the corrective action'),
			dueAt: dayAt(record.data.frist),
			cite: { law: 'ISO 27001', ref: 'Kap. 10.2' }
		});
	}
	if (record.state === 'umgesetzt' && typeof record.data.pruefen_am === 'string') {
		specs.push({
			kind: 'wirksamkeit',
			label: L('Wirksamkeit der Maßnahme prüfen', 'Check the effectiveness of the action'),
			dueAt: dayAt(record.data.pruefen_am)
		});
	}
	return specs;
}

function assess(record: RecordView): QuestionnaireResult {
	const notes: Localized[] = [];
	const citations: LegalBasis[] = [{ law: 'ISO 27001', ref: 'Kap. 10.2' }];
	const nonconformity = isNonconformity(record);
	const repeat = isRepeat(record);

	if (repeat) {
		notes.push(
			L(
				'Wiederholte Abweichung: Die frühere Korrekturmaßnahme hat nicht gewirkt. Die Ursache neu analysieren, statt die alte Maßnahme zu wiederholen, und festhalten, warum sie nicht gewirkt hat (Kap. 10.2 lit. b, d).',
				'Repeat nonconformity: the earlier corrective action did not work. Analyse the cause afresh rather than repeating the old action, and record why it did not work (clause 10.2(b), (d)).'
			)
		);
	}
	if (repeat && record.data.kategorie === 'gering') {
		notes.push(
			L(
				'Eine wiederkehrende geringfügige Abweichung kann auf ein systematisches Versagen hindeuten; prüfen, ob sie als wesentlich einzustufen ist. Auch Zertifizierungsstellen können sie so einstufen.',
				'A recurring minor nonconformity may point to a systematic failure; check whether it should be graded as major. Certification bodies may grade it so as well.'
			)
		);
	}

	if (isEmpty(record.data.nachweis)) {
		notes.push(
			L(
				'Den objektiven Nachweis festhalten, auf dem die Feststellung beruht.',
				'Record the objective evidence the finding rests on.'
			)
		);
	}
	if (nonconformity && isEmpty(record.data.ort)) {
		notes.push(
			L(
				'Festhalten, wo die Abweichung auftrat: Bereich, Verfahren oder Tätigkeit.',
				'Record where the nonconformity occurred: area, procedure or activity.'
			)
		);
	}
	const wording = wordingNote(record.data.sachverhalt, L('Sachverhalt', 'Facts'));
	if (wording) notes.push(wording);
	if (nonconformity && isEmpty(record.data.ursache)) {
		notes.push(
			L(
				'Ursache analysieren, damit die Abweichung nicht erneut auftritt.',
				'Analyse the root cause so that the nonconformity does not recur.'
			)
		);
	}
	if (nonconformity && isEmpty(record.data.frist)) {
		notes.push(
			L(
				'Verantwortlichen und Frist für die Korrekturmaßnahme festlegen.',
				'Set an owner and a deadline for the corrective action.'
			)
		);
	}
	if (nonconformity && !isEmpty(record.data.ursache) && isEmpty(record.data.aehnliche)) {
		notes.push(
			L(
				'Prüfen, ob die gleiche Abweichung an anderer Stelle besteht oder auftreten könnte, und das Ergebnis festhalten (Kap. 10.2 lit. b).',
				'Check whether the same nonconformity exists or could occur elsewhere, and record the result (clause 10.2(b)).'
			)
		);
	}
	if (
		nonconformity &&
		(record.state === 'umgesetzt' || record.state === 'wirksam') &&
		isEmpty(record.data.aenderungen)
	) {
		notes.push(
			L(
				'Festhalten, ob das Managementsystem angepasst werden musste, etwa Prozess, Risikobeurteilung oder Schulung (Kap. 10.2 lit. e).',
				'Record whether the management system had to be changed, e.g. process, risk assessment or training (clause 10.2(e)).'
			)
		);
	}
	if (record.data.anerkannt === 'strittig') {
		notes.push(
			L(
				'Strittige Feststellung: beide Sichtweisen festhalten und im Auditbericht als nicht ausgeräumte Meinungsverschiedenheit nennen (ISO 19011 Kap. 6.4.10, 6.5.1).',
				'Disputed finding: record both views and name it in the audit report as an unresolved diverging opinion (ISO 19011 clauses 6.4.10, 6.5.1).'
			)
		);
		citations.push({ law: 'ISO 19011', ref: 'Kap. 6.4.10' });
	}
	if (record.data.quelle === 'zertifizierung' && nonconformity) {
		notes.push(
			L(
				'Abweichung aus einem Zertifizierungsaudit: Ursachenanalyse, Korrektur und Korrekturmaßnahme innerhalb der Frist der Zertifizierungsstelle vorlegen, oft höchstens 90 Tage. Bei einer wesentlichen Abweichung prüft sie die Wirksamkeit, bevor sie über das Zertifikat entscheidet.',
				'Nonconformity from a certification audit: submit the cause analysis, correction and corrective action within the certification body’s deadline, often 90 days at most. For a major nonconformity it verifies effectiveness before deciding on the certificate.'
			)
		);
		citations.push({ law: 'ISO 17021-1', ref: 'Kap. 9.4.9, 9.4.10' });
	}
	if (record.state === 'umgesetzt' && isEmpty(record.data.pruefen_am)) {
		notes.push(
			L(
				'Einen Termin für die Wirksamkeitsprüfung festlegen.',
				'Set a date for the effectiveness check.'
			)
		);
	}
	if (!record.data.audit) {
		notes.push(
			L(
				'Das Audit verknüpfen, damit die Feststellung im Auditbericht erscheint.',
				'Link the audit so that the finding appears in the audit report.'
			)
		);
	}

	if (record.state === 'wirksam') {
		return {
			verdict: 'negative',
			outcome: 'wirksam',
			headline: L('Behoben, Wirksamkeit bestätigt.', 'Resolved, effectiveness confirmed.'),
			explanation: L(
				'Die Korrekturmaßnahme ist umgesetzt und wirksam.',
				'The corrective action is implemented and effective.'
			),
			reasons: [],
			notes,
			citations
		};
	}
	if (!nonconformity) {
		return {
			verdict: 'negative',
			outcome: record.data.kategorie === 'positiv' ? 'positiv' : 'hinweis',
			headline:
				record.data.kategorie === 'positiv'
					? L('Positive Feststellung.', 'Positive finding.')
					: L('Verbesserungspotenzial.', 'Opportunity for improvement.'),
			explanation: L(
				'Keine Abweichung; eine Maßnahme ist freiwillig.',
				'Not a nonconformity; any action is voluntary.'
			),
			reasons: [],
			notes,
			citations
		};
	}
	return record.data.kategorie === 'wesentlich'
		? {
				verdict: 'positive',
				outcome: 'wesentlich',
				headline: repeat
					? L('Wiederholte wesentliche Abweichung offen.', 'Repeat major nonconformity open.')
					: L('Wesentliche Abweichung offen.', 'Major nonconformity open.'),
				explanation: L(
					'Eine Anforderung ist nicht oder systematisch nicht erfüllt. Korrekturmaßnahme mit Vorrang umsetzen und ihre Wirksamkeit belegen.',
					'A requirement is not met, or not met systematically. Implement the corrective action with priority and evidence its effectiveness.'
				),
				reasons: [],
				notes,
				citations
			}
		: {
				verdict: 'conditional',
				outcome: 'gering',
				headline: repeat
					? L('Wiederholte geringfügige Abweichung offen.', 'Repeat minor nonconformity open.')
					: L('Geringfügige Abweichung offen.', 'Minor nonconformity open.'),
				explanation: L(
					'Eine Anforderung ist im Einzelfall nicht erfüllt. Korrekturmaßnahme fristgerecht umsetzen.',
					'A requirement is not met in an individual case. Implement the corrective action in time.'
				),
				reasons: [],
				notes,
				citations
			};
}

export const engine: RecordEngine = { deadlines, assess };
export { definition };
