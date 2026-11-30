/**
 * texts the AI drafts from a record: letters, and the wording of single
 * fields such as a DPIA risk or an audit finding. The record's facts go in
 * and the model writes the prose. For a letter, Daily adds what the law
 * requires word for word (contacts, rights, remedies) itself, so a model can
 * neither drop nor bend it. Ratings and decisions stay with the form: the
 * model words them and never makes them. Nothing is stored until the user
 * takes the draft into the record's text field and saves.
 */
import { formatValue } from '../../records/format.js';
import type { RecordData, RecordToolDefinition } from '../../records/types.js';
import { fieldById } from '../../records/validate.js';
import type { Details } from '../../organisation/slots.js';
import type { Localized } from '../types.js';

/** the letter's language */
export type Locale = 'de' | 'en';

export type LetterDraft = {
	id: string;
	/** the textarea the draft goes into */
	field: string;
	label: Localized;
	/** whether the record is at the point where this letter is sent */
	applies: (data: RecordData) => boolean;
	/** fields the letter cannot do without; the button names them while empty */
	needs: string[];
	/** fields given to the model as facts, in this order */
	facts: string[];
	/** facts Daily works out itself, such as a risk level from the matrix */
	derived?: (data: RecordData, locale: Locale) => string[];
	/** what to write, in English; the language is added per request */
	brief: string;
	/**
	 * a letter's fixed paragraphs after the model's text, with the
	 * organisation's details. Without it the draft is the text of a field.
	 */
	close?: (data: RecordData, locale: Locale, details: Details) => string;
};

const LETTER_RULES = `Rules:
- Write only the body paragraphs: no subject line, salutation, closing, signature, date or address.
- Use only the facts given. Never add dates, numbers, names, measures or consequences that are not in them.
- Plain language for a reader without legal training; short sentences; no headings, lists or markdown.
- Keep placeholders such as «NAME_1» exactly as written.
- Do not cite articles unless the facts do, and do not describe rights or contacts: they are added after your text.`;

const FIELD_RULES = `Rules:
- Write only the text for the field: no heading, greeting or comment on your answer.
- Use only the facts given. Never add dates, numbers, names, systems or events that are not in them.
- Never change or question a rating, level or grading given in the facts; explain it.
- Factual and precise, for a professional reader; short paragraphs; no lists or markdown.
- Keep placeholders such as «NAME_1» exactly as written.`;

export function systemFor(draft: LetterDraft, locale: Locale): string {
	const rules = draft.close ? LETTER_RULES : FIELD_RULES;
	return `${draft.brief}\n\n${rules}\n- Write in ${locale === 'en' ? 'English' : 'German'}.`;
}

const filled = (value: unknown) =>
	value !== null &&
	value !== undefined &&
	value !== '' &&
	!(Array.isArray(value) && value.length === 0);

/** the fields in `needs` that are still empty */
export function missing(draft: LetterDraft, data: RecordData): string[] {
	return draft.needs.filter((id) => !filled(data[id]));
}

/**
 * the facts as "label: value" lines, in the record's language, then the
 * derived ones; empty fields left out
 */
export function factsOf(
	definition: RecordToolDefinition,
	draft: LetterDraft,
	data: RecordData,
	locale: Locale
): string {
	const lines = draft.facts.map((id) => {
		const field = fieldById(definition, id);
		if (!field || !filled(data[id])) return null;
		const label = locale === 'en' ? field.label.en : field.label.de;
		return `${label}: ${formatValue(field, data[id], locale)}`;
	});
	return [...lines, ...(draft.derived?.(data, locale) ?? [])]
		.filter((line) => line !== null)
		.join('\n');
}

/**
 * a letter: salutation, the model's body, Daily's fixed paragraphs and the
 * closing. A field's text: the model's text alone.
 */
export function compose(
	draft: LetterDraft,
	body: string,
	data: RecordData,
	locale: Locale,
	details: Details
): string {
	if (!draft.close) return body.trim();
	const en = locale === 'en';
	return [
		en ? 'Dear Sir or Madam,' : 'Sehr geehrte Damen und Herren,',
		body.trim(),
		draft.close(data, locale, details).trim(),
		en ? 'Yours faithfully' : 'Mit freundlichen Grüßen'
	]
		.filter(Boolean)
		.join('\n\n');
}
