import type { RecordToolDefinition } from '../../records/types.js';

const L = (de: string, en: string) => ({ de, en });

/**
 * the audit report: own conclusions plus, composed on the record page, the
 * audit with its checklists and findings. Printing the record gives the
 * complete report.
 */
export const definition: RecordToolDefinition = {
	slug: 'auditbericht',
	version: 2,
	intro: L(
		'Ein Bericht je Audit, aufgebaut nach DIN EN ISO 19011 Kap. 6.5. Zusammenfassung, Gesamturteil, Einschränkungen, Meinungsverschiedenheiten und Folgemaßnahmen stehen hier; das verknüpfte Audit mit Zielen, Team, Prüfkatalogen und Feststellungen wird auf der Berichtsseite angefügt. Die Druckfassung ist der vollständige Bericht.',
		'One report per audit, built along ISO 19011 clause 6.5. Summary, overall conclusion, limitations, diverging opinions and follow-up are written here; the linked audit with its objectives, team, checklists and findings is appended on the report page. The print version is the complete report.'
	),
	sources: [
		{ law: 'ISO 19011', ref: 'Kap. 6.5, 6.7' },
		{ law: 'ISO 27001', ref: 'Kap. 9.2.2' },
		{ law: 'ISO 42001', ref: 'Kap. 9.2' }
	],
	titleField: 'titel',
	composes: ['audit'],
	sections: [
		{
			id: 'bericht',
			title: L('Bericht', 'Report'),
			fields: [
				{ id: 'titel', type: 'text', label: L('Titel', 'Title'), required: true, listColumn: true },
				{
					id: 'audit',
					type: 'reference',
					tool: 'auditprogramm',
					label: L('Audit', 'Audit'),
					required: true,
					listColumn: true
				},
				{
					id: 'zusammenfassung',
					type: 'textarea',
					label: L('Zusammenfassung', 'Summary'),
					required: true,
					help: L(
						'Für die Leitung geschrieben: Umfang, Gesamturteil und die wichtigsten Abweichungen in wenigen Absätzen.',
						'Written for management: scope, overall conclusion and the main nonconformities in a few paragraphs.'
					)
				},
				{
					id: 'ziele_erreicht',
					type: 'select',
					label: L('Auditziele erreicht', 'Audit objectives achieved'),
					options: [
						{ value: 'ja', label: L('Erreicht', 'Achieved') },
						{ value: 'teilweise', label: L('Teilweise erreicht', 'Partly achieved') },
						{ value: 'nein', label: L('Nicht erreicht', 'Not achieved') }
					],
					help: L(
						'Ob das Audit klären konnte, was es nach dem Auditplan klären sollte, unabhängig davon, wie das Ergebnis ausfällt.',
						'Whether the audit could establish what the audit plan set out to establish, whatever the result.'
					),
					cite: { law: 'ISO 19011', ref: 'Kap. 6.5.1' }
				},
				{
					id: 'ziele_hinweis',
					type: 'textarea',
					label: L('Warum nicht vollständig erreicht', 'Why not fully achieved'),
					help: L(
						'Etwa ein Bereich, der nicht geprüft werden konnte, fehlende Unterlagen oder ein Nachweis, der remote nicht zu prüfen war.',
						'E.g. an area that could not be audited, missing documents or evidence that could not be checked remotely.'
					),
					when: (data) => data.ziele_erreicht === 'teilweise' || data.ziele_erreicht === 'nein'
				},
				{
					id: 'gesamturteil',
					type: 'select',
					label: L('Gesamturteil', 'Overall conclusion'),
					options: [
						{ value: 'konform', label: L('Anforderungen erfüllt', 'Requirements met') },
						{
							value: 'abweichungen',
							label: L('Erfüllt mit Abweichungen', 'Met with nonconformities')
						},
						{
							value: 'nicht_konform',
							label: L('Wesentliche Anforderungen nicht erfüllt', 'Essential requirements not met')
						}
					],
					listColumn: true,
					help: L(
						'Das Urteil ergibt sich aus den Feststellungen und wird in der Zusammenfassung mit Zahlen und Fakten begründet, ohne Maßnahmen vorzugeben.',
						'The conclusion follows from the findings and is explained in the summary with figures and facts, without prescribing actions.'
					)
				},
				{
					id: 'staerken',
					type: 'textarea',
					label: L('Stärken', 'Strengths'),
					help: L(
						'Was gut funktioniert. Das macht den Bericht ausgewogen und hilft, Gutes auf andere Bereiche zu übertragen.',
						'What works well. It makes the report balanced and helps carry good practice to other areas.'
					)
				},
				{
					id: 'empfehlungen',
					type: 'textarea',
					label: L('Empfehlungen', 'Recommendations'),
					help: L(
						'Verbesserungen ohne Abweichung. Abweichungen gehören in die Feststellungen.',
						'Improvements without a nonconformity. Nonconformities belong in the findings.'
					)
				},
				{
					id: 'einschraenkungen',
					type: 'textarea',
					label: L('Einschränkungen und Hindernisse', 'Limitations and obstacles'),
					help: L(
						'Was die Aussagekraft mindert: nicht verfügbare Personen oder Unterlagen, nicht geprüfte Bereiche, technische Probleme beim Remote-Audit.',
						'What reduces how far the conclusion can be relied on: people or documents not available, areas not covered, technical problems in a remote audit.'
					),
					cite: { law: 'ISO 19011', ref: 'Kap. 6.5.1' }
				},
				{
					id: 'meinungen',
					type: 'textarea',
					label: L('Nicht ausgeräumte Meinungsverschiedenheiten', 'Unresolved diverging opinions'),
					help: L(
						'Wo die geprüfte Stelle eine Feststellung nicht teilt, mit beiden Sichtweisen. Strittige Feststellungen werden im Bericht ohnehin genannt.',
						'Where the auditee does not share a finding, with both views. Disputed findings are named in the report in any case.'
					),
					cite: { law: 'ISO 19011', ref: 'Kap. 6.4.10, 6.5.1' }
				},
				{
					id: 'folgemassnahmen',
					type: 'textarea',
					label: L('Folgemaßnahmen', 'Follow-up'),
					help: L(
						'Wie die Korrekturmaßnahmen nachverfolgt werden: Nachweise einreichen, Nachaudit, Prüfung im nächsten Audit.',
						'How the corrective actions are followed up: submitting evidence, a follow-up audit, checking at the next audit.'
					),
					cite: { law: 'ISO 19011', ref: 'Kap. 6.7' }
				}
			]
		},
		{
			id: 'freigabe',
			title: L('Verteilung und Freigabe', 'Distribution and approval'),
			fields: [
				{
					id: 'verteiler',
					type: 'text',
					label: L('Verteiler', 'Distribution'),
					help: L(
						'Wer den Bericht erhält, etwa Leitung, geprüfter Bereich und Datenschutzbeauftragte. Der Bericht kann vertrauliche Angaben enthalten.',
						'Who receives the report, for example management, the audited area and the DPO. The report may contain confidential details.'
					)
				},
				{
					id: 'erstellt_am',
					type: 'date',
					label: L('Erstellt am', 'Written on'),
					listColumn: true
				},
				{ id: 'freigegeben_von', type: 'text', label: L('Freigegeben von', 'Approved by') },
				{ id: 'freigegeben_am', type: 'date', label: L('Freigegeben am', 'Approved on') }
			]
		}
	]
};
