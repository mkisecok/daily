import { checkFields } from '../../records/checks.js';
import type { FieldDef, RecordData, RecordToolDefinition } from '../../records/types.js';
import type { Localized } from '../types.js';

const L = (de: string, en: string) => ({ de, en });

/**
 * one Art. 28(3) clause: a checklist point citing its letter. Every clause
 * is required by law, so none can be "not applicable".
 */
function clause(id: string, ref: string, label: Localized): FieldDef & { type: 'check' } {
	return { id, type: 'check', label, cite: { law: 'DSGVO', ref }, na: false };
}

/** the clauses Art. 28(3) requires, in the order of the provision */
export const CLAUSES: (FieldDef & { type: 'check' })[] = [
	clause(
		'grundlagen',
		'Art. 28 Abs. 3 Satz 1',
		L(
			'Gegenstand, Dauer, Art und Zweck, Datenarten, Kategorien Betroffener sowie Rechte und Pflichten des Verantwortlichen sind festgelegt',
			'Subject matter, duration, nature and purpose, types of data, categories of data subjects and the controller’s rights and obligations are set out'
		)
	),
	clause(
		'lit_a',
		'Art. 28 Abs. 3 lit. a',
		L(
			'Verarbeitung nur auf dokumentierte Weisung, auch bei Übermittlungen in Drittländer',
			'Processing only on documented instructions, including transfers to third countries'
		)
	),
	clause(
		'lit_b',
		'Art. 28 Abs. 3 lit. b',
		L(
			'Die befugten Personen sind zur Vertraulichkeit verpflichtet',
			'Authorised persons are committed to confidentiality'
		)
	),
	clause(
		'lit_c',
		'Art. 28 Abs. 3 lit. c',
		L('Maßnahmen nach Art. 32 sind vereinbart', 'Measures under Art. 32 are agreed')
	),
	clause(
		'lit_d',
		'Art. 28 Abs. 3 lit. d',
		L(
			'Unterauftragsverarbeiter nur unter den Bedingungen des Art. 28 Abs. 2 und 4',
			'Sub-processors only under the conditions of Art. 28(2) and (4)'
		)
	),
	clause(
		'lit_e',
		'Art. 28 Abs. 3 lit. e',
		L('Unterstützung bei Anträgen betroffener Personen', 'Assistance with data subject requests')
	),
	clause(
		'lit_f',
		'Art. 28 Abs. 3 lit. f',
		L(
			'Unterstützung bei Sicherheit, Meldungen von Datenpannen und DSFA (Art. 32 bis 36)',
			'Assistance with security, breach notifications and DPIA (Art. 32 to 36)'
		)
	),
	clause(
		'lit_g',
		'Art. 28 Abs. 3 lit. g',
		L(
			'Löschung oder Rückgabe aller Daten nach Ende der Leistungen',
			'Deletion or return of all data after the end of the services'
		)
	),
	clause(
		'lit_h',
		'Art. 28 Abs. 3 lit. h',
		L(
			'Nachweise und Überprüfungen einschließlich Inspektionen werden ermöglicht',
			'Information and audits, including inspections, are made possible'
		)
	),
	clause(
		'hinweis',
		'Art. 28 Abs. 3 UAbs. 2',
		L(
			'Unverzüglicher Hinweis, wenn eine Weisung gegen Datenschutzrecht verstößt',
			'Immediate notice if an instruction infringes data protection law'
		)
	)
];

/**
 * one Art. 26 point. Only the contact point is optional in the law ("may"),
 * so only it can be "not applicable".
 */
function jointClause(
	id: string,
	ref: string,
	label: Localized,
	na = false
): FieldDef & { type: 'check' } {
	return { id, type: 'check', label, cite: { law: 'DSGVO', ref }, na };
}

/** what Art. 26 requires of the arrangement between joint controllers */
export const JOINT_CLAUSES: (FieldDef & { type: 'check' })[] = [
	jointClause(
		'gv_pflichten',
		'Art. 26 Abs. 1 Satz 2',
		L(
			'Eine Vereinbarung legt transparent fest, wer welche Pflichten erfüllt, insbesondere die Rechte betroffener Personen und die Informationen nach Art. 13 und 14',
			'An arrangement sets out transparently who meets which obligations, in particular data subject rights and the information under Art. 13 and 14'
		)
	),
	jointClause(
		'gv_anlaufstelle',
		'Art. 26 Abs. 1 Satz 3',
		L(
			'Eine Anlaufstelle für betroffene Personen ist angegeben',
			'A contact point for data subjects is designated'
		),
		true
	),
	jointClause(
		'gv_rollen',
		'Art. 26 Abs. 2 Satz 1',
		L(
			'Die Vereinbarung gibt die tatsächlichen Funktionen und Beziehungen gegenüber betroffenen Personen wieder',
			'The arrangement reflects the actual roles and relationships towards data subjects'
		)
	),
	jointClause(
		'gv_wesentliches',
		'Art. 26 Abs. 2 Satz 2',
		L(
			'Das Wesentliche der Vereinbarung wird betroffenen Personen zur Verfügung gestellt',
			'The essence of the arrangement is made available to data subjects'
		)
	),
	jointClause(
		'gv_rechte',
		'Art. 26 Abs. 3',
		L(
			'Die Vereinbarung hindert betroffene Personen nicht, ihre Rechte gegenüber jedem Verantwortlichen geltend zu machen',
			'The arrangement does not stop data subjects from exercising their rights against each controller'
		)
	)
];

/** the counterparty is a joint controller under Art. 26, not a processor */
export const isJoint = (data: RecordData) => data.beziehung === 'gemeinsam';
const processor = (data: RecordData) => !isJoint(data);

/** sub-processors are allowed, with either kind of authorisation */
export const subProcessors = (data: RecordData) =>
	processor(data) && (data.genehmigung === 'einzeln' || data.genehmigung === 'allgemein');

const said = (value: unknown) => typeof value === 'string' && value.trim() !== '';

/** the processor announced a new or changed sub-processor */
export const changeAnnounced = (data: RecordData) =>
	subProcessors(data) && (said(data.aenderung_am) || said(data.aenderung));

/** a processor contract: one record per processor and service */
export const definition: RecordToolDefinition = {
	slug: 'avv-pruefung',
	version: 4,
	intro: L(
		'Ein Eintrag je Auftragsverarbeiter und Leistung. Die Prüfliste folgt Art. 28 Abs. 3 DSGVO; nicht erfüllte Punkte erscheinen mit ihrem Buchstaben im Ergebnis. Mit Wiedervorlage wird der Vertrag zur Frist. Wer Zwecke und Mittel gemeinsam mit Ihnen festlegt, ist gemeinsam Verantwortlicher: dann prüft der Eintrag die Vereinbarung nach Art. 26. Steuerberater, Rechtsanwälte, Banken und Postdienste entscheiden in der Regel selbst über die Daten und sind keine Auftragsverarbeiter; für sie ist kein AVV nötig (DSK-Kurzpapier Nr. 13).',
		'One entry per processor and service. The checklist follows Art. 28(3) GDPR; clauses not met appear with their letter in the result. A review date turns the contract into a deadline. Whoever decides purposes and means together with you is a joint controller: the entry then checks the arrangement under Art. 26. Tax advisers, lawyers, banks and postal services usually decide on the data themselves and are not processors; they need no processor contract (DSK Kurzpapier Nr. 13).'
	),
	sources: [
		{ law: 'DSGVO', ref: 'Art. 28' },
		{ law: 'DSGVO', ref: 'Art. 26' },
		{ law: 'EDPB', ref: 'Leitlinien 07/2020' },
		{ law: 'EDPB', ref: 'Stellungnahme 22/2024' },
		{ law: 'DSK', ref: 'Kurzpapier Nr. 13' }
	],
	titleField: 'dienstleister',
	sections: [
		{
			id: 'vertrag',
			title: L('Vertragspartner und Leistung', 'Counterparty and service'),
			fields: [
				{
					id: 'beziehung',
					type: 'select',
					label: L('Rolle des Vertragspartners', 'Role of the counterparty'),
					options: [
						{
							value: 'auftragsverarbeitung',
							label: L('Auftragsverarbeiter (Art. 28)', 'Processor (Art. 28)')
						},
						{
							value: 'gemeinsam',
							label: L('Gemeinsam Verantwortlicher (Art. 26)', 'Joint controller (Art. 26)')
						}
					],
					help: L(
						'Gemeinsam verantwortlich ist, wer Zwecke und Mittel der Verarbeitung mit Ihnen gemeinsam festlegt, etwa bei einer gemeinsamen Fanpage, einem Konzern-Bewerberportal oder einer Kooperation mit gemeinsamer Kundendatei.',
						'A joint controller decides the purposes and means of the processing together with you, for example a shared fan page, a group applicant portal or a partnership with a shared customer file.'
					),
					cite: { law: 'EDPB', ref: 'Leitlinien 07/2020' }
				},
				{
					id: 'dienstleister',
					type: 'text',
					label: L('Vertragspartner', 'Counterparty'),
					required: true,
					listColumn: true
				},
				{
					id: 'vvt',
					type: 'reference',
					tool: 'vvt',
					label: L('Verarbeitungstätigkeit im VVT', 'Processing activity in the record'),
					help: L(
						'Die Verarbeitungstätigkeit, für die der Auftragsverarbeiter eingesetzt wird.',
						'The processing activity the processor is engaged for.'
					)
				},
				{
					id: 'leistung',
					type: 'textarea',
					label: L(
						'Leistung und Gegenstand der Verarbeitung',
						'Service and subject matter of the processing'
					),
					required: true
				},
				{
					id: 'verarbeitungen',
					type: 'text',
					label: L('Betroffene Verarbeitungstätigkeiten', 'Processing activities concerned')
				},
				{
					id: 'vertragsart',
					type: 'select',
					label: L('Vertragsgrundlage', 'Contract basis'),
					options: [
						{ value: 'eigen', label: L('Eigener Vertrag', 'Own contract') },
						{
							value: 'anbieter',
							label: L('Vertrag des Auftragsverarbeiters', 'Processor’s contract')
						},
						{
							value: 'scc',
							label: L(
								'EU-Standardvertragsklauseln nach Art. 28 Abs. 7',
								'EU standard contractual clauses under Art. 28(7)'
							)
						}
					],
					cite: { law: 'DSGVO', ref: 'Art. 28 Abs. 3, 7' },
					when: processor
				},
				{ id: 'vertragsdatum', type: 'date', label: L('Vertrag vom', 'Contract dated') },
				{
					id: 'sitz',
					type: 'select',
					label: L('Verarbeitungsort', 'Place of processing'),
					options: [
						{ value: 'eu', label: L('EU/EWR', 'EU/EEA') },
						{ value: 'drittland', label: L('Auch in Drittländern', 'Also in third countries') }
					],
					listColumn: true
				},
				{
					id: 'drittland_details',
					type: 'textarea',
					label: L(
						'Drittländer und Grundlage der Übermittlung',
						'Third countries and transfer basis'
					),
					cite: { law: 'DSGVO', ref: 'Art. 44' },
					when: (data) => data.sitz === 'drittland'
				},
				{
					id: 'transfer_check',
					type: 'assessment',
					tool: 'drittland-transfer',
					label: L('Drittlandprüfung', 'Third-country transfer check'),
					when: (data) => data.sitz === 'drittland'
				},
				{
					id: 'besondere_kategorien',
					type: 'boolean',
					label: L(
						'Besondere Kategorien personenbezogener Daten betroffen',
						'Special categories of personal data involved'
					),
					cite: { law: 'DSGVO', ref: 'Art. 9 Abs. 1' }
				}
			]
		},
		{
			id: 'pruefliste',
			title: L('Prüfliste Art. 28 Abs. 3', 'Checklist Art. 28(3)'),
			when: processor,
			intro: L(
				'„Ja“, wenn der Vertrag die Pflicht ausdrücklich regelt; offen lassen, solange nicht geprüft.',
				'"Yes" if the contract covers the obligation expressly; leave open while not yet checked.'
			),
			fields: [
				...CLAUSES.flatMap((c) =>
					checkFields({ id: c.id, label: c.label, cite: c.cite, na: false })
				),
				{
					id: 'meldung_pannen',
					type: 'boolean',
					label: L(
						'Datenpannen werden unverzüglich gemeldet',
						'Breaches are reported without undue delay'
					),
					cite: { law: 'DSGVO', ref: 'Art. 33 Abs. 2' }
				}
			]
		},
		{
			id: 'gemeinsam',
			title: L('Vereinbarung nach Art. 26', 'Arrangement under Art. 26'),
			intro: L(
				'„Ja“, wenn die Vereinbarung den Punkt regelt; offen lassen, solange nicht geprüft. Beide Verantwortliche haften gegenüber betroffenen Personen, auch für den Teil des anderen (Art. 82 Abs. 4).',
				'"Yes" if the arrangement covers the point; leave open while not yet checked. Both controllers are liable towards data subjects, also for the other’s part (Art. 82(4)).'
			),
			when: isJoint,
			fields: [
				...JOINT_CLAUSES.flatMap((c) =>
					checkFields({ id: c.id, label: c.label, cite: c.cite, na: c.na })
				),
				{
					id: 'gv_weitere',
					type: 'boolean',
					label: L(
						'Auch Rechtsgrundlage, Sicherheit (Art. 32), Meldung von Datenpannen und Datenschutz-Folgenabschätzung sind verteilt',
						'Legal basis, security (Art. 32), breach notification and data protection impact assessment are allocated as well'
					),
					cite: { law: 'EDPB', ref: 'Leitlinien 07/2020' }
				},
				{
					id: 'gv_anlaufstelle_name',
					type: 'text',
					label: L('Anlaufstelle', 'Contact point'),
					when: (data) => data.gv_anlaufstelle === 'ja'
				}
			]
		},
		{
			id: 'unterauftrag',
			title: L('Unterauftragsverarbeiter', 'Sub-processors'),
			when: processor,
			fields: [
				{
					id: 'genehmigung',
					type: 'select',
					label: L('Genehmigung', 'Authorisation'),
					options: [
						{ value: 'keine', label: L('Keine Unterauftragsverarbeiter', 'No sub-processors') },
						{ value: 'einzeln', label: L('Gesonderte Genehmigung', 'Specific authorisation') },
						{ value: 'allgemein', label: L('Allgemeine Genehmigung', 'General authorisation') }
					],
					cite: { law: 'DSGVO', ref: 'Art. 28 Abs. 2' }
				},
				{
					id: 'einspruch',
					type: 'boolean',
					label: L(
						'Information über Änderungen und Einspruchsrecht vereinbart',
						'Information on changes and right to object agreed'
					),
					cite: { law: 'DSGVO', ref: 'Art. 28 Abs. 2 Satz 2' },
					when: (data) => data.genehmigung === 'allgemein'
				},
				{
					id: 'gleiche_pflichten',
					type: 'boolean',
					label: L(
						'Unterauftragsverarbeitern werden dieselben Pflichten auferlegt; der Auftragsverarbeiter haftet für sie',
						'Sub-processors take on the same obligations; the processor remains liable for them'
					),
					cite: { law: 'DSGVO', ref: 'Art. 28 Abs. 4' },
					when: subProcessors
				},
				{
					id: 'unterauftragnehmer',
					type: 'textarea',
					label: L('Unterauftragsverarbeiter im Einzelnen', 'Sub-processors in detail'),
					help: L(
						'Name, Sitz und Leistung jedes Unterauftragsverarbeiters, auch weiter unten in der Kette.',
						'Name, location and service of every sub-processor, including further down the chain.'
					),
					cite: { law: 'EDPB', ref: 'Stellungnahme 22/2024' },
					when: subProcessors
				},
				{
					id: 'aenderung_am',
					type: 'date',
					label: L('Änderung angekündigt am', 'Change announced on'),
					help: L(
						'Kündigt der Auftragsverarbeiter einen neuen oder anderen Unterauftragsverarbeiter an, hier eintragen. Bei der nächsten Ankündigung überschreiben; die Historie des Eintrags behält die früheren.',
						'When the processor announces a new or different sub-processor, enter it here. Overwrite it at the next announcement; the entry’s history keeps the earlier ones.'
					),
					cite: { law: 'DSGVO', ref: 'Art. 28 Abs. 2' },
					when: subProcessors
				},
				{
					id: 'aenderung',
					type: 'textarea',
					label: L('Angekündigte Änderung', 'Announced change'),
					help: L(
						'Wer kommt hinzu oder wird ersetzt, mit Sitz und Leistung.',
						'Who is added or replaced, with location and service.'
					),
					when: subProcessors
				},
				{
					id: 'aenderung_frist',
					type: 'date',
					label: L('Frist für Einspruch oder Zustimmung', 'Deadline to object or approve'),
					help: L(
						'Aus dem Vertrag, oft 14 oder 30 Tage ab der Ankündigung. Das Datum wird zur Frist, bis entschieden ist.',
						'From the contract, often 14 or 30 days from the announcement. The date becomes a deadline until a decision is entered.'
					),
					when: changeAnnounced
				},
				{
					id: 'aenderung_entscheidung',
					type: 'select',
					label: L('Entscheidung', 'Decision'),
					options: [
						{
							value: 'zugestimmt',
							label: L('Zugestimmt, kein Einspruch', 'Approved, no objection')
						},
						{ value: 'einspruch', label: L('Einspruch erhoben', 'Objection raised') }
					],
					when: changeAnnounced
				}
			]
		},
		{
			id: 'status',
			title: L('Garantien und Status', 'Guarantees and status'),
			fields: [
				{
					id: 'garantien',
					type: 'select',
					label: L('Nachweis hinreichender Garantien', 'Evidence of sufficient guarantees'),
					options: [
						{
							value: 'zertifikat',
							label: L(
								'Zertifizierung (z. B. ISO 27001, Art. 42)',
								'Certification (e.g. ISO 27001, Art. 42)'
							)
						},
						{
							value: 'testat',
							label: L(
								'Prüfbericht oder Testat (z. B. ISAE 3402, C5)',
								'Audit report or attestation (e.g. ISAE 3402, C5)'
							)
						},
						{ value: 'audit', label: L('Eigene Prüfung vor Ort', 'Own on-site audit') },
						{ value: 'selbstauskunft', label: L('Selbstauskunft', 'Self-assessment') },
						{ value: 'keiner', label: L('Kein Nachweis', 'No evidence') }
					],
					cite: { law: 'DSGVO', ref: 'Art. 28 Abs. 1, 5' },
					when: processor
				},
				{
					id: 'nachweis_bis',
					type: 'date',
					label: L('Nachweis gültig bis', 'Evidence valid until'),
					help: L(
						'Zertifikate und Prüfberichte laufen ab; das Datum wird zur Frist.',
						'Certificates and audit reports expire; the date becomes a deadline.'
					),
					when: (data) =>
						processor(data) && (data.garantien === 'zertifikat' || data.garantien === 'testat')
				},
				{
					id: 'status',
					type: 'select',
					label: L('Status', 'Status'),
					options: [
						{ value: 'pruefung', label: L('In Prüfung', 'Under review') },
						{
							value: 'nachbesserung',
							label: L('Nachbesserung angefordert', 'Amendment requested')
						},
						{ value: 'freigegeben', label: L('Freigegeben', 'Approved') },
						{ value: 'beendet', label: L('Beendet', 'Ended') }
					],
					required: true,
					listColumn: true
				},
				{
					id: 'loeschbestaetigung',
					type: 'boolean',
					label: L(
						'Löschung oder Rückgabe der Daten bestätigt',
						'Deletion or return of the data confirmed'
					),
					cite: { law: 'DSGVO', ref: 'Art. 28 Abs. 3 lit. g' },
					when: (data) => processor(data) && data.status === 'beendet'
				},
				{ id: 'geprueft_am', type: 'date', label: L('Zuletzt geprüft', 'Last reviewed') },
				{
					id: 'wiedervorlage',
					type: 'date',
					label: L('Wiedervorlage', 'Next review'),
					listColumn: true
				},
				{ id: 'notizen', type: 'textarea', label: L('Notizen', 'Notes') }
			]
		}
	],
	example: {
		beziehung: 'auftragsverarbeitung',
		dienstleister: 'Lohnbüro Muster GmbH (Beispiel)',
		leistung:
			'Lohn- und Gehaltsabrechnung für alle Beschäftigten, Meldungen an Finanzamt und Sozialversicherung.',
		verarbeitungen: 'Lohn- und Gehaltsabrechnung',
		vertragsart: 'anbieter',
		vertragsdatum: '2024-03-01',
		sitz: 'eu',
		besondere_kategorien: true,
		grundlagen: 'ja',
		lit_a: 'ja',
		lit_b: 'ja',
		lit_c: 'ja',
		lit_d: 'nein',
		lit_d_notiz:
			'Der Vertrag erlaubt Unterauftragnehmer pauschal, ohne Information über Änderungen.',
		lit_g: 'ja',
		hinweis: 'ja',
		meldung_pannen: true,
		genehmigung: 'allgemein',
		einspruch: false,
		gleiche_pflichten: true,
		unterauftragnehmer: 'Rechenzentrum Nord GmbH, Hamburg: Hosting der Abrechnungssoftware.',
		aenderung_am: '2026-11-20',
		aenderung:
			'Druck und Versand der Lohnabrechnungen künftig durch Druckhaus Beispiel GmbH, Leipzig.',
		aenderung_frist: '2026-12-20',
		garantien: 'selbstauskunft',
		status: 'nachbesserung',
		geprueft_am: '2026-09-01',
		wiedervorlage: '2026-12-15'
	}
};
