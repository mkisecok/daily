import type { RecordToolDefinition, RecordView } from '../../records/types.js';

const L = (de: string, en: string) => ({ de, en });

/** nonconformities need a corrective action; observations and positive findings do not */
export const isNonconformity = (record: RecordView) =>
	record.data.kategorie === 'wesentlich' || record.data.kategorie === 'gering';

/** the same nonconformity was found before: the earlier corrective action did not work */
export const isRepeat = (record: RecordView) =>
	isNonconformity(record) &&
	typeof record.data.wiederholung === 'string' &&
	record.data.wiederholung !== '';

/** an audit finding with its corrective action, from recording to verified effectiveness */
export const definition: RecordToolDefinition = {
	slug: 'feststellungen',
	version: 2,
	intro: L(
		'Ein Eintrag je Feststellung eines Audits oder einer anderen Quelle, etwa eines Vorfalls oder einer Beschwerde. Abweichungen werden nach Kap. 10.2 von ISO 27001 und ISO 42001 verfolgt: Korrektur, Ursache, ähnliche Fälle, Korrekturmaßnahme mit Verantwortlichem und Frist, Wirksamkeit und nötige Änderungen am Managementsystem. Die Fristen erscheinen unter Fristen.',
		'One entry per finding of an audit or another source, such as an incident or a complaint. Nonconformities are tracked under clause 10.2 of ISO 27001 and ISO 42001: correction, cause, similar cases, corrective action with owner and deadline, effectiveness and any changes to the management system. The deadlines appear under Deadlines.'
	),
	sources: [
		{ law: 'ISO 27001', ref: 'Kap. 10.2' },
		{ law: 'ISO 42001', ref: 'Kap. 10.2' },
		{ law: 'ISO 19011', ref: 'Kap. 6.4.8, 6.4.10' }
	],
	titleField: 'titel',
	sections: [
		{
			id: 'feststellung',
			title: L('Feststellung', 'Finding'),
			fields: [
				{
					id: 'titel',
					type: 'text',
					label: L('Kurzbezeichnung', 'Short title'),
					required: true,
					listColumn: true
				},
				{
					id: 'quelle',
					type: 'select',
					label: L('Quelle', 'Source'),
					options: [
						{ value: 'intern', label: L('Internes Audit', 'Internal audit') },
						{
							value: 'zertifizierung',
							label: L('Zertifizierungsaudit (Third Party)', 'Certification audit (third party)')
						},
						{
							value: 'kunde',
							label: L('Kunden- oder Lieferantenaudit', 'Customer or supplier audit')
						},
						{ value: 'bewertung', label: L('Managementbewertung', 'Management review') },
						{
							value: 'vorfall',
							label: L('Vorfall, Beschwerde oder Prüfung', 'Incident, complaint or review')
						}
					],
					help: L(
						'Abweichungen sind nach Kap. 10.2 zu behandeln, gleich woher sie kommen.',
						'Nonconformities are handled under clause 10.2 wherever they come from.'
					)
				},
				{
					id: 'audit',
					type: 'reference',
					tool: 'auditprogramm',
					label: L('Audit', 'Audit'),
					listColumn: true
				},
				{
					id: 'kategorie',
					type: 'select',
					label: L('Einstufung', 'Grading'),
					options: [
						{ value: 'wesentlich', label: L('Wesentliche Abweichung', 'Major nonconformity') },
						{ value: 'gering', label: L('Geringfügige Abweichung', 'Minor nonconformity') },
						{ value: 'hinweis', label: L('Verbesserungspotenzial', 'Opportunity for improvement') },
						{ value: 'positiv', label: L('Positive Feststellung', 'Positive finding') }
					],
					required: true,
					listColumn: true
				},
				{
					id: 'wiederholung',
					type: 'reference',
					tool: 'feststellungen',
					label: L('Wiederholung von', 'Repeat of'),
					help: L(
						'Die frühere Feststellung, wenn dieselbe Abweichung schon einmal festgestellt wurde. Dann hat die frühere Korrekturmaßnahme nicht gewirkt; die frühere Feststellung zeigt diese als verknüpften Eintrag.',
						'The earlier finding, if the same nonconformity was found before. The earlier corrective action then did not work; the earlier finding shows this one as a linked entry.'
					),
					cite: { law: 'ISO 27001', ref: 'Kap. 10.2 lit. d' },
					when: (data) => data.kategorie === 'wesentlich' || data.kategorie === 'gering'
				},
				{
					id: 'anforderung',
					type: 'text',
					label: L('Anforderung', 'Requirement'),
					help: L(
						'Warum es eine Abweichung ist: gegen welche Vorgabe, z. B. „Art. 32 Abs. 1 lit. c DSGVO“ oder eine interne Richtlinie.',
						'Why it is a nonconformity: against which requirement, e.g. "Art. 32(1)(c) GDPR" or an internal policy.'
					)
				},
				{
					id: 'ort',
					type: 'text',
					label: L('Bereich oder Tätigkeit', 'Area or activity'),
					help: L(
						'Wo es festgestellt wurde: Abteilung, Standort, Verfahren oder Tätigkeit.',
						'Where it was found: department, site, procedure or activity.'
					)
				},
				{
					id: 'sachverhalt',
					type: 'textarea',
					label: L('Sachverhalt', 'Facts'),
					required: true,
					help: L(
						'Was festgestellt wurde, in Zahlen und Fakten und bezogen auf die Stichprobe, z. B. „3 von 10 geprüften Konten waren aktiv“. Ohne Wertung wie „umfassend“ oder „gut“ und ohne Vorgabe für die Lösung.',
						'What was found, in figures and facts and related to the sample, e.g. "3 of 10 accounts checked were active". Without judgements such as "comprehensive" or "good", and without prescribing the solution.'
					),
					cite: { law: 'ISO 19011', ref: 'Kap. 6.4.8' }
				},
				{ id: 'nachweis', type: 'textarea', label: L('Objektiver Nachweis', 'Objective evidence') },
				{
					id: 'anerkannt',
					type: 'select',
					label: L('Stellung der geprüften Stelle', 'Position of the auditee'),
					options: [
						{ value: 'ja', label: L('Anerkannt', 'Accepted') },
						{ value: 'strittig', label: L('Strittig', 'Disputed') }
					],
					help: L(
						'Die Feststellung wird in der Abschlussbesprechung vorgestellt. Ist sie strittig, werden beide Sichtweisen festgehalten und im Bericht genannt.',
						'The finding is presented at the closing meeting. If it is disputed, both views are recorded and named in the report.'
					),
					cite: { law: 'ISO 19011', ref: 'Kap. 6.4.10' }
				},
				{
					id: 'stellungnahme',
					type: 'textarea',
					label: L('Sicht der geprüften Stelle', 'View of the auditee'),
					when: (data) => data.anerkannt === 'strittig'
				}
			]
		},
		{
			id: 'korrektur',
			title: L('Korrektur', 'Correction'),
			fields: [
				{
					id: 'sofort',
					type: 'textarea',
					label: L('Sofortmaßnahme (Korrektur)', 'Immediate correction'),
					help: L(
						'Was den Fehler selbst behebt und die Folgen begrenzt, etwa Konten sperren. Beseitigt nicht die Ursache.',
						'What fixes the error itself and limits its consequences, e.g. locking accounts. It does not remove the cause.'
					),
					cite: { law: 'ISO 27001', ref: 'Kap. 10.2 lit. a' }
				},
				{
					id: 'ursache',
					type: 'textarea',
					label: L('Ursache', 'Root cause'),
					help: L(
						'Warum es passiert ist, nicht wer. Methoden wie „5 Warum“ oder ein Ursache-Wirkungs-Diagramm helfen, über das Symptom hinauszukommen.',
						'Why it happened, not who. Methods such as “5 whys” or a cause-and-effect diagram help to get past the symptom.'
					),
					cite: { law: 'ISO 27001', ref: 'Kap. 10.2 lit. b' }
				},
				{
					id: 'aehnliche',
					type: 'textarea',
					label: L('Ähnliche Fälle', 'Similar cases'),
					help: L(
						'Ob die gleiche Abweichung an anderer Stelle besteht oder auftreten könnte, etwa in anderen Abteilungen, Standorten oder Systemen, und was dort geprüft wurde.',
						'Whether the same nonconformity exists or could occur elsewhere, e.g. in other departments, sites or systems, and what was checked there.'
					),
					cite: { law: 'ISO 27001', ref: 'Kap. 10.2 lit. b' }
				},
				{ id: 'massnahme', type: 'textarea', label: L('Korrekturmaßnahme', 'Corrective action') },
				{
					id: 'verantwortlich',
					type: 'text',
					label: L('Verantwortlich', 'Owner'),
					listColumn: true
				},
				{ id: 'frist', type: 'date', label: L('Umsetzen bis', 'Implement by'), listColumn: true },
				{ id: 'umgesetzt_am', type: 'date', label: L('Umgesetzt am', 'Implemented on') }
			]
		},
		{
			id: 'wirksamkeit',
			title: L('Wirksamkeit', 'Effectiveness'),
			fields: [
				{
					id: 'pruefen_am',
					type: 'date',
					label: L('Wirksamkeit prüfen am', 'Check effectiveness on')
				},
				{
					id: 'wirksamkeit',
					type: 'textarea',
					label: L('Ergebnis der Wirksamkeitsprüfung', 'Result of the effectiveness check'),
					help: L(
						'Woran die Wirksamkeit gemessen wurde, etwa eine neue Stichprobe ohne Befund. Die bloße Umsetzung belegt sie nicht.',
						'What effectiveness was measured by, e.g. a new sample without findings. Implementation alone does not prove it.'
					),
					cite: { law: 'ISO 27001', ref: 'Kap. 10.2 lit. d' }
				},
				{
					id: 'aenderungen',
					type: 'textarea',
					label: L('Änderungen am Managementsystem', 'Changes to the management system'),
					help: L(
						'Was angepasst wurde, etwa Prozessbeschreibung, Risikobeurteilung oder Schulung. „Keine“, wenn nichts nötig war.',
						'What was adjusted, e.g. process description, risk assessment or training. “None” if nothing was needed.'
					),
					cite: { law: 'ISO 27001', ref: 'Kap. 10.2 lit. e' }
				}
			]
		}
	],
	workflow: {
		states: [
			{ id: 'offen', label: L('Offen', 'Open') },
			{ id: 'massnahme', label: L('Maßnahme festgelegt', 'Action set') },
			{ id: 'umgesetzt', label: L('Umgesetzt', 'Implemented') },
			{ id: 'wirksam', label: L('Wirksam', 'Effective'), terminal: true },
			{ id: 'geschlossen', label: L('Geschlossen', 'Closed'), terminal: true }
		],
		initialState: 'offen',
		transitions: [
			{
				from: 'offen',
				to: 'massnahme',
				label: L('Maßnahme festlegen', 'Set the action'),
				requires: ['massnahme', 'verantwortlich', 'frist'],
				check: (record) =>
					isNonconformity(record) && !record.data.ursache
						? L(
								'Bei einer Abweichung zuerst die Ursache festhalten.',
								'For a nonconformity, record the root cause first.'
							)
						: null
			},
			{
				from: 'offen',
				to: 'geschlossen',
				label: L('Ohne Maßnahme schließen', 'Close without action'),
				check: (record) =>
					isNonconformity(record)
						? L(
								'Abweichungen brauchen eine Korrekturmaßnahme.',
								'Nonconformities need a corrective action.'
							)
						: null
			},
			{
				from: 'massnahme',
				to: 'umgesetzt',
				label: L('Als umgesetzt erfassen', 'Record as implemented'),
				requires: ['umgesetzt_am']
			},
			{
				from: 'umgesetzt',
				to: 'wirksam',
				label: L('Wirksamkeit bestätigen', 'Confirm effectiveness'),
				requires: ['wirksamkeit']
			},
			{
				from: 'umgesetzt',
				to: 'massnahme',
				label: L('Nicht wirksam: neue Maßnahme', 'Not effective: new action')
			}
		]
	},
	example: {
		titel: 'Zugriffsrechte ausgeschiedener Beschäftigter (Beispiel)',
		quelle: 'intern',
		kategorie: 'wesentlich',
		anforderung: 'Art. 32 Abs. 1 lit. b DSGVO; interne Richtlinie Berechtigungen',
		ort: 'IT-Betrieb, Austrittsprozess, Kundensystem',
		sachverhalt:
			'3 von 10 geprüften Konten von Beschäftigten, die im ersten Halbjahr ausgeschieden sind, waren im Kundensystem noch aktiv.',
		nachweis:
			'Stichprobe von zehn Austritten gegen die Benutzerliste des Kundensystems vom Audittag.',
		ursache:
			'Die Personalabteilung meldet Austritte an die IT, aber nicht an die Fachanwendungen mit eigener Benutzerverwaltung.',
		anerkannt: 'ja',
		sofort: 'Die drei Konten wurden am Audittag gesperrt.',
		aehnliche:
			'Abgleich aller Fachanwendungen mit eigener Benutzerverwaltung: im Ticketsystem ein weiteres verwaistes Konto, ebenfalls gesperrt.',
		massnahme:
			'Austrittsmeldung um alle Systeme mit eigener Benutzerverwaltung erweitern; halbjährlicher Abgleich der Benutzerlisten.',
		verantwortlich: 'Leitung IT',
		frist: '2026-12-31',
		pruefen_am: '2027-03-31'
	}
};
