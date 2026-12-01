import type { RecordTool } from '../../records/types.js';
import type { ToolManifest } from '../types.js';
import { definition, engine } from './engine.js';

const manifest: ToolManifest = {
	slug: 'feststellungen',
	category: 'audit',
	status: 'beta',
	shape: 'workflow',
	version: definition.version,
	name: { de: 'Feststellungen', en: 'Findings' },
	summary: {
		de: 'Wesentliche und geringfügige Abweichungen, Verbesserungspotenzial und positive Feststellungen aus Audits, Managementbewertung oder Vorfällen, nach Kap. 10.2: Nachweis, Stellung der geprüften Stelle, Korrektur, Ursache, ähnliche Fälle, Korrekturmaßnahme mit Frist, Wirksamkeit und Änderungen am Managementsystem.',
		en: 'Major and minor nonconformities, opportunities for improvement and positive findings from audits, management review or incidents, under clause 10.2: evidence, the auditee’s position, correction, root cause, similar cases, corrective action with deadline, effectiveness and changes to the management system.'
	},
	legalBasis: [
		{ law: 'ISO 27001', ref: 'Kap. 10.2' },
		{ law: 'ISO 42001', ref: 'Kap. 10.2' },
		{ law: 'ISO 9001', ref: 'Kap. 10.2' },
		{ law: 'ISO 19011', ref: 'Kap. 6.4.8, 6.4.10' }
	]
};

export const feststellungen: RecordTool = { manifest, definition, engine };
