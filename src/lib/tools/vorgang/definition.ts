import type { RecordToolDefinition } from '../../records/types.js';
import type { Localized } from '../types.js';

const L = (de: string, en: string): Localized => ({ de, en });

/**
 * a matter the officer works on: a running number to file everything under,
 * who it is for, the advice given with what became of it, and the next step
 * with its date, so that the list of open matters is also the task list
 */
export const definition: RecordToolDefinition = {
	slug: 'vorgang',
	version: 2,
	intro: L(
		'Ein Eintrag je Vorgang: eine Anfrage aus einer Abteilung, ein Projekt, eine Prüfung. Die laufende Nummer dient als Aktenzeichen für Notizen, E-Mails und Unterlagen. Unter Beratung steht, was gefragt und empfohlen wurde und ob der Verantwortliche gefolgt ist; so lässt sich später nachweisen, dass beraten und gewarnt wurde. Der nächste Schritt mit Datum erscheint unter Fristen und auf der Startseite.',
		'One entry per matter: a request from a department, a project, a review. The running number is the file reference for notes, emails and documents. Under advice you record what was asked and recommended and whether the controller followed it, so you can later show that advice and warnings were given. The next step with its date appears under deadlines and on the start page.'
	),
	sources: [{ law: 'DSGVO', ref: 'Art. 39 Abs. 1 lit. a, b, Art. 38 Abs. 1' }],
	titleField: 'bezeichnung',
	numbering: 'nummer',
	sections: [
		{
			id: 'vorgang',
			title: L('Vorgang', 'Matter'),
			columns: 2,
			fields: [
				{
					id: 'nummer',
					type: 'text',
					label: L('Nummer', 'Number'),
					help: L(
						'Jahr, Monat und laufende Nummer; als Aktenzeichen für Ordner und Betreff nutzen.',
						'Year, month and a running number; use it as the reference for folders and subject lines.'
					),
					required: true,
					listColumn: true
				},
				{
					id: 'bezeichnung',
					type: 'text',
					label: L('Bezeichnung', 'Name'),
					help: L('Z. B. „Videoüberwachung Lager“.', 'E.g. "Video surveillance warehouse".'),
					required: true,
					listColumn: true
				},
				{
					id: 'fuer_wen',
					type: 'text',
					label: L('Für wen', 'For whom'),
					help: L('Abteilung, Mandant oder Person.', 'Department, client or person.'),
					listColumn: true
				},
				{
					id: 'begonnen_am',
					type: 'date',
					label: L('Begonnen am', 'Started on')
				},
				{
					id: 'worum',
					type: 'textarea',
					label: L('Worum geht es?', 'What is it about?')
				}
			]
		},
		{
			id: 'beratung',
			title: L('Beratung', 'Advice'),
			intro: L(
				'Was gefragt war und was empfohlen wurde. Die Entscheidung trifft der Verantwortliche; hier steht, ob er der Empfehlung gefolgt ist. Weitere Gespräche als Notiz zum Vorgang festhalten; zum Nachfragen den nächsten Schritt mit Datum setzen.',
				'What was asked and what was recommended. The controller decides; this records whether the recommendation was followed. Record further conversations as a note on the matter; to ask again, set the next step with a date.'
			),
			columns: 2,
			fields: [
				{
					id: 'frage',
					type: 'textarea',
					label: L('Frage oder Sachverhalt', 'Question or facts')
				},
				{
					id: 'empfehlung',
					type: 'textarea',
					label: L('Empfehlung', 'Recommendation'),
					help: L(
						'Was wurde geraten, wovor gewarnt? Mit der Vorschrift, auf die es ankommt.',
						'What was advised, what was warned against? With the provision that matters.'
					),
					cite: { law: 'DSGVO', ref: 'Art. 39 Abs. 1 lit. a' }
				},
				{
					id: 'empfohlen_am',
					type: 'date',
					label: L('Empfohlen am', 'Recommended on')
				},
				{
					id: 'empfehlung_an',
					type: 'text',
					label: L('Empfehlung ging an', 'Recommendation went to')
				},
				{
					id: 'umsetzung',
					type: 'select',
					label: L('Gefolgt?', 'Followed?'),
					options: [
						{ value: 'offen', label: L('Offen', 'Open') },
						{ value: 'gefolgt', label: L('Gefolgt', 'Followed') },
						{ value: 'teilweise', label: L('Teilweise gefolgt', 'Partly followed') },
						{ value: 'nicht_gefolgt', label: L('Nicht gefolgt', 'Not followed') }
					]
				},
				{
					id: 'entscheidung',
					type: 'textarea',
					label: L('Entscheidung des Verantwortlichen', 'Decision of the controller'),
					help: L(
						'Wer hat wann entschieden, besonders wenn der Empfehlung nicht gefolgt wurde.',
						'Who decided and when, especially when the recommendation was not followed.'
					)
				}
			]
		},
		{
			id: 'schritt',
			title: L('Nächster Schritt', 'Next step'),
			columns: 2,
			fields: [
				{
					id: 'naechster_schritt',
					type: 'text',
					label: L('Was ist als Nächstes zu tun?', 'What is to be done next?'),
					help: L(
						'Eine konkrete Handlung, z. B. „Entwurf der Hinweisschilder an Facility schicken“.',
						'One concrete action, e.g. "Send the draft signs to facility management".'
					),
					listColumn: true
				},
				{
					id: 'faellig_am',
					type: 'date',
					label: L('Bis wann', 'By when'),
					listColumn: true
				},
				{
					id: 'wartet_auf',
					type: 'text',
					label: L('Wartet auf', 'Waiting for'),
					help: L(
						'Wer muss liefern, bevor es weitergeht?',
						'Who has to deliver before it can go on?'
					)
				}
			]
		},
		{
			id: 'ablage',
			title: L('Ablage', 'Filing'),
			fields: [
				{
					id: 'ablageort',
					type: 'text',
					label: L('Wo liegen die Unterlagen?', 'Where are the documents?'),
					help: L('Ordner, Laufwerk oder Postfach.', 'Folder, drive or mailbox.')
				},
				{ id: 'ergebnis', type: 'textarea', label: L('Ergebnis', 'Outcome') }
			]
		}
	],
	workflow: {
		states: [
			{ id: 'offen', label: L('Offen', 'Open') },
			{ id: 'wartet', label: L('Wartet', 'Waiting') },
			{ id: 'erledigt', label: L('Erledigt', 'Done'), terminal: true }
		],
		initialState: 'offen',
		transitions: [
			{ from: 'offen', to: 'wartet', label: L('Wartet auf andere', 'Waiting for others') },
			{ from: 'wartet', to: 'offen', label: L('Weiter bearbeiten', 'Continue') },
			{ from: 'offen', to: 'erledigt', label: L('Erledigt', 'Done') },
			{ from: 'wartet', to: 'erledigt', label: L('Erledigt', 'Done') },
			{ from: 'erledigt', to: 'offen', label: L('Wieder öffnen', 'Reopen') }
		]
	},
	example: {
		nummer: '2026-11-007',
		bezeichnung: 'Videoüberwachung Lager (Beispiel)',
		fuer_wen: 'Logistik, Herr Beispiel',
		begonnen_am: '2026-11-03',
		worum:
			'Die Logistik will nach zwei Diebstählen Kameras an den Laderampen. Zu klären: Zweck, Bereiche, Speicherdauer, Betriebsrat.',
		frage:
			'Die Logistik möchte die Aufnahmen der Laderampen 30 Tage speichern, um Diebstähle auch später aufklären zu können.',
		empfehlung:
			'72 Stunden als Regel empfohlen, weil ein Diebstahl an der Rampe spätestens am nächsten Werktag auffällt; länger nur mit dokumentiertem Grund (Art. 5 Abs. 1 lit. e DSGVO, Orientierungshilfe der DSK zur Videoüberwachung). Vor 30 Tagen ausdrücklich gewarnt.',
		empfohlen_am: '2026-11-10',
		empfehlung_an: 'Leitung Logistik, Kopie an die Geschäftsführung',
		umsetzung: 'offen',
		naechster_schritt: 'Lageplan mit Kamerastandorten bei der Logistik anfordern',
		faellig_am: '2026-11-20',
		ablageort: 'Laufwerk Datenschutz, Ordner mit der Vorgangsnummer'
	}
};
