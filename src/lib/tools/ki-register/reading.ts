/**
 * reading a vendor's product description or documentation into an entry of
 * the AI register. Only facts a document can state are asked for: what the
 * system is, who makes it, which model it uses and which data it handles.
 * The organisation's role, the people responsible and the risk class stay
 * with the user and the Risikoklassifizierung.
 */
import { readSuggestions, type Point, type Suggestion } from '../_shared/reading.js';

export const POINTS: Point[] = [
	{ id: 'name', kind: 'text', ask: 'Name of the AI system or product.' },
	{
		id: 'zweck',
		kind: 'text',
		ask: 'What the system is used for, by whom, and whom its outputs affect, in two or three sentences of the document’s own facts.'
	},
	{ id: 'anbieter', kind: 'text', ask: 'Provider: the company that develops or sells the system.' },
	{ id: 'modell', kind: 'text', ask: 'The AI model and version the system uses.' },
	{
		id: 'gpai',
		kind: 'boolean',
		ask: 'Is the system built on a general-purpose AI model, such as a large language model offered for many tasks?'
	},
	{ id: 'personenbezug', kind: 'boolean', ask: 'Does the system process personal data?' },
	{
		id: 'datenkategorien',
		kind: 'multiselect',
		values: [
			'stammdaten',
			'beschaeftigte',
			'kunden',
			'nutzung',
			'art9',
			'biometrie',
			'minderjaehrige'
		],
		ask: 'Which kinds of personal data it processes: stammdaten (names, contact details), beschaeftigte (employee data), kunden (customer and contract data), nutzung (usage and log data), art9 (health, religion, union membership and other special categories), biometrie (biometric data), minderjaehrige (data of minors).'
	}
];

export const SYSTEM = `You read a product description or documentation of an AI system and answer fixed questions about it for the deployer's AI register.
For each question give "value", "where" (the heading or section; null if unknown) and "quote".
"quote" is one passage copied word for word from the document that shows the answer, at most 300 characters, without changes, ellipses or added words.
Values: for yes/no questions "ja" or "nein"; for choice questions the listed values; for names and descriptions the text.
If the document does not say, use null as value: silence is not "nein". Never answer from general knowledge about the product or vendor, only from this text.
Answer with JSON only, no code fence: {"<id>": {"value": …, "where": …, "quote": …}, …}`;

/** a document may say nothing about a point; a "no" needs a quote here too */
export function suggestionsFrom(reply: string, document: string): Suggestion[] | null {
	return readSuggestions(POINTS, reply, document, { negativeBacked: false });
}
