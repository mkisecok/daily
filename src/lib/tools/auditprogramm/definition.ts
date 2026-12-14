import type { RecordToolDefinition } from '../../records/types.js';

const L = (de: string, en: string) => ({ de, en });

/** audit criteria, shared by the audit tools */
export const CRITERIA = [
	{ value: 'dsgvo', label: L('DSGVO', 'GDPR') },
	{ value: 'bdsg', label: L('BDSG', 'BDSG') },
	{ value: 'kivo', label: L('KI-Verordnung', 'AI Act') },
	{ value: 'iso27001', label: L('ISO/IEC 27001', 'ISO/IEC 27001') },
	{ value: 'iso42001', label: L('ISO/IEC 42001', 'ISO/IEC 42001') },
	{ value: 'tisax', label: L('TISAX', 'TISAX') },
	{ value: 'intern', label: L('Interne Richtlinien', 'Internal policies') }
];

/** ISO 19011 and the audit clause every ISO management system standard shares */
const GUIDE = (ref: string) => ({ law: 'ISO 19011' as const, ref });

/** one audit of the audit programme, from planning to closure */
export const definition: RecordToolDefinition = {
	slug: 'auditprogramm',
	version: 2,
	intro: L(
		'Ein Eintrag je Audit des Programms: Ziele, Umfang, Kriterien, Auditteam, Auditplan und Termine, nach DIN EN ISO 19011. Für Datenschutzaudits und KI-Audits, auch nach Kap. 9.2 von ISO 27001 und ISO 42001. Prüfkatalog, Feststellungen und Auditbericht verweisen auf das Audit und erscheinen hier als verknüpfte Einträge. Die Auswahl der Audits folgt dem Risiko; Auditoren dürfen ihre eigene Arbeit nicht prüfen. Werden Sie selbst geprüft, etwa zur Zertifizierung oder von einem Kunden, hilft „Externes Audit vorbereiten“.',
		'One entry per audit of the programme: objectives, scope, criteria, audit team, audit plan and dates, following ISO 19011. For data protection audits and AI audits, including under clause 9.2 of ISO 27001 and ISO 42001. Checklist, findings and audit report refer to the audit and appear here as linked entries. Audits are selected by risk; auditors must not audit their own work. When you are audited yourself, e.g. for certification or by a customer, use “Prepare for an external audit”.'
	),
	sources: [
		{ law: 'ISO 19011', ref: 'Kap. 5, 6' },
		{ law: 'ISO 27001', ref: 'Kap. 9.2' },
		{ law: 'ISO 42001', ref: 'Kap. 9.2' },
		{ law: 'DSGVO', ref: 'Art. 39 Abs. 1 lit. b' }
	],
	titleField: 'titel',
	follows: ['pruefkatalog', 'tom-pruefung', 'feststellungen', 'auditbericht', 'auditvorbereitung'],
	sections: [
		{
			id: 'audit',
			title: L('Audit', 'Audit'),
			fields: [
				{ id: 'titel', type: 'text', label: L('Titel', 'Title'), required: true, listColumn: true },
				{
					id: 'art',
					type: 'select',
					label: L('Art des Audits', 'Kind of audit'),
					options: [
						{
							value: 'datenschutz',
							label: L('Internes Datenschutzaudit', 'Internal data protection audit')
						},
						{ value: 'isms', label: L('Internes ISMS-Audit', 'Internal ISMS audit') },
						{ value: 'aims', label: L('Internes AIMS-Audit', 'Internal AIMS audit') },
						{
							value: 'dienstleister',
							label: L('Audit bei einem Auftragsverarbeiter', 'Audit at a processor')
						},
						{ value: 'ki_system', label: L('Prüfung eines KI-Systems', 'Review of an AI system') }
					],
					listColumn: true
				},
				{
					id: 'ziele',
					type: 'textarea',
					label: L('Auditziele', 'Audit objectives'),
					help: L(
						'Was das Audit klären soll, etwa ob die Anforderungen der Norm erfüllt sind, ob Maßnahmen wirksam sind oder ob ein Lieferant geeignet ist. Ziele, Umfang und Kriterien bestimmen den Auditplan.',
						'What the audit is meant to establish, e.g. whether the requirements of the standard are met, whether measures are effective or whether a supplier is suitable. Objectives, scope and criteria determine the audit plan.'
					),
					cite: GUIDE('Kap. 5.5.2')
				},
				{
					id: 'gegenstand',
					type: 'textarea',
					label: L('Gegenstand und Umfang', 'Subject and scope'),
					help: L(
						'Was genau geprüft wird: Bereiche, Standorte, Verfahren, Zeitraum. Ein enger Umfang lässt sich besser prüfen als „der ganze Datenschutz“.',
						'What exactly is audited: departments, sites, procedures, period. A narrow scope is easier to audit than “all of data protection”.'
					)
				},
				{
					id: 'kriterien',
					type: 'multiselect',
					label: L('Auditkriterien', 'Audit criteria'),
					options: CRITERIA,
					help: L(
						'Woran gemessen wird: Gesetze, Normen, eigene Richtlinien. Ohne Kriterium keine Feststellung.',
						'What is measured against: laws, standards, own policies. No criterion, no finding.'
					)
				},
				{
					id: 'kriterien_details',
					type: 'textarea',
					label: L('Kriterien im Einzelnen', 'Criteria in detail')
				},
				{
					id: 'risiko',
					type: 'textarea',
					label: L('Begründung der Auswahl nach Risiko', 'Risk-based reason for the selection'),
					help: L(
						'Warum dieses Audit jetzt: neue Verfahren, frühere Abweichungen, Vorfälle, Beschwerden oder hohe Risiken für Betroffene. ISO 19011 empfiehlt ein risikobasiertes Programm.',
						'Why this audit now: new procedures, earlier nonconformities, incidents, complaints or high risks to data subjects. ISO 19011 recommends a risk-based programme.'
					)
				},
				{
					id: 'auditrisiken',
					type: 'textarea',
					label: L('Risiken für das Audit', 'Risks to the audit'),
					help: L(
						'Was das Audit selbst gefährden kann, und wie man dem begegnet: unklare Ziele oder Grenzen, fehlende Zeit, wenig Mitwirkung, veraltete Unterlagen, Grenzen eines Remote-Audits, Vertraulichkeit der Auditunterlagen, Sicherheit bei der Begehung.',
						'What could endanger the audit itself, and how to meet it: unclear objectives or boundaries, lack of time, little cooperation, outdated documents, limits of a remote audit, confidentiality of the audit records, safety on the walk-through.'
					),
					cite: GUIDE('Kap. 5.4')
				},
				{
					id: 'vorheriges_audit',
					type: 'reference',
					tool: 'auditprogramm',
					label: L('Vorheriges Audit', 'Previous audit'),
					help: L(
						'Das letzte Audit desselben Bereichs. Daily vergleicht dann den Erfüllungsgrad der Prüfkataloge mit dem damaligen, hier und im Auditbericht.',
						'The last audit of the same area. Daily then compares the fulfilment rate of the checklists with the earlier one, here and in the audit report.'
					),
					cite: GUIDE('Kap. 5.7')
				}
			]
		},
		{
			id: 'beteiligte',
			title: L('Beteiligte', 'People'),
			fields: [
				{
					id: 'auftraggeber',
					type: 'text',
					label: L('Auftraggeber', 'Audit client'),
					help: L(
						'Wer das Audit veranlasst hat, etwa Geschäftsführung, Datenschutzbeauftragte oder ein Kunde. Wird im Bericht genannt.',
						'Who commissioned the audit, e.g. management, the data protection officer or a customer. Named in the report.'
					)
				},
				{
					id: 'auditleiter',
					type: 'text',
					label: L('Auditleitung', 'Audit team leader'),
					help: L(
						'Wer das Audit leitet und für Plan, Durchführung und Bericht verantwortlich ist.',
						'Who leads the audit and is responsible for the plan, the conduct and the report.'
					),
					cite: GUIDE('Kap. 5.5.6')
				},
				{
					id: 'auditoren',
					type: 'text',
					label: L('Weitere Auditoren und Fachexperten', 'Other auditors and technical experts')
				},
				{
					id: 'kompetenz',
					type: 'textarea',
					label: L('Kompetenz des Auditteams', 'Competence of the audit team'),
					help: L(
						'Womit die Kompetenz belegt ist: Auditorenschulung, Kenntnis der Norm und des Fachgebiets, Auditerfahrung. Nachweise aufbewahren.',
						'What evidences the competence: auditor training, knowledge of the standard and the field, audit experience. Keep the evidence.'
					),
					cite: GUIDE('Kap. 7')
				},
				{
					id: 'unabhaengig',
					type: 'boolean',
					label: L(
						'Auditoren sind vom geprüften Bereich unabhängig',
						'Auditors are independent of the area audited'
					),
					cite: { law: 'ISO 27001', ref: 'Kap. 9.2.2' },
					help: L(
						'Auditoren prüfen nicht ihre eigene Arbeit; ISO/IEC 27001 und 42001 verlangen in Kap. 9.2 Objektivität und Unparteilichkeit.',
						'Auditors do not audit their own work; ISO/IEC 27001 and 42001 require objectivity and impartiality in clause 9.2.'
					)
				},
				{ id: 'auditierte', type: 'text', label: L('Geprüfte Bereiche', 'Areas audited') },
				{ id: 'ansprechpartner', type: 'text', label: L('Ansprechpartner', 'Contact') },
				{
					id: 'teilnehmer',
					type: 'textarea',
					label: L('Gesprächspartner der geprüften Stelle', 'Auditee participants'),
					help: L(
						'Wer befragt wurde oder teilgenommen hat, mit Funktion. Auch Beschäftigte ohne Leitungsfunktion befragen.',
						'Who was interviewed or took part, with their role. Interview staff without a management role too.'
					)
				}
			]
		},
		{
			id: 'durchfuehrung',
			title: L('Durchführung', 'Conduct'),
			fields: [
				{
					id: 'methoden',
					type: 'multiselect',
					label: L('Methoden', 'Methods'),
					options: [
						{ value: 'dokumente', label: L('Dokumentenprüfung', 'Document review') },
						{ value: 'interviews', label: L('Interviews', 'Interviews') },
						{ value: 'stichproben', label: L('Stichproben', 'Sampling') },
						{ value: 'begehung', label: L('Begehung', 'Site walk') },
						{ value: 'technisch', label: L('Technische Prüfung', 'Technical testing') }
					],
					help: L(
						'Methoden kombinieren: Was die Dokumente sagen, mit Interviews und Stichproben gegenprüfen.',
						'Combine methods: check what the documents say against interviews and samples.'
					)
				},
				{
					id: 'form',
					type: 'select',
					label: L('Durchführung', 'Form'),
					options: [
						{ value: 'vorort', label: L('Vor Ort', 'On site') },
						{ value: 'remote', label: L('Remote', 'Remote') },
						{ value: 'hybrid', label: L('Vor Ort und remote', 'On site and remote') }
					],
					help: L(
						'Remote nur, wenn sich die Nachweise so verlässlich prüfen lassen: Bildschirmfreigabe statt Screenshots, Begehung per Kamera, sichere Übertragung.',
						'Remote only where the evidence can be checked as reliably that way: screen sharing rather than screenshots, a camera walk-through, secure transfer.'
					),
					cite: GUIDE('Anhang A.16')
				},
				{ id: 'sprache', type: 'text', label: L('Auditsprache', 'Audit language') },
				{
					id: 'ki',
					type: 'select',
					label: L('KI im Audit', 'AI in the audit'),
					options: [
						{ value: 'nein', label: L('Keine KI eingesetzt', 'No AI used') },
						{ value: 'ja', label: L('KI wird eingesetzt', 'AI is used') }
					],
					help: L(
						'Etwa zum Durchsuchen von Dokumenten, zur Auswahl von Stichproben oder zum Formulieren von Feststellungen. Der Einsatz wird vorab nach Risiko bewertet und im Bericht genannt.',
						'E.g. to search documents, select samples or word findings. Its use is assessed by risk beforehand and named in the report.'
					)
				},
				{
					id: 'ki_einsatz',
					type: 'textarea',
					label: L('Einsatz von KI', 'Use of AI'),
					help: L(
						'Welches freigegebene System, wofür, mit welchen Daten, und wer die Ergebnisse an den Originalnachweisen prüft. Keine Auditunterlagen an nicht freigegebene Dienste; Emotions- oder Verhaltensanalyse in Interviews ist keine Grundlage für Feststellungen.',
						'Which approved system, for what, with which data, and who checks the results against the original evidence. No audit records to services not approved; emotion or behaviour analysis in interviews is no basis for findings.'
					),
					when: (data) => data.ki === 'ja'
				},
				{
					id: 'geplant_am',
					type: 'date',
					label: L('Geplant am', 'Planned on'),
					required: true,
					listColumn: true
				},
				{
					id: 'auditplan',
					type: 'textarea',
					label: L('Auditplan', 'Audit plan'),
					help: L(
						'Ablauf mit Zeiten, Bereichen und Gesprächspartnern, Stichprobenansatz, Sprache und Vertraulichkeit. Vorab mit der geprüften Stelle abstimmen.',
						'Schedule with times, areas and interviewees, sampling approach, language and confidentiality. Agree it with the auditee beforehand.'
					),
					cite: GUIDE('Kap. 6.3.2')
				},
				{
					id: 'eroeffnung',
					type: 'date',
					label: L('Eröffnungsbesprechung am', 'Opening meeting on'),
					help: L(
						'Auditplan, Rollen, Kommunikationswege, Vertraulichkeit und Zugang werden mit der geprüften Stelle bestätigt.',
						'Audit plan, roles, communication channels, confidentiality and access are confirmed with the auditee.'
					),
					cite: GUIDE('Kap. 6.4.3')
				},
				{ id: 'durchgefuehrt_am', type: 'date', label: L('Durchgeführt am', 'Conducted on') },
				{
					id: 'abschlussbesprechung',
					type: 'date',
					label: L('Abschlussbesprechung am', 'Closing meeting on'),
					help: L(
						'Die Feststellungen werden der geprüften Stelle vorgestellt, bevor der Bericht geschrieben wird; abweichende Meinungen werden festgehalten.',
						'The findings are presented to the auditee before the report is written; diverging opinions are recorded.'
					),
					cite: GUIDE('Kap. 6.4.10')
				},
				{
					id: 'ergebnis',
					type: 'textarea',
					label: L('Kurzergebnis', 'Summary result'),
					help: L(
						'Zwei, drei Sätze. Einzelheiten stehen im Prüfkatalog, Abweichungen in den Feststellungen, der Text im Auditbericht.',
						'Two or three sentences. Details belong in the audit checklist, nonconformities in the findings, the text in the audit report.'
					)
				},
				{
					id: 'naechstes_audit',
					type: 'date',
					label: L('Nächstes Audit', 'Next audit'),
					help: L(
						'Ergibt sich aus dem Risiko. ISO/IEC 27001 und 42001 verlangen Audits in geplanten Abständen, keinen festen Rhythmus.',
						'Follows from the risk. ISO/IEC 27001 and 42001 require audits at planned intervals, not a fixed rhythm.'
					)
				}
			]
		}
	],
	workflow: {
		states: [
			{ id: 'geplant', label: L('Geplant', 'Planned') },
			{ id: 'vorbereitung', label: L('In Vorbereitung', 'In preparation') },
			{ id: 'durchgefuehrt', label: L('Durchgeführt', 'Conducted') },
			{ id: 'abgeschlossen', label: L('Abgeschlossen', 'Closed'), terminal: true }
		],
		initialState: 'geplant',
		transitions: [
			{
				from: 'geplant',
				to: 'vorbereitung',
				label: L('Vorbereitung beginnen', 'Start preparation'),
				requires: ['gegenstand', 'kriterien', 'auditleiter'],
				check: (record) =>
					record.data.unabhaengig === false
						? L(
								'Das Auditteam ist nicht unabhängig vom geprüften Bereich; zuerst andere Auditoren benennen.',
								'The audit team is not independent of the area audited; name other auditors first.'
							)
						: null
			},
			{
				from: 'vorbereitung',
				to: 'durchgefuehrt',
				label: L('Als durchgeführt erfassen', 'Record as conducted'),
				requires: ['durchgefuehrt_am']
			},
			{
				from: 'durchgefuehrt',
				to: 'abgeschlossen',
				label: L('Abschließen', 'Close'),
				requires: ['ergebnis']
			}
		]
	},
	example: {
		titel: 'Datenschutzaudit Personalabteilung 2026 (Beispiel)',
		art: 'datenschutz',
		ziele:
			'Feststellen, ob die Verarbeitung von Beschäftigtendaten DSGVO, BDSG und der internen Richtlinie entspricht und die Löschfristen eingehalten werden.',
		gegenstand:
			'Bewerbungsverfahren, Personalakte, Lohnabrechnung und Austritt; Standort Hauptverwaltung.',
		kriterien: ['dsgvo', 'bdsg', 'intern'],
		risiko:
			'Besondere Kategorien und Finanzdaten aller Beschäftigten; letzte Prüfung vor drei Jahren.',
		auditrisiken:
			'Lohnbüro nur vormittags verfügbar, daher Lohnabrechnung zuerst; Personalakten nur vor Ort einsehen, keine Kopien mitnehmen.',
		auftraggeber: 'Geschäftsführung',
		auditleiter: 'Datenschutzbeauftragte',
		auditoren: 'Informationssicherheitsbeauftragter',
		kompetenz:
			'Zertifizierte Datenschutzbeauftragte; Auditorenschulung nach DIN EN ISO 19011 (2025).',
		unabhaengig: true,
		auditierte: 'Personalabteilung',
		ansprechpartner: 'Leitung Personal',
		teilnehmer: 'Leitung Personal; Sachbearbeitung Recruiting; Lohnbuchhaltung',
		methoden: ['dokumente', 'interviews', 'stichproben'],
		form: 'vorort',
		sprache: 'Deutsch',
		ki: 'nein',
		geplant_am: '2026-12-03',
		auditplan:
			'09:00 Eröffnung mit der Leitung Personal; 09:30 Bewerbungsverfahren (Recruiting); 11:00 Personalakte, Stichprobe 10 Akten; 13:30 Lohnabrechnung mit dem Lohnbüro; 15:30 Austritte und Löschung; 16:30 Abschlussbesprechung.',
		naechstes_audit: '2028-12-01'
	}
};
