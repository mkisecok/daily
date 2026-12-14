import { checkFields } from '../../records/checks.js';
import type { FieldDef, RecordToolDefinition } from '../../records/types.js';
import type { Localized } from '../types.js';

const L = (de: string, en: string): Localized => ({ de, en });

/**
 * question sets per audit topic, in Daily's own words. Standards are cited
 * by clause number only; their text is not reproduced.
 */
export const TEMPLATES: Record<
	string,
	{ label: Localized; questions: Localized[]; retired?: boolean }
> = {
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
	// the TOM-Prüfung asks this in depth; kept only for checklists that chose it
	tom: {
		retired: true,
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
			),
			L(
				'Sind die Maßnahmen aus einer Risikobeurteilung abgeleitet und dem Stand der Technik angemessen (Art. 32 Abs. 1)?',
				'Are the measures derived from a risk assessment and appropriate to the state of the art (Art. 32(1))?'
			),
			L(
				'Ist der Zutritt zu Gebäuden und Serverräumen geregelt und nachvollziehbar, mit Schlüssel- und Ausweisvergabe und Besucherregel?',
				'Is physical access to buildings and server rooms controlled and traceable, with key and badge issue and a visitor rule?'
			),
			L(
				'Werden Daten für unterschiedliche Zwecke oder Mandanten getrennt verarbeitet?',
				'Is data for different purposes or clients processed separately?'
			),
			L(
				'Werden Daten pseudonymisiert, wo der Zweck es zulässt (Art. 25 Abs. 1, Art. 32 Abs. 1 lit. a)?',
				'Is data pseudonymised where the purpose allows it (Art. 25(1), Art. 32(1)(a))?'
			),
			L(
				'Sind Schreib- und Änderungsrechte begrenzt und Daten gegen unbemerkte Veränderung geschützt, etwa durch Prüfsummen oder Signaturen?',
				'Are write and change rights limited and data protected against unnoticed alteration, for example by checksums or signatures?'
			),
			L(
				'Lässt sich nachvollziehen, wer welche Daten wann eingegeben, geändert oder gelöscht hat?',
				'Can it be traced who entered, changed or deleted which data and when?'
			),
			L(
				'Ist geregelt, auf welchen Wegen und an wen Daten weitergegeben werden, und wird das eingehalten?',
				'Is it set out by which channels and to whom data is passed on, and is that followed?'
			),
			L(
				'Gibt es einen Notfallplan für den Ausfall wichtiger Systeme, und wurde er geübt (Art. 32 Abs. 1 lit. b, c)?',
				'Is there a contingency plan for the failure of key systems, and has it been practised (Art. 32(1)(b), (c))?'
			),
			L(
				'Sind die Voreinstellungen von Systemen und Formularen datenschutzfreundlich (Art. 25 Abs. 2)?',
				'Are the default settings of systems and forms privacy-friendly (Art. 25(2))?'
			),
			L(
				'Bieten Auftragsverarbeiter gleichwertige Maßnahmen, und werden diese kontrolliert (Art. 28 Abs. 1, Abs. 3 lit. c und h)?',
				'Do processors offer equivalent measures, and are they checked (Art. 28(1), (3)(c) and (h))?'
			)
		]
	},
	begehung: {
		label: L('Begehung vor Ort', 'Site walk-through'),
		questions: [
			L(
				'Werden Besucher am Empfang angemeldet, registriert und begleitet, wie es die Zutrittsregel vorsieht?',
				'Are visitors announced, registered and accompanied at reception, as the access rule requires?'
			),
			L(
				'Ist der Empfang auch gesichert, wenn niemand dort ist?',
				'Is reception secured even when nobody is there?'
			),
			L(
				'Sind Fenster, Kellerschächte und Gelände gegen unbefugten Zutritt gesichert?',
				'Are windows, basement shafts and the grounds secured against unauthorised entry?'
			),
			L(
				'Sind Schließanlage, Alarmanlage und Kameras vorhanden, wo das Risiko es verlangt, und ist eine Videoüberwachung gekennzeichnet?',
				'Are locking system, alarm and cameras in place where the risk requires them, and is video surveillance signposted?'
			),
			L(
				'Ist der Serverraum verschlossen, nur Befugten zugänglich und gegen Feuer, Wasser und Stromausfall gesichert?',
				'Is the server room locked, open only to authorised staff and protected against fire, water and power failure?'
			),
			L(
				'Liegen an den Arbeitsplätzen keine Unterlagen mit personenbezogenen Daten, Passwörter, Schlüssel oder Ausweise offen?',
				'Are no documents with personal data, passwords, keys or badges left out at workplaces?'
			),
			L(
				'Sind Bildschirme gesperrt, wenn niemand am Platz ist, und für Unbefugte nicht einsehbar?',
				'Are screens locked when nobody is at the desk, and out of view of unauthorised people?'
			),
			L(
				'Werden Akten in verschließbaren Schränken aufbewahrt, und sind Büros mit sensiblen Daten verschlossen, wenn niemand dort ist?',
				'Are files kept in lockable cabinets, and are offices with sensitive data locked when nobody is there?'
			),
			L(
				'Werden Papier und Datenträger nach dem Löschkonzept vernichtet, mit Aktenvernichtern geeigneter Sicherheitsstufe (DIN 66399)?',
				'Are paper and media destroyed according to the retention schedule, with shredders of a suitable security level (DIN 66399)?'
			),
			L(
				'Hängen an Schwarzen Brettern und in Fluren keine personenbezogenen Daten aus?',
				'Is no personal data posted on notice boards or in corridors?'
			),
			L(
				'Sind in Besprechungsräumen keine ungesicherten Rechner oder offenen Netzwerkanschlüsse, und ist keine Einsicht von außen möglich?',
				'Are there no unsecured computers or open network ports in meeting rooms, and no view in from outside?'
			),
			L(
				'Bleiben an Druckern und Kopierern keine Ausdrucke liegen, etwa durch Druck erst nach PIN-Eingabe?',
				'Are no printouts left at printers and copiers, for example by releasing prints only with a PIN?'
			)
		]
	},
	awareness: {
		label: L('Befragung der Beschäftigten (Awareness)', 'Staff interviews (awareness)'),
		questions: [
			L(
				'Können Beschäftigte ohne Leitungsfunktion erklären, was Datenschutz bei ihrer Arbeit bedeutet?',
				'Can staff without a management role explain what data protection means in their work?'
			),
			L(
				'Wissen sie, wo die Datenschutzvorgaben für ihre Tätigkeit zu finden sind?',
				'Do they know where to find the data protection rules for their work?'
			),
			L(
				'Wissen sie, was bei einer Datenpanne zu tun ist und wen sie sofort informieren (Art. 33)?',
				'Do they know what to do in a personal data breach and whom to inform at once (Art. 33)?'
			),
			L(
				'Wissen sie, wie ein Auskunftsersuchen behandelt wird und an wen es geht (Art. 12 Abs. 3, Art. 15)?',
				'Do they know how a request for access is handled and to whom it goes (Art. 12(3), Art. 15)?'
			),
			L(
				'Wissen sie, was bei einem Widerspruch oder dem Widerruf einer Einwilligung zu tun ist (Art. 7 Abs. 3, Art. 21)?',
				'Do they know what to do on an objection or the withdrawal of consent (Art. 7(3), Art. 21)?'
			),
			L(
				'Werden Betroffene bei der Erhebung informiert, und lässt sich das belegen (Art. 13)?',
				'Are data subjects informed at collection, and can this be evidenced (Art. 13)?'
			),
			L(
				'Werden nur die Daten erhoben, die für den Zweck nötig sind (Art. 5 Abs. 1 lit. c)?',
				'Is only the data needed for the purpose collected (Art. 5(1)(c))?'
			),
			L(
				'Entsprechen die im Alltag genutzten Formulare, Listen und Ablagen den dokumentierten Vorgaben?',
				'Do the forms, lists and filing used day to day match the documented rules?'
			),
			L(
				'Ist die letzte Schulung belegt, und ist ihr Inhalt bekannt (Art. 39 Abs. 1 lit. b)?',
				'Is the last training evidenced, and is its content known (Art. 39(1)(b))?'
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
	},
	kitest: {
		label: L('KI-Systeme testen', 'Testing AI systems'),
		questions: [
			L(
				'Sind für jedes KI-System messbare Abnahmekriterien festgelegt, etwa Fehlerraten mit Schwellenwerten statt nur „funktioniert“ (Art. 15, ISO/IEC 42001 Anhang A.6.2.4)?',
				'Are measurable acceptance criteria defined for each AI system, such as error rates with thresholds rather than just "works" (Art. 15, ISO/IEC 42001 Annex A.6.2.4)?'
			),
			L(
				'Ist die Zahl der Testfälle groß genug für eine belastbare Aussage, und wird bei schwankenden Antworten mehrfach wiederholt (ISO/IEC TR 29119-11)?',
				'Are there enough test cases for a reliable statement, and are runs repeated where answers vary (ISO/IEC TR 29119-11)?'
			),
			L(
				'Sind die Testdaten unabhängig von den Trainingsdaten und repräsentativ für den realen Einsatz (Art. 10, Art. 15)?',
				'Is the test data independent of the training data and representative of real use (Art. 10, Art. 15)?'
			),
			L(
				'Wird das System vor dem Einsatz mit Red-Teaming oder Guardrail-Tests geprüft (Art. 9 Abs. 6 und 8, Art. 15 Abs. 5)?',
				'Is the system checked with red teaming or guardrail tests before go-live (Art. 9(6) and (8), Art. 15(5))?'
			),
			L(
				'Umfassen diese Tests Prompt Injection, auch versteckt in Dokumenten, und den Abfluss vertraulicher oder personenbezogener Daten (Art. 15 Abs. 5)?',
				'Do these tests cover prompt injection, including when hidden in documents, and leakage of confidential or personal data (Art. 15(5))?'
			),
			L(
				'Wird bei Systemen mit Wirkung auf Personen auf Verzerrung geprüft, etwa durch Vergleich gleicher Fälle mit geändertem Merkmal und Ergebnisquoten je Gruppe (Art. 10 Abs. 2 lit. f und g)?',
				'Are systems affecting people tested for bias, for example by comparing identical cases with one changed attribute and outcome rates per group (Art. 10(2)(f) and (g))?'
			),
			L(
				'Sind menschliche Aufsicht, Eingriffsmöglichkeit und Abschaltung getestet und nicht nur beschrieben (Art. 14, Art. 26 Abs. 2)?',
				'Are human oversight, the ability to intervene and switch-off tested and not only described (Art. 14, Art. 26(2))?'
			),
			L(
				'Sind Modellkarte, Datenblatt und Betriebsanleitung des Anbieters beschafft und ausgewertet (Art. 13, Art. 26 Abs. 1, ISO/IEC 42001 Anhang A.10.3)?',
				'Have the vendor’s model card, datasheet and instructions for use been obtained and reviewed (Art. 13, Art. 26(1), ISO/IEC 42001 Annex A.10.3)?'
			),
			L(
				'Wird nach Änderung von Modell, Prompt oder Anbieterversion erneut getestet (Art. 9, ISO/IEC 42001 Anhang A.6.2.5)?',
				'Is the system re-tested after a change of model, prompt or vendor version (Art. 9, ISO/IEC 42001 Annex A.6.2.5)?'
			),
			L(
				'Werden alte und neue Version mit denselben Testfällen verglichen, und ist die Abweichung dokumentiert?',
				'Are the old and new version compared on the same test cases, and is the difference documented?'
			),
			L(
				'Wird im Betrieb auf Drift überwacht, mit Schwellenwerten und benannten Zuständigen (Art. 26 Abs. 5, ISO/IEC 42001 Anhang A.6.2.6)?',
				'Is drift monitored in operation, with thresholds and named owners (Art. 26(5), ISO/IEC 42001 Annex A.6.2.6)?'
			),
			L(
				'Gibt es Rückfall oder Ersatzbetrieb, wenn eine neue Version schlechter abschneidet, und wurde das geübt (Art. 15 Abs. 4)?',
				'Is there a rollback or fallback when a new version performs worse, and has it been practised (Art. 15(4))?'
			),
			L(
				'Sind Testnachweise protokolliert und aufbewahrt (Art. 12 und 26 Abs. 6 für Betreiber, Art. 9 und 15 für Anbieter)?',
				'Is test evidence logged and retained (Art. 12 and 26(6) for deployers, Art. 9 and 15 for providers)?'
			),
			L(
				'Sind die Prüfmethoden an ISO/IEC 25059 und ISO/IEC TR 29119-11 ausgerichtet, oder ist die Abweichung begründet?',
				'Are the test methods aligned with ISO/IEC 25059 and ISO/IEC TR 29119-11, or is the deviation reasoned?'
			),
			L(
				'Werden im Test gefundene Fehlfunktionen und Vorfälle erfasst, bewertet und nachverfolgt, bei schwerwiegenden Vorfällen auch gemeldet (Art. 26 Abs. 5, Art. 73)?',
				'Are malfunctions and incidents found in testing recorded, assessed and followed up, and reported where serious (Art. 26(5), Art. 73)?'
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
		checkFields({ id: questionId(template, index), label: question, partial: true }).map(
			(field) => ({
				...field,
				when: (data: { vorlage?: unknown }) => data.vorlage === template
			})
		)
	)
);

/** one checklist of an audit: a topic, its questions, evidence and result */
export const definition: RecordToolDefinition = {
	slug: 'pruefkatalog',
	version: 2,
	intro: L(
		'Ein Eintrag je Prüfthema eines Audits. Eine Vorlage liefert die Prüffragen, für Datenschutz, KI-Verordnung, KI-Tests, ISO 27001 und ISO 42001; Vorlagen gibt es auch für die Begehung vor Ort und die Befragung der Beschäftigten; jede Frage wird einzeln mit Ja, Teilweise, Nein oder Entfällt bewertet, mit Notiz und Frist. Stichproben, Interviewnotizen und Nachweise halten fest, worauf das Ergebnis beruht (DIN EN ISO 19011). Nicht erfüllte Anforderungen werden als Feststellung weiterverfolgt. Die Fragen sind eigene Formulierungen mit Kapitelangabe; der Normtext selbst ist nicht wiedergegeben.',
		'One entry per topic of an audit. A template supplies the questions, for data protection, the AI Act, AI testing, ISO 27001 and ISO 42001; there are templates for the site walk-through and staff interviews too; each question is rated on its own with yes, partly, no or not applicable, with a note and a due date. Samples, interview notes and evidence record what the result rests on (ISO 19011). Requirements not met are followed up as findings. The questions are our own wording with clause numbers; the text of the standards is not reproduced.'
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
					options: Object.entries(TEMPLATES).map(([value, t]) => ({
						value,
						label: t.label,
						retired: t.retired
					})),
					help: L(
						'Eine Vorlage bringt die üblichen Fragen zum Thema mit; eigene Fragen darunter ergänzen. Technische und organisatorische Maßnahmen prüft die TOM-Prüfung ausführlicher.',
						'A template brings the usual questions on the topic; add your own below. Technical and organisational measures are reviewed in more depth by the TOM review.'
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
				'„Ja“, wenn die Anforderung mit Nachweis erfüllt ist; „Teilweise“ oder „Nein“ mit Notiz, was vorgegeben ist und was vorgefunden wurde. Bewertet wird die Umsetzung, nicht nur, ob es ein Dokument gibt. Offen lassen, solange nicht geprüft.',
				'"Yes" if the requirement is met with evidence; "Partly" or "No" with a note on what is required and what was found. Rate the implementation, not just whether a document exists. Leave open while not yet checked.'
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
						'Bewusste Auswahl zielt auf Risiken und Auffälligkeiten; eine statistische Auswahl erlaubt Aussagen über die Grundgesamtheit, braucht aber einen ausreichenden Umfang. Eine Auswahl, die eine KI nach Risiko vorschlägt, ist eine bewusste Auswahl und keine Zufallsstichprobe.',
						'Judgement-based selection targets risks and anomalies; statistical sampling supports statements about the whole population but needs a sufficient size. A selection an AI proposes by risk is judgement-based, not a random sample.'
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
	],
	example: {
		titel: 'Personalakte und Löschung (Beispiel)',
		vorlage: 'dsgvo',
		bereich: 'Personalabteilung',
		q_dsgvo_1: 'ja',
		q_dsgvo_2: 'ja',
		q_dsgvo_3: 'ja',
		q_dsgvo_4: 'ja',
		q_dsgvo_5: 'nein',
		q_dsgvo_5_notiz: 'Bewerbungsunterlagen abgelehnter Bewerber seit 2025 nicht gelöscht',
		q_dsgvo_5_frist: '2027-01-31',
		q_dsgvo_6: 'teilweise',
		q_dsgvo_6_notiz: 'Soll: jährliche Schulung; Ist: 2026 für 8 von 12 Beschäftigten belegt',
		stichprobe_art: 'urteil',
		stichprobe_umfang: '10 von 85 Personalakten, 5 abgelehnte Bewerbungen',
		stichproben:
			'Personalakten Nr. 12, 17, 23, 31, 40, 44, 52, 61, 70, 78; Bewerbungen März bis Mai 2025.',
		interviews: 'Leitung Personal und Sachbearbeitung Recruiting am Audittag.',
		nachweise:
			'Löschkonzept v2 vom 01.02.2025; Ordnerliste des Bewerbermanagementsystems vom Audittag.',
		ergebnis: 'teilweise',
		bewertung:
			'Die Personalakten werden nach dem Löschkonzept geführt. Unterlagen abgelehnter Bewerber bleiben aber über die Frist von sechs Monaten hinaus gespeichert.'
	}
};
