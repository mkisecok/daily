import type { RecordTool } from '../../records/types.js';
import type { ToolManifest } from '../types.js';
import { definition, engine } from './engine.js';

const manifest: ToolManifest = {
	slug: 'tom-pruefung',
	category: 'audit',
	status: 'beta',
	shape: 'register',
	version: definition.version,
	name: { de: 'TOM-Prüfung nach Art. 32', en: 'TOM review under Art. 32' },
	summary: {
		de: 'Prüft die Sicherheit der Verarbeitung beim Auftragsverarbeiter oder in der eigenen Organisation mit 300 Fragen in neun Abschnitten: Organisation, Vertrag, Pseudonymisierung, Verschlüsselung, Vertraulichkeit, Integrität, Verfügbarkeit, Belastbarkeit und Zertifizierung. Jede Frage mit Ja, Teilweise, Nein oder Entfällt, Umsetzung und Nachweis und Frist, eigene Fragen je Abschnitt, Auswertung als Netz, Balken, Heatmap oder Gesamtbild gegen einen Ziel-Erfüllungsgrad und Download als Excel-Tabelle.',
		en: 'Reviews the security of processing at a processor or in your own organisation with 300 questions in nine sections: organisation, contract, pseudonymisation, encryption, confidentiality, integrity, availability, resilience and certification. Each question with yes, partly, no or not applicable, implementation and evidence, and a due date, own questions per section, evaluation as radar, bars, heatmap or overview against a target fulfilment, and download as an Excel table.'
	},
	legalBasis: [
		{ law: 'DSGVO', ref: 'Art. 32' },
		{ law: 'DSGVO', ref: 'Art. 28 Abs. 1' }
	]
};

export const tomPruefung: RecordTool = { manifest, definition, engine };
