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
import type { FormValue } from '../../records/ui/inputs.js';
import { CLAUSES } from './definition.js';

type Point = {
	id: string;
	kind: 'check' | 'boolean' | 'select' | 'text' | 'date';
	/** what the model is asked, in English */
	ask: string;
	/** allowed values of a select */
	values?: string[];
};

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

const POINT = new Map(POINTS.map((p) => [p.id, p]));

export const SYSTEM = `You read a data processing agreement under Art. 28 GDPR and answer fixed questions about it.
For each question give "value", "where" (the section, e.g. "§ 4 Abs. 2" or "Annex 2"; null if unknown) and "quote".
"quote" is one passage copied word for word from the contract that shows the answer, at most 300 characters, without changes, ellipses or added words.
Values: for yes/no questions "ja" or "nein"; for choice questions one of the listed values; for names, dates and lists the text.
Answer "nein" only if the contract clearly lacks the point; if you cannot tell, use null as value.
Never answer from general knowledge or typical contracts, only from this text.
Answer with JSON only, no code fence: {"<id>": {"value": …, "where": …, "quote": …}, …}`;

export function questions(): string {
	return POINTS.map(
		(p) =>
			`${p.id}: ${p.ask}${p.values ? ` Values: ${p.values.join(', ')}.` : ''}${p.kind === 'check' || p.kind === 'boolean' ? ' Values: ja, nein.' : ''}`
	).join('\n');
}

/** longest contract text sent; about 40 pages */
export const MAX_CONTRACT_CHARS = 120_000;

export type Suggestion = {
	field: string;
	/** the form value to set */
	value: FormValue;
	where: string | null;
	quote: string | null;
	/** the quote was found in the contract, or the answer is a "no" that needs none */
	backed: boolean;
};

/** lower case, one space, plain quotes and dashes, no soft hyphens or broken words */
export function normalise(text: string): string {
	return text
		.replace(/­/g, '')
		.replace(/(\w)-\s*\n\s*(\w)/g, '$1$2')
		.replace(/[„“”«»‚‘’]/g, '"')
		.replace(/[–—]/g, '-')
		.replace(/\s+/g, ' ')
		.trim()
		.toLowerCase();
}

const str = (value: unknown, max: number) =>
	typeof value === 'string' && value.trim() ? value.trim().slice(0, max) : null;

/** the model's value as a form value for its point, or null when it does not fit */
function formValue(point: Point, value: unknown): FormValue {
	const v = typeof value === 'string' ? value.trim().toLowerCase() : value;
	switch (point.kind) {
		case 'check':
			return v === 'ja' || v === true ? 'ja' : v === 'nein' || v === false ? 'nein' : null;
		case 'boolean':
			return v === 'ja' || v === true ? 'true' : v === 'nein' || v === false ? 'false' : null;
		case 'select':
			return typeof v === 'string' && point.values!.includes(v) ? v : null;
		case 'date':
			return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value.trim())
				? value.trim()
				: null;
		case 'text':
			return str(value, 2000);
	}
}

/** a "no" says the contract lacks something; there is nothing to quote */
const negative = (value: FormValue) => value === 'nein' || value === 'false';

/**
 * the model's JSON as suggestions, each quote looked up in the contract.
 * Unknown points, unfitting values and nulls are left out.
 */
export function suggestionsFrom(reply: string, contract: string): Suggestion[] | null {
	let data: unknown;
	try {
		data = JSON.parse(
			reply
				.trim()
				.replace(/^```(?:json)?\s*/i, '')
				.replace(/\s*```$/, '')
		);
	} catch {
		return null;
	}
	if (!data || typeof data !== 'object' || Array.isArray(data)) return null;

	const haystack = normalise(contract);
	const out: Suggestion[] = [];
	for (const [id, answer] of Object.entries(data as Record<string, unknown>)) {
		const point = POINT.get(id);
		if (!point || !answer || typeof answer !== 'object') continue;
		const a = answer as Record<string, unknown>;
		const value = formValue(point, a.value);
		if (value === null) continue;
		const quote = str(a.quote, 400);
		const found = quote !== null && quote.length >= 12 && haystack.includes(normalise(quote));
		out.push({
			field: id,
			value,
			where: str(a.where, 60),
			quote,
			backed: found || negative(value)
		});
	}
	// in the order of the form
	return out.sort(
		(x, y) => POINTS.findIndex((p) => p.id === x.field) - POINTS.findIndex((p) => p.id === y.field)
	);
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
