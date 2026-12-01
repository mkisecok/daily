import type { RecordTool } from '../../records/types.js';
import type { ToolManifest } from '../types.js';
import { definition, engine } from './engine.js';

const manifest: ToolManifest = {
	slug: 'auditprogramm',
	category: 'audit',
	status: 'beta',
	shape: 'workflow',
	version: definition.version,
	name: { de: 'Auditprogramm', en: 'Audit programme' },
	summary: {
		de: 'Audits planen und verfolgen nach DIN EN ISO 19011: Ziele, Umfang, Kriterien (DSGVO, BDSG, KI-VO, ISO 9001, 14001, 22301, 27001, 42001, 45001, 50001, TISAX), Auditleitung und Team mit Kompetenz und Unabhängigkeit, Auditplan, vor Ort oder remote, Abschlussbesprechung und Termine; Prüfkatalog, Feststellungen und Bericht verknüpfen sich mit dem Audit.',
		en: 'Plan and track audits following ISO 19011: objectives, scope, criteria (GDPR, BDSG, AI Act, ISO 9001, 14001, 22301, 27001, 42001, 45001, 50001, TISAX), team leader and team with competence and independence, audit plan, on site or remote, closing meeting and dates; checklists, findings and the report link to the audit.'
	},
	legalBasis: [
		{ law: 'ISO 19011', ref: 'Kap. 5, 6' },
		{ law: 'ISO 27001', ref: 'Kap. 9.2' },
		{ law: 'ISO 42001', ref: 'Kap. 9.2' },
		{ law: 'ISO 9001', ref: 'Kap. 9.2' }
	]
};

export const auditprogramm: RecordTool = { manifest, definition, engine };
