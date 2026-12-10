import type { RecordEngine, RecordView } from '../../records/types.js';
import { isEmpty } from '../../records/validate.js';
import { wordingNote } from '../_shared/wording.js';
import type { LegalBasis, Localized, QuestionnaireResult } from '../types.js';
import { definition } from './definition.js';

const L = (de: string, en: string): Localized => ({ de, en });

function assess(record: RecordView): QuestionnaireResult {
	const notes: Localized[] = [];
	const citations: LegalBasis[] = [
		{ law: 'ISO 19011', ref: 'Kap. 6.5' },
		{ law: 'ISO 27001', ref: 'Kap. 9.2.2' }
	];

	if (isEmpty(record.data.gesamturteil)) {
		notes.push(L('Ein Gesamturteil festhalten.', 'Record an overall conclusion.'));
	}
	if (isEmpty(record.data.ziele_erreicht)) {
		notes.push(
			L(
				'Festhalten, ob die Auditziele erreicht wurden (ISO 19011 Kap. 6.5.1).',
				'Record whether the audit objectives were achieved (ISO 19011 clause 6.5.1).'
			)
		);
	} else if (record.data.ziele_erreicht !== 'ja' && isEmpty(record.data.ziele_hinweis)) {
		notes.push(
			L(
				'Begründen, warum die Auditziele nicht vollständig erreicht wurden.',
				'Explain why the audit objectives were not fully achieved.'
			)
		);
	}
	const wording = wordingNote(record.data.zusammenfassung, L('Zusammenfassung', 'Summary'));
	if (wording) notes.push(wording);
	if (record.data.gesamturteil !== 'konform' && isEmpty(record.data.empfehlungen)) {
		notes.push(
			L(
				'Empfehlungen für die Behebung der Abweichungen ergänzen.',
				'Add recommendations for resolving the nonconformities.'
			)
		);
	}
	if (
		!isEmpty(record.data.gesamturteil) &&
		record.data.gesamturteil !== 'konform' &&
		isEmpty(record.data.folgemassnahmen)
	) {
		notes.push(
			L(
				'Folgemaßnahmen festlegen: wie und bis wann die Korrekturmaßnahmen nachgewiesen oder in einem Nachaudit geprüft werden (ISO 19011 Kap. 6.7).',
				'Set the follow-up: how and by when the corrective actions are evidenced or checked in a follow-up audit (ISO 19011 clause 6.7).'
			)
		);
	}
	if (isEmpty(record.data.verteiler)) {
		notes.push(
			L(
				'Den Verteiler festlegen: Die Ergebnisse interner Audits sind der zuständigen Leitung zu berichten.',
				'Set the distribution: results of internal audits must be reported to relevant management.'
			)
		);
	}

	if (isEmpty(record.data.freigegeben_am)) {
		return {
			verdict: 'conditional',
			outcome: 'entwurf',
			headline: L('Berichtsentwurf.', 'Draft report.'),
			explanation: L(
				'Der Bericht ist noch nicht freigegeben. Audit, Prüfkatalog und Feststellungen werden unten angefügt und mitgedruckt.',
				'The report is not yet approved. Audit, checklists and findings are appended below and printed with it.'
			),
			reasons: [],
			notes,
			citations
		};
	}
	return {
		verdict: record.data.gesamturteil === 'nicht_konform' ? 'positive' : 'negative',
		outcome: 'freigegeben',
		headline: L('Bericht freigegeben.', 'Report approved.'),
		explanation: L(
			'Offene Feststellungen werden über ihre Fristen weiterverfolgt.',
			'Open findings are followed up through their deadlines.'
		),
		reasons: [],
		notes,
		citations
	};
}

export const engine: RecordEngine = { assess };
export { definition };
