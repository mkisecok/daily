import { formatValue } from '../../records/format.js';
import type { RecordData } from '../../records/types.js';
import { fieldById } from '../../records/validate.js';
import { shortFact } from '../_shared/advice.js';
import { sentencesOf } from '../_shared/local-reading.js';
import { NUMBER_WORDS } from '../_shared/grounding.js';
import { definition, riskLevel, RISKS } from './definition.js';

export type Question = 'warum' | 'frei';
export const QUESTIONS: Question[] = ['warum', 'frei'];

/** at most this many characters of a question of one's own */
export const MAX_QUESTION = 300;

/** what the processing is, then everything the DPIA says about the one risk */
const PROCESSING = [
	'bezeichnung',
	'umfang',
	'verarbeitung',
	'ausmass',
	'zugriffe',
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
		return [`${field.label[locale]}: ${shortFact(formatValue(field, data[id], locale))}`];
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
Do not cite articles, laws or chapters. Name a period only if the facts give it.
Write plain text without headings or Markdown, at most 120 words, in the language asked for.`;

/** the instruction and the input for one question about one risk */
export function riskPrompt(
	question: Question,
	data: RecordData,
	riskId: string,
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
	return {
		system: `${BASE}\n${language}\nAnswer the user's question about this risk. Only if it has nothing to do with this risk or this DPIA, say so in one sentence and stop.`,
		input: `${facts}\n\nQuestion: ${own.slice(0, MAX_QUESTION)}`
	};
}

const UNITS: Record<string, string> = {
	stunde: 'hour',
	tag: 'day',
	woche: 'week',
	monat: 'month',
	jahr: 'year'
};
const PERIOD_RE = new RegExp(
	`(?:^|[^\\p{L}\\d])(?<count>\\d+|${[...NUMBER_WORDS.keys()].join('|')})[\\s-]+(?<unit>${[...Object.keys(UNITS), ...Object.values(UNITS)].join('|')})`,
	'giu'
);
const CITATION_RE =
	/(?:\bArt(?:\.|ikel|icle)|§§?)\s*\d+[a-z]?(?:\s*(?:Abs\.|Absatz|Satz|Nr\.|lit\.)\s*[\da-z]+|\(\w+\))*/giu;

/**
 * the periods and provisions a text names, written alike in both languages: an
 * English answer often rests on German facts
 */
function claimsIn(text: string): string[] {
	const periods = [...text.matchAll(PERIOD_RE)].map(({ groups }) => {
		const count = groups!.count!.toLowerCase();
		const unit = groups!.unit!.toLowerCase();
		return `${NUMBER_WORDS.get(count) ?? count} ${UNITS[unit] ?? unit}`;
	});
	const provisions = [...text.matchAll(CITATION_RE)].map(([match]) =>
		match
			.toLowerCase()
			.replace(/^art(?:ikel|icle)/, 'art.')
			.replace(/\s+/g, '')
	);
	return [...periods, ...provisions];
}

/** the star within a word is no Markdown: "Mitarbeiter*innen" */
const MARKDOWN_RE = /(?<kept>\p{L}\*(?=\p{L}))|\*+|_{2,}|`+/gu;
const LINE_START_RE = /^\s*(?:#{1,6}\s+|[-*•]\s+)/;

/**
 * the model's answer as plain text, or null when nothing of it can be kept. A
 * small model writes Markdown and makes up periods and provisions although it
 * is told not to, so a bracket or sentence that names one missing from `input`,
 * the facts and the question, is left out.
 */
export function readAnswer(reply: string, input: string): string | null {
	const known = new Set(claimsIn(input));
	const invents = (text: string) => claimsIn(text).some((claim) => !known.has(claim));
	const answer = reply
		.split('\n')
		.map((line) =>
			sentencesOf(line.replace(LINE_START_RE, '').replace(MARKDOWN_RE, '$<kept>'))
				.map((sentence) =>
					sentence.replace(/\s*\([^()]*\)/g, (bracket) => (invents(bracket) ? '' : bracket))
				)
				.filter((sentence) => !invents(sentence))
				.join(' ')
		)
		.join('\n')
		.replace(/\n{3,}/g, '\n\n')
		.trim();
	return answer || null;
}
