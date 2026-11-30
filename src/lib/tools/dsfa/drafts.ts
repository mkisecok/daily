import type { RecordData } from '../../records/types.js';
import type { LetterDraft } from '../_shared/letters.js';
import { riskLevel, RISKS, type RiskSection } from './definition.js';

const L = (de: string, en: string) => ({ de, en });

const LEVEL = {
	gering: L('geringes Risiko', 'low risk'),
	risiko: L('Risiko', 'risk'),
	hoch: L('hohes Risiko', 'high risk')
};

const empty = (value: unknown) => typeof value !== 'string' || value.trim() === '';
const chosen = (value: unknown) => Array.isArray(value) && value.length > 0;

/** what the processing is, for every risk */
const PROCESSING = [
	'bezeichnung',
	'verarbeitung',
	'ausmass',
	'zwecke',
	'schutzbeduerftige_gruppen'
];

const goalLine = (risk: RiskSection) => (_data: RecordData, locale: 'de' | 'en') => [
	locale === 'en'
		? `Protection goal: ${risk.title.en} (${risk.intro!.en})`
		: `Gewährleistungsziel: ${risk.title.de} (${risk.intro!.de})`
];

/** the harm in this case, from the threats and sources the user chose */
function description(risk: RiskSection): LetterDraft {
	const field = `${risk.id}_beschreibung`;
	return {
		id: `${risk.id}-risiko`,
		field,
		label: L(`Risiko im Einzelfall: ${risk.title.de}`, `Risk in this case: ${risk.title.en}`),
		// offered while the text is missing, so the card lists only what is still to write
		applies: (data) =>
			empty(data[field]) &&
			(chosen(data[`${risk.id}_gefaehrdungen`]) || chosen(data[`${risk.id}_quellen`])),
		needs: ['verarbeitung'],
		facts: [...PROCESSING, `${risk.id}_gefaehrdungen`, `${risk.id}_quellen`],
		derived: goalLine(risk),
		brief: `Describe one risk of a data protection impact assessment (Art. 35(7)(c) GDPR), from the facts below.
Say which harm the data subjects can suffer in this processing and through which events, tied to the threats and sources of risk given. Write from the view of the people affected, not of the organisation.
Two short paragraphs at most. Do not rate likelihood or severity and do not propose measures.`
	};
}

/** the reasons for the rating the user chose; the level comes from the DSK matrix */
function reasons(risk: RiskSection): LetterDraft {
	const field = `${risk.id}_begruendung`;
	const w = `${risk.id}_w`;
	const s = `${risk.id}_s`;
	return {
		id: `${risk.id}-begruendung`,
		field,
		label: L(
			`Begründung der Einstufung: ${risk.title.de}`,
			`Reasons for the rating: ${risk.title.en}`
		),
		applies: (data) => empty(data[field]) && !!data[w] && !!data[s],
		needs: [`${risk.id}_beschreibung`],
		facts: [...PROCESSING, `${risk.id}_beschreibung`, w, s],
		derived: (data, locale) => {
			const level = LEVEL[riskLevel(Number(data[w]), Number(data[s]))];
			return [
				...goalLine(risk)(data, locale),
				locale === 'en'
					? `Risk level from the DSK matrix: ${level.en}`
					: `Risikostufe nach DSK-Matrix: ${level.de}`
			];
		},
		brief: `Justify the rating of one risk in a data protection impact assessment, as DSK Kurzpapier Nr. 18 asks, from the facts below.
Explain the likelihood and the severity given, by the nature, scope, context and purposes of the processing: for severity how widely and how covertly rights are affected and how sensitive the data and the people are.
The rating is fixed; explain it, do not argue for another. Two short paragraphs at most.`
	};
}

/** wording for each risk: what can happen, and why it is rated as it is */
export const dsfaDrafts: LetterDraft[] = RISKS.flatMap((risk) => [
	description(risk),
	reasons(risk)
]);
