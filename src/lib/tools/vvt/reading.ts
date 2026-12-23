/**
 * reading how a department describes a processing activity, such as in an
 * e-mail, into an entry of the record. Only facts a department can state are
 * asked for. The role, the legal bases, where the data comes from (Art. 13 or
 * 14) and the DPIA decision are legal judgements and stay with the user.
 */
import { fieldById } from '../../records/validate.js';
import { readSuggestions, type Point, type Suggestion } from '../_shared/reading.js';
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

export const isSupported = (suggestion: Suggestion) =>
	suggestion.field !== 'drittland' ||
	suggestion.value !== 'false' ||
	SPEAKS_OF_TRANSFER_RE.test(suggestion.quote ?? '');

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
	return suggestions && suggestions.filter(isSupported);
}
