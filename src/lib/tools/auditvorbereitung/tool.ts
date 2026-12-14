import type { RecordTool } from '../../records/types.js';
import type { ToolManifest } from '../types.js';
import { definition, engine } from './engine.js';

const manifest: ToolManifest = {
	slug: 'auditvorbereitung',
	category: 'audit',
	status: 'beta',
	shape: 'workflow',
	version: definition.version,
	name: { de: 'Externes Audit vorbereiten', en: 'Prepare for an external audit' },
	summary: {
		de: 'Wenn andere Sie prüfen: Zertifizierung nach ISO 27001 oder ISO 42001 (Stufe 1, Stufe 2, Überwachung, Rezertifizierung nach ISO/IEC 17021-1) oder Kundenaudit: Rahmen und Nachweise, Vertraulichkeit, die gemeinsamen Kapitel 4 bis 10, Prüfrecht im AVV, Rundgang, Ablauf des Zertifikats und die Feststellungen danach.',
		en: 'When others audit you: certification to ISO 27001 or ISO 42001 (stage 1, stage 2, surveillance, recertification under ISO/IEC 17021-1) or a customer audit: frame and evidence, confidentiality, the shared clauses 4 to 10, the audit right in the processing agreement, the walk-through, certificate expiry and the findings afterwards.'
	},
	legalBasis: [
		{ law: 'DSGVO', ref: 'Art. 5 Abs. 2, Art. 28 Abs. 3 lit. h' },
		{ law: 'ISO 27001', ref: 'Kap. 9.2, 10.2' },
		{ law: 'ISO 17021-1', ref: 'Kap. 9.3, 9.6' }
	]
};

export const auditvorbereitung: RecordTool = { manifest, definition, engine };
