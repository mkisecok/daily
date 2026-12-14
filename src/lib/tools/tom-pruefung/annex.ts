/**
 * reading a processor's description of its technical and organisational
 * measures, usually the TOM annex of the processing agreement, against the
 * questions of the review. The 300 questions are asked one section at a
 * time, so each answer stays short enough for the model. A question is
 * rated only where the annex speaks to it, with a verbatim quote; what the
 * annex leaves out stays open for the reviewer, who decides.
 */
import { readSuggestions, type Point, type Suggestion } from '../_shared/reading.js';
import { questionId } from './definition.js';
import { questionText } from './questions.en.js';
import { SECTIONS } from './questions.js';

export { sourceNote as noteFor } from '../_shared/reading.js';

export const SYSTEM = `You support the review of technical and organisational measures under Art. 32 GDPR. You read one document of a processor or of the organisation itself, usually the TOM annex to a data processing agreement, a security concept or a certificate's statement of applicability, and rate fixed review questions only by what this document shows.
For each question the document speaks to, give "value", "where" (the section or page, e.g. "3.2" or "page 4"; null if unknown) and "quote".
"quote" is one passage copied word for word from the document that shows the answer, at most 300 characters, without changes, ellipses or added words.
Values: "ja" if the document states the measure is in place, "teilweise" if it covers the measure only in part, "nein" only if the document itself says the measure is not in place.
Leave out every question the document does not address; a measure a document does not mention may still exist, so silence is no answer.
Never answer from general knowledge or from what providers usually do, only from this text.
Answer with JSON only, no code fence: {"<id>": {"value": …, "where": …, "quote": …}, …}`;

/** longest document sent; about 20 pages, since it is sent once per section */
export const MAX_ANNEX_CHARS = 60_000;

/** the review's sections, each read in a call of its own */
export const PARTS = SECTIONS.map((section) => section.id);

/** the questions of one section as points, with their reference number; null for an unknown section */
export function pointsFor(section?: string): Point[] | null {
	const found = SECTIONS.find((s) => s.id === section);
	if (!found) return null;
	return found.groups.flatMap((group) =>
		group.questions.map((question) => ({
			id: questionId(question.ref),
			kind: 'check' as const,
			partial: true,
			ask: `${question.ref} ${questionText(question).en}`
		}))
	);
}

/** the model's JSON as suggestions; only quoted ratings are backed */
export function suggestionsFrom(
	reply: string,
	document: string,
	points: Point[]
): Suggestion[] | null {
	return readSuggestions(points, reply, document, { negativeBacked: false });
}
