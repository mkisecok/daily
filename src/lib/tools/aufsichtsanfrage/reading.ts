/**
 * reading a supervisory authority's letter into an entry: who writes under
 * which reference, by when it wants an answer and what it asks, in its own
 * words. When a decision was served decides the remedy deadline and is not
 * in the letter, so it stays with the user.
 */
import { groundedDate, isRestated, momentsIn } from '../_shared/grounding.js';
import {
	choicePoint,
	readingSystem,
	readSuggestions,
	type Point,
	type Suggestion
} from '../_shared/reading.js';
import { definition } from './definition.js';

/** in German, since the small local model reads the mostly German texts better that way */
const QUESTIONS: Point[] = [
	{
		id: 'bezeichnung',
		kind: 'text',
		ask: 'Der Betreff des Schreibens, kurz und ohne Namen von Privatpersonen.'
	},
	{
		id: 'behoerde',
		kind: 'text',
		ask: 'Die Behörde, die schreibt, mit ihrem vollen Namen wie im Schreiben.'
	},
	{
		id: 'aktenzeichen',
		kind: 'text',
		ask: 'Das Aktenzeichen oder Geschäftszeichen der Behörde, nur das Zeichen selbst.',
		mentions: /zeichen|\bA\.?z\b|\bGz\b|referen[cz]|\bref\b/i
	},
	choicePoint(
		definition,
		'anlass',
		'Warum die Behörde schreibt.',
		' Eine Person hat sich beschwert = beschwerde; Nachfragen zu einer gemeldeten Datenpanne = panne; Fragebogen oder Stichprobe ohne Beschwerde = pruefung; Anhörung wegen einer Geldbuße = bussgeld.'
	),
	{
		id: 'eingang_am',
		kind: 'text',
		ask: 'Das Datum aus dem Eingangsstempel oder Eingangsvermerk. Nicht das Datum des Briefes.',
		mentions: /eingegangen|eingang|posteingang|received/i
	},
	{
		id: 'frist',
		kind: 'text',
		ask: 'Bis wann die Behörde eine Antwort will: das Datum, oder die Frist, wie sie im Schreiben steht.',
		mentions:
			/\bbis\b|frist|binnen|innerhalb|spätestens|\bby\b|within|deadline|no later than|wochen|tage/i
	},
	{
		id: 'gegenstand',
		kind: 'text',
		ask: 'Worum es geht, in zwei, drei Sätzen: der Sachverhalt, den die Behörde schildert. Nicht die einzelnen Fragen.'
	},
	{
		id: 'fragen',
		kind: 'passages',
		ask: 'Alle Sätze, in denen die Behörde etwas fragt, verlangt oder Unterlagen anfordert, jeder einzeln, vom Anfang bis zum Ende des Schreibens.'
	}
];

/** left free to skip, the small model left out the deadline and the questions */
export const POINTS = QUESTIONS.map((point): Point => ({ ...point, always: true }));

const DATES = new Set(['eingang_am', 'frist']);

function supported(suggestion: Suggestion): Suggestion | null {
	const { field, value } = suggestion;
	const quote = suggestion.quote ?? '';
	if (DATES.has(field)) {
		const [moment] = momentsIn(String(value));
		const date = moment && groundedDate(moment.date, quote);
		return date ? { ...suggestion, value: date } : null;
	}
	// "zu folgenden Fragen:" asks nothing itself
	if (field === 'fragen') {
		const asked = String(value)
			.split('\n')
			.filter((line) => !line.endsWith(':'));
		return asked.length > 0 ? { ...suggestion, value: asked.join('\n') } : null;
	}
	return (field === 'behoerde' || field === 'aktenzeichen') && !isRestated(String(value), quote)
		? null
		: suggestion;
}

/**
 * a period such as "within two weeks of receipt" gives no date for the form.
 * It then stands first among the authority's demands, so it is not lost.
 */
export function check(suggestions: Suggestion[]): Suggestion[] {
	const checked = suggestions.flatMap((suggestion) => supported(suggestion) ?? []);
	const period = suggestions.find(({ field }) => field === 'frist')?.quote;
	if (!period || checked.some(({ field }) => field === 'frist')) return checked;

	const asked = checked.find(({ field }) => field === 'fragen');
	const lines = String(asked?.value ?? '').split('\n');
	const demands: Suggestion = {
		field: 'fragen',
		value: [period, ...lines.filter((line) => line && !period.includes(line))].join('\n'),
		where: null,
		quote: null,
		backed: true
	};
	return [...checked.filter((suggestion) => suggestion !== asked), demands];
}

/** about four pages: what the local model holds at once with the questions and its answer */
export const MAX_LETTER_CHARS = 12_000;

export const LOCAL_INTRO =
	'Du liest das Schreiben einer Datenschutz-Aufsichtsbehörde an ein Unternehmen und füllst damit Felder eines Eintrags aus.';

export const SYSTEM = readingSystem(
	'You read the letter of a data protection supervisory authority to an organisation and fill in fields of the organisation’s entry. For "fragen", "value" is a list of passages, each copied word for word from the letter, and needs no quote.'
);

export function suggestionsFrom(reply: string, document: string): Suggestion[] | null {
	const suggestions = readSuggestions(POINTS, reply, document, { negativeBacked: false });
	return suggestions && check(suggestions);
}
