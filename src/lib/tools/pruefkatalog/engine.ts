import { checkStatus, gap, gapDeadlines, noteId } from '../../records/checks.js';
import type { DeadlineSpec, RecordEngine, RecordView } from '../../records/types.js';
import { isEmpty } from '../../records/validate.js';
import type { LegalBasis, Localized, QuestionnaireResult, Reason } from '../types.js';
import { definition, questionId, TEMPLATES } from './definition.js';
import { rate, rated, tally } from './tally.js';

const L = (de: string, en: string): Localized => ({ de, en });

/** the chosen template's questions, each with its field id */
function questions(record: RecordView) {
	const template =
		typeof record.data.vorlage === 'string' ? TEMPLATES[record.data.vorlage] : undefined;
	if (!template) return [];
	const key = record.data.vorlage as string;
	return template.questions.map((label, index) => ({ id: questionId(key, index), label }));
}

/** a question answered "no" or "partly" with a due date becomes a deadline, as in the other checklists */
function deadlines(record: RecordView): DeadlineSpec[] {
	const own = new Set(questions(record).map((q) => q.id));
	return gapDeadlines(definition, record, (field) => own.has(field.id));
}

/**
 * every question rated on its own: "no" and "partly" answers are listed as
 * the requirements not met, unanswered ones keep the review open. The overall
 * result is the auditor's, and is checked against the answers.
 */
function assess(record: RecordView): QuestionnaireResult {
	const asked = questions(record);
	const unmet: Reason[] = asked
		.filter((q) => gap(checkStatus(record.data[q.id])))
		.map((q) => {
			const note = record.data[noteId(q.id)];
			const partly = checkStatus(record.data[q.id]) === 'teilweise';
			const label = partly ? L(`${q.label.de} (teilweise)`, `${q.label.en} (partly)`) : q.label;
			return {
				questionId: q.id,
				text:
					typeof note === 'string' && note.trim()
						? L(`${label.de} – ${note.trim()}`, `${label.en} – ${note.trim()}`)
						: label
			};
		});
	const open = asked.filter((q) => checkStatus(record.data[q.id]) === null).length;
	const notes: Localized[] = [];
	const citations: LegalBasis[] = [
		{ law: 'ISO 19011', ref: 'Kap. 6.4.7, 6.4.8' },
		{ law: 'ISO 27001', ref: 'Kap. 9.2' }
	];
	const evidence = !isEmpty(record.data.nachweise) || !isEmpty(record.data.stichproben);

	const count = tally(record.data);
	const percent = rate(count);
	if (percent !== null) {
		const total = rated(count);
		notes.push(
			L(
				`Erfüllungsgrad ${percent} %: ${count.ja} von ${total} bewerteten Prüffragen erfüllt${count.teilweise ? `, ${count.teilweise} teilweise` : ''}${count.entfaellt ? `, ${count.entfaellt} entfallen` : ''}.`,
				`Fulfilment ${percent} %: ${count.ja} of ${total} rated questions met${count.teilweise ? `, ${count.teilweise} partly` : ''}${count.entfaellt ? `, ${count.entfaellt} not applicable` : ''}.`
			)
		);
	}
	if (asked.length > 0 && open > 0) {
		notes.push(
			L(
				`${open} von ${asked.length} Prüffragen sind noch offen.`,
				`${open} of ${asked.length} questions are still open.`
			)
		);
	}
	if (unmet.length > 0) {
		notes.push(
			L(
				'Jede nicht erfüllte Prüffrage als Feststellung mit Bezug auf das Audit anlegen, damit Ursache und Korrekturmaßnahme verfolgt werden.',
				'Record each question not met as a finding referring to the audit, so that the cause and the corrective action are tracked.'
			)
		);
	}
	if (record.data.ergebnis === 'erfuellt' && unmet.length > 0) {
		notes.push(
			L(
				'Das Ergebnis lautet „Erfüllt“, obwohl Prüffragen nicht erfüllt sind; Ergebnis oder Antworten prüfen.',
				'The result says “met” although questions are not met; check the result or the answers.'
			)
		);
	}
	if (record.data.stichprobe_art === 'statistisch' && isEmpty(record.data.stichprobe_umfang)) {
		notes.push(
			L(
				'Bei einer statistischen Stichprobe Grundgesamtheit und Umfang angeben; nur dann trägt die Aussage über das Ganze (ISO 19011 Anhang A.6).',
				'For statistical sampling, state the population and the sample size; only then does the statement about the whole hold (ISO 19011 annex A.6).'
			)
		);
	}
	if (!isEmpty(record.data.stichproben) && isEmpty(record.data.stichprobe_art)) {
		notes.push(
			L(
				'Festhalten, wie die Stichprobe gezogen wurde: bewusste Auswahl oder statistisch (ISO 19011 Anhang A.6).',
				'Record how the sample was drawn: judgement-based or statistical (ISO 19011 annex A.6).'
			)
		);
	}
	const base = { reasons: unmet, notes, citations };

	switch (record.data.ergebnis) {
		case 'nicht_erfuellt':
			return {
				...base,
				verdict: 'positive',
				outcome: 'nicht-erfuellt',
				headline: L('Anforderungen nicht erfüllt.', 'Requirements not met.'),
				explanation: L(
					'Als Feststellung mit Bezug auf dieses Audit anlegen und eine Korrekturmaßnahme mit Frist festlegen.',
					'Record a finding referring to this audit and set a corrective action with a deadline.'
				)
			};
		case 'teilweise':
			return {
				...base,
				verdict: 'conditional',
				outcome: 'teilweise',
				headline: L('Teilweise erfüllt.', 'Partly met.'),
				explanation: L(
					'Die Lücken als geringfügige Abweichung oder Verbesserungspotenzial in den Feststellungen erfassen.',
					'Record the gaps as a minor nonconformity or an opportunity for improvement among the findings.'
				)
			};
		case 'erfuellt':
			return {
				...base,
				verdict: evidence && unmet.length === 0 ? 'negative' : 'conditional',
				outcome: 'erfuellt',
				headline: evidence
					? L('Erfüllt.', 'Met.')
					: L('Erfüllt, aber ohne Nachweis.', 'Met, but without evidence.'),
				explanation: evidence
					? L(
							'Das Ergebnis ist durch Nachweise oder Stichproben belegt.',
							'The result is backed by evidence or samples.'
						)
					: L(
							'Ein Auditergebnis muss auf überprüfbaren Nachweisen beruhen; Stichproben oder Belege ergänzen (ISO 19011 Kap. 6.4.7).',
							'An audit result must rest on verifiable evidence; add samples or records (ISO 19011 clause 6.4.7).'
						)
			};
		default:
			return {
				...base,
				verdict: unmet.length > 0 ? 'positive' : 'conditional',
				outcome: 'offen',
				headline:
					unmet.length > 0
						? L(
								`Prüfung offen, ${unmet.length} ${unmet.length === 1 ? 'Anforderung' : 'Anforderungen'} nicht erfüllt.`,
								`Review open, ${unmet.length} ${unmet.length === 1 ? 'requirement' : 'requirements'} not met.`
							)
						: L('Prüfung offen.', 'Review open.'),
				explanation:
					asked.length > 0
						? L(
								'Jede Prüffrage bewerten und danach das Ergebnis des Themas festhalten.',
								'Rate each question, then record the result of the topic.'
							)
						: L(
								'Eine Vorlage wählen oder eigene Fragen formulieren.',
								'Choose a template or write your own questions.'
							)
			};
	}
}

export const engine: RecordEngine = { deadlines, assess };
export { definition, TEMPLATES };
