/**
 * letters the AI drafts from a record. The record's facts go in, the model
 * writes the prose in between, and Daily adds what the law requires word
 * for word (contacts, rights, remedies) itself, so a model can neither drop
 * nor bend it. Nothing is stored until the user takes the draft into the
 * record's text field and saves.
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
	/** what to write, in English; the language is added per request */
	brief: string;
	/** the fixed paragraphs after the model's text, with the organisation's details */
	close: (data: RecordData, locale: Locale, details: Details) => string;
};

const RULES = `Rules:
- Write only the body paragraphs: no subject line, salutation, closing, signature, date or address.
- Use only the facts given. Never add dates, numbers, names, measures or consequences that are not in them.
- Plain language for a reader without legal training; short sentences; no headings, lists or markdown.
- Keep placeholders such as «NAME_1» exactly as written.
- Do not cite articles unless the facts do, and do not describe rights or contacts: they are added after your text.`;

export function systemFor(draft: LetterDraft, locale: Locale): string {
	return `${draft.brief}\n\n${RULES}\n- Write in ${locale === 'en' ? 'English' : 'German'}.`;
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

/** the facts as "label: value" lines, in the record's language; empty fields left out */
export function factsOf(
	definition: RecordToolDefinition,
	draft: LetterDraft,
	data: RecordData,
	locale: Locale
): string {
	return draft.facts
		.map((id) => {
			const field = fieldById(definition, id);
			if (!field || !filled(data[id])) return null;
			const label = locale === 'en' ? field.label.en : field.label.de;
			return `${label}: ${formatValue(field, data[id], locale)}`;
		})
		.filter((line) => line !== null)
		.join('\n');
}

/** salutation, the model's body, Daily's fixed paragraphs and the closing */
export function compose(
	draft: LetterDraft,
	body: string,
	data: RecordData,
	locale: Locale,
	details: Details
): string {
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
