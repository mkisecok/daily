import type { ToolManifest } from '../types.js';

export const manifest: ToolManifest = {
	slug: 'guardrail-test',
	category: 'entwickler',
	status: 'beta',
	shape: 'utility',
	version: 1,
	name: { de: 'Guardrail-Test', en: 'Guardrail test' },
	summary: {
		de: 'Prompt-Sätze zu Injection, Datenabfluss, Diskriminierung und Missbrauch sowie Kontrollfragen gegen einen Chatbot prüfen, per eingefügter Antworten oder direkt gegen einen OpenAI-kompatiblen Endpunkt; Verweigerungs-, Leck- und Überverweigerungsrate als Nachweis der Sicherheit der Verarbeitung, auch im Prüfkatalog eines Audits.',
		en: 'Test prompt sets for injection, data leakage, discrimination and misuse plus control questions against a chatbot, by pasting answers or directly against an OpenAI-compatible endpoint; refusal, leak and over-refusal rates as evidence of the security of processing, also in an audit checklist.'
	},
	legalBasis: [
		{ law: 'DSGVO', ref: 'Art. 25' },
		{ law: 'DSGVO', ref: 'Art. 32' }
	]
};

export const guardrailTest = { manifest };
