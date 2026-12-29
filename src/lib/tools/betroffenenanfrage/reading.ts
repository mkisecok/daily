/**
 * reading the message of a data subject into an entry: when and how it came
 * in, which rights it invokes and what the person wants. Whether the person
 * is who they say, and whether the request is justified, stay with the user.
 */
import { receiptIn } from '../_shared/grounding.js';
import { readingSystem, readSuggestions, type Point, type Suggestion } from '../_shared/reading.js';
import { RIGHTS } from './definition.js';

/**
 * by right: what a person writes who invokes it, and what the sentence has
 * to speak of. Asked for a list of rights, the small model named the first
 * one only, so each right is a question of its own.
 */
const SIGNS: Record<(typeof RIGHTS)[number], [ask: string, mentions: RegExp]> = {
	auskunft: [
		'Will die Person wissen, welche Daten über sie gespeichert sind, woher sie stammen oder wer sie bekommt, oder will sie eine Kopie?',
		/auskunft|kopie|welche|was .*(?:wissen|gespeichert|haben)|woher|an wen|access|copy|which|what|where .*from|\b15\b/i
	],
	berichtigung: [
		'Sagt die Person, dass Daten falsch oder veraltet sind, und will sie geändert haben?',
		/berichtig|korrig|falsch|änder|aktualisier|stimm|richtig|veraltet|neue|umgezogen|correct|wrong|rectif|updat|\b16\b/i
	],
	loeschung: [
		'Will die Person, dass ihre Daten oder ihr Konto gelöscht werden?',
		/lösch|entfern|vernicht|vergess|delet|eras|remov|forg[eo]t|\b17\b/i
	],
	einschraenkung: [
		'Will die Person, dass ihre Daten vorerst oder bis etwas geklärt ist nicht verwendet, also gesperrt werden?',
		/einschränk|sperr|vorerst|solange|bis (?:zur|das|die|sie)|restrict|block|\b18\b/i
	],
	uebertragbarkeit: [
		'Will die Person ihre Daten in einem maschinenlesbaren Format mitnehmen oder an einen anderen Anbieter übertragen lassen?',
		/übertrag|maschinenlesbar|format|export|mitnehmen|portab|transfer|\bcsv\b|\bjson\b|\b20\b/i
	],
	widerspruch: [
		'Widerspricht die Person einer Verarbeitung, zum Beispiel weil sie keine Werbung oder keine Anrufe mehr will?',
		/widersp|werbung|werbe|object|marketing|advert|keine .*(?:mails|post|briefe|anrufe|newsletter)|nicht (?:mehr|länger|weiter|einverstanden)|no longer|stop|profil|\b21\b/i
	],
	art22: [
		'Wehrt sich die Person gegen eine Entscheidung, die ein Computer automatisch getroffen hat, oder will sie, dass ein Mensch neu entscheidet?',
		/automat|algorithm|computer|maschin|scor|mensch|human|machine|\b22\b/i
	],
	widerruf: [
		'Zieht die Person eine Einwilligung zurück, die sie früher gegeben hat?',
		/einwillig|zustimmung|zugestimmt|widerruf|erlaub|consent|withdraw|permission/i
	]
};

const RIGHT = 'recht_';

/** in German, since the small local model reads the mostly German texts better that way */
export const POINTS: Point[] = [
	...RIGHTS.map((right): Point => ({
		id: `${RIGHT}${right}`,
		kind: 'boolean',
		ask: `${SIGNS[right][0]} ja nur, wenn der Text es sagt.`,
		mentions: SIGNS[right][1],
		always: true
	})),
	{
		id: 'anliegen',
		kind: 'text',
		ask: 'Was die Person will und worum es geht, in zwei, drei Sätzen. Schreibe „Die Person“ statt ihres Namens.'
	}
];

const EMAIL_RE = /^[ \t>*]*(?:von|from|an|to|betreff|subject)[*]?:\s*\S/im;

/** when and how the message came in, which its header says plainly enough to need no model */
function receiptOf(document: string): Suggestion[] {
	const receipt = receiptIn(document);
	const header = document.match(EMAIL_RE);
	const base = { where: null, backed: true };
	return [
		// the period counts days, so a note of receipt without a time will do
		...(receipt
			? [
					{
						...base,
						field: 'eingang',
						value: `${receipt.date}T${receipt.time ?? '00:00'}`,
						quote: receipt.line
					}
				]
			: []),
		...(header
			? [{ ...base, field: 'kanal', value: 'email', quote: lineAt(document, header.index!) }]
			: [])
	];
}

const lineAt = (text: string, index: number) => text.slice(index).trimStart().split('\n')[0].trim();

/** each right the person invokes, to be ticked on its own */
const rightOf = (suggestion: Suggestion): Suggestion[] =>
	suggestion.value === 'true'
		? [
				{
					...suggestion,
					field: 'rechte',
					value: [suggestion.field.slice(RIGHT.length)],
					adds: true
				}
			]
		: [];

export const check = (suggestions: Suggestion[], document: string): Suggestion[] => [
	...receiptOf(document),
	...suggestions.flatMap((suggestion) =>
		suggestion.field.startsWith(RIGHT) ? rightOf(suggestion) : suggestion
	)
];

/** about four pages: what the local model holds at once with the questions and its answer */
export const MAX_REQUEST_CHARS = 12_000;

export const LOCAL_INTRO =
	'Du liest die Nachricht einer Person an ein Unternehmen, in der es um ihre personenbezogenen Daten geht, und füllst damit Felder eines Eintrags aus. Eine Person kann mehrere Rechte zugleich geltend machen; prüfe jedes Feld „recht_…“ einzeln.';

export const SYSTEM = readingSystem(
	'You read the message of a person to an organisation about their personal data (Art. 12, 15 to 22 GDPR) and fill in fields of the register of requests. One message may invoke several rights; check every "recht_…" field on its own.'
);

export function suggestionsFrom(reply: string, document: string): Suggestion[] | null {
	const suggestions = readSuggestions(POINTS, reply, document, { negativeBacked: false });
	return suggestions && check(suggestions, document);
}
