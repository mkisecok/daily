/**
 * reading an internal report of a data breach into an entry: what happened,
 * whose data and how many, and what was done. The risk, whether the data was
 * unintelligible to others (Art. 34(3)(a)) and whether to notify are
 * judgements and stay with the user.
 */
import {
	groundedMoment,
	isRestated,
	namesNumber,
	sentLine,
	timesIn,
	withoutSentLine
} from '../_shared/grounding.js';
import { sentencesOf } from '../_shared/local-reading.js';
import {
	choicePoint,
	readingSystem,
	readSuggestions,
	type Point,
	type Suggestion
} from '../_shared/reading.js';
import { definition } from './definition.js';

const text = (id: string, ask: string, mentions?: RegExp): Point => ({
	id,
	kind: 'text',
	ask,
	mentions
});

/** in German, since the small local model reads the mostly German texts better that way */
const QUESTIONS: Point[] = [
	text(
		'bezeichnung',
		'Kurzer Name des Vorfalls, zwei bis fünf Wörter, ohne Namen von Personen, z. B. „Fehlversand Kundenliste“.'
	),
	{
		id: 'kenntnis',
		kind: 'datetime',
		ask: 'Wann jemand im Unternehmen den Vorfall bemerkt oder davon erfahren hat, mit Uhrzeit. Form: JJJJ-MM-TTTHH:MM. Bei „heute“ oder „gestern“ rechne vom Datum der Nachricht aus und nenne beide Sätze. Nicht wann es geschah und nicht wann die Nachricht gesendet wurde.'
	},
	text(
		'entdeckt_durch',
		'Wer den Vorfall bemerkt oder gemeldet hat: Abteilung, Stelle oder Rolle.'
	),
	text(
		'beschreibung',
		'Was geschehen ist, in zwei bis vier Sätzen, ohne Namen von Privatpersonen.'
	),
	choicePoint(
		definition,
		'art',
		'Was mit den Daten geschehen ist.',
		' Jemand Fremdes hat sie bekommen, gesehen oder könnte sie sehen, auch bei Verlust oder Diebstahl eines Geräts = vertraulichkeit; Daten verändert = integritaet; Daten sind weg, gelöscht oder nicht mehr erreichbar = verfuegbarkeit.'
	),
	{
		id: 'auftragsverarbeiter',
		kind: 'boolean',
		ask: 'Ob der Vorfall bei einem Dienstleister geschah, der Daten für das Unternehmen verarbeitet. ja nur, wenn der Text es sagt.',
		// a provider that helps to repair something had no breach of its own
		mentions:
			/(?:bei|beim|von|vom|at|by) (?:\p{L}+ ){0,3}\p{L}*(?:dienstleist|anbieter|auftragsverarbeit|provider|processor|vendor|hoster|rechenzentr|agentur|supplier)|(?:dienstleist|anbieter|auftragsverarbeit|provider|processor|vendor|hoster|rechenzentr|agentur|supplier).*(?:gemeldet|mitgeteilt|informiert|betroffen|angegriffen|told|informed|notified|reported|\bhit\b|affected)/iu
	},
	choicePoint(
		definition,
		'datenkategorien',
		'Alle Arten von Daten, die betroffen sind und die der Text nennt.',
		' Name, Anschrift, E-Mail, Telefon = identifikation; Passwort = zugang; Gehalt, IBAN, Kreditkarte = finanz; Personalausweis, Sozialversicherungsnummer = ausweis; Gesundheit, Religion, Gewerkschaft = art9; Vorstrafen = art10.'
	),
	{
		id: 'anzahl_betroffene',
		kind: 'number',
		ask: 'Wie viele Personen betroffen sind, als Zahl. Nur wenn der Text eine Zahl von Personen nennt.'
	},
	{
		id: 'anzahl_datensaetze',
		kind: 'number',
		ask: 'Wie viele Datensätze oder Dokumente betroffen sind, als Zahl. Nur wenn der Text diese Zahl nennt.'
	},
	choicePoint(definition, 'gruppen', 'Wessen Daten betroffen sind.'),
	text('massnahmen', 'Was schon unternommen wurde oder geplant ist. Alle genannten Schritte.'),
	text(
		'ursache',
		'Wodurch es dazu kam, nur wenn der Text einen Grund nennt.',
		/weil|wegen|durch|grund|ursache|versehen|fehler|verwechs|falsch|because|due to|cause|mistake|error|wrong/i
	)
];

/** left free to skip, the small model left out up to half of what the report says */
export const POINTS = QUESTIONS.map((point): Point => ({
	...point,
	always: point.id !== 'ursache'
}));

/** a kind of data that turns the assessment needs a passage that names it */
const NAMED_IN_PASSAGE: Record<string, RegExp> = {
	identifikation:
		/name|anschrift|adress|e-?mail|telefon|kontakt|geburt|akte|liste|address|phone|contact|birth|list/i,
	zugang: /passw|kennw|zugangsdaten|login|\bPIN\b|credential/i,
	finanz:
		/bank|iban|konto|gehalt|gehält|lohn|kredit|zahlung|rechnung|steuer|payment|salar|account|card|invoice/i,
	ausweis:
		/ausweis|reisepass|sozialversicherung|versicherungsnummer|führerschein|passport|social security|\bID\b/i,
	standort: /standort|\bGPS\b|position|bewegung|chat|e-?mail|nachricht|telefonat|location|message/i,
	art9: /gesund|krank|diagnos|patient|befund|attest|medi[kz]|behinder|schwanger|religi|konfession|gewerkschaft|ethni|herkunft|sexu|politi|biometr|genet|health|sick|disab|union/i,
	art10: /straf|vorstrafe|verurteil|delikt|crimin|convict|offence/i
};

/**
 * when the breach became known. The 72 hours run from the minute, so a day
 * without a time is not enough, and the time the report was sent is too
 * late. "Heute um 8:40" takes its day from the line that says when it was sent.
 */
function awareness(suggestion: Suggestion, document: string): Suggestion | null {
	const quote = suggestion.quote ?? '';
	const sent = sentLine(document);
	const isRelative = /heute|gestern|today|yesterday|this morning|last night/i.test(quote);
	const passage = isRelative && sent && !quote.includes(sent) ? `${sent} … ${quote}` : quote;
	const [day, time] = String(suggestion.value).split('T');
	const times = timesIn(withoutSentLine(quote));
	const known = times.includes(time) ? time : times.length === 1 ? times[0] : null;
	const moment = known && groundedMoment(`${day}T${known}`, passage);
	return moment ? { ...suggestion, value: `${moment.date}T${known}`, quote: passage } : null;
}

const RECORDS = 'datens[aä]tz|dokument|dateien|akten|einträge|zeilen|records|files|rows|entries';
const COUNTED_RECORDS_RE = new RegExp(
	`[\\d.,]+\\s+(?:\\p{L}+\\s+)?\\p{L}*(?:${RECORDS})\\p{L}*`,
	'giu'
);

/** a number with the sentence that names it; the model often finds it but cites the sentence after */
function counted(suggestion: Suggestion, document: string): Suggestion | null {
	const isPeople = suggestion.field === 'anzahl_betroffene';
	const quote = [suggestion.quote ?? '', ...sentencesOf(document)].find((passage) =>
		namesNumber(
			Number(suggestion.value),
			isPeople
				? passage.replace(COUNTED_RECORDS_RE, ' ')
				: (passage.match(COUNTED_RECORDS_RE) ?? []).join(' ')
		)
	);
	return quote ? { ...suggestion, quote } : null;
}

function supported(suggestion: Suggestion, document: string): Suggestion | null {
	const { field, value } = suggestion;
	const quote = suggestion.quote ?? '';
	switch (field) {
		case 'kenntnis':
			return awareness(suggestion, document);
		case 'anzahl_betroffene':
		case 'anzahl_datensaetze':
			return counted(suggestion, document);
		case 'auftragsverarbeiter':
			return value === 'true' ? suggestion : null;
		case 'datenkategorien': {
			const named = [value]
				.flat()
				.filter((kind) => kind !== 'sonstige')
				.filter((kind) => NAMED_IN_PASSAGE[String(kind)]?.test(quote) ?? true);
			return named.length > 0 ? { ...suggestion, value: named as string[] } : null;
		}
		case 'entdeckt_durch':
			return isRestated(String(value), quote) ? suggestion : null;
		case 'massnahmen':
			return isRestated(String(value), quote) ? suggestion : { ...suggestion, value: quote };
		default:
			return suggestion;
	}
}

export const check = (suggestions: Suggestion[], document: string): Suggestion[] =>
	suggestions.flatMap((suggestion) => supported(suggestion, document) ?? []);

/** about four pages: what the local model holds at once with the questions and its answer */
export const MAX_REPORT_CHARS = 12_000;

export const LOCAL_INTRO =
	'Du liest, wie jemand im Unternehmen einen Vorfall mit personenbezogenen Daten meldet, und füllst damit Felder eines Eintrags aus.';

export const SYSTEM = readingSystem(
	'You read how someone in an organisation reports an incident with personal data and fill in fields of the breach register (Art. 33(5) GDPR).'
);

export function suggestionsFrom(reply: string, document: string): Suggestion[] | null {
	const suggestions = readSuggestions(POINTS, reply, document, { negativeBacked: false });
	return suggestions && check(suggestions, document);
}
