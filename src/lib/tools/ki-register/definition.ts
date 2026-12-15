import type { RecordToolDefinition } from '../../records/types.js';
import { DEPARTMENT_SOURCES } from '../../records/names.js';

const L = (de: string, en: string) => ({ de, en });

export const RISK_CLASSES = [
	'verboten',
	'hochriskant',
	'art6_3',
	'art50',
	'minimal',
	'ausserhalb',
	'ungeklaert'
] as const;
export type RiskClass = (typeof RISK_CLASSES)[number];

/** inventory of AI systems: one record per system, per organisation */
export const definition: RecordToolDefinition = {
	slug: 'ki-register',
	version: 1,
	intro: L(
		'Ein Eintrag je KI-System, das die Organisation entwickelt, anbietet oder einsetzt. Das Register ist die Grundlage für die Einstufung nach der KI-Verordnung, für die Betreiberpflichten und für die Abstimmung mit dem Datenschutz. Die Risikoklasse lässt sich mit der Risikoklassifizierung belegen.',
		'One entry per AI system the organisation develops, provides or uses. The register is the basis for classification under the AI Act, for deployer duties and for alignment with data protection. The risk class can be backed by the risk classification.'
	),
	sources: [
		{ law: 'KI-VO', ref: 'Art. 3 Nr. 1' },
		{ law: 'KI-VO', ref: 'Art. 4' },
		{ law: 'KI-VO', ref: 'Art. 6' },
		{ law: 'KI-VO', ref: 'Art. 26' },
		{ law: 'KI-VO', ref: 'Art. 50' }
	],
	titleField: 'name',
	sections: [
		{
			id: 'system',
			title: L('Das System', 'The system'),
			fields: [
				{
					id: 'name',
					type: 'text',
					label: L('Bezeichnung', 'Name'),
					required: true,
					listColumn: true
				},
				{
					id: 'zweck',
					type: 'textarea',
					label: L('Zweck und Einsatzbereich', 'Purpose and area of use'),
					help: L(
						'Wofür wird das System eingesetzt, wer nutzt es, wen betreffen die Ergebnisse?',
						'What is the system used for, who uses it, whom do its outputs affect?'
					),
					cite: { law: 'KI-VO', ref: 'Art. 3 Nr. 12' },
					required: true
				},
				{ id: 'anbieter', type: 'text', label: L('Anbieter (Hersteller)', 'Provider (vendor)') },
				{ id: 'modell', type: 'text', label: L('Modell und Version', 'Model and version') },
				{
					id: 'gpai',
					type: 'boolean',
					label: L(
						'Beruht auf einem KI-Modell mit allgemeinem Verwendungszweck',
						'Built on a general-purpose AI model'
					),
					cite: { law: 'KI-VO', ref: 'Art. 3 Nr. 63' }
				}
			]
		},
		{
			id: 'rolle',
			title: L('Rolle und Verantwortung', 'Role and responsibility'),
			fields: [
				{
					id: 'rolle',
					type: 'select',
					label: L('Rolle der Organisation', 'Role of the organisation'),
					options: [
						{ value: 'betreiber', label: L('Betreiber', 'Deployer') },
						{ value: 'anbieter', label: L('Anbieter', 'Provider') },
						{ value: 'beides', label: L('Anbieter und Betreiber', 'Provider and deployer') }
					],
					help: L(
						'Anbieter ist, wer das System entwickelt oder unter eigenem Namen in Verkehr bringt; Betreiber, wer es in eigener Verantwortung verwendet.',
						'A provider develops the system or places it on the market under its own name; a deployer uses it under its own authority.'
					),
					cite: { law: 'KI-VO', ref: 'Art. 3 Nr. 3 und 4' },
					required: true,
					listColumn: true
				},
				{
					id: 'abteilung',
					type: 'text',
					label: L('Abteilung', 'Department'),
					suggest: DEPARTMENT_SOURCES
				},
				{
					id: 'verantwortlich',
					type: 'text',
					label: L('Verantwortliche Person', 'Responsible person'),
					listColumn: true
				}
			]
		},
		{
			id: 'daten',
			title: L('Daten', 'Data'),
			fields: [
				{
					id: 'personenbezug',
					type: 'boolean',
					label: L('Verarbeitet personenbezogene Daten', 'Processes personal data'),
					cite: { law: 'DSGVO', ref: 'Art. 4 Nr. 1' }
				},
				{
					id: 'datenkategorien',
					type: 'multiselect',
					label: L('Datenkategorien', 'Data categories'),
					options: [
						{ value: 'stammdaten', label: L('Stamm- und Kontaktdaten', 'Master and contact data') },
						{ value: 'beschaeftigte', label: L('Beschäftigtendaten', 'Employee data') },
						{
							value: 'kunden',
							label: L('Kunden- und Vertragsdaten', 'Customer and contract data')
						},
						{ value: 'nutzung', label: L('Nutzungs- und Protokolldaten', 'Usage and log data') },
						{
							value: 'art9',
							label: L('Besondere Kategorien (Art. 9 DSGVO)', 'Special categories (Art. 9 GDPR)')
						},
						{ value: 'biometrie', label: L('Biometrische Daten', 'Biometric data') },
						{ value: 'minderjaehrige', label: L('Daten Minderjähriger', 'Data of minors') }
					]
				}
			]
		},
		{
			id: 'abnahme',
			title: L('Abnahmekriterien', 'Acceptance criteria'),
			intro: L(
				'Woran der Betreiber festmacht, dass das System für den Einsatz taugt. Die Kriterien sind vor der Freigabe festzulegen und im Pilot zu prüfen. Die Anforderungen an das System selbst (Art. 9 bis 15) erfüllt der Anbieter; der Betreiber prüft, ob sie im eigenen Einsatz halten.',
				'What the deployer uses to decide that the system is fit for use. Set the criteria before approval and test them in the pilot. The requirements for the system itself (Art. 9 to 15) are the provider’s to meet; the deployer checks that they hold in its own use.'
			),
			fields: [
				{
					id: 'ak_korrektheit',
					type: 'text',
					label: L('Korrektheit', 'Correctness'),
					help: L(
						'Welche Genauigkeit reicht? Z. B. „mind. 95 % richtige Antworten in einer Stichprobe von 100 Fällen“.',
						'What accuracy is enough? E.g. "at least 95% correct answers in a sample of 100 cases".'
					),
					cite: { law: 'KI-VO', ref: 'Art. 26 Abs. 5' }
				},
				{
					id: 'ak_eingreifen',
					type: 'text',
					label: L('Eingreifen durch Menschen', 'Human intervention'),
					help: L(
						'Wer kann das System anhalten oder ein Ergebnis übersteuern, und wie schnell? Z. B. „Teamleitung, sofort über den Schalter im Admin-Bereich“.',
						'Who can stop the system or override a result, and how fast? E.g. "team lead, immediately via the admin switch".'
					),
					cite: { law: 'KI-VO', ref: 'Art. 26 Abs. 2' }
				},
				{
					id: 'ak_transparenz',
					type: 'text',
					label: L('Transparenz', 'Transparency'),
					help: L(
						'Sind Modellversion und Dokumentation des Anbieters bekannt? Z. B. „Version und Modellkarte liegen vor“.',
						'Are the model version and the provider’s documentation known? E.g. "version and model card on file".'
					),
					cite: { law: 'KI-VO', ref: 'Art. 26 Abs. 1' }
				},
				{
					id: 'ak_robustheit',
					type: 'text',
					label: L('Robustheit', 'Robustness'),
					help: L(
						'Wie verhält sich das System bei falschen oder gezielt manipulierten Eingaben? Z. B. „Bei unklarer Eingabe Rückfrage statt Antwort; Injektionstest bestanden“.',
						'How does the system behave on wrong or deliberately manipulated input? E.g. "asks back on unclear input instead of answering; injection test passed".'
					),
					cite: { law: 'KI-VO', ref: 'Art. 26 Abs. 5' }
				},
				{
					id: 'ak_fairness',
					type: 'text',
					label: L('Fairness', 'Fairness'),
					help: L(
						'Nur wenn das System über Menschen entscheidet: keine ungerechtfertigten Unterschiede zwischen Gruppen. Z. B. „Trefferquote je Gruppe weicht um höchstens 5 Prozentpunkte ab“.',
						'Only if the system decides about people: no unjustified differences between groups. E.g. "hit rate per group differs by at most 5 percentage points".'
					),
					cite: { law: 'KI-VO', ref: 'Art. 26 Abs. 4' }
				}
			]
		},
		{
			id: 'betrieb',
			title: L('Betrieb und Überwachung', 'Operation and monitoring'),
			intro: L(
				'Ein System, das sich ändert, muss erneut geprüft werden. Der Betreiber überwacht den Betrieb nach der Betriebsanleitung.',
				'A system that changes must be tested again. The deployer monitors operation according to the instructions for use.'
			),
			fields: [
				{
					id: 'aenderung',
					type: 'select',
					label: L('Wie sich das System ändert', 'How the system changes'),
					options: [
						{
							value: 'fest',
							label: L('Fest (feste Modellversion)', 'Fixed (fixed model version)')
						},
						{
							value: 'updates',
							label: L('Ändert sich durch Anbieter-Updates', 'Changes through vendor updates')
						},
						{ value: 'lernt', label: L('Lernt selbst weiter', 'Keeps learning on its own') }
					],
					cite: { law: 'KI-VO', ref: 'Art. 26 Abs. 5' }
				},
				{
					id: 'modellversion',
					type: 'text',
					label: L('Aktuelle Modellversion', 'Current model version')
				},
				{
					id: 'letzte_aenderung',
					type: 'date',
					label: L('Letzte Änderung am', 'Last change on')
				},
				{
					id: 'drift',
					type: 'textarea',
					label: L('Beobachtete Abweichungen (Drift)', 'Observed drift'),
					help: L(
						'Z. B. mehr Fehlerfälle, andere Tonalität oder auffällige Ergebnisse seit einem Update.',
						'E.g. more errors, a different tone or odd results since an update.'
					)
				},
				{
					id: 'nachtest',
					type: 'date',
					label: L('Nächster Test', 'Next re-test'),
					help: L(
						'Spätestens nach der nächsten Änderung und regelmäßig, solange sich das System ändern kann.',
						'At the latest after the next change, and regularly while the system can change.'
					),
					cite: { law: 'KI-VO', ref: 'Art. 26 Abs. 5' }
				}
			]
		},
		{
			id: 'einstufung',
			title: L('Einstufung und Status', 'Classification and status'),
			fields: [
				{
					id: 'risikoklasse',
					type: 'select',
					label: L('Risikoklasse', 'Risk class'),
					options: [
						{
							value: 'verboten',
							label: L('Verbotene Praxis (Art. 5)', 'Prohibited practice (Art. 5)')
						},
						{ value: 'hochriskant', label: L('Hochrisiko (Art. 6)', 'High-risk (Art. 6)') },
						{
							value: 'art6_3',
							label: L('Nicht hochriskant nach Art. 6 Abs. 3', 'Not high-risk under Art. 6(3)')
						},
						{
							value: 'art50',
							label: L('Transparenzpflichten (Art. 50)', 'Transparency (Art. 50)')
						},
						{ value: 'minimal', label: L('Minimales Risiko', 'Minimal risk') },
						{
							value: 'ausserhalb',
							label: L(
								'Kein KI-System oder außerhalb des Anwendungsbereichs',
								'Not an AI system or outside the scope'
							)
						},
						{ value: 'ungeklaert', label: L('Ungeklärt', 'Unclear') }
					],
					cite: { law: 'KI-VO', ref: 'Art. 6' },
					listColumn: true
				},
				{
					id: 'einstufung',
					type: 'assessment',
					tool: 'risikoklassifizierung',
					label: L('Risikoklassifizierung', 'Risk classification')
				},
				{
					id: 'status',
					type: 'select',
					label: L('Status', 'Status'),
					options: [
						{ value: 'geplant', label: L('Geplant', 'Planned') },
						{ value: 'pruefung', label: L('In Prüfung', 'Under review') },
						{ value: 'aktiv', label: L('Im Einsatz', 'In use') },
						{ value: 'ausser_betrieb', label: L('Außer Betrieb', 'Retired') }
					],
					required: true,
					listColumn: true
				},
				{ id: 'inbetriebnahme', type: 'date', label: L('Im Einsatz seit', 'In use since') },
				{
					id: 'wiedervorlage',
					type: 'date',
					label: L('Wiedervorlage', 'Next review'),
					help: L(
						'Nächste Überprüfung von Einstufung und Angaben, spätestens bei Änderung des Zwecks.',
						'Next review of classification and details, at the latest when the purpose changes.'
					)
				},
				{ id: 'notizen', type: 'textarea', label: L('Notizen', 'Notes') }
			]
		}
	],
	example: {
		name: 'Übersetzungsassistent im Kundenservice (Beispiel)',
		zweck:
			'Übersetzt eingehende Kundenanfragen und Antwortentwürfe; die Antwort gibt immer ein Mensch frei.',
		anbieter: 'Externer SaaS-Anbieter',
		modell: 'Sprachmodell des Anbieters, Version laut Vertrag',
		gpai: true,
		rolle: 'betreiber',
		abteilung: 'Kundenservice',
		verantwortlich: 'Leitung Kundenservice',
		personenbezug: true,
		datenkategorien: ['kunden'],
		risikoklasse: 'minimal',
		status: 'aktiv',
		inbetriebnahme: '2026-06-01',
		wiedervorlage: '2027-06-01',
		ak_korrektheit: 'Mind. 95 % richtige Übersetzungen in einer Stichprobe von 100 Anfragen.',
		ak_eingreifen:
			'Mitarbeitende ändern jeden Entwurf; die Teamleitung kann das Tool sofort abschalten.',
		ak_transparenz: 'Modellversion und Dokumentation des Anbieters liegen vor.',
		ak_robustheit:
			'Bei unleserlichem oder manipuliertem Text kein Entwurf, sondern Hinweis an den Menschen.',
		ak_fairness: 'Entfällt: das System entscheidet nicht über Personen.',
		aenderung: 'updates',
		modellversion: 'Version laut Vertrag',
		letzte_aenderung: '2026-09-15',
		nachtest: '2027-03-01'
	}
};
