import type { RecordTool } from '../../records/types.js';
import type { ToolManifest } from '../types.js';
import { definition, engine } from './engine.js';

const manifest: ToolManifest = {
	slug: 'pruefkatalog',
	category: 'audit',
	status: 'beta',
	shape: 'register',
	version: definition.version,
	name: { de: 'Prüfkatalog', en: 'Audit checklist' },
	summary: {
		de: 'Prüfthemen je Audit mit Fragensätzen für DSGVO, TOM, Betroffenenrechte, Auftragsverarbeitung, Datenpannen, KI-VO, die gemeinsamen Kapitel 4 bis 10 aller ISO-Managementsystemnormen sowie ISO 9001, 14001, 45001, 50001, 22301, 27001 und 42001; jede Frage mit Ja, Nein oder Entfällt, Notiz und Frist, dazu Stichprobe, Interviewnotizen, Nachweise und Ergebnis.',
		en: 'Topics per audit with question sets for GDPR, TOMs, data subject rights, processing on behalf, breaches, AI Act, the clauses 4 to 10 shared by all ISO management system standards, and ISO 9001, 14001, 45001, 50001, 22301, 27001 and 42001; each question with yes, no or not applicable, note and due date, plus sample, interview notes, evidence and result.'
	},
	legalBasis: [
		{ law: 'ISO 19011', ref: 'Kap. 6.4.7, Anhang A.6' },
		{ law: 'ISO 27001', ref: 'Kap. 9.2' },
		{ law: 'DSGVO', ref: 'Art. 39 Abs. 1 lit. b' }
	]
};

export const pruefkatalog: RecordTool = { manifest, definition, engine };
