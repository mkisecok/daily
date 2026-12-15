import { formatValue } from '../../records/format.js';
import type { RecordData } from '../../records/types.js';
import { fieldById } from '../../records/validate.js';
import { definition, riskLevel, RISKS } from './definition.js';
import type { Treatment } from './treatment.js';

export type Question = 'warum' | 'massnahmen' | 'frei';
export const QUESTIONS: Question[] = ['warum', 'massnahmen', 'frei'];

/** at most this many characters of a question of one's own */
export const MAX_QUESTION = 300;

/** what the processing is, then everything the DPIA says about the one risk */
const PROCESSING = [
	'bezeichnung',
	'verarbeitung',
	'ausmass',
	'zwecke',
	'schutzbeduerftige_gruppen'
];
const RISK_FIELDS = [
	'gefaehrdungen',
	'quellen',
	'beschreibung',
	'w',
	's',
	'begruendung',
	'massnahmen',
	'rw',
	'rs'
];

const filled = (value: unknown) =>
	Array.isArray(value)
		? value.length > 0
		: typeof value === 'string'
			? value.trim() !== ''
			: value != null;

const LEVEL = {
	gering: { de: 'geringes Risiko', en: 'low risk' },
	risiko: { de: 'Risiko', en: 'risk' },
	hoch: { de: 'hohes Risiko', en: 'high risk' }
};

/** the facts the model answers from, one per line, labelled as in the form */
export function riskFacts(data: RecordData, riskId: string, locale: 'de' | 'en'): string {
	const risk = RISKS.find((r) => r.id === riskId);
	if (!risk) return '';
	const ids = [...PROCESSING, ...RISK_FIELDS.map((f) => `${riskId}_${f}`)];
	const lines = ids.flatMap((id) => {
		const field = fieldById(definition, id);
		if (!field || !filled(data[id])) return [];
		return [`${field.label[locale]}: ${formatValue(field, data[id], locale)}`];
	});
	const w = Number(data[`${riskId}_w`]);
	const s = Number(data[`${riskId}_s`]);
	const level = w && s ? LEVEL[riskLevel(w, s)][locale] : null;
	return [
		locale === 'en'
			? `Protection goal: ${risk.title.en} (${risk.intro!.en})`
			: `Gewährleistungsziel: ${risk.title.de} (${risk.intro!.de})`,
		...(level
			? [locale === 'en' ? `Level before measures: ${level}` : `Stufe vor Maßnahmen: ${level}`]
			: []),
		...lines
	].join('\n');
}

const BASE = `You assist the data protection officer with one risk of a data protection impact assessment under Art. 35 GDPR, rated on the DSK risk matrix (Kurzpapier Nr. 18) by likelihood and severity from 1 to 4.
Answer only from the facts given and the method; do not invent facts about the organisation. Most technical and organisational measures lower the likelihood; severity drops only when less or less sensitive data is affected. Only measures lower a risk; acceptance or transfer do not.
Write plain text without headings or Markdown, at most 120 words, in the language asked for.`;

/** the instruction and the input for one question about one risk */
export function riskPrompt(
	question: Question,
	data: RecordData,
	riskId: string,
	open: Treatment[],
	locale: 'de' | 'en',
	own = ''
): { system: string; input: string } {
	const language = `Answer in ${locale === 'en' ? 'English' : 'German, addressing the reader formally as Sie'}.`;
	const facts = riskFacts(data, riskId, locale);
	if (question === 'warum') {
		return {
			system: `${BASE}\n${language}\nExplain why the risk is rated as it is: what drives the likelihood and what drives the severity, tied to the facts. Name one fact that, if it changed, would change the rating most.`,
			input: facts
		};
	}
	if (question === 'massnahmen') {
		const list = open.map((t) => `${t.key} = ${t.label[locale]}`).join('\n');
		return {
			system: `${BASE}\n${language}\nFrom the list of measures not yet in place, pick at most three that would lower this risk most, and say in one sentence each why, for this processing. Then end with one line of its own: KEYS: followed by the keys you picked, comma separated, exactly as listed.`,
			input: `${facts}\n\nMeasures not yet in place:\n${list}`
		};
	}
	return {
		system: `${BASE}\n${language}\nAnswer the user's question about this risk. If it is not about this risk or this DPIA, say so in one sentence.`,
		input: `${facts}\n\nQuestion: ${own.slice(0, MAX_QUESTION)}`
	};
}

/** the answer without the KEYS line, and the keys in it that are on offer */
export function parseAnswer(text: string, open: Treatment[]): { text: string; keys: string[] } {
	const offered = new Set(open.map((t) => t.key));
	const lines = text.trim().split('\n');
	const index = lines.findIndex((line) => /^\s*KEYS:/i.test(line));
	if (index === -1) return { text: text.trim(), keys: [] };
	const keys = lines[index]
		.replace(/^\s*KEYS:/i, '')
		.split(',')
		.map((key) => key.trim())
		.filter((key) => offered.has(key));
	lines.splice(index, 1);
	return { text: lines.join('\n').trim(), keys: [...new Set(keys)].slice(0, 3) };
}
