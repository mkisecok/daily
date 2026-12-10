import { dayAt } from '../../records/deadlines.js';
import type { DeadlineSpec, RecordEngine, RecordView } from '../../records/types.js';
import { isEmpty } from '../../records/validate.js';
import type { LegalBasis, Localized, QuestionnaireResult, Reason } from '../types.js';
import { CRITERIA, definition } from './definition.js';

const L = (de: string, en: string): Localized => ({ de, en });

/** a calendar date plus whole days */
const afterDays = (date: string, days: number) =>
	new Date(Date.parse(`${date}T00:00:00.000Z`) + days * 86_400_000).toISOString().slice(0, 10);

const str = (record: RecordView, field: string) => {
	const value = record.data[field];
	return typeof value === 'string' && value !== '' ? value : null;
};

/**
 * the audit date while planned, the report two weeks after the audit
 * (internal target), and the next audit once one is entered.
 */
function deadlines(record: RecordView): DeadlineSpec[] {
	const specs: DeadlineSpec[] = [];
	const planned = str(record, 'geplant_am');
	const conducted = str(record, 'durchgefuehrt_am');
	if (planned && (record.state === 'geplant' || record.state === 'vorbereitung')) {
		specs.push({
			kind: 'audit',
			label: L('Audit durchführen', 'Conduct the audit'),
			dueAt: dayAt(planned)
		});
	}
	if (conducted && record.state === 'durchgefuehrt') {
		specs.push({
			kind: 'bericht',
			label: L(
				'Auditbericht erstellen und verteilen (interne Zielmarke)',
				'Write and distribute the audit report (internal target)'
			),
			dueAt: dayAt(afterDays(conducted, 14))
		});
	}
	const next = str(record, 'naechstes_audit');
	if (next)
		specs.push({ kind: 'naechstes', label: L('Nächstes Audit', 'Next audit'), dueAt: dayAt(next) });
	return specs;
}

function assess(record: RecordView): QuestionnaireResult {
	const reasons: Reason[] = [];
	const notes: Localized[] = [];
	const citations: LegalBasis[] = [
		{ law: 'ISO 19011', ref: 'Kap. 5.5, 6' },
		{ law: 'ISO 27001', ref: 'Kap. 9.2' }
	];
	const conducted = record.state === 'durchgefuehrt' || record.state === 'abgeschlossen';

	if (isEmpty(record.data.gegenstand)) {
		reasons.push({
			questionId: 'gegenstand',
			text: L('Gegenstand und Umfang fehlen', 'Subject and scope missing')
		});
	}
	if (isEmpty(record.data.kriterien)) {
		reasons.push({
			questionId: 'kriterien',
			text: L('Auditkriterien fehlen', 'Audit criteria missing')
		});
	}
	if (record.data.unabhaengig === false) {
		reasons.push({
			questionId: 'unabhaengig',
			text: L(
				'Auditoren sind nicht unabhängig vom geprüften Bereich',
				'Auditors are not independent of the area audited'
			),
			cite: { law: 'ISO 27001', ref: 'Kap. 9.2.2' }
		});
	}
	if (record.data.art === 'dienstleister') {
		notes.push(
			L(
				'Audit beim Auftragsverarbeiter: Das Recht auf Überprüfungen einschließlich Inspektionen folgt aus Art. 28 Abs. 3 lit. h DSGVO und dem Vertrag; Termin und Umfang vorher abstimmen.',
				'Audit at a processor: the right to audits including inspections follows from Art. 28(3)(h) GDPR and the contract; agree date and scope beforehand.'
			)
		);
		citations.push({ law: 'DSGVO', ref: 'Art. 28 Abs. 3 lit. h' });
	}
	if (isEmpty(record.data.ziele)) {
		notes.push(
			L(
				'Auditziele festlegen: Was soll das Audit klären? Ziele, Umfang und Kriterien bestimmen Auditplan und Bericht (ISO 19011 Kap. 5.5.2).',
				'Set the audit objectives: what is the audit meant to establish? Objectives, scope and criteria determine the audit plan and the report (ISO 19011 clause 5.5.2).'
			)
		);
	}
	if (isEmpty(record.data.auditleiter)) {
		notes.push(
			L(
				'Eine Auditleitung benennen, die für Plan, Durchführung und Bericht verantwortlich ist (ISO 19011 Kap. 5.5.6).',
				'Name an audit team leader responsible for the plan, the conduct and the report (ISO 19011 clause 5.5.6).'
			)
		);
	}
	if (isEmpty(record.data.kompetenz)) {
		notes.push(
			L(
				'Die Kompetenz des Auditteams belegen, etwa durch Auditorenschulung und Kenntnis der Norm (ISO 19011 Kap. 7; Kap. 7.2 der Managementsystemnorm).',
				'Evidence the audit team’s competence, e.g. auditor training and knowledge of the standard (ISO 19011 clause 7; clause 7.2 of the management system standard).'
			)
		);
	}
	if (record.state === 'vorbereitung' && isEmpty(record.data.auditplan)) {
		notes.push(
			L(
				'Den Auditplan erstellen und der geprüften Stelle vorab mitteilen: Ablauf, Bereiche, Gesprächspartner, Stichprobenansatz (ISO 19011 Kap. 6.3.2).',
				'Prepare the audit plan and send it to the auditee beforehand: schedule, areas, interviewees, sampling approach (ISO 19011 clause 6.3.2).'
			)
		);
	}
	if (conducted && isEmpty(record.data.abschlussbesprechung)) {
		notes.push(
			L(
				'Die Abschlussbesprechung festhalten: Feststellungen vorgestellt, abweichende Meinungen dokumentiert (ISO 19011 Kap. 6.4.10).',
				'Record the closing meeting: findings presented, diverging opinions documented (ISO 19011 clause 6.4.10).'
			)
		);
	}
	if (record.data.form === 'remote' || record.data.form === 'hybrid') {
		notes.push(
			L(
				'Remote-Audit: vorab Technik, Zugänge und Vertraulichkeit klären; Nachweise live am Bildschirm zeigen lassen statt nur Kopien entgegenzunehmen (ISO 19011 Anhang A.16).',
				'Remote audit: agree technology, access and confidentiality beforehand; have evidence shown live on screen rather than only receiving copies (ISO 19011 annex A.16).'
			)
		);
	}
	if (isEmpty(record.data.risiko)) {
		notes.push(
			L(
				'Die Auswahl des Audits nach Risiko begründen; das Programm soll die wichtigsten Prozesse und die Ergebnisse früherer Audits berücksichtigen.',
				'Give a risk-based reason for the audit; the programme should cover the most important processes and the results of earlier audits.'
			)
		);
	}
	if (record.data.ki === 'ja' && isEmpty(record.data.ki_einsatz)) {
		notes.push(
			L(
				'Den Einsatz von KI beschreiben: welches freigegebene System, wofür, mit welchen Daten und wer die Ergebnisse an den Originalnachweisen prüft. Er wird im Auditbericht genannt.',
				'Describe the use of AI: which approved system, for what, with which data and who checks the results against the original evidence. It is named in the audit report.'
			)
		);
	}
	if (record.state === 'vorbereitung' && isEmpty(record.data.auditrisiken)) {
		notes.push(
			L(
				'Die Risiken für das Audit selbst bedenken, etwa unklare Ziele, wenig Mitwirkung, veraltete Unterlagen oder die Grenzen eines Remote-Audits, und festhalten, wie man ihnen begegnet (ISO 19011 Kap. 5.4).',
				'Consider the risks to the audit itself, such as unclear objectives, little cooperation, outdated documents or the limits of a remote audit, and record how to meet them (ISO 19011 clause 5.4).'
			)
		);
	}
	if (isEmpty(record.data.methoden)) {
		notes.push(
			L(
				'Methoden festlegen: Feststellungen sollen auf Nachweisen beruhen, etwa aus Dokumenten, Interviews und Stichproben.',
				'Set the methods: findings should rest on evidence, e.g. from documents, interviews and samples.'
			)
		);
	}
	const criteria = Array.isArray(record.data.kriterien) ? record.data.kriterien : [];
	if (criteria.length > 0) {
		const names = CRITERIA.filter((c) => criteria.includes(c.value)).map((c) => c.label);
		notes.push(
			L(
				`Je Kriterium einen Prüfkatalog anlegen; die Vorlagen enthalten die Kernfragen der Normen: ${names.map((n) => n.de).join(', ')}.`,
				`Create an audit checklist per criterion; the templates hold the core questions of the standards: ${names.map((n) => n.en).join(', ')}.`
			)
		);
	}

	if (reasons.length > 0) {
		return {
			verdict: 'positive',
			outcome: 'unvollstaendig',
			headline: L('Audit nicht ausreichend festgelegt.', 'Audit not sufficiently defined.'),
			explanation: L(
				'Für jedes Audit sind Kriterien und Umfang festzulegen und Auditoren so auszuwählen, dass Objektivität und Unparteilichkeit gewahrt sind.',
				'Each audit needs defined criteria and scope, and auditors selected so that objectivity and impartiality are ensured.'
			),
			reasons,
			notes,
			citations
		};
	}
	return conducted
		? {
				verdict: 'negative',
				outcome: 'durchgefuehrt',
				headline: L('Audit durchgeführt.', 'Audit conducted.'),
				explanation: L(
					'Feststellungen mit Korrekturmaßnahmen verfolgen und den Bericht an die Leitung geben.',
					'Track findings with corrective actions and give the report to management.'
				),
				reasons: [],
				notes,
				citations
			}
		: {
				verdict: 'conditional',
				outcome: 'geplant',
				headline: L('Audit geplant.', 'Audit planned.'),
				explanation: L(
					'Umfang, Kriterien und Auditoren sind festgelegt.',
					'Scope, criteria and auditors are set.'
				),
				reasons: [],
				notes,
				citations
			};
}

export const engine: RecordEngine = { deadlines, assess };
export { definition };
