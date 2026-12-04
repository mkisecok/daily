import type { ToolManifest } from '../types.js';

export const manifest: ToolManifest = {
	slug: 'fairness-test',
	category: 'ki',
	status: 'beta',
	shape: 'utility',
	version: 1,
	name: { de: 'Fairness-Test', en: 'Fairness test' },
	summary: {
		de: 'Prüfen, ob ein KI-System, das über Menschen entscheidet, Gruppen unterschiedlich behandelt: Ergebnisquoten je Gruppe mit Vier-Fünftel-Regel, Chi-Quadrat-Test und Konfidenzintervallen oder Paarvergleiche mit nur einem geänderten Merkmal; als Nachweis auch im Prüfkatalog eines Audits.',
		en: 'Check whether an AI system that decides about people treats groups differently: outcome rates per group with the four-fifths rule, chi-squared test and confidence intervals, or paired comparisons with a single changed attribute; as evidence also in an audit checklist.'
	},
	legalBasis: [
		{ law: 'KI-VO', ref: 'Art. 10' },
		{ law: 'KI-VO', ref: 'Art. 26' },
		{ law: 'DSGVO', ref: 'Art. 22' }
	]
};

export const fairnessTest = { manifest };
