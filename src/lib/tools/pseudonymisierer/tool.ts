import type { ToolManifest } from '../types.js';

export const manifest: ToolManifest = {
	slug: 'pseudonymisierer',
	category: 'datenschutz',
	status: 'beta',
	shape: 'utility',
	version: 1,
	name: { de: 'Pseudonymisierer', en: 'Pseudonymiser' },
	summary: {
		de: 'Text im Browser pseudonymisieren, bevor er in einen KI-Chat geht, und die Antwort danach mit den echten Werten zurückübersetzen. Nichts verlässt diesen Computer.',
		en: 'Pseudonymise text in the browser before it goes into an AI chat, then restore the real values in the reply. Nothing leaves this computer.'
	},
	legalBasis: [
		{ law: 'DSGVO', ref: 'Art. 4 Nr. 5' },
		{ law: 'DSGVO', ref: 'Art. 25' },
		{ law: 'DSGVO', ref: 'Art. 32' },
		{ law: 'EDPB', ref: 'Leitlinien 01/2025 zur Pseudonymisierung (Entwurf)' },
		{ law: 'EDPB', ref: 'Leitlinien 02/2026 zur Anonymisierung (Entwurf, Juli 2026)' }
	]
};

export const pseudonymisierer = { manifest };
