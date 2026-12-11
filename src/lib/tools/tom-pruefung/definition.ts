import { checkFields } from '../../records/checks.js';
import type {
	FieldDef,
	FieldSection,
	RecordData,
	RecordToolDefinition
} from '../../records/types.js';
import type { Localized } from '../types.js';
import { groupTitle, questionHelp, questionText } from './questions.en.js';
import { SECTIONS, type Section } from './questions.js';

const L = (de: string, en: string): Localized => ({ de, en });

/** how many questions of their own a user can add to each section */
export const OWN_SLOTS = 5;

/** the field id of a source question, e.g. `q_101_1` for 101.1 */
export const questionId = (ref: string) => `q_${ref.replaceAll('.', '_')}`;
/** the field holding the wording of an own question */
export const ownTextId = (section: string, n: number) => `s${section}_eigen_${n}`;
/** the answer field of an own question */
export const ownId = (section: string, n: number) => `${ownTextId(section, n)}_a`;
/** the recommendations for one section */
export const adviceId = (section: string) => `s${section}_empfehlung`;

const NOTE = L('Umsetzung und Nachweis', 'Implementation and evidence');
const CHANGED = L(
	'Wortlaut gegenüber der Vorlage aktualisiert.',
	'Wording updated from the source.'
);
/**
 * the example's answers: a review that is mostly done, each section with its
 * own pattern of yes (j), partly (t), no (n), not applicable (e) and open (o),
 * repeated over its questions; resilience is still largely open
 */
const PATTERNS: Record<string, string> = {
	'01': 'jjjtjjjjnjjj',
	'02': 'jjtjjjejj',
	'03': 'jtnjtjo',
	'04': 'jjjjjjjt',
	'05': 'jjjtjjnjjjjjtjje',
	'06': 'jjtjj',
	'07': 'jjjnjtjj',
	'08': 'jtjoooooo',
	'09': 'jeeejjjjee'
};
const ANSWER: Record<string, string> = { j: 'ja', t: 'teilweise', n: 'nein', e: 'entfaellt' };

function exampleAnswers(): RecordData {
	return Object.fromEntries(
		SECTIONS.flatMap((section) => {
			const pattern = PATTERNS[section.id];
			return section.groups
				.flatMap((group) => group.questions)
				.flatMap((question, index) => {
					const answer = ANSWER[pattern[index % pattern.length]];
					return answer ? [[questionId(question.ref), answer]] : [];
				});
		})
	);
}

const filled = (data: RecordData, id: string) => {
	const value = data[id];
	return typeof value === 'string' && value.trim() !== '';
};

/** the source questions of a section, each under its numbered sub-area */
function sourceFields(section: Section): FieldDef[] {
	const numbered = (ref: string, words: Localized) => L(`${ref} ${words.de}`, `${ref} ${words.en}`);
	return section.groups.flatMap((group) =>
		group.questions.flatMap((question, index) => {
			const lead = question.help ? questionHelp(question.help) : undefined;
			return checkFields({
				id: questionId(question.ref),
				label: numbered(question.ref, questionText(question)),
				help: lead
					? question.changed
						? L(`${lead.de} ${CHANGED.de}`, `${lead.en} ${CHANGED.en}`)
						: lead
					: question.changed
						? CHANGED
						: undefined,
				partial: true,
				numbered: true,
				noteLabel: NOTE,
				heading: index === 0 ? numbered(group.ref, groupTitle(group)) : undefined
			});
		})
	);
}

/**
 * room for questions the case needs: a slot shows once the one before it is
 * written, and its answer once its wording is
 */
function ownFields(section: Section): FieldDef[] {
	return Array.from({ length: OWN_SLOTS }, (_, index) => {
		const n = index + 1;
		const text = ownTextId(section.id, n);
		return [
			{
				id: text,
				type: 'text' as const,
				label: L(`Eigene Frage ${n}`, `Own question ${n}`),
				help:
					n === 1
						? L(
								'Eine Frage, die dieser Fall braucht und die Vorlage nicht stellt. Sie zählt in der Auswertung mit; die nächste Zeile erscheint, sobald diese ausgefüllt ist.',
								'A question this case needs that the source does not ask. It counts in the evaluation; the next line appears once this one is filled in.'
							)
						: undefined,
				heading: n === 1 ? L('Eigene Fragen', 'Own questions') : undefined,
				when: n === 1 ? undefined : (data: RecordData) => filled(data, ownTextId(section.id, n - 1))
			},
			...checkFields({
				id: ownId(section.id, n),
				label: L(`Antwort auf eigene Frage ${n}`, `Answer to own question ${n}`),
				labelFrom: text,
				partial: true,
				noteLabel: NOTE,
				when: (data) => filled(data, text)
			})
		];
	}).flat();
}

function questionSection(section: Section): FieldSection {
	return {
		id: `s${section.id}`,
		title: L(`${section.id} ${section.title.de}`, `${section.id} ${section.title.en}`),
		fields: [
			...sourceFields(section),
			...ownFields(section),
			{
				id: adviceId(section.id),
				type: 'textarea',
				label: L('Empfehlungen zu diesem Abschnitt', 'Recommendations for this section'),
				help: L(
					'Was der Auftragnehmer oder die eigene Stelle ändern sollte, mit Bezug auf die Nummern der Fragen.',
					'What the processor or your own organisation should change, referring to the question numbers.'
				)
			}
		]
	};
}

export const definition: RecordToolDefinition = {
	slug: 'tom-pruefung',
	version: 1,
	intro: L(
		'Prüft die technischen und organisatorischen Maßnahmen nach Art. 32 DS-GVO, vor dem Vertrag mit einem Auftragsverarbeiter (Art. 28 Abs. 1) und im laufenden Auftrag. Die Fragen sind Anregungen: unpassende auf „Entfällt“ setzen, fehlende als eigene Frage ergänzen. Zu jeder Antwort gehört, wie die Maßnahme umgesetzt ist oder wo der Nachweis liegt. Fragen nach der „Checkliste zur Abbildung der Anforderungen bzgl. der Sicherheit der Verarbeitung entsprechend Art. 32 DS-GVO“ der GMDS-Arbeitsgruppe „Datenschutz und IT-Sicherheit im Gesundheitswesen“ (DIG), lizenziert unter CC BY-SA 4.0 (creativecommons.org/licenses/by-sa/4.0); geändert: veraltete Rechtsverweise aktualisiert, Platzhalter entfernt, ins Englische übersetzt. Die geänderte Fragensammlung steht unter derselben Lizenz.',
		'Reviews the technical and organisational measures under Art. 32 GDPR, before the contract with a processor (Art. 28(1)) and during the engagement. The questions are suggestions: set those that do not fit to “not applicable”, add missing ones as your own. Each answer needs how the measure is implemented or where the evidence is. Questions after the “Checkliste zur Abbildung der Anforderungen bzgl. der Sicherheit der Verarbeitung entsprechend Art. 32 DS-GVO” of the GMDS working group “Datenschutz und IT-Sicherheit im Gesundheitswesen” (DIG), licensed CC BY-SA 4.0 (creativecommons.org/licenses/by-sa/4.0); changed: outdated legal references updated, placeholders removed, translated into English. The changed question set is shared under the same licence; the German wording is the reference.'
	),
	sources: [
		{ law: 'DSGVO', ref: 'Art. 32' },
		{ law: 'DSGVO', ref: 'Art. 28 Abs. 1' },
		{ law: 'DSGVO', ref: 'Art. 5 Abs. 2' }
	],
	titleField: 'auftragnehmer',
	sections: [
		{
			id: 'pruefung',
			title: L('Prüfung', 'Review'),
			columns: 2,
			fields: [
				{
					id: 'auftragnehmer',
					type: 'text',
					label: L('Geprüfte Stelle', 'Organisation reviewed'),
					help: L(
						'Der Auftragsverarbeiter oder die eigene Organisation, deren Maßnahmen geprüft werden.',
						'The processor, or your own organisation, whose measures are reviewed.'
					),
					required: true,
					listColumn: true
				},
				{
					id: 'rolle',
					type: 'select',
					label: L('Sicht', 'Perspective'),
					help: L(
						'Manche Fragen sind zweimal zu beantworten: einmal für den Verantwortlichen, einmal für den Auftragsverarbeiter, etwa bei Fernwartung. Dann je Sicht einen Eintrag anlegen.',
						'Some questions need answering twice: once for the controller, once for the processor, e.g. for remote maintenance. Then create one entry per perspective.'
					),
					options: [
						{ value: 'auftragsverarbeiter', label: L('Auftragsverarbeiter', 'Processor') },
						{
							value: 'verantwortlicher',
							label: L('Eigene Organisation (Verantwortlicher)', 'Own organisation (controller)')
						}
					],
					listColumn: true
				},
				{
					id: 'anlass',
					type: 'select',
					label: L('Anlass', 'Occasion'),
					options: [
						{
							value: 'auswahl',
							label: L('Auswahl vor Vertragsschluss', 'Selection before the contract')
						},
						{
							value: 'laufend',
							label: L('Prüfung im laufenden Auftrag', 'Review during the engagement')
						},
						{ value: 'wiederholung', label: L('Wiederholungsprüfung', 'Follow-up review') }
					],
					cite: { law: 'DSGVO', ref: 'Art. 28 Abs. 1, Abs. 3 lit. h' }
				},
				{
					id: 'datum',
					type: 'date',
					label: L('Geprüft am', 'Reviewed on'),
					listColumn: true
				},
				{
					id: 'verarbeitung',
					type: 'textarea',
					label: L('Verarbeitung', 'Processing'),
					help: L(
						'Welche Verarbeitung und welche Daten die Prüfung betrifft. Die Fragen müssen zu ihr passen, sonst trägt der Nachweis nicht (Art. 32 Abs. 3 und Art. 5 Abs. 2).',
						'Which processing and which data the review covers. The questions must fit it, otherwise the evidence does not hold (Art. 32(3) and Art. 5(2)).'
					)
				},
				{
					id: 'pruefer',
					type: 'text',
					label: L('Geprüft von', 'Reviewed by')
				},
				{
					id: 'audit',
					type: 'reference',
					tool: 'auditprogramm',
					label: L('Audit', 'Audit'),
					help: L(
						'Wenn die Prüfung Teil eines geplanten Audits ist.',
						'If the review is part of a planned audit.'
					)
				},
				{
					id: 'ziel',
					type: 'number',
					label: L('Ziel-Erfüllungsgrad', 'Target fulfilment'),
					unit: L('%', '%'),
					min: 0,
					integer: true,
					help: L(
						'Ab welchem Anteil erfüllter Fragen ein Abschnitt als ausreichend gilt; ohne Angabe 80 %. Die Auswertung zeigt jeden Abschnitt darunter.',
						'From which share of questions met a section counts as sufficient; 80 % when empty. The evaluation shows every section below it.'
					)
				}
			]
		},
		...SECTIONS.map(questionSection),
		{
			id: 'ergebnis',
			title: L('Ergebnis', 'Result'),
			fields: [
				{
					id: 'gesamturteil',
					type: 'textarea',
					label: L('Gesamturteil', 'Overall conclusion'),
					help: L(
						'Ob die Maßnahmen dem Risiko angemessen sind, in Zahlen und Fakten, z. B. „12 von 17 Vertraulichkeitsfragen erfüllt“.',
						'Whether the measures fit the risk, in figures and facts, e.g. “12 of 17 confidentiality questions met”.'
					),
					cite: { law: 'DSGVO', ref: 'Art. 32 Abs. 1' }
				},
				{
					id: 'naechste_pruefung',
					type: 'date',
					label: L('Nächste Prüfung', 'Next review'),
					help: L(
						'Art. 32 Abs. 1 lit. d verlangt ein Verfahren zur regelmäßigen Überprüfung der Maßnahmen.',
						'Art. 32(1)(d) requires a process for regularly reviewing the measures.'
					),
					cite: { law: 'DSGVO', ref: 'Art. 32 Abs. 1 lit. d' }
				}
			]
		}
	],
	example: {
		...exampleAnswers(),
		auftragnehmer: 'Beispiel Rechenzentrum GmbH',
		rolle: 'auftragsverarbeiter',
		anlass: 'auswahl',
		datum: '2026-12-11',
		verarbeitung:
			'Hosting der elektronischen Personalakte (Beschäftigtendaten, keine Gesundheitsdaten).',
		pruefer: 'Datenschutzbeauftragte',
		ziel: 80,
		q_101_1: 'ja',
		q_101_1_notiz: 'Externer DSB seit 2024, Bestellung liegt vor',
		q_101_2: 'teilweise',
		q_101_2_notiz: 'Schutzbedarf nur für das Kundensystem, nicht für das Backup festgestellt',
		q_101_3: 'ja',
		q_101_4: 'ja',
		q_101_6: 'ja',
		q_101_17: 'nein',
		q_101_17_notiz: 'Letzte Schulung 2023',
		q_101_17_frist: '2027-03-31',
		q_102_1: 'ja',
		q_102_6: 'ja',
		q_102_15: 'ja',
		q_201_1: 'entfaellt',
		q_202_1: 'ja',
		q_202_6: 'ja',
		q_202_14: 'teilweise',
		q_202_14_notiz: 'Rückgabe geregelt, Löschnachweis fehlt im Vertrag',
		q_401_1: 'ja',
		q_501_1: 'ja',
		q_502_1: 'ja',
		q_503_1: 'teilweise',
		q_701_1: 'ja',
		q_901_1: 'ja',
		q_901_1_notiz: 'Zertifikat gültig bis 08/2027',
		s01_eigen_1: 'Ist die Fernwartung des Personalsystems nur nach Freigabe im Einzelfall möglich?',
		s01_eigen_1_a: 'ja',
		s01_eigen_1_a_notiz: 'Freigabe per Ticket, Sitzung wird protokolliert',
		s01_empfehlung: 'Zu 101.17: Schulung bis Ende März 2027 nachholen und jährlich wiederholen.',
		q_301_3: 'nein',
		q_301_3_notiz: 'Pseudonymisierung erst im Data Warehouse, nicht im Quellsystem',
		q_301_3_frist: '2027-06-30',
		s05_eigen_1: 'Sind Admin-Zugänge zum Personalsystem mit zwei Faktoren gesichert?',
		s05_eigen_1_a: 'teilweise',
		s05_eigen_1_a_notiz: 'Für die Weboberfläche ja, für SSH-Zugänge noch nicht',
		s05_eigen_1_a_frist: '2027-02-28',
		s05_empfehlung: 'Zwei-Faktor-Anmeldung auf alle Admin-Zugänge ausweiten.',
		s08_empfehlung: 'Abschnitt beim Vor-Ort-Termin im Januar fertig prüfen.'
	}
};

export { SECTIONS };
