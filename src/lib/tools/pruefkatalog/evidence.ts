/**
 * reading a document handed in as evidence against the questions of a
 * checklist template. The model rates a question only where the document
 * speaks to it, and backs every rating with a verbatim quote; the auditor
 * decides. A document's silence proves nothing in an audit, so a "no"
 * without a quote is not backed and cannot be taken over.
 */
import { readSuggestions, type Point, type Suggestion } from '../_shared/reading.js';
import { questionId, TEMPLATES } from './definition.js';

export const SYSTEM = `You support an auditor in a data protection or AI audit. You read one document handed in as evidence and rate fixed audit questions only by what this document shows.
For each question the document speaks to, give "value", "where" (the section or page, e.g. "3.2" or "page 4"; null if unknown) and "quote".
"quote" is one passage copied word for word from the document that shows the answer, at most 300 characters, without changes, ellipses or added words.
Values: "ja" if the document shows the requirement is met, "teilweise" if it shows it is met only in part, "nein" only if the document itself shows it is not met.
Leave out every question the document does not address; a document that is silent on a point is no evidence either way.
Never answer from general knowledge or from what organisations usually do, only from this text.
Answer with JSON only, no code fence: {"<id>": {"value": …, "where": …, "quote": …}, …}`;

/** longest document sent; about 40 pages */
export const MAX_EVIDENCE_CHARS = 120_000;

/** the questions of a template as points, by their field ids; null for an unknown template */
export function pointsFor(template?: string): Point[] | null {
	const t = template ? TEMPLATES[template] : undefined;
	if (!t) return null;
	return t.questions.map((question, index) => ({
		id: questionId(template!, index),
		kind: 'check',
		partial: true,
		ask: question.en
	}));
}

/** the model's JSON as suggestions; only quoted ratings are backed */
export function suggestionsFrom(
	reply: string,
	document: string,
	points: Point[]
): Suggestion[] | null {
	return readSuggestions(points, reply, document, { negativeBacked: false });
}

/** the note of a question taken over: the document, the place and the quote */
export function noteFor(suggestion: Suggestion, locale: string, source?: string): string {
	const label = locale === 'en' ? 'AI suggestion from' : 'KI-Vorschlag aus';
	const from = source ? `${label} ${source}` : label.replace(/ (from|aus)$/, '');
	const where = suggestion.where ? ` (${suggestion.where})` : '';
	const quote = suggestion.quote ? `: „${suggestion.quote}“` : '';
	return `${from}${where}${quote}`.slice(0, 1000);
}
