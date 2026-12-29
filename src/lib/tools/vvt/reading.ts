/**
 * reading how a department describes a processing activity, such as in an
 * e-mail, into an entry of the record. Only facts a department can state are
 * asked for. The role, the legal bases, where the data comes from (Art. 13 or
 * 14) and the DPIA decision are legal judgements and stay with the user.
 */
import { fieldById } from '../../records/validate.js';
import { NUMBER_WORDS, readSuggestions, type Point, type Suggestion } from '../_shared/reading.js';
import { definition } from './definition.js';

const text = (id: string, ask: string, mentions?: RegExp): Point => ({
	id,
	kind: 'text',
	ask,
	mentions
});

/** a list of the form's own options, with their labels as the explanation */
function list(id: string, ask: string, hint = ''): Point {
	const field = fieldById(definition, id);
	const options = field?.type === 'multiselect' ? field.options : [];
	return {
		id,
		kind: 'multiselect',
		values: options.map((option) => option.value),
		ask: `${ask} Werte: ${options.map((o) => `${o.value} = ${o.label.de}`).join('; ')}.${hint}`
	};
}

/** in German, since the small local model reads the mostly German texts better that way */
export const POINTS: Point[] = [
	text('bezeichnung', 'Kurzer Name der Verarbeitungstätigkeit, zwei bis fünf Wörter.'),
	text('beschreibung', 'Was geschieht, in zwei, drei Sätzen: womit, von wem, in welchem Ablauf.'),
	text('fachbereich', 'Die Abteilung, die dafür zuständig ist.'),
	text(
		'ansprechpartner',
		'Die Person oder Stelle, die der Text ausdrücklich als Kontakt oder für Rückfragen nennt.',
		/ansprech|kontakt|contact|rückfrage|fragen|zuständig|gr(?:ü|ue)(?:ß|ss)e|responsible|questions|regards/i
	),
	text(
		'zwecke',
		'Wozu die Daten gebraucht werden: was damit erreicht werden soll. Alle genannten Zwecke.'
	),
	list('betroffene', 'Wessen Daten verarbeitet werden.'),
	list(
		'datenkategorien',
		'Alle Arten von Daten, die der Text nennt.',
		' Name, Geburtsdatum, Personalnummer = stammdaten; Anschrift, E-Mail, Telefon = kontakt, nur wenn der Text eines davon nennt; Gehalt, Vertragsnummer = vertrag; E-Mails, Chats, Gespräche = kommunikation; Gesundheit, Behinderung, Religion, Kirchensteuer, Krankenkasse = art9; Fotos, Video, Tonaufnahmen = bild.'
	),
	text('datenkategorien_details', 'Die einzelnen Daten, wie der Text sie aufzählt.'),
	list(
		'empfaenger',
		'Wer die Daten bekommt oder sieht.',
		' Ein Anbieter, der Software oder Server für uns betreibt = auftragsverarbeiter; Steuerbüro = berater; Polizei, Finanzamt, Krankenkassen = behoerden.'
	),
	text(
		'empfaenger_details',
		'Alle Empfänger mit Namen, auch Anbieter von Software und Steuerbüros.'
	),
	text(
		'schnittstellen',
		'Zwischen welchen Systemen Daten automatisch übertragen werden.',
		/automati|übertr[aä]g|schnittstell|synchron|import|export|\bAPI\b|interface|sends|pulls|transfer/i
	),
	{
		id: 'drittland',
		kind: 'boolean',
		ask: 'Ob Daten in ein Land außerhalb von EU und EWR gehen oder von dort eingesehen werden. ja oder nein, nur wenn der Text es sagt oder ein solches Land nennt.'
	},
	text(
		'drittland_details',
		'Welches Land außerhalb von EU und EWR, und welcher Empfänger dort. Länder der EU nicht nennen.'
	),
	text(
		'loeschfristen',
		'Wann welche Daten gelöscht werden, alle genannten Fristen.',
		/lösch|bewahr|behalten|behält|bleib|speicher|überschr|vernicht|schredder|wie lange|frist|sperrliste|delet|eras|kept|keep|retain|retention|shred/i
	),
	text(
		'tom',
		'Wie die Daten geschützt sind: Verschlüsselung, Zugriffsbeschränkung, Verschluss und Ähnliches.',
		/verschlüssel|verschlossen|abgeschlossen|passwort|kennwort|faktor|zugriff|zugang|berechtig|backup|sicherung|firewall|\bTLS\b|\bVPN\b|pseudonym|encrypt|password|lock|access|permission/i
	)
];

/** a "no" on third countries needs a passage that speaks of them */
const SPEAKS_OF_TRANSFER_RE =
	/\bEU\b|\bEWR\b|\bEEA\b|europ|drittl[aä]nd|ausland|abroad|third countr/i;

/** countries of the EU and the EEA: data that stays there goes to no third country */
const EEA =
	'AT BE BG CY CZ DE DK EE ES FI FR GR HR HU IE IS IT LI LT LU LV MT NL NO PL PT RO SE SI SK';
const LETTERS = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'];
const REGIONS = LETTERS.flatMap((first) => LETTERS.map((second) => first + second));
/** the EU and the euro area have region codes of their own */
const NO_THIRD_COUNTRY = new Set([...EEA.split(' '), 'EU', 'EZ']);

/** finds the German and English names of countries at the start of a word, also inflected */
function countriesRe(codes: string[], ...more: string[]): RegExp {
	const names = ['de', 'en'].flatMap((locale) => {
		const display = new Intl.DisplayNames(locale, { type: 'region', fallback: 'none' });
		return codes.flatMap((code) => display.of(code) ?? []);
	});
	const escaped = names.map((name) => name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
	return new RegExp(`(?:^|\\P{L})(?:${[...escaped, ...more].join('|')})`, 'iu');
}
const EEA_RE = countriesRe(EEA.split(' '));
const THIRD_COUNTRY_RE = countriesRe(
	REGIONS.filter((code) => !NO_THIRD_COUNTRY.has(code)),
	'USA?(?!\\p{L})',
	'UK(?!\\p{L})',
	'Amerika',
	'America',
	'England',
	'Großbritannien',
	'Hongkong',
	'Hong Kong'
);

const staysInEea = (quote: string) =>
	EEA_RE.test(quote) && !THIRD_COUNTRY_RE.test(quote) && !/außerhalb|outside/i.test(quote);

/** kinds of data the model adds although the passage names nothing of the sort */
const NAMED_IN_PASSAGE: Record<string, RegExp> = {
	bild: /foto|\bbild|(?:pass|licht|röntgen|stand)bild|video|kamera|film|tonauf|aufnahme|aufzeichn|mitschnitt|photo|image|picture|camera|recording/i
};

/** fields that restate the text: a word of their own there is an invention */
const RESTATED = new Set([
	'datenkategorien_details',
	'empfaenger_details',
	'drittland_details',
	'loeschfristen'
]);

const plain = (text: string) =>
	text
		.toLowerCase()
		.replace(/\p{L}+/gu, (word) => NUMBER_WORDS.get(word) ?? word)
		.normalize('NFD')
		.replace(/\p{M}/gu, '');

const FILLER = new Set(
	plain(
		'der die das den dem des und oder nach von vom bei für mit aus the and for from after'
	).split(' ')
);

/** whether every word and number of the value stands in the passage, whatever its ending */
function isRestated(value: string, quote: string): boolean {
	const passage = plain(quote);
	const words = plain(value).match(/\p{L}{3,}|\d+/gu) ?? [];
	return words.every((word) =>
		/\d/.test(word)
			? new RegExp(`(?:^|\\D)${word}(?!\\d)`).test(passage)
			: FILLER.has(word) || passage.includes(word.slice(0, Math.max(3, word.length - 2)))
	);
}

/**
 * a last check against the passage: what it contradicts or does not name is
 * left out, and where the wording adds to it the passage itself is suggested
 */
export function supported(suggestion: Suggestion): Suggestion | null {
	const { field, value } = suggestion;
	const quote = suggestion.quote ?? '';
	if (field === 'drittland' && value === 'false' && !SPEAKS_OF_TRANSFER_RE.test(quote)) return null;
	if (field === 'drittland' && value === 'true' && staysInEea(quote)) return null;
	if (field === 'drittland_details' && staysInEea(quote)) return null;

	if (field === 'datenkategorien' && Array.isArray(value)) {
		const named = value.filter((kind) => NAMED_IN_PASSAGE[kind]?.test(quote) ?? true);
		return named.length > 0 ? { ...suggestion, value: named } : null;
	}
	return RESTATED.has(field) && quote && !isRestated(String(value), quote)
		? { ...suggestion, value: quote }
		: suggestion;
}

/** about four pages: what the local model holds at once with the questions and its answer */
export const MAX_DESCRIPTION_CHARS = 12_000;

export const LOCAL_INTRO =
	'Du liest, wie ein Fachbereich eine Verarbeitung personenbezogener Daten mit eigenen Worten beschreibt, und füllst damit Felder im Verzeichnis von Verarbeitungstätigkeiten aus.';

export const SYSTEM = `You read how a department describes one processing of personal data in its own words, and fill in fields of the record of processing activities (Art. 30 GDPR).
For each field the text answers, give "value", "where" (the heading or section; null if unknown) and "quote".
"quote" is one passage copied word for word from the text that backs the answer, at most 300 characters, without changes, ellipses or added words.
Values: for yes/no questions "ja" or "nein"; for choice questions the listed values only, as a list; for text a short factual statement in the language of the text, adding nothing.
Leave out every field the text does not answer: silence is not "nein". Never answer from general knowledge, only from this text.
Answer with JSON only, no code fence: {"<id>": {"value": …, "where": …, "quote": …}, …}`;

export function suggestionsFrom(reply: string, document: string): Suggestion[] | null {
	const suggestions = readSuggestions(POINTS, reply, document, { negativeBacked: false });
	return suggestions && suggestions.flatMap((suggestion) => supported(suggestion) ?? []);
}
