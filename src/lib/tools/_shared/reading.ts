/**
 * reading a document into a record with AI: which fields the model is asked
 * about, and how its answer becomes suggestions. Shared by the server, which
 * asks, and the form, which shows the suggestions.
 *
 * The model must back every answer with a verbatim quote, and the quote is
 * looked up in the document itself. An answer whose quote is not there is
 * shown as not backed and cannot be taken over: a model that invents a
 * passage must not fill a field.
 */
import type { FormValue } from '../../records/ui/inputs.js';

export type Point = {
	id: string;
	kind: 'check' | 'boolean' | 'select' | 'multiselect' | 'text' | 'date';
	/** what the model is asked, in English */
	ask: string;
	/** allowed values of a select or multiselect */
	values?: string[];
	/** a checklist point that may also be met in part: "teilweise" */
	partial?: boolean;
	/**
	 * what the passage behind an answer has to speak of. A small model backs a
	 * field the text says nothing about with a real but unrelated passage.
	 */
	mentions?: RegExp;
};

/** German and English numbers as digits, to compare an answer with its source */
export const NUMBER_WORDS = new Map(
	[
		['zwei', 'two'],
		['drei', 'three'],
		['vier', 'four'],
		['fünf', 'five'],
		['sechs', 'six'],
		['sieben', 'seven'],
		['acht', 'eight'],
		['neun', 'nine'],
		['zehn', 'ten'],
		['elf', 'eleven'],
		['zwölf', 'twelve']
	].flatMap((words, index) => words.map((word) => [word, String(index + 2)] as const))
);

export function questionsFor(points: Point[]): string {
	return points
		.map(
			(p) =>
				`${p.id}: ${p.ask}${p.values ? ` Values${p.kind === 'multiselect' ? ' (a list of any of)' : ''}: ${p.values.join(', ')}.` : ''}${p.kind === 'check' && p.partial ? ' Values: ja, teilweise, nein.' : p.kind === 'check' || p.kind === 'boolean' ? ' Values: ja, nein.' : ''}`
		)
		.join('\n');
}

export type Suggestion = {
	field: string;
	/** the form value to set */
	value: FormValue;
	where: string | null;
	quote: string | null;
	/** the quote was found in the document, or the answer is a "no" that needs none */
	backed: boolean;
	/** the value joins what the list field already holds instead of replacing it */
	adds?: boolean;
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
export function formValue(point: Point, value: unknown): FormValue {
	const v = typeof value === 'string' ? value.trim().toLowerCase() : value;
	switch (point.kind) {
		case 'check':
			if (v === 'teilweise' && point.partial) return 'teilweise';
			return v === 'ja' || v === true ? 'ja' : v === 'nein' || v === false ? 'nein' : null;
		case 'boolean':
			return v === 'ja' || v === true ? 'true' : v === 'nein' || v === false ? 'false' : null;
		case 'select':
			return typeof v === 'string' && point.values!.includes(v) ? v : null;
		case 'multiselect': {
			const list = Array.isArray(value) ? value : typeof value === 'string' ? [value] : [];
			const picked = [
				...new Set(
					list
						.map((x) => (typeof x === 'string' ? x.trim().toLowerCase() : ''))
						.filter((x) => point.values!.includes(x))
				)
			];
			return picked.length > 0 ? picked : null;
		}
		case 'date':
			return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value.trim())
				? value.trim()
				: null;
		case 'text':
			return str(value, 2000);
	}
}

/** a "no" says the document lacks something; there is nothing to quote */
export const negative = (value: FormValue) => value === 'nein' || value === 'false';

/**
 * the model's JSON as suggestions, each quote looked up in the document, in
 * the order of the points. Unknown points, unfitting values and nulls are
 * left out. `negativeBacked`: a "no" counts as backed without a quote, where
 * silence of the document means the point is missing (a contract), not where
 * it may simply not be mentioned (a product description).
 */
export function readSuggestions(
	points: Point[],
	reply: string,
	document: string,
	options: { negativeBacked: boolean }
): Suggestion[] | null {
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

	const byId = new Map(points.map((p) => [p.id, p]));
	const haystack = normalise(document);
	const out: Suggestion[] = [];
	for (const [id, answer] of Object.entries(data as Record<string, unknown>)) {
		const point = byId.get(id);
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
			backed: found || (options.negativeBacked && negative(value))
		});
	}
	const order = (field: string) => points.findIndex((p) => p.id === field);
	return out.sort((x, y) => order(x.field) - order(y.field));
}

/**
 * the note of a checklist point taken over from a document: where it came
 * from, the place and the quote, so the record and its history show the source
 */
export function sourceNote(suggestion: Suggestion, locale: string, source?: string): string {
	const label = locale === 'en' ? 'AI suggestion' : 'KI-Vorschlag';
	const from = source ? `${label} ${locale === 'en' ? 'from' : 'aus'} ${source}` : label;
	const where = suggestion.where ? ` (${suggestion.where})` : '';
	const quote = suggestion.quote ? `: „${suggestion.quote}“` : '';
	return `${from}${where}${quote}`.slice(0, 1000);
}
