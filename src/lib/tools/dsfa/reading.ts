/**
 * reading an existing DPIA, such as one written in Word before Daily, into
 * a DSFA entry. Asked in three parts so each answer stays short: the
 * processing as described, the assessment of necessity and lawfulness, and
 * the risks per protection goal with their measures. Only what a document
 * states is asked; the ratings, the decision and the sign-off stay with the
 * people responsible, because the scale and the facts may have changed.
 */
import { readSuggestions, type Point, type Suggestion } from '../_shared/reading.js';
import { LEGAL_BASES } from '../vvt/definition.js';

export const SYSTEM = `You read a data protection impact assessment (DPIA, Art. 35 GDPR) or a draft of one, and answer fixed questions about it.
For each question the document answers, give "value", "where" (the section or page, e.g. "3.2" or "page 4"; null if unknown) and "quote".
"quote" is one passage copied word for word from the document that backs the answer, at most 300 characters, without changes, ellipses or added words.
Values: for yes/no questions "ja" or "nein"; for choice questions any of the listed values; for text questions a faithful summary of what the document says, in the document's language, at most 1200 characters, adding nothing.
Leave out every question the document does not answer; never answer from general knowledge or from what DPIAs usually say, only from this text.
Answer with JSON only, no code fence: {"<id>": {"value": …, "where": …, "quote": …}, …}`;

/** longest document sent; about 20 pages, since it is sent once per part */
export const MAX_DSFA_CHARS = 60_000;

const text = (id: string, ask: string): Point => ({ id, kind: 'text', ask });
const yesNo = (id: string, ask: string): Point => ({ id, kind: 'boolean', ask });

/** the risk sections of the entry by their field prefix, with the goal they protect */
const GOALS: [string, string][] = [
	['vertraulichkeit', 'confidentiality'],
	['integritaet', 'integrity'],
	['verfuegbarkeit', 'availability'],
	['datenminimierung', 'data minimisation'],
	['zweck', 'unlinkability and purpose limitation'],
	['transparenz', 'transparency'],
	['rechte', 'intervenability (data subject rights)']
];

export const PARTS: Record<string, Point[]> = {
	vorhaben: [
		text('bezeichnung', 'Name of the processing operation assessed.'),
		text('fachbereich', 'The department or unit responsible for the processing.'),
		text('anlass', 'Why the DPIA was carried out.'),
		text('umfang', 'What the assessment covers and what it leaves out.'),
		text(
			'verarbeitung',
			'Systematic description of the processing: what happens to which data, step by step (Art. 35(7)(a)).'
		),
		text('ausmass', 'Scale and circumstances: how many people, how much data, how long, where.'),
		text('zugriffe', 'Who has access, and the interfaces and systems involved.'),
		text('zwecke', 'Purposes of the processing and any legitimate interests pursued.'),
		text('akteure', 'The actors involved and the data subjects concerned.'),
		yesNo(
			'neue_technologien',
			'Does the processing use new technologies or new organisational solutions?'
		),
		text(
			'neue_technologien_details',
			'Which new technologies or solutions, and what is new about them.'
		),
		yesNo(
			'schutzbeduerftig',
			'Are especially vulnerable people affected, such as children, employees or patients?'
		),
		text('team', 'Who carried out the assessment.')
	],
	bewertung: [
		text('notwendigkeit', 'Why the processing is necessary for its purposes (Art. 35(7)(b)).'),
		text(
			'verhaeltnismaessigkeit',
			'Why the processing is proportionate to its purposes (Art. 35(7)(b)).'
		),
		{
			id: 'rechtsgrundlagen',
			kind: 'multiselect',
			values: LEGAL_BASES.map((basis) => basis.value),
			ask: `The legal bases relied on. Values: ${LEGAL_BASES.map((b) => `${b.value} = ${b.label.en}`).join('; ')}.`
		},
		text('rechtsgrundlagen_details', 'The legal bases in detail, with the provisions named.'),
		yesNo(
			'besondere_kategorien',
			'Are special categories of data (Art. 9) or data on criminal offences (Art. 10) processed?'
		),
		text('art9_ausnahme', 'The exception from the prohibition in Art. 9(2) relied on.'),
		yesNo(
			'automatisiert',
			'Is there automated decision-making with legal or similarly significant effect (Art. 22)?'
		),
		text('art22_garantien', 'The exception under Art. 22(2) and the safeguards.'),
		text('verhaltensregeln', 'Approved codes of conduct taken into account (Art. 35(8)).'),
		text('dsb', 'The advice of the data protection officer (Art. 35(2)).'),
		text('dsb_umsetzung', 'How the advice of the data protection officer was dealt with.'),
		text('standpunkt', 'The views of the data subjects or their representatives (Art. 35(9)).')
	],
	risiken: [
		...GOALS.flatMap(([id, goal]) => [
			text(
				`${id}_beschreibung`,
				`Risks to ${goal}: what harm can the data subjects suffer, through which event.`
			),
			text(`${id}_massnahmen`, `Measures against the risks to ${goal} (Art. 35(7)(d)).`)
		]),
		text('restrisiko', 'How the remaining risks are dealt with.'),
		text('massnahmenplan', 'The plan for implementing the measures: what, who, by when.')
	]
};

export const PART_IDS = Object.keys(PARTS);

export function pointsFor(part?: string): Point[] | null {
	return part && part in PARTS ? PARTS[part] : null;
}

/** a "no" needs a quote as well: a DPIA may simply not mention a point */
export function suggestionsFrom(
	reply: string,
	document: string,
	points: Point[]
): Suggestion[] | null {
	return readSuggestions(points, reply, document, { negativeBacked: false });
}
