import { checkFields } from '../../records/checks.js';
import type { FieldDef, RecordToolDefinition } from '../../records/types.js';
import type { Localized } from '../types.js';

const L = (de: string, en: string): Localized => ({ de, en });

/**
 * question sets per audit topic, in Daily's own words. Standards are cited
 * by clause number only; their text is not reproduced.
 */
export const TEMPLATES: Record<string, { label: Localized; questions: Localized[] }> = {
	dsgvo: {
		label: L('DSGVO-Grundlagen', 'GDPR basics'),
		questions: [
			L(
				'Ist das Verzeichnis von Verarbeitungstätigkeiten vollständig und aktuell (Art. 30)?',
				'Is the record of processing activities complete and up to date (Art. 30)?'
			),
			L(
				'Ist für jede Verarbeitung die Rechtsgrundlage dokumentiert (Art. 6, 9)?',
				'Is the legal basis documented for each processing (Art. 6, 9)?'
			),
			L(
				'Werden Betroffene bei der Erhebung informiert; sind die Datenschutzhinweise aktuell (Art. 13, 14)?',
				'Are data subjects informed at collection; are the privacy notices current (Art. 13, 14)?'
			),
			L(
				'Ist ein Datenschutzbeauftragter benannt und der Aufsichtsbehörde gemeldet (Art. 37 Abs. 7)?',
				'Is a data protection officer designated and notified to the authority (Art. 37(7))?'
			),
			L(
				'Gibt es ein Löschkonzept, und werden Löschläufe nachweislich durchgeführt (Art. 5 Abs. 1 lit. e, Art. 17)?',
				'Is there a retention schedule, and are erasure runs evidenced (Art. 5(1)(e), Art. 17)?'
			),
			L(
				'Werden Beschäftigte regelmäßig geschult (Art. 39 Abs. 1 lit. b)?',
				'Are staff trained regularly (Art. 39(1)(b))?'
			)
		]
	},
	tom: {
		label: L('Technische und organisatorische Maßnahmen', 'Technical and organisational measures'),
		questions: [
			L(
				'Gibt es ein Rollen- und Berechtigungskonzept, und werden Berechtigungen regelmäßig überprüft?',
				'Is there a role and permission concept, and are permissions reviewed regularly?'
			),
			L(
				'Ist der Zugang zu Systemen mit sensiblen Daten mit mehreren Faktoren gesichert?',
				'Is access to systems with sensitive data protected by multiple factors?'
			),
			L(
				'Werden Daten bei Übertragung und Speicherung verschlüsselt, wo das Risiko es verlangt (Art. 32 Abs. 1 lit. a)?',
				'Is data encrypted in transit and at rest where the risk requires it (Art. 32(1)(a))?'
			),
			L(
				'Gibt es Datensicherungen, und wurde eine Wiederherstellung erfolgreich getestet (Art. 32 Abs. 1 lit. c)?',
				'Are there backups, and has a restore been tested successfully (Art. 32(1)(c))?'
			),
			L('Werden Sicherheitsupdates zeitnah eingespielt?', 'Are security updates applied promptly?'),
			L(
				'Werden Zugriffe protokolliert und die Protokolle ausgewertet?',
				'Are accesses logged and the logs reviewed?'
			),
			L(
				'Wird die Wirksamkeit der Maßnahmen regelmäßig überprüft (Art. 32 Abs. 1 lit. d)?',
				'Is the effectiveness of the measures reviewed regularly (Art. 32(1)(d))?'
			)
		]
	},
	betroffenenrechte: {
		label: L('Betroffenenrechte', 'Data subject rights'),
		questions: [
			L(
				'Sind Ablauf und Zuständigkeit für Anträge Betroffener festgelegt?',
				'Are the process and responsibility for data subject requests defined?'
			),
			L(
				'Wird die Monatsfrist überwacht; wurden Verlängerungen begründet mitgeteilt (Art. 12 Abs. 3)?',
				'Is the one-month period monitored; were extensions communicated with reasons (Art. 12(3))?'
			),
			L(
				'Wird die Identität nur bei begründeten Zweifeln zusätzlich geprüft (Art. 12 Abs. 6)?',
				'Is identity verified additionally only where there are reasonable doubts (Art. 12(6))?'
			),
			L(
				'Stichprobe: Sind beantwortete Auskünfte vollständig im Sinne des Art. 15 Abs. 1 bis 3?',
				'Sample: are answered access requests complete within Art. 15(1) to (3)?'
			),
			L(
				'Werden Empfänger über Berichtigung, Löschung und Einschränkung informiert (Art. 19)?',
				'Are recipients informed of rectification, erasure and restriction (Art. 19)?'
			)
		]
	},
	auftragsverarbeitung: {
		label: L('Auftragsverarbeitung', 'Processing on behalf'),
		questions: [
			L('Sind alle Auftragsverarbeiter erfasst?', 'Are all processors recorded?'),
			L(
				'Liegt für jeden ein Vertrag mit den Inhalten des Art. 28 Abs. 3 vor?',
				'Is there a contract with the content of Art. 28(3) for each?'
			),
			L(
				'Sind Unterauftragsverarbeiter genehmigt, und ist ein Einspruchsrecht vereinbart (Art. 28 Abs. 2)?',
				'Are sub-processors authorised, and is a right to object agreed (Art. 28(2))?'
			),
			L(
				'Liegen Nachweise hinreichender Garantien vor (Art. 28 Abs. 1)?',
				'Is there evidence of sufficient guarantees (Art. 28(1))?'
			),
			L(
				'Sind Drittlandübermittlungen auf eine Grundlage nach Art. 44 ff. gestützt?',
				'Are third-country transfers based on a ground under Art. 44 et seq.?'
			)
		]
	},
	datenpannen: {
		label: L('Datenpannen', 'Personal data breaches'),
		questions: [
			L(
				'Kennen Beschäftigte den internen Meldeweg für Vorfälle?',
				'Do staff know the internal reporting route for incidents?'
			),
			L(
				'Gibt es einen Ablauf, der die 72-Stunden-Frist sicher einhält (Art. 33 Abs. 1)?',
				'Is there a process that reliably meets the 72-hour period (Art. 33(1))?'
			),
			L(
				'Sind alle Vorfälle dokumentiert, auch nicht gemeldete (Art. 33 Abs. 5)?',
				'Are all incidents documented, including those not notified (Art. 33(5))?'
			),
			L(
				'Stichprobe: Waren Risikobewertung und Entscheidung über die Benachrichtigung nachvollziehbar (Art. 34)?',
				'Sample: were the risk assessment and the decision on communication traceable (Art. 34)?'
			)
		]
	},
	kivo: {
		label: L('KI-Verordnung (Betreiber)', 'AI Act (deployer)'),
		questions: [
			L(
				'Gibt es ein vollständiges KI-Register mit Rolle und Risikoklasse je System?',
				'Is there a complete AI register with role and risk class per system?'
			),
			L(
				'Ist die Einstufung jedes Systems begründet und dokumentiert (Art. 6)?',
				'Is the classification of each system reasoned and documented (Art. 6)?'
			),
			L(
				'Werden Hochrisiko-Systeme nach der Betriebsanleitung verwendet (Art. 26 Abs. 1)?',
				'Are high-risk systems used according to the instructions (Art. 26(1))?'
			),
			L(
				'Ist die menschliche Aufsicht kompetenten, befugten Personen übertragen (Art. 26 Abs. 2)?',
				'Is human oversight assigned to competent, authorised persons (Art. 26(2))?'
			),
			L(
				'Werden automatisch erzeugte Protokolle mindestens sechs Monate aufbewahrt (Art. 26 Abs. 6)?',
				'Are automatically generated logs kept for at least six months (Art. 26(6))?'
			),
			L(
				'Sind Beschäftigte und ihre Vertretung vor der Einführung informiert (Art. 26 Abs. 7)?',
				'Were workers and their representatives informed before deployment (Art. 26(7))?'
			),
			L(
				'Werden Transparenzpflichten nach Art. 50 erfüllt?',
				'Are the transparency obligations under Art. 50 met?'
			),
			L(
				'Ist die KI-Kompetenz der Beschäftigten belegt (Art. 4)?',
				'Is the AI literacy of staff evidenced (Art. 4)?'
			)
		]
	},
	hs: {
		label: L(
			'Gemeinsame Kapitel aller ISO-Managementsystemnormen (4 bis 10)',
			'Clauses shared by all ISO management system standards (4 to 10)'
		),
		questions: [
			L(
				'Sind interne und externe Themen bestimmt, einschließlich der Frage, ob der Klimawandel relevant ist (Kap. 4.1, Änderung 2024)?',
				'Are internal and external issues determined, including whether climate change is a relevant issue (cl. 4.1, 2024 amendment)?'
			),
			L(
				'Sind die interessierten Parteien und ihre Anforderungen bestimmt, und ist festgelegt, welche davon über das Managementsystem erfüllt werden (Kap. 4.2)?',
				'Are interested parties and their requirements determined, and is it decided which of them are addressed through the management system (cl. 4.2)?'
			),
			L(
				'Ist der Anwendungsbereich mit Grenzen und Ausschlüssen dokumentiert (Kap. 4.3)?',
				'Is the scope documented with its boundaries and exclusions (cl. 4.3)?'
			),
			L(
				'Zeigt die oberste Leitung Führung: Politik freigegeben, Ressourcen bereitgestellt, Rollen und Befugnisse zugewiesen (Kap. 5.1 bis 5.3)?',
				'Does top management show leadership: policy approved, resources provided, roles and authorities assigned (cl. 5.1 to 5.3)?'
			),
			L(
				'Sind Risiken und Chancen bestimmt und Maßnahmen dazu geplant (Kap. 6.1)?',
				'Are risks and opportunities determined and actions on them planned (cl. 6.1)?'
			),
			L(
				'Gibt es messbare Ziele mit Plan, Verantwortlichen und Terminen (Kap. 6.2)?',
				'Are there measurable objectives with a plan, owners and dates (cl. 6.2)?'
			),
			L(
				'Werden Änderungen am Managementsystem geplant durchgeführt (Kap. 6.3)?',
				'Are changes to the management system carried out in a planned way (cl. 6.3)?'
			),
			L(
				'Ist die Kompetenz der Beschäftigten bestimmt und belegt, und kennen sie Politik und ihren Beitrag (Kap. 7.2, 7.3)?',
				'Is staff competence determined and evidenced, and are staff aware of the policy and their contribution (cl. 7.2, 7.3)?'
			),
			L(
				'Wird dokumentierte Information gelenkt: Version, Freigabe, Zugriff, Aufbewahrung (Kap. 7.5)?',
				'Is documented information controlled: version, approval, access, retention (cl. 7.5)?'
			),
			L(
				'Werden die Prozesse wie geplant gesteuert, auch ausgelagerte (Kap. 8.1)?',
				'Are processes controlled as planned, including outsourced ones (cl. 8.1)?'
			),
			L(
				'Ist festgelegt, was wann gemessen und bewertet wird, und liegen die Ergebnisse vor (Kap. 9.1)?',
				'Is it defined what is monitored and evaluated when, and are the results available (cl. 9.1)?'
			),
			L(
				'Gibt es ein Auditprogramm, und wurden die Audits danach durchgeführt und berichtet (Kap. 9.2)?',
				'Is there an audit programme, and were the audits carried out and reported accordingly (cl. 9.2)?'
			),
			L(
				'Ist die Managementbewertung mit allen geforderten Eingaben und Ergebnissen dokumentiert (Kap. 9.3)?',
				'Is the management review documented with all required inputs and outputs (cl. 9.3)?'
			),
			L(
				'Werden Abweichungen korrigiert, ihre Ursachen beseitigt und die Wirksamkeit geprüft (Kap. 10.2)?',
				'Are nonconformities corrected, their causes eliminated and effectiveness reviewed (cl. 10.2)?'
			)
		]
	},
	iso9001: {
		label: L('Qualitätsmanagement (ISO 9001)', 'Quality management (ISO 9001)'),
		questions: [
			L(
				'Sind die Prozesse mit Eingaben, Ergebnissen, Abfolge, Kennzahlen und Verantwortlichen bestimmt (Kap. 4.4)?',
				'Are the processes determined with inputs, outputs, sequence, indicators and owners (cl. 4.4)?'
			),
			L(
				'Sind Mess- und Prüfmittel geeignet und, wo nötig, kalibriert (Kap. 7.1.5)?',
				'Are monitoring and measuring resources suitable and, where needed, calibrated (cl. 7.1.5)?'
			),
			L(
				'Werden Kundenanforderungen vor der Zusage geprüft, auch bei Änderungen (Kap. 8.2)?',
				'Are customer requirements reviewed before committing, including when they change (cl. 8.2)?'
			),
			L(
				'Werden externe Anbieter nach festgelegten Kriterien ausgewählt, bewertet und überwacht (Kap. 8.4)?',
				'Are external providers selected, evaluated and monitored against defined criteria (cl. 8.4)?'
			),
			L(
				'Wird die Produktion oder Dienstleistung unter beherrschten Bedingungen erbracht (Kap. 8.5.1)?',
				'Is production or service provision carried out under controlled conditions (cl. 8.5.1)?'
			),
			L(
				'Werden fehlerhafte Ergebnisse gekennzeichnet, gelenkt und dokumentiert (Kap. 8.7)?',
				'Are nonconforming outputs identified, controlled and documented (cl. 8.7)?'
			),
			L(
				'Wird die Kundenzufriedenheit ermittelt und ausgewertet (Kap. 9.1.2)?',
				'Is customer satisfaction monitored and evaluated (cl. 9.1.2)?'
			)
		]
	},
	iso14001: {
		label: L('Umweltmanagement (ISO 14001)', 'Environmental management (ISO 14001)'),
		questions: [
			L(
				'Sind die Umweltaspekte mit Lebenswegbetrachtung bestimmt und die bedeutenden gekennzeichnet (Kap. 6.1.2)?',
				'Are environmental aspects determined with a life cycle perspective and the significant ones identified (cl. 6.1.2)?'
			),
			L(
				'Sind die bindenden Verpflichtungen, etwa Genehmigungen und Gesetze, bestimmt und zugänglich (Kap. 6.1.3)?',
				'Are compliance obligations, such as permits and laws, determined and accessible (cl. 6.1.3)?'
			),
			L(
				'Gibt es Umweltziele mit Kennzahlen (Kap. 6.2)?',
				'Are there environmental objectives with indicators (cl. 6.2)?'
			),
			L(
				'Ist die interne und externe Umweltkommunikation geregelt (Kap. 7.4)?',
				'Is internal and external environmental communication defined (cl. 7.4)?'
			),
			L(
				'Werden betriebliche Abläufe mit Umweltauswirkung gesteuert, auch bei Beschaffung und Auftragnehmern (Kap. 8.1)?',
				'Are operations with environmental impact controlled, including procurement and contractors (cl. 8.1)?'
			),
			L(
				'Ist die Notfallvorsorge geplant und geübt (Kap. 8.2)?',
				'Is emergency preparedness planned and tested (cl. 8.2)?'
			),
			L(
				'Wird die Einhaltung der bindenden Verpflichtungen regelmäßig bewertet und belegt (Kap. 9.1.2)?',
				'Is fulfilment of compliance obligations evaluated regularly and evidenced (cl. 9.1.2)?'
			)
		]
	},
	iso45001: {
		label: L('Arbeitsschutzmanagement (ISO 45001)', 'Occupational health and safety (ISO 45001)'),
		questions: [
			L(
				'Werden Beschäftigte und ihre Vertretung konsultiert und beteiligt (Kap. 5.4)?',
				'Are workers and their representatives consulted and involved (cl. 5.4)?'
			),
			L(
				'Werden Gefährdungen laufend ermittelt und die Risiken beurteilt (Kap. 6.1.2)?',
				'Are hazards identified on an ongoing basis and the risks assessed (cl. 6.1.2)?'
			),
			L(
				'Sind die rechtlichen Anforderungen, etwa ArbSchG und DGUV-Vorschriften, bestimmt (Kap. 6.1.3)?',
				'Are legal requirements, such as occupational safety law and accident insurance rules, determined (cl. 6.1.3)?'
			),
			L(
				'Werden Maßnahmen in der Rangfolge der Schutzmaßnahmen festgelegt, von der Beseitigung bis zur persönlichen Schutzausrüstung (Kap. 8.1.2)?',
				'Are measures set following the hierarchy of controls, from elimination to personal protective equipment (cl. 8.1.2)?'
			),
			L(
				'Werden Änderungen und Fremdfirmen in den Arbeitsschutz einbezogen (Kap. 8.1.3, 8.1.4)?',
				'Are changes and contractors included in occupational health and safety (cl. 8.1.3, 8.1.4)?'
			),
			L(
				'Ist die Notfallvorsorge geplant und geübt (Kap. 8.2)?',
				'Is emergency preparedness planned and tested (cl. 8.2)?'
			),
			L(
				'Werden Unfälle und Beinaheunfälle untersucht und die Ursachen beseitigt (Kap. 10.2)?',
				'Are incidents and near misses investigated and their causes eliminated (cl. 10.2)?'
			)
		]
	},
	iso50001: {
		label: L('Energiemanagement (ISO 50001)', 'Energy management (ISO 50001)'),
		questions: [
			L(
				'Gibt es eine energetische Bewertung mit den Bereichen wesentlichen Energieeinsatzes (Kap. 6.3)?',
				'Is there an energy review identifying the areas of significant energy use (cl. 6.3)?'
			),
			L(
				'Sind Energieleistungskennzahlen und eine energetische Ausgangsbasis festgelegt (Kap. 6.4, 6.5)?',
				'Are energy performance indicators and an energy baseline set (cl. 6.4, 6.5)?'
			),
			L(
				'Gibt es einen Plan zur Erfassung der Energiedaten (Kap. 6.6)?',
				'Is there a plan for collecting energy data (cl. 6.6)?'
			),
			L(
				'Wird die Energieleistung bei Auslegung und Beschaffung berücksichtigt (Kap. 8.2, 8.3)?',
				'Is energy performance considered in design and procurement (cl. 8.2, 8.3)?'
			),
			L(
				'Ist eine fortlaufende Verbesserung der Energieleistung nachgewiesen (Kap. 10.2)?',
				'Is continual improvement of energy performance demonstrated (cl. 10.2)?'
			)
		]
	},
	iso22301: {
		label: L('Betriebliches Kontinuitätsmanagement (ISO 22301)', 'Business continuity (ISO 22301)'),
		questions: [
			L(
				'Gibt es eine Business-Impact-Analyse mit Prioritäten und Wiederanlaufzeiten (Kap. 8.2.2)?',
				'Is there a business impact analysis with priorities and recovery times (cl. 8.2.2)?'
			),
			L(
				'Sind die Risiken einer Unterbrechung beurteilt (Kap. 8.2.3)?',
				'Are the risks of disruption assessed (cl. 8.2.3)?'
			),
			L(
				'Sind Kontinuitätsstrategien und Lösungen festgelegt (Kap. 8.3)?',
				'Are continuity strategies and solutions determined (cl. 8.3)?'
			),
			L(
				'Gibt es Notfall- und Wiederanlaufpläne mit Verantwortlichen und Kommunikation (Kap. 8.4)?',
				'Are there response and recovery plans with owners and communication (cl. 8.4)?'
			),
			L(
				'Werden die Pläne nach einem Übungsprogramm geübt und die Ergebnisse ausgewertet (Kap. 8.5, 8.6)?',
				'Are the plans exercised under an exercise programme and the results evaluated (cl. 8.5, 8.6)?'
			)
		]
	},
	isms: {
		label: L('ISMS-Kernanforderungen (ISO/IEC 27001)', 'ISMS core requirements (ISO/IEC 27001)'),
		questions: [
			L(
				'Ist der Geltungsbereich des ISMS festgelegt und dokumentiert (Kap. 4.3)?',
				'Is the scope of the ISMS defined and documented (cl. 4.3)?'
			),
			L(
				'Gibt es eine von der Leitung freigegebene Sicherheitsleitlinie (Kap. 5.2)?',
				'Is there a security policy approved by management (cl. 5.2)?'
			),
			L(
				'Werden Informationssicherheitsrisiken nach einem festgelegten Verfahren beurteilt und behandelt (Kap. 6.1.2, 6.1.3)?',
				'Are information security risks assessed and treated by a defined process (cl. 6.1.2, 6.1.3)?'
			),
			L(
				'Liegt eine aktuelle Erklärung zur Anwendbarkeit vor?',
				'Is there a current statement of applicability?'
			),
			L(
				'Werden interne Audits und Managementbewertungen durchgeführt (Kap. 9.2, 9.3)?',
				'Are internal audits and management reviews carried out (cl. 9.2, 9.3)?'
			),
			L(
				'Werden Abweichungen mit Ursachenanalyse und Korrekturmaßnahmen behandelt (Kap. 10.2)?',
				'Are nonconformities handled with root cause analysis and corrective action (cl. 10.2)?'
			)
		]
	},
	aims: {
		label: L('AIMS-Kernanforderungen (ISO/IEC 42001)', 'AIMS core requirements (ISO/IEC 42001)'),
		questions: [
			L(
				'Ist der Geltungsbereich des KI-Managementsystems festgelegt (Kap. 4.3)?',
				'Is the scope of the AI management system defined (cl. 4.3)?'
			),
			L(
				'Gibt es eine KI-Politik, und sind Rollen und Verantwortlichkeiten zugewiesen (Kap. 5.2, 5.3)?',
				'Is there an AI policy, and are roles and responsibilities assigned (cl. 5.2, 5.3)?'
			),
			L(
				'Werden KI-Risiken beurteilt und behandelt (Kap. 6.1.2, 6.1.3)?',
				'Are AI risks assessed and treated (cl. 6.1.2, 6.1.3)?'
			),
			L(
				'Werden die Auswirkungen von KI-Systemen auf Personen und Gruppen abgeschätzt (Kap. 6.1.4)?',
				'Are the impacts of AI systems on individuals and groups assessed (cl. 6.1.4)?'
			),
			L(
				'Werden interne Audits und Managementbewertungen durchgeführt (Kap. 9.2, 9.3)?',
				'Are internal audits and management reviews carried out (cl. 9.2, 9.3)?'
			)
		]
	}
};

/** the field of the `index`th question (from 0) of a template; stable, so never reorder questions */
export const questionId = (template: string, index: number) => `q_${template}_${index + 1}`;

/**
 * each question of each template as a checklist point with note and due
 * date, shown only for the template chosen: the auditor rates every
 * requirement on its own, as ISO 19011 expects of a finding
 */
const QUESTION_FIELDS: FieldDef[] = Object.entries(TEMPLATES).flatMap(([template, t]) =>
	t.questions.flatMap((question, index) =>
		checkFields({ id: questionId(template, index), label: question }).map((field) => ({
			...field,
			when: (data: { vorlage?: unknown }) => data.vorlage === template
		}))
	)
);

/** one checklist of an audit: a topic, its questions, evidence and result */
export const definition: RecordToolDefinition = {
	slug: 'pruefkatalog',
	version: 2,
	intro: L(
		'Ein Eintrag je Prüfthema eines Audits. Eine Vorlage liefert die Prüffragen, für Datenschutz, KI-Verordnung und die ISO-Managementsystemnormen; jede Frage wird einzeln mit Ja, Nein oder Entfällt bewertet, mit Notiz und Frist. Stichproben, Interviewnotizen und Nachweise halten fest, worauf das Ergebnis beruht (DIN EN ISO 19011). Nicht erfüllte Anforderungen werden als Feststellung weiterverfolgt. Die Fragen sind eigene Formulierungen mit Kapitelangabe; der Normtext selbst ist nicht wiedergegeben.',
		'One entry per topic of an audit. A template supplies the questions, for data protection, the AI Act and the ISO management system standards; each question is rated on its own with yes, no or not applicable, with a note and a due date. Samples, interview notes and evidence record what the result rests on (ISO 19011). Requirements not met are followed up as findings. The questions are our own wording with clause numbers; the text of the standards is not reproduced.'
	),
	sources: [
		{ law: 'ISO 19011', ref: 'Kap. 6.4.7, Anhang A.6' },
		{ law: 'ISO 27001', ref: 'Kap. 9.2' },
		{ law: 'DSGVO', ref: 'Art. 39 Abs. 1 lit. b' }
	],
	titleField: 'titel',
	sections: [
		{
			id: 'thema',
			title: L('Thema', 'Topic'),
			fields: [
				{
					id: 'titel',
					type: 'text',
					label: L('Prüfthema', 'Topic'),
					required: true,
					listColumn: true
				},
				{
					id: 'audit',
					type: 'reference',
					tool: 'auditprogramm',
					label: L('Audit', 'Audit'),
					listColumn: true
				},
				{
					id: 'vorlage',
					type: 'select',
					label: L('Vorlage', 'Template'),
					options: Object.entries(TEMPLATES).map(([value, t]) => ({ value, label: t.label })),
					help: L(
						'Eine Vorlage bringt die üblichen Fragen zum Thema mit; eigene Fragen darunter ergänzen.',
						'A template brings the usual questions on the topic; add your own below.'
					)
				},
				{ id: 'bereich', type: 'text', label: L('Geprüfter Bereich', 'Area audited') },
				{
					id: 'fragen',
					type: 'textarea',
					label: L('Eigene oder angepasste Fragen', 'Own or adapted questions')
				}
			]
		},
		{
			id: 'fragen_vorlage',
			title: L('Prüffragen der Vorlage', 'Template questions'),
			intro: L(
				'„Ja“, wenn die Anforderung mit Nachweis erfüllt ist; „Nein“ mit Notiz, was fehlt. Offen lassen, solange nicht geprüft.',
				'"Yes" if the requirement is met with evidence; "No" with a note on what is missing. Leave open while not yet checked.'
			),
			when: (data) => typeof data.vorlage === 'string' && data.vorlage in TEMPLATES,
			fields: QUESTION_FIELDS
		},
		{
			id: 'pruefung',
			title: L('Prüfung', 'Review'),
			fields: [
				{
					id: 'stichprobe_art',
					type: 'select',
					label: L('Art der Stichprobe', 'Kind of sample'),
					options: [
						{
							value: 'urteil',
							label: L('Bewusste Auswahl nach Erfahrung', 'Judgement-based selection')
						},
						{
							value: 'statistisch',
							label: L('Statistische Zufallsauswahl', 'Statistical sampling')
						}
					],
					help: L(
						'Bewusste Auswahl zielt auf Risiken und Auffälligkeiten; eine statistische Auswahl erlaubt Aussagen über die Grundgesamtheit, braucht aber einen ausreichenden Umfang.',
						'Judgement-based selection targets risks and anomalies; statistical sampling supports statements about the whole population but needs a sufficient size.'
					),
					cite: { law: 'ISO 19011', ref: 'Anhang A.6' }
				},
				{
					id: 'stichprobe_umfang',
					type: 'text',
					label: L('Grundgesamtheit und Stichprobenumfang', 'Population and sample size'),
					help: L(
						'Z. B. „10 von 120 Personalakten 2026“.',
						'E.g. "10 of 120 personnel files 2026".'
					)
				},
				{
					id: 'stichproben',
					type: 'textarea',
					label: L('Stichproben', 'Samples'),
					help: L(
						'Was konkret angesehen wurde, mit Bezeichnung oder Nummer, damit man es wiederfindet, etwa „VVT-Einträge 3, 7 und 12“.',
						'What exactly was looked at, with name or number so it can be found again, for example “VVT entries 3, 7 and 12”.'
					)
				},
				{
					id: 'interviews',
					type: 'textarea',
					label: L('Interviewnotizen', 'Interview notes'),
					help: L(
						'Wer wann befragt wurde und die Kernaussagen. Die Rolle genügt oft; Namen nur, wenn nötig.',
						'Who was interviewed when, and the key statements. The role is often enough; names only where needed.'
					)
				},
				{
					id: 'nachweise',
					type: 'textarea',
					label: L('Nachweise', 'Evidence'),
					help: L(
						'Dokumente mit Titel, Version und Datum, Bildschirmfotos, Protokollauszüge.',
						'Documents with title, version and date, screenshots, log extracts.'
					)
				},
				{
					id: 'ergebnis',
					type: 'select',
					label: L('Ergebnis', 'Result'),
					options: [
						{ value: 'erfuellt', label: L('Erfüllt', 'Met') },
						{ value: 'teilweise', label: L('Teilweise erfüllt', 'Partly met') },
						{ value: 'nicht_erfuellt', label: L('Nicht erfüllt', 'Not met') }
					],
					listColumn: true,
					help: L(
						'„Teilweise erfüllt“ und „Nicht erfüllt“ zusätzlich als Feststellung erfassen, damit die Maßnahme verfolgt wird.',
						'Also record “partly met” and “not met” as a finding, so the action is tracked.'
					)
				},
				{
					id: 'bewertung',
					type: 'textarea',
					label: L('Begründung', 'Reasoning'),
					help: L(
						'Kriterium, Befund, Nachweis: woran gemessen wurde, was gefunden wurde und worauf sich das stützt.',
						'Criterion, observation, evidence: what was measured against, what was found and what it rests on.'
					)
				}
			]
		}
	]
};
