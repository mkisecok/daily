import type { RecordTool } from '../../records/types.js';
import type { ToolManifest } from '../types.js';
import { definition, engine } from './engine.js';

const manifest: ToolManifest = {
	slug: 'auditbericht',
	category: 'audit',
	status: 'beta',
	shape: 'register',
	version: definition.version,
	name: { de: 'Auditbericht', en: 'Audit report' },
	summary: {
		de: 'Bericht je Audit nach DIN EN ISO 19011 Kap. 6.5: Ziele, Umfang, Team, Gesamturteil mit Hinweis auf den Stichprobencharakter, Einschränkungen, Feststellungen, Prüfkataloge mit ihren Antworten, Meinungsverschiedenheiten und Folgemaßnahmen; Audit, Prüfkatalog und Feststellungen werden angefügt und mitgedruckt.',
		en: 'Report per audit following ISO 19011 clause 6.5: objectives, scope, team, conclusion with a note that audits rest on samples, limitations, findings, checklists with their answers, diverging opinions and follow-up; audit, checklists and findings are appended and printed with it.'
	},
	legalBasis: [
		{ law: 'ISO 19011', ref: 'Kap. 6.5, 6.7' },
		{ law: 'ISO 27001', ref: 'Kap. 9.2.2' },
		{ law: 'ISO 42001', ref: 'Kap. 9.2' }
	]
};

export const auditbericht: RecordTool = { manifest, definition, engine };
