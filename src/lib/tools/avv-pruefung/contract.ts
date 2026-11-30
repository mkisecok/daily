/**
 * reading a processor contract into the AVV check: which points the model is
 * asked about, and how its answer becomes suggestions. Shared by the server,
 * which asks, and the form, which shows the suggestions.
 *
 * The model must back every positive answer with a verbatim quote, and the
 * quote is looked up in the contract itself. An answer whose quote is not
 * there is shown as not backed and cannot be taken over: a model that
 * invents a clause must not tick a box.
 */
import {
	negative,
	questionsFor,
	readSuggestions,
	type Point,
	type Suggestion
} from '../_shared/reading.js';
import { CLAUSES } from './definition.js';

export { normalise, type Suggestion } from '../_shared/reading.js';

const CLAUSE_ASK: Record<string, string> = {
	grundlagen:
		'Does the contract set out subject matter, duration, nature and purpose, types of personal data, categories of data subjects and the controller’s obligations and rights (Art. 28(3) GDPR, first sentence)?',
	lit_a:
		'Does the processor process only on documented instructions, including for transfers to third countries (Art. 28(3)(a))?',
	lit_b: 'Are persons authorised to process the data committed to confidentiality (Art. 28(3)(b))?',
	lit_c: 'Are the security measures under Art. 32 GDPR agreed (Art. 28(3)(c))?',
	lit_d:
		'Does the processor engage sub-processors only with prior authorisation and impose the same obligations on them (Art. 28(3)(d), 28(2), 28(4))?',
	lit_e: 'Does the processor assist with data subject requests (Art. 28(3)(e))?',
	lit_f:
		'Does the processor assist with security, breach notification, DPIA and prior consultation, Art. 32 to 36 (Art. 28(3)(f))?',
	lit_g:
		'Does the processor delete or return all personal data after the end of the services (Art. 28(3)(g))?',
	lit_h:
		'Does the processor make information available and allow audits, including inspections (Art. 28(3)(h))?',
	hinweis:
		'Must the processor inform the controller immediately if an instruction infringes data protection law (Art. 28(3), second subparagraph)?'
};

export const POINTS: Point[] = [
	{ id: 'dienstleister', kind: 'text', ask: 'Name of the processor (company).' },
	{
		id: 'vertragsdatum',
		kind: 'date',
		ask: 'Date the contract was concluded or signed (YYYY-MM-DD).'
	},
	{
		id: 'sitz',
		kind: 'select',
		values: ['eu', 'drittland'],
		ask: 'Is the data processed only in the EU/EEA ("eu") or also in third countries ("drittland")?'
	},
	...CLAUSES.map((clause) => ({
		id: clause.id,
		kind: 'check' as const,
		ask: CLAUSE_ASK[clause.id]!
	})),
	{
		id: 'meldung_pannen',
		kind: 'boolean',
		ask: 'Must the processor notify personal data breaches to the controller without undue delay?'
	},
	{
		id: 'genehmigung',
		kind: 'select',
		values: ['keine', 'einzeln', 'allgemein'],
		ask: 'Sub-processors: none allowed ("keine"), specific prior authorisation ("einzeln") or general written authorisation ("allgemein")?'
	},
	{
		id: 'einspruch',
		kind: 'boolean',
		ask: 'With general authorisation: is the controller informed of changes to sub-processors and may object?'
	},
	{
		id: 'gleiche_pflichten',
		kind: 'boolean',
		ask: 'Are sub-processors bound by the same obligations, with the processor remaining liable?'
	},
	{
		id: 'unterauftragnehmer',
		kind: 'text',
		ask: 'The sub-processors named in the contract or its annex, one per line as "name, location, service".'
	}
];

export const SYSTEM = `You read a data processing agreement under Art. 28 GDPR and answer fixed questions about it.
For each question give "value", "where" (the section, e.g. "§ 4 Abs. 2" or "Annex 2"; null if unknown) and "quote".
"quote" is one passage copied word for word from the contract that shows the answer, at most 300 characters, without changes, ellipses or added words.
Values: for yes/no questions "ja" or "nein"; for choice questions one of the listed values; for names, dates and lists the text.
Answer "nein" only if the contract clearly lacks the point; if you cannot tell, use null as value.
Never answer from general knowledge or typical contracts, only from this text.
Answer with JSON only, no code fence: {"<id>": {"value": …, "where": …, "quote": …}, …}`;

export function questions(): string {
	return questionsFor(POINTS);
}

/** longest contract text sent; about 40 pages */
export const MAX_CONTRACT_CHARS = 120_000;

/**
 * the model's JSON as suggestions, each quote looked up in the contract. A
 * "no" needs no quote: the contract lacks the point.
 */
export function suggestionsFrom(reply: string, contract: string): Suggestion[] | null {
	return readSuggestions(POINTS, reply, contract, { negativeBacked: true });
}

/** the note written into a checklist point that was taken over, so the history shows where it came from */
export function noteFor(suggestion: Suggestion, locale: string): string {
	const en = locale === 'en';
	if (!suggestion.quote && negative(suggestion.value)) {
		return en
			? 'AI suggestion: not covered by the contract'
			: 'KI-Vorschlag: im Vertrag nicht geregelt';
	}
	const label = en ? 'AI suggestion from the contract' : 'KI-Vorschlag aus dem Vertrag';
	const where = suggestion.where ? ` (${suggestion.where})` : '';
	const quote = suggestion.quote ? `: „${suggestion.quote}“` : '';
	return `${label}${where}${quote}`.slice(0, 1000);
}
