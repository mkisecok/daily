/*
  The questions of the "Checkliste zur Abbildung der Anforderungen bzgl. der
  Sicherheit der Verarbeitung entsprechend Art. 32 DS-GVO" of the GMDS working
  group "Datenschutz und IT-Sicherheit im Gesundheitswesen" (DIG), licensed
  CC BY-SA 4.0 (https://creativecommons.org/licenses/by-sa/4.0/). Changed:
  outdated legal references updated and placeholders removed; changed questions
  carry `changed`. This adaptation is shared under the same licence.
*/

import type { Localized } from '../types.js';

/** one question of the source with its reference number, e.g. `101.1` */
export type Question = { ref: string; text: string; help?: string; changed?: true };
/** a numbered sub-area of a section, e.g. `101 Allgemeine Anforderungen` */
export type Group = { ref: string; title: string; questions: Question[] };
/** one worksheet of the source */
export type Section = { id: string; title: Localized; groups: Group[] };

export const SECTIONS: Section[] = [
	{
		id: '01',
		title: { de: 'Organisatorische Fragen', en: 'Organisational questions' },
		groups: [
			{
				ref: '101',
				title: 'Allgemeine Anforderungen an IT-Sicherheit und Datenschutz',
				questions: [
					{ ref: '101.1', text: 'Wurde ein DSB bestellt?', changed: true },
					{
						ref: '101.2',
						text: 'Wurde der Schutzbedarf der personenbezogenen Daten festgestellt? ("Normal", besondere Kategorien von Daten, Bankdaten, …)',
						changed: true
					},
					{
						ref: '101.3',
						text: 'Existiert eine Risikoanalyse bzgl. der Gefährdung der Daten? Existiert eine Risikoanalyse bzgl. der Erhöhung der Gefährdung der Daten durch das Outsourcing?'
					},
					{
						ref: '101.4',
						text: 'Wurde der Auftragnehmer durch Überprüfung der von ihm getroffenen technischen und organisatorischen Maßnahmen sorgfältig ausgewählt?'
					},
					{
						ref: '101.5',
						text: 'War bei der Auswahlüberprüfung der auftragnehmende Datenschutzbeauftragte ("DSB") aktiv eingebunden?'
					},
					{ ref: '101.6', text: 'Gibt es einen Beauftragten für die IT-/Informationssicherheit?' },
					{ ref: '101.7', text: 'Existieren Vertretungsregelungen für die DV-Verantwortlichen?' },
					{
						ref: '101.8',
						text: 'Ist beim Auftragnehmer eine IT-Revision bzw. interne Revision vorhanden?'
					},
					{
						ref: '101.9',
						text: 'Ist der Beauftragte für IT-/Informationssicherheit des Auftragnehmers angemessen ausgebildet und verfügt über angemessenes fachliches Know-how und eine angemessene persönliche Eignung?'
					},
					{
						ref: '101.10',
						text: 'Ist der Beauftragte für Datenschutz des Auftragnehmers angemessen ausgebildet und verfügt über angemessenes fachliches Know-how und eine angemessene persönliche Eignung?'
					},
					{
						ref: '101.11',
						text: 'Ist der Beauftragte für IT-/Informationssicherheit des Auftragnehmers angemessen in die Organisationsstruktur eingebunden (als Stabsstelle zur Organisationsleitung)?'
					},
					{
						ref: '101.12',
						text: 'Ist der Beauftragte für Datenschutz des Auftragnehmers angemessen in die Organisationsstruktur eingebunden (als Stabsstelle zur Organisationsleitung)?'
					},
					{
						ref: '101.13',
						text: 'Ist der Beauftragte für IT-/Informationssicherheit des Auftragnehmers frei von Interessenkonflikten (bspw. Trennung von der Umsetzung von Maßnahmen)?'
					},
					{
						ref: '101.14',
						text: 'Ist der Beauftragte für Datenschutz des Auftragnehmers frei von Interessenkonflikten (bspw. Trennung von der Umsetzung von Maßnahmen)?'
					},
					{
						ref: '101.15',
						text: 'Verfügt der Beauftragte für IT-/Informationssicherheit über angemessene Ressourcen zur Wahrnehmung seiner Aufgabe?'
					},
					{
						ref: '101.16',
						text: 'Verfügt der Zuständige für Datenschutz über angemessene Ressourcen zur Wahrnehmung seiner Aufgabe?'
					},
					{
						ref: '101.17',
						text: 'Finden regelmäßige Basisschulungen der Mitarbeiter zu Informationssicherheit und/oder Datenschutz statt?',
						changed: true
					},
					{
						ref: '101.18',
						text: 'Existieren Prozesse zur regelmäßigen Bewertung und Aktualisierung des Schulungsangebots an das erforderliche Niveau und gegebenenfalls an stattgefundene Änderungen in den Anforderungen oder Rahmenbedingungen (z.B. Novellierung der Gesetze, Erlass neuer Gesetze und Vorschriften)?'
					},
					{
						ref: '101.19',
						text: 'Erfolgt eine regelmäßige Aufnahme des Awareness-Niveaus der Mitarbeiter zu den Themen Datenschutz und Informationssicherheit, z.B. im Rahmen einer Effektivitätsanalyse der Sensibilisierungsmaßnahmen?'
					},
					{
						ref: '101.20',
						text: 'Sind aktuelle Verschlüsselungsstandards (E-Mail und Festplatte) eingeführt?'
					},
					{
						ref: '101.21',
						text: 'Gibt es einen Meldeprozess bei Sicherheitsvorfällen (Incident-Management)?'
					},
					{ ref: '101.22', text: 'Gibt es einen Prozess zur Erfüllung der Informationspflichten?' }
				]
			},
			{
				ref: '102',
				title: 'Dokumentation',
				questions: [
					{ ref: '102.1', text: 'Existiert ein Datensicherheitskonzept?' },
					{ ref: '102.2', text: 'Existiert eine übergeordnete Richtlinie/Policy zum Datenschutz?' },
					{
						ref: '102.3',
						text: 'Existiert eine Dokumentation der umgesetzten technischen und organisatorischen Maßnahmen?'
					},
					{
						ref: '102.4',
						text: 'Sind die Datenschutzrichtlinien zentral abgelegt und allen Mitarbeitern zugänglich?'
					},
					{
						ref: '102.5',
						text: 'Sind die Vorgaben aus der Richtlinie/Policy zum Datenschutz in den Arbeitsanweisungen u.Ä. berücksichtigt?'
					},
					{
						ref: '102.6',
						text: 'Existiert ein/e Verzeichnis von Verarbeitungstätigkeiten (Art. 30 DS-GVO)?',
						changed: true
					},
					{
						ref: '102.7',
						text: 'Existiert eine Dokumentation, in der die Zutrittskontrolle und die dafür umgesetzten Maßnahmen geregelt sind?'
					},
					{
						ref: '102.8',
						text: 'Existiert eine Dokumentation, in der die Zugangskontrolle und die dafür umgesetzten Maßnahmen geregelt sind?'
					},
					{
						ref: '102.9',
						text: 'Existiert eine Dokumentation, in der die Zugriffskontrolle und die dafür umgesetzten Maßnahmen geregelt sind?'
					},
					{ ref: '102.10', text: 'Existiert ein Protokollierungskonzept?' },
					{
						ref: '102.11',
						text: 'Wird die Löschung der Daten protokolliert und der Nachweis der Datenlöschung dem Betroffenen gegenüber erbracht?'
					},
					{
						ref: '102.12',
						text: 'Existiert eine Dokumentation, in der die Weitergabekontrolle und die dafür umgesetzten Maßnahmen geregelt sind?'
					},
					{
						ref: '102.13',
						text: 'Existiert eine Dokumentation, in der die Eingabekontrolle und die dafür umgesetzten Maßnahmen geregelt sind?'
					},
					{
						ref: '102.14',
						text: 'Existiert eine Dokumentation, in der die Verfügbarkeitskontrolle und die dafür umgesetzten Maßnahmen geregelt sind?'
					},
					{ ref: '102.15', text: 'Existiert eine Dokumentation des Backup-Konzeptes?' },
					{
						ref: '102.16',
						text: 'Existiert eine Dokumentation, in der die Trennungskontrolle und die dafür umgesetzten Maßnahmen geregelt sind?'
					},
					{
						ref: '102.17',
						text: 'Existiert für diese Auftragsdatenverarbeitung ein Datenschutz- und Sicherheitskonzept, in dem alle technischen und organisatorischen Maßnahmen dargestellt sind?'
					},
					{
						ref: '102.18',
						text: 'Gibt es in der Organisation etablierte Prozesse und Verfahren zur Einhaltung von Datenschutz und Datensicherheit (z.B. BSI Grundschutz/ISO 27001/Richtlinie Datenschutz)?'
					},
					{
						ref: '102.19',
						text: 'Gibt es Pläne und Kontaktadressen, die im Notfall jedem Mitarbeiter zugänglich sind?'
					},
					{
						ref: '102.20',
						text: 'Kennt jeder Mitarbeiter den Notfallplan und den Zugang zu den wichtigsten Kontaktadressen?'
					},
					{
						ref: '102.21',
						text: 'Gibt es im Unternehmen eine Dokumentation über die wichtigsten Passwörter, Zugangsdaten zu Providern, Berechtigungsstrukturen und Infrastrukturkomponenten, die im Notfall herangezogen werden können?'
					},
					{ ref: '102.22', text: 'Gibt es eine Planung für den Katastrophenfall?' },
					{
						ref: '102.23',
						text: 'Existieren Verpflichtungen zur Vertraulichkeit? (Vertraulichkeit nach Art. 28 Abs. 3 lit. b, Art. 29 und Art. 32 Abs. 4 DS-GVO, § 3 TDDDG, Sozialgeheimnis § 35 SGB I, Schweigepflicht § 203 StGB?)',
						changed: true
					},
					{
						ref: '102.23.1',
						text: 'Verpflichtung auf Vertraulichkeit (Art. 28 Abs. 3 lit. b, Art. 29 und Art. 32 Abs. 4 DS-GVO)',
						changed: true,
						help: 'Zu 102.23: Wenn ja, auf was …'
					},
					{
						ref: '102.23.2',
						text: 'Verpflichtungen auf das Fernmeldegeheimnis (§ 3 TDDDG)',
						changed: true,
						help: 'Zu 102.23: Wenn ja, auf was …'
					},
					{
						ref: '102.23.3',
						text: 'Verpflichtungen auf das Sozialgeheimnis (§ 35 SGB I)',
						help: 'Zu 102.23: Wenn ja, auf was …'
					},
					{
						ref: '102.23.4',
						text: 'Verpflichtungen auf die Wahrung von Geschäfts- oder Betriebsgeheimnissen (GeschGehG)',
						changed: true,
						help: 'Zu 102.23: Wenn ja, auf was …'
					},
					{
						ref: '102.23.5',
						text: 'Verpflichtungen auf die berufliche Schweigepflicht (§ 203 StGB)',
						help: 'Zu 102.23: Wenn ja, auf was …'
					},
					{ ref: '102.23.6', text: 'Andere:', help: 'Zu 102.23: Wenn ja, auf was …' },
					{ ref: '102.24', text: 'Liegen Tätigkeitsberichte des DSB vor?' },
					{ ref: '102.25', text: 'Existiert eine Risikoanalyse des Betriebs?' }
				]
			},
			{
				ref: '103',
				title: 'Schulungsmaßnahmen',
				questions: [
					{
						ref: '103.1',
						text: 'Werden Beschäftigte regelmäßig bzgl. der Grundsätze des Datenschutzes, einschließlich den technisch-organisatorischen Maßnahmen, geschult?'
					},
					{
						ref: '103.2',
						text: 'Werden Beschäftigte regelmäßig bzgl. des ordnungsgemäßen und sorgfältigen Umgangs mit Daten, Dateien, Datenträgern und sonstigen Unterlagen unterwiesen?'
					},
					{
						ref: '103.3',
						text: 'Erfolgt eine Verpflichtung zur Verschwiegenheit über Betriebs- und Geschäftsgeheimnisse mit Hinweis auf GeschGehG?',
						changed: true
					},
					{
						ref: '103.4',
						text: 'Erfolgt eine Verpflichtung zur Verschwiegenheit bzgl. des Fernmeldegeheimnisses (§ 3 TDDDG)?',
						changed: true
					},
					{
						ref: '103.5',
						text: 'Erfolgt eine Verpflichtung zur Verschwiegenheit bzgl. des Datengeheimnisses?'
					},
					{
						ref: '103.6',
						text: 'Erfolgt eine Verpflichtung zur Schweigepflicht entsprechend § 203 StGB?'
					},
					{ ref: '103.7', text: 'Werden die Schulungen und Verpflichtungen dokumentiert?' },
					{
						ref: '103.8',
						text: 'Werden die Schulungen regelmäßig wiederholt, mindestens jedoch alle zwei Jahre?'
					}
				]
			}
		]
	},
	{
		id: '02',
		title: { de: 'Vertragliche Fragen', en: 'Contractual questions' },
		groups: [
			{
				ref: '201',
				title: 'Allgemeine Fragen',
				questions: [
					{
						ref: '201.1',
						text: 'Existiert eine "Cyber-Versicherung", die mindestens die folgenden Bereiche abdeckt?\n- Betriebsunterbrechungen\n- Verlust von Datenträgern\n- Verlust von Geräten\n- Erstattung von Kosten zur Wiederherstellung'
					}
				]
			},
			{
				ref: '202',
				title: 'Auftragsverarbeitung',
				questions: [
					{
						ref: '202.1',
						text: 'Ist der Gegenstand der Vereinbarung sowie der Umfang der Weisungsbefugnis des Auftraggebers gegenüber dem Auftragnehmer schriftlich fixiert?'
					},
					{
						ref: '202.2',
						text: 'Ist die Art der Daten/Datenkategorien, auf die der Auftragnehmer Zugriff erhalten soll, z.B. Name, Adresse, Tarif etc. sowie der Kreis der Betroffenen (Mitarbeiter, Kunden oder Dritte) bestimmt?'
					},
					{
						ref: '202.3',
						text: 'Ist der Umfang der Daten, auf die der Auftragnehmer Zugriff erhalten soll, z.B. Name, Adresse, Tarif etc. sowie der Kreis der Betroffenen (Mitarbeiter, Kunden oder Dritte) bestimmt?'
					},
					{
						ref: '202.4',
						text: 'Sind Art und Weise der Bereitstellung der Daten konkret festgelegt?'
					},
					{
						ref: '202.5',
						text: 'Sind die Rechte und Pflichten des Auftragnehmers bzw. Auftraggebers festgelegt?'
					},
					{
						ref: '202.6',
						text: 'Unterauftragsverhältnisse: Liegen die schriftlichen Einwilligungen des Auftraggebers zu den vom Auftragnehmer eingeschalteten Subunternehmen vor?'
					},
					{
						ref: '202.7',
						text: 'Unterauftragsverhältnisse: Hat der Auftragnehmer nachgewiesen, dass dem Auftraggeber die gleichen Rechte gegenüber dem Subunternehmen wie gegenüber seinem Auftragnehmer zustehen?'
					},
					{
						ref: '202.8',
						text: 'Unterauftragsverhältnisse: Ist sichergestellt, dass ohne explizite Genehmigung des Auftraggebers keine Sub-Subunternehmen eingesetzt werden?'
					},
					{ ref: '202.9', text: 'Sind Vertragsdauer und Kündigungsmöglichkeiten festgelegt?' },
					{
						ref: '202.10',
						text: 'Ist die genaue Höhe der Vertragsstrafe bei Datenschutzverletzungen vereinbart?'
					},
					{
						ref: '202.11',
						text: 'Es wurde in allen Vertragsbestandteilen darauf geachtet, dass Haftungsklauseln nicht verhandelbar sind.'
					},
					{
						ref: '202.12',
						text: 'Sind Änderungen der Vereinbarung (z.B. des Wartungsgegenstandes oder Verfahrensänderungen) schriftlich zu vereinbaren?'
					},
					{ ref: '202.13', text: 'Sind Geheimhaltungspflichten Vertragsbestandteil?' },
					{
						ref: '202.14',
						text: 'Sind Regelungen für den Fall der Beendigung des Vertrages enthalten? (Aushändigen / Löschen personenbezogener Daten, qualifiziertes Löschprotokoll usw.)'
					},
					{
						ref: '202.15',
						text: 'Sind Kontrollrechte der Aufsichtsbehörden und die zugehörige Information gegenüber dem Auftraggeber geregelt?'
					},
					{
						ref: '202.16',
						text: 'Ist die Protokollierung der vom Auftragnehmer durchgeführten Maßnahmen vertraglich vereinbart? (Beispiel Fernwartung)'
					},
					{
						ref: '202.17',
						text: 'Sind Aufbewahrungsfristen bzgl. Beweissicherung, Auskunftsansprüche oder die Revision relevanter Aufzeichnungen geregelt?'
					},
					{
						ref: '202.18',
						text: 'Fernwartung: Sind technisch-organisatorische Abläufe (Gründe für Wartung, Wartungszugang, Protokollierung etc.) festgelegt?'
					}
				]
			},
			{
				ref: '203',
				title: 'Versicherung',
				questions: [
					{ ref: '203.1', text: 'Existiert eine IT-Haftpflichtversicherung?' },
					{
						ref: '203.1.1',
						text: 'Sachverständigenkosten',
						help: 'Zu 203.1: Wenn ja, deckt diese Folgendes ab …'
					},
					{
						ref: '203.1.2',
						text: 'Ertragsausfall',
						help: 'Zu 203.1: Wenn ja, deckt diese Folgendes ab …'
					},
					{
						ref: '203.1.3',
						text: 'Mehrkosten durch Unterbrechung oder Beeinträchtigung der technischen Einsatzmöglichkeit von Netzen sowie Daten und Programmen',
						help: 'Zu 203.1: Wenn ja, deckt diese Folgendes ab …'
					},
					{
						ref: '203.1.4',
						text: 'Datenwiederherstellungskosten',
						help: 'Zu 203.1: Wenn ja, deckt diese Folgendes ab …'
					},
					{
						ref: '203.1.5',
						text: 'Erpressungsgeld',
						help: 'Zu 203.1: Wenn ja, deckt diese Folgendes ab …'
					},
					{
						ref: '203.1.6',
						text: 'Kosten durch einen Datenschutzvorfall',
						help: 'Zu 203.1: Wenn ja, deckt diese Folgendes ab …'
					},
					{
						ref: '203.1.7',
						text: 'Haftpflicht wegen Vermögensschäden und immaterieller Schäden Dritter, z.B.\n- durch Löschung, Veränderung, Verlust oder Nichtverfügbarkeit von Daten oder Programmen Dritter\n- aus Datenschutzverletzung\n- aus unberechtigter Verbreitung von Daten und Programmen (z.B. Schadsoftware)',
						help: 'Zu 203.1: Wenn ja, deckt diese Folgendes ab …'
					}
				]
			}
		]
	},
	{
		id: '03',
		title: { de: 'Pseudonymisierung', en: 'Pseudonymisation' },
		groups: [
			{
				ref: '301',
				title: 'Organisatorische Anforderungen',
				questions: [
					{
						ref: '301.1',
						text: 'Werden alle Daten pseudonymisiert verarbeitet oder existiert eine Begründung, warum eine pseudonyme Verarbeitung nicht möglich ist?'
					},
					{
						ref: '301.2',
						text: 'Ist gewährleistet, dass eine dezidierte Analyse zur Beurteilung der Kritikalität der Daten und des Aufwandes zur Anonymisierung bzw. Pseudonymisierung durchgeführt wird und die Ergebnisse dokumentiert sind, so dass jederzeit einer Überprüfung der Ergebnisse erfolgen kann?'
					},
					{ ref: '301.3', text: 'Erfolgt die Pseudonymisierung im jeweiligen Quellsystem?' },
					{
						ref: '301.4',
						text: 'Ist gewährleistet, dass personenbezogenen Daten vor einer Pseudonymisierung ausschließlich zu Zwecken der Prüfung auf Inplausibilitäten oder Doppelungen zwischengespeichert werden?'
					},
					{
						ref: '301.5',
						text: 'Ist gewährleistet, dass die Prüfung auf Inplausibilitäten und Dopplungen im Vorfeld einer Pseudonymisierung grundsätzlich automatisiert erfolgt?'
					}
				]
			},
			{
				ref: '302',
				title: 'Vorgaben bzgl. des Pseudonymisierungsverfahrens',
				questions: [
					{
						ref: '302.1',
						text: 'Ist gewährleistet, dass eine Markierung zur Erkennung des pseudonymisierten Datenbestands im Datensatz enthalten ist?'
					},
					{
						ref: '302.2',
						text: 'Ist sichergestellt, dass das eingesetzte Identifikationsschutzverfahren auch Freitextfelder, Kommentarfelder, Anlagen, etc. im Hinblick auf die Ersetzung von personenbezogenen Daten berücksichtigt?'
					},
					{
						ref: '302.3',
						text: 'Ist gewährleistet, dass der Aufwand zur De-Pseudonymisierung für jedermann unverhältnismäßig hoch (d. h. faktisch ausgeschlossen) ist?'
					},
					{
						ref: '302.4',
						text: 'Ist gewährleistet, dass der eingesetzte Verfremdungsprozess so gestaltet ist, dass er das notwendige Identifikationsschutzverfahren wirksam umsetzt?'
					},
					{
						ref: '302.5',
						text: 'Ist beim eingesetzten Verfremdungsprozess sichergestellt, dass mittels der verfügbaren Datenfelder eine Rückführbarkeit nur auf Gruppen mit mindestens 5 Personen möglich ist?'
					},
					{
						ref: '302.6',
						text: 'Ist gewährleistet, dass die verwendete Verfremdungsmethode vertrauenswürdig, sicher implementiert und dokumentiert sowie allen beteiligten Parteien bekannt und funktional überprüfbar ist?'
					},
					{
						ref: '302.7',
						text: 'Ist gewährleistet, dass beim Einsatz der Methode Maskierung diejenigen Daten, die einen Personenbezug ermöglichen, durch andere konstante oder sich ändernde Werte ersetzt werden?'
					},
					{
						ref: '302.8',
						text: 'Ist gewährleistet, dass beim Einsatz des Durchmischungsverfahrens sichergestellt wird, dass die Durchmischung, Vertauschung vollständig unter Änderung aller Datensätze und Datenfelder erfolgt?'
					},
					{
						ref: '302.9',
						text: 'Ist gewährleistet, dass beim Einsatz des Durchmischungsverfahrens Daten, die schon für sich eindeutig personenbeziehbar sind und nicht durch Durchmischung veränderbar sind (z.B. Telefonnummern oder Kreditkartennummern), zusätzlich mit einer anderen Verfremdungsmethode bearbeitet werden?'
					},
					{
						ref: '302.10',
						text: 'Ist gewährleistet, dass beim Einsatz der Varianzmethode diese so durchgeführt wird, dass sie auf echten Zufallswerten basiert?'
					},
					{
						ref: '302.11',
						text: 'Ist sichergestellt, dass ausschließlich Standard-Hash-Funktionen verwendet werden, für die es keine bekannten Schwachstellen gibt?'
					},
					{
						ref: '302.12',
						text: 'Ist sichergestellt, dass bei Verwendung von Hash-Funktionen ein Salt benutzt wird?'
					},
					{
						ref: '302.13',
						text: 'Ist sichergestellt, dass der Salt von ausreichender Qualität ist? (Mindestentropie von 100 Bit)'
					},
					{ ref: '302.14', text: 'Ist gewährleistet, dass der Salt geheimgehalten wird?' }
				]
			}
		]
	},
	{
		id: '04',
		title: { de: 'Verschlüsselung', en: 'Encryption' },
		groups: [
			{
				ref: '401',
				title: 'Organisatorische Anforderungen',
				questions: [
					{
						ref: '401.1',
						text: 'Ist gewährleistet, dass die Erzeugung des Schlüssels bzw. Schlüsselmaterials ein sicherer Prozess ist?'
					},
					{
						ref: '401.2',
						text: 'Ist gewährleistet, dass der Erzeugung des Schlüssels bzw. Schlüsselmaterials eine qualitativ hochwertige Zufallszahlenquelle zugrunde liegt?'
					},
					{
						ref: '401.3',
						text: 'Ist sichergestellt, dass der Salt und/oder der Schlüssel bzw. das Schlüsselmaterial derart erzeugt werden, dass diese weder vorhersagbar sind noch erraten werden können?'
					},
					{
						ref: '401.4',
						text: 'Ist gewährleistet, dass die Vertraulichkeit des Schlüssels bzw. des Schlüsselmaterials während des vollständigen Lebenszyklus der verarbeiteten personenbezogenen Daten gewährleistet ist?'
					},
					{
						ref: '401.5',
						text: 'Ist sichergestellt, dass der Zugriff auf den Salt und/oder den Schlüssel bzw. das Schlüsselmaterial auf ein absolutes Minimum vertrauenswürdiger Anwender beschränkt ist?'
					},
					{
						ref: '401.6',
						text: 'Werden ausschließlich Standard-Verschlüsselungsalgorithmen entsprechend den Empfehlungen des BSI bzw. der Bundesnetzagentur verwendet?'
					},
					{
						ref: '401.7',
						text: 'Ist sichergestellt, dass das verwendete Verfahren eine hinreichende Stärke sowie keinerlei bekannte Schwächen aufweist?'
					},
					{
						ref: '401.8',
						text: 'Ist sichergestellt, dass der für die Verschlüsselungsalgorithmen verwendete Schlüssel von ausreichender Qualität ist? (Mindestentropie von 100 Bit)'
					},
					{ ref: '401.9', text: 'Ist gewährleistet, dass der Schlüssel geheimgehalten wird?' },
					{
						ref: '401.10',
						text: 'Ist sichergestellt, dass ausschließlich Standard-Hash-Funktionen verwendet werden, für die es keine bekannten Schwachstellen gibt?'
					},
					{
						ref: '401.11',
						text: 'Ist sichergestellt, dass bei Verwendung von Hash-Funktionen ein Salt benutzt wird?'
					},
					{
						ref: '401.12',
						text: 'Ist sichergestellt, dass der Salt von ausreichender Qualität ist? (Mindestentropie von 100 Bit)'
					},
					{ ref: '401.13', text: 'Ist gewährleistet, dass der Salt geheimgehalten wird?' },
					{
						ref: '401.14',
						text: 'Liegt ein Konzept zum Schlüsselmanagement vor und enthält es Informationen zum Schlüsseltausch, zur Feststellung von und Vorgehensweisen bei Kompromittierung?'
					}
				]
			}
		]
	},
	{
		id: '05',
		title: { de: 'Vertraulichkeit', en: 'Confidentiality' },
		groups: [
			{
				ref: '501',
				title: 'Zutrittskontrolle',
				questions: [
					{
						ref: '501.1',
						text: 'Erfolgt eine Zutrittskontrolle für den Zutritt zum Betriebsgelände/Gebäude?'
					},
					{
						ref: '501.1.1',
						text: 'Magnetkarte/Chipkarte/Transponderkarte',
						help: 'Zu 501.1: Wenn ja, welche? …'
					},
					{ ref: '501.1.2', text: 'Schlüssel', help: 'Zu 501.1: Wenn ja, welche? …' },
					{ ref: '501.1.3', text: 'Werkschutz', help: 'Zu 501.1: Wenn ja, welche? …' },
					{
						ref: '501.1.4',
						text: 'Überwachungseinrichtungen',
						help: 'Zu 501.1: Wenn ja, welche? …'
					},
					{ ref: '501.1.5', text: 'Video', help: 'Zu 501.1: Wenn ja, welche? …' },
					{ ref: '501.1.6', text: 'Biometrische Verfahren', help: 'Zu 501.1: Wenn ja, welche? …' },
					{ ref: '501.1.7', text: 'Elektronische Signatur', help: 'Zu 501.1: Wenn ja, welche? …' },
					{ ref: '501.1.8', text: 'Andere:', help: 'Zu 501.1: Wenn ja, welche? …' },
					{
						ref: '501.2',
						text: 'Existiert ein Zutrittskontrollsystem, in dem die zutrittsberechtigten Mitarbeiter festgelegt sind?'
					},
					{
						ref: '501.3',
						text: 'Bestehen Regelungen für Fremdpersonal, Reinigungspersonal, Besucher?'
					},
					{
						ref: '501.4',
						text: 'Ist die Begleitung von Gästen im Gebäude in einer Richtlinie geregelt?'
					},
					{
						ref: '501.5',
						text: 'Sind differenzierte Sicherheitsbereiche/-zonen festgelegt (z.B. für Server, Großrechner, Archiv)?'
					},
					{ ref: '501.6', text: 'Ist der Rechenzentrums (RZ) Zutritt gesichert?' },
					{ ref: '501.6.1', text: 'Alarmanlagen', help: 'Zu 501.6: Wenn ja, wie …' },
					{
						ref: '501.6.2',
						text: 'Vergitterte Fenster/Sicherheitsfenster, -schlösser, -türen mit einer definierten Widerstandsklasse',
						help: 'Zu 501.6: Wenn ja, wie …'
					},
					{ ref: '501.6.3', text: 'Lichtschächte', help: 'Zu 501.6: Wenn ja, wie …' },
					{ ref: '501.6.4', text: 'Lüftungsöffnungen', help: 'Zu 501.6: Wenn ja, wie …' },
					{
						ref: '501.6.5',
						text: 'Rollos gegen Hochschieben gesichert',
						help: 'Zu 501.6: Wenn ja, wie …'
					},
					{ ref: '501.6.6', text: 'Feuerleiter', help: 'Zu 501.6: Wenn ja, wie …' },
					{ ref: '501.6.7', text: 'Bewegungsmelder', help: 'Zu 501.6: Wenn ja, wie …' },
					{ ref: '501.6.8', text: 'Andere:', help: 'Zu 501.6: Wenn ja, wie …' },
					{ ref: '501.7', text: 'Sind die Server in abschließbaren Serverschränken?' },
					{ ref: '501.8', text: 'Sind Datenträger Bestandteil eines Zutrittsschutzkonzepts?' },
					{
						ref: '501.9',
						text: 'Sind gelagerte Notebooks unter Verschluss in gesicherten Räumen?'
					},
					{
						ref: '501.10',
						text: 'Erfolgt die Aufbewahrung von Datensicherungen (z.B. Bänder, CDs) in zutrittsgeschützten Safes oder Räumen?'
					},
					{ ref: '501.11', text: 'Liegt eine Anweisung zur Ausgabe von Schlüsseln vor?' }
				]
			},
			{
				ref: '502',
				title: 'Zugangskontrolle',
				questions: [
					{ ref: '502.1', text: 'Wird die unbefugte Nutzung von IT-Systemen verhindert?' },
					{ ref: '502.1.1', text: 'User-ID', help: 'Zu 502.1: Wenn ja, wie …' },
					{ ref: '502.1.2', text: 'Passwortvergabe', help: 'Zu 502.1: Wenn ja, wie …' },
					{
						ref: '502.1.3',
						text: 'Automatische Bildschirmsperre mit Passwortaktivierung',
						help: 'Zu 502.1: Wenn ja, wie …'
					},
					{ ref: '502.1.4', text: 'Sonstige:', help: 'Zu 502.1: Wenn ja, wie …' },
					{
						ref: '502.2',
						text: 'Verfügt jeder Berechtigte über ein eigenes nur ihm bekanntes Passwort?'
					},
					{
						ref: '502.3',
						text: 'Gibt es eine Richtlinie zur Vergabe und Nutzung von Passwörtern?'
					},
					{ ref: '502.4', text: 'Werden Passwörter verschlüsselt gespeichert?' },
					{
						ref: '502.5',
						text: 'Sind weiter gehende Maßnahmen zum Identitätsmanagement vorgesehen? (z.B. Smartcard-Einsatz)'
					},
					{
						ref: '502.6',
						text: 'Werden über alle Aktivitäten in den IT-Systemen automatisch Protokolle erstellt?'
					},
					{
						ref: '502.7',
						text: 'Die Nutzung von IT-Systemen mithilfe von Einrichtungen der Datenübertragung durch Unbefugte wird durch folgende Maßnahmen verhindert oder zumindest nachvollziehbar gemacht:'
					},
					{ ref: '502.7.1', text: 'Standleitung' },
					{ ref: '502.7.2', text: 'Wählleitung mit automatischem Rückruf' },
					{ ref: '502.7.3', text: 'Teilnehmerkennung' },
					{ ref: '502.7.4', text: 'Ausweisleser' },
					{ ref: '502.7.5', text: 'Protokollierung der Systemnutzung und Protokollauswertung' },
					{ ref: '502.7.6', text: 'Sonstige:' },
					{
						ref: '502.8',
						text: 'Werden neue Schwachstellen in den IT-Systemen gemeldet, erkannt, analysiert und ggf. behoben, um das Eindringen seitens unbefugter Dritter in die IT-Systeme zu verhindern (CERT, Scanner etc.)?'
					},
					{
						ref: '502.9',
						text: 'Gibt es definierte und wirksame Verfahren für die Fachabteilungen und Technik im Fall eines (erfolgten) externen Angriffs auf relevante Daten und Systeme?'
					},
					{
						ref: '502.10',
						text: 'Werden IT-Systeme auf die Wirksamkeit (Effektivität) eingesetzter Maßnahmen gegen das Eindringen seitens unbefugter Dritter getestet (z.B. Penetrationstest)?'
					},
					{
						ref: '502.11',
						text: 'Gibt es definierte organisatorische und technische Verfahren und Methoden zum Incident-Management (Management von erkannten oder vermuteten Sicherheitsvorfällen bzw. Störungen, Ausfällen etc.)?'
					}
				]
			},
			{
				ref: '503',
				title: 'Zugriffskontrolle',
				questions: [
					{
						ref: '503.1',
						text: 'Besteht ein dokumentiertes Berechtigungsmanagement, in dem verbindlich geregelt ist, wie Berechtigungen beantragt, freigegeben, umgesetzt und wieder entzogen werden?'
					},
					{
						ref: '503.2',
						text: 'Ist im Rahmen dieses Berechtigungsmanagements manipulationssicher nachweisbar, wer wann welche Berechtigungen innehatte?'
					},
					{
						ref: '503.3',
						text: 'Bestehen differenzierte Berechtigungen (z.B. für Lesen, Löschen, Ändern)?'
					},
					{
						ref: '503.4',
						text: 'Bestehen differenzierte Berechtigungen für Daten, Anwendungen und Betriebssystem?'
					},
					{
						ref: '503.5',
						text: 'Besteht eine funktionelle/personelle Trennung von Berechtigungsbewilligung (organisatorisch) und Berechtigungsvergabe (techn.)?'
					},
					{ ref: '503.6', text: 'Liegt ein Konzept der Laufwerksnutzung und -zuordnung vor?' },
					{
						ref: '503.7',
						text: 'Liegt eine eindeutige Zuordnung zwischen jedem Datenträger (Laufwerk etc.) und einem Berechtigten vor (insb. bei Gruppenlaufwerken)?'
					},
					{
						ref: '503.8',
						text: 'Ist die Wiederherstellung von Daten aus Backups (wer darf wann auf wessen Anforderung Backup-Daten einspielen?) in einem verbindlichen Verfahren geregelt?'
					},
					{
						ref: '503.9',
						text: 'Wird die Programm- und Dateibenutzung protokolliert und stichprobenartig ausgewertet?'
					},
					{
						ref: '503.10',
						text: 'Erfolgt bei einer evtl. Programmentwicklung eine Funktionstrennung (Test- und Produktionsumgebung)?'
					},
					{
						ref: '503.11',
						text: 'Werden sog. Superuser eingesetzt und erfolgen Monitoring bzw. regelmäßige Kontrollen von Aktivitäten, die mithilfe dieser Benutzerkonten durchgeführt werden?'
					}
				]
			},
			{
				ref: '504',
				title: 'Weitergabekontrolle',
				questions: [
					{
						ref: '504.1',
						text: 'Werden Daten vom Auftragnehmer an den Auftraggeber oder Dritte gesendet bzw. wird Dritten der Zugriff auf Daten des Auftraggeber durch den Auftragnehmer ermöglicht?'
					},
					{
						ref: '504.2',
						text: 'Erhält der Auftragnehmer Daten vom Auftraggeber, z.B. bei Wartungsvorgängen?'
					},
					{
						ref: '504.3',
						text: 'Welche Versendungsart der Daten besteht zwischen Auftraggeber und Auftragnehmer?'
					},
					{ ref: '504.3.1', text: 'Datenträgertransport (z.B. Post, zuverlässiger Boten/Kurier)' },
					{ ref: '504.3.2', text: 'Verpackungs- und Versandanschrift' },
					{ ref: '504.3.3', text: 'Transportbegleitung und geschlossene Behältnisse' },
					{ ref: '504.3.4', text: 'Datenverschlüsselung' },
					{ ref: '504.3.5', text: 'E-Mail, FTP, SSH, VPN (Verschlüsselung)' },
					{ ref: '504.3.6', text: 'Sicheres Web-Formular / -Portal' },
					{ ref: '504.3.7', text: 'Datenleitung' },
					{
						ref: '504.4',
						text: 'Ist sichergestellt, dass die Transportbehälter gesichert sind und nur von den berechtigten Stellen geöffnet werden? (Z.B. Einsatz von Kryptographie, Sicherung durch Plombieren, Versiegelung)'
					},
					{
						ref: '504.5',
						text: 'Sind weitere Maßnahmen für Übermittlung/Transport von Daten festgelegt?'
					},
					{
						ref: '504.5.1',
						text: 'Entgegennahme und Rückmeldung',
						help: 'Zu 504.5: Wenn ja, welche? …'
					},
					{ ref: '504.5.2', text: 'Vollständigkeitsprüfung', help: 'Zu 504.5: Wenn ja, welche? …' },
					{ ref: '504.5.3', text: 'Richtigkeitsprüfung', help: 'Zu 504.5: Wenn ja, welche? …' },
					{
						ref: '504.5.4',
						text: 'Protokollierung (z.B. Datenträger-Begleitzettel)',
						help: 'Zu 504.5: Wenn ja, welche? …'
					},
					{ ref: '504.6', text: 'Werden die Daten beim Transport nicht zwischengelagert?' },
					{
						ref: '504.6.1',
						text: 'Sind Sicherheitsmaßnahmen zum Schutz der Daten vorhanden?\nWenn ja, welche:',
						help: 'Zu 504.6: Wenn doch …'
					},
					{
						ref: '504.7',
						text: 'Wird verhindert, dass magnetische Störstrahlung die ggf. eingesetzten magnetischen Datenträger während des Transports zerstören?'
					},
					{
						ref: '504.8',
						text: 'Stellt die Anzahl der am jeweiligen Transport beteiligten Personen und Stellen (z.B. Abteilungen) kein Problem dar?'
					},
					{
						ref: '504.9',
						text: 'Sind betroffene Mitarbeiter darüber informiert, wie Datenträger zu transportieren sind?'
					},
					{
						ref: '504.10',
						text: 'Ist geregelt, was passieren muss, wenn beim Datenträgertransport Fehler (z.B. Verlust von Datenträgern) auftreten?'
					},
					{
						ref: '504.11',
						text: 'Wird der Versand bzw. Transport der Datenträger dokumentiert (z.B. Protokoll wer wann welche Informationen erhalten hat)?'
					},
					{
						ref: '504.12',
						text: 'Liegt eine Netzwerkdokumentation für die Übermittlungswege vor?'
					},
					{ ref: '504.13', text: 'Sind für Übermittlung/Transport der Daten Befugte festgelegt?' },
					{ ref: '504.14', text: 'Erfolgt eine Legitimationsprüfung der Berechtigten?' },
					{
						ref: '504.15',
						text: 'Werden Datenträger, die vom Auftraggeber stammen bzw. für den Auftraggeber genutzt werden, besonders gekennzeichnet und unterliegen diese der laufenden – automatisierten – Verwaltung?'
					},
					{
						ref: '504.16',
						text: 'Wird Eingang und Ausgang der Datenträger lückenlos dokumentiert?'
					},
					{
						ref: '504.17',
						text: 'Ist geregelt, wer in welcher Art und Weise Zugang zu/Zugriff auf diese Dokumentation hat?'
					},
					{
						ref: '504.18',
						text: 'Ist der Umgang mit beweglichen Datenträgern (Magnetbänder, USB-Sticks, CDs, DVDs, …) geregelt?'
					},
					{
						ref: '504.18.1',
						text: 'ein Bestandsverzeichnis?',
						help: 'Zu 504.18: Wenn ja, gibt es …'
					},
					{
						ref: '504.18.2',
						text: 'ein Quittierverfahren für die Ausgabe? (z.B. von Backup-Bändern)',
						help: 'Zu 504.18: Wenn ja, gibt es …'
					},
					{
						ref: '504.18.3',
						text: 'einen Nachweis über Ein- und Ausgang?',
						help: 'Zu 504.18: Wenn ja, gibt es …'
					},
					{
						ref: '504.18.4',
						text: 'eine Festlegung der Personen, die bewegliche Datenträger nutzen dürfen?',
						help: 'Zu 504.18: Wenn ja, gibt es …'
					}
				]
			},
			{
				ref: '505',
				title: 'Verarbeitungskontrolle',
				questions: [
					{
						ref: '505.1',
						text: 'Erhalten die Mitarbeiter von schriftliche Datenschutz-Informationen?',
						changed: true
					},
					{ ref: '505.1.1', text: 'Merkblatt', help: 'Zu 505.1: Wenn ja, welche? …' },
					{ ref: '505.1.2', text: 'Gesetzestext', help: 'Zu 505.1: Wenn ja, welche? …' },
					{
						ref: '505.1.3',
						text: 'Kopie der Verpflichtungserklärung',
						help: 'Zu 505.1: Wenn ja, welche? …'
					},
					{
						ref: '505.2',
						text: 'Hat der Auftragnehmer einen Subunternehmer zur Erfüllung der Auftragsverarbeitung eingesetzt?'
					},
					{
						ref: '505.2.1',
						text: 'Wurden mit Subauftragnehmern Auftragsverarbeitungsverträge abgeschlossen?',
						help: 'Zu 505.2: Wenn ja …'
					},
					{
						ref: '505.2.2',
						text: 'Wurden mit Subauftragnehmern Datenschutzvereinbarungen abgeschlossen?',
						help: 'Zu 505.2: Wenn ja …'
					},
					{
						ref: '505.3',
						text: 'Spiegeln die Verträge des Auftragnehmers mit dem Subunternehmer die Anforderungen des Auftraggebers an den Auftragnehmer wider?'
					},
					{ ref: '505.4', text: 'Sind Subunternehmer außerhalb des EWR angesiedelt?' },
					{
						ref: '505.4.1',
						text: 'Angemessenheitsbeschluss (Art. 45 DS-GVO), z. B. EU-U.S. Data Privacy Framework',
						help: 'Zu 505.4: Wenn ja, gibt es ein angemessenes Datenschutzniveau auf Grund von …',
						changed: true
					},
					{
						ref: '505.4.2',
						text: 'EU-Standard-Vertragsklauseln',
						help: 'Zu 505.4: Wenn ja, gibt es ein angemessenes Datenschutzniveau auf Grund von …'
					},
					{
						ref: '505.4.3',
						text: 'Individualvertrag mit Genehmigung durch die Aufsichtsbehörden',
						help: 'Zu 505.4: Wenn ja, gibt es ein angemessenes Datenschutzniveau auf Grund von …'
					},
					{
						ref: '505.4.4',
						text: 'Andere geeignete Garantien nach Art. 46 DS-GVO, z. B. verbindliche interne Datenschutzvorschriften (Art. 47)',
						help: 'Zu 505.4: Wenn ja, gibt es ein angemessenes Datenschutzniveau auf Grund von …'
					}
				]
			},
			{
				ref: '506',
				title: 'Trennungskontrolle',
				questions: [
					{
						ref: '506.1',
						text: 'Werden die Daten des Auftraggebers und anderer Kunden beim Auftragnehmer physisch oder zumindest logisch getrennt verarbeitet?'
					},
					{
						ref: '506.2',
						text: 'Werden die Daten des Auftraggebers und anderer Kunden von unterschiedlichen Mitarbeitern beim Auftragnehmer verarbeitet?'
					},
					{
						ref: '506.3',
						text: 'Erfolgen die Datensicherungen der Auftraggeber-Daten auf separaten Datenträgern (ohne Daten anderer Mandanten)?'
					},
					{ ref: '506.4', text: 'Existiert eine Trennung zwischen Test- und Produktivdaten?' },
					{
						ref: '506.5',
						text: 'Existiert ein Berechtigungskonzept, das der getrennten Verarbeitung der Auftraggeber-Daten von Daten anderer Kunden/Mandanten Rechnung trägt?'
					}
				]
			},
			{
				ref: '507',
				title: 'Zweckbindung',
				questions: [
					{
						ref: '507.1',
						text: 'Werden nur solche Daten verarbeitet, die unmittelbar dem eigentlichen Zweck dienen und die zur Erfüllung der Aufgabe oder Durchführung des Prozesses notwendig sind?'
					}
				]
			}
		]
	},
	{
		id: '06',
		title: { de: 'Integrität', en: 'Integrity' },
		groups: [
			{
				ref: '601',
				title: 'Eingabekontrolle',
				questions: [
					{
						ref: '601.1',
						text: 'Sind die Benutzerberechtigungen für Eingabe (Profile) festgelegt?'
					},
					{ ref: '601.2', text: 'Sind die Benutzerberechtigungen differenziert?' },
					{ ref: '601.2.1', text: 'Lesen, Ändern, Löschen', help: 'Zu 601.2: Wenn ja, welche? …' },
					{
						ref: '601.2.2',
						text: 'Teilzugriff auf Daten bzw. Funktionen',
						help: 'Zu 601.2: Wenn ja, welche? …'
					},
					{
						ref: '601.2.3',
						text: 'Feldzugriff bei Datenbanken',
						help: 'Zu 601.2: Wenn ja, welche? …'
					},
					{
						ref: '601.3',
						text: 'Wird maschinell protokolliert, wer was wann in der fachlichen Anwendung eingegeben hat?'
					},
					{
						ref: '601.4',
						text: 'Erfolgt eine Protokollierung der Administratorentätigkeiten (Anlegen von Benutzern, Ändern von Benutzerrechten)?'
					},
					{
						ref: '601.5',
						text: 'Sind gesetzlich bestimmte (HGB u.a.) oder unternehmenseigene Aufbewahrungsfristen festgelegt?'
					}
				]
			},
			{
				ref: '602',
				title: 'Auftragskontrolle',
				questions: [
					{
						ref: '602.1',
						text: 'Spezifiziert die Leistungsbeschreibung explizit die zulässigen Arbeiten?'
					},
					{
						ref: '602.2',
						text: 'Sind die weisungsbefugten Personen auf Seite des Auftraggebers benannt und beim Auftragnehmer bekannt?'
					},
					{
						ref: '602.3',
						text: 'Sind zur Entgegennahme und Ausführung von Weisungen (des Auftraggebers) befugte Personen benannt?'
					},
					{ ref: '602.4', text: 'Wurden die Zuständigkeiten an den Auftraggeber kommuniziert?' },
					{ ref: '602.5', text: 'Sind die meldepflichtigen Vorfälle spezifiziert?' },
					{
						ref: '602.6',
						text: 'Existiert eine Dokumentation, welche die lückenlose Nachvollziehbarkeit der einzelnen im Rahmen der Auftragsausführung erforderlichen Arbeitsschritte gewährleistet?'
					},
					{
						ref: '602.7',
						text: 'Kann auf Anforderung belegt werden, dass der jeweilige Auftrag strikt nach den Weisungen des Auftraggebers durchgeführt wurde?'
					}
				]
			}
		]
	},
	{
		id: '07',
		title: { de: 'Verfügbarkeit', en: 'Availability' },
		groups: [
			{
				ref: '701',
				title: 'Backup- und Recoverykonzept',
				questions: [
					{
						ref: '701.1',
						text: 'Existiert ein angemessenes Backup- und Recoverykonzept (z.B. mit täglicher Sicherung)?'
					},
					{
						ref: '701.2',
						text: 'Werden Backups regelmäßig auf Datenvollständigkeit kontrolliert?'
					},
					{
						ref: '701.3',
						text: 'Bezieht die Sicherung auch Notebooks und nicht vernetzte Systeme mit ein?'
					},
					{
						ref: '701.4',
						text: 'Wird regelmäßig überprüft, ob eine Rekonstruktion der gesicherten Daten tatsächlich möglich ist?'
					},
					{ ref: '701.5', text: 'Ist festgelegt, welche Daten wie lange gesichert werden?' },
					{ ref: '701.6', text: 'Wird das „Haltbarkeitsdatum“ der Sicherungsbänder beachtet?' },
					{
						ref: '701.7',
						text: 'Werden alte oder unbrauchbare Datenträger datenschutzrechtlich ordnungsgemäß vernichtet?'
					},
					{
						ref: '701.8',
						text: 'Gibt es eine Vereinbarung bzgl. Übergabe der (Daten-)Sicherungen?'
					},
					{ ref: '701.9', text: 'Erfolgt eine Festplattenspiegelung?' },
					{
						ref: '701.10',
						text: 'Ist eine katastrophensichere Aufbewahrung der Datenträger sichergestellt?'
					},
					{
						ref: '701.11',
						text: 'Existiert ein Notfall- und Wiederanlaufverfahren mit regelmäßiger Erprobung (BCM-Konzept)?'
					},
					{
						ref: '701.12',
						text: 'Existiert ein Notfallhandbuch mit Notfallplänen, Darstellung der Notfallorganisation – klare Regelung der Verantwortlichkeiten im Notfall?'
					}
				]
			}
		]
	},
	{
		id: '08',
		title: { de: 'Belastbarkeit und Ausfallsicherheit', en: 'Resilience and fail-safety' },
		groups: [
			{
				ref: '801',
				title: 'Organisatorische Anforderungen',
				questions: [
					{
						ref: '801.1',
						text: 'Wurden Single-Points-of Failure identifiziert und durch angemessene Maßnahmen behandelt?'
					},
					{
						ref: '801.2',
						text: 'Wurden alle Konfigurationsparameter der benutzten Betriebssysteme und Anwendungen sowie der eingesetzten Protokolle dokumentiert?'
					},
					{
						ref: '801.3',
						text: 'Wurden die maximalen Ausfallzeiten für die verschiedenen IT-Systeme (Client, Fileserver, Datenbankserver, usw.) festgelegt?'
					},
					{
						ref: '801.4',
						text: 'Wurde die zu erreichende Verfügbarkeit für die verschiedenen IT-Systeme (Client, Fileserver, Datenbankserver, usw.) festgelegt?'
					},
					{
						ref: '801.5',
						text: 'Wurde festgelegt, welche Person bei welcher Störung oder welchem Ausfall zu benachrichtigen ist?'
					},
					{
						ref: '801.6',
						text: 'Existiert ein Notfallplan? (Wohin können Anwendungen ggf. hin verlagert werden, welche Server können/müssen ggf. geordnet heruntergefahren werden, …)'
					}
				]
			},
			{
				ref: '802',
				title: 'Technische Maßnahmen',
				questions: [
					{
						ref: '802.1',
						text: 'Existiert ein Netzwerk-Monitoring, welches alle relevanten Server, Dienste und Prozesse überwacht und Abweichungen zuverlässig meldet?'
					},
					{
						ref: '802.2',
						text: 'Existiert eine redundante Benachrichtigungsfunktion (z.B. Mail, SMS), welche über Störungen/Ausfälle relevanter IT-Systeme informiert?'
					},
					{ ref: '802.3', text: 'Gibt es eine unterbrechungsfreie Stromversorgung?' },
					{ ref: '802.4', text: 'Werden Hardware-RAID-Systeme eingesetzt?' },
					{
						ref: '802.5',
						text: 'Sind die Server mit redundanter Hardware (Netzteil, Netzwerkkarte, usw.) ausgestattet?'
					},
					{
						ref: '802.6',
						text: 'Sind Ausweich-Rechenzentren vorhanden (Hot- bzw. Cold Stand-by)?'
					},
					{
						ref: '802.6.1',
						text: 'RAID 0 für folgende Systeme:',
						help: 'Zu 802.6: Wenn ja, welche für welche Systeme? …'
					},
					{
						ref: '802.6.2',
						text: 'RAID 1 für folgende Systeme:',
						help: 'Zu 802.6: Wenn ja, welche für welche Systeme? …'
					},
					{
						ref: '802.6.3',
						text: 'RAID 5 für folgende Systeme:',
						help: 'Zu 802.6: Wenn ja, welche für welche Systeme? …'
					},
					{
						ref: '802.7',
						text: 'Übernehmen redundante Stand-By-Systeme bei Ausfällen wechselseitig die Prozesse?'
					},
					{
						ref: '802.7.1',
						text: 'Standby-Systeme\n(Cave: Durch Umschalten und Übergabe der Prozesse sind Ausfallzeiten unvermeidlich, die Konsistenz von Daten und Transaktionen muss separat sichergestellt werden)',
						help: 'Zu 802.7: Wenn ja, welche? …'
					},
					{
						ref: '802.7.2',
						text: 'Cluster-Systeme\n(Cave: Bei Störungen sorgen spezielle Algorithmen softwaregesteuert für ein Umschalten, wodurch es zu kurzen Ausfallzeiten und damit zum Verlust offener Transaktionen kommen kann)',
						help: 'Zu 802.7: Wenn ja, welche? …'
					},
					{ ref: '802.7.3', text: 'Fehlertolerante Systeme', help: 'Zu 802.7: Wenn ja, welche? …' },
					{ ref: '802.8', text: 'Gibt es ein Kapazitätsmanagement?' }
				]
			},
			{
				ref: '803',
				title: 'Server- und Client-Absicherung',
				questions: [
					{
						ref: '803.1',
						text: 'Existiert für jeden Client ein passendes Image, so dass bei Bedarf der Client jederzeit wiederhergestellt werden kann?'
					},
					{
						ref: '803.2',
						text: 'Gibt es Reserve-Clients (PC, Laptop, Tablet, Smartphone, …), so dass bei einem Ausfall der Client ausgetauscht und die Arbeit schnellstmöglich wieder aufgenommen werden kann?'
					},
					{
						ref: '803.3',
						text: 'Werden unberechtigte Benutzer (z.B. bei Flooding-Versuchen) abgewiesen?'
					},
					{
						ref: '803.4',
						text: 'Schützen entsprechende Sicherheitssysteme (Software/Hardware) vor Angriffen?'
					},
					{ ref: '803.4.1', text: 'Virenscanner', help: 'Zu 803.4: Wenn ja, welche? …' },
					{ ref: '803.4.2', text: 'Firewalls', help: 'Zu 803.4: Wenn ja, welche? …' },
					{ ref: '803.4.3', text: 'Spamfilter', help: 'Zu 803.4: Wenn ja, welche? …' },
					{
						ref: '803.4.4',
						text: 'Verschlüsselungsprogramme',
						help: 'Zu 803.4: Wenn ja, welche? …'
					},
					{
						ref: '803.4.5',
						text: 'Intrusion-Detection-System',
						help: 'Zu 803.4: Wenn ja, welche? …'
					},
					{
						ref: '803.4.6',
						text: 'Intrusion-Prevention-System',
						help: 'Zu 803.4: Wenn ja, welche? …'
					}
				]
			}
		]
	},
	{
		id: '09',
		title: { de: 'Zertifizierung', en: 'Certification' },
		groups: [
			{
				ref: '901',
				title:
					'Welche Zertifizierung, welche die im Auftrag vereinbarte Leistung betrifft, liegt vor?',
				questions: [
					{ ref: '901.1', text: 'ISO/IEC 27001' },
					{ ref: '901.2', text: 'ISO/IEC 27001 auf Basis von IT-Grundschutz' },
					{ ref: '901.3', text: 'Verhaltensregeln nach Art. 40 DS-GVO' },
					{ ref: '901.4', text: 'Andere (benennen):' }
				]
			},
			{
				ref: '902',
				title:
					'Welche Themen der Datenschutz-Grundverordnung sind in der Zertifizierung enthalten und im Prüfbericht abgebildet?',
				questions: [
					{
						ref: '902.1',
						text: 'Grundsätze für die Verarbeitung personenbezogener Daten (Art. 5 DS-GVO)'
					},
					{ ref: '902.2', text: 'Rechtmäßigkeit der Verarbeitung (Artt. 6-11 DS-GVO)' },
					{ ref: '902.3', text: 'Rechte der betroffenen Person (Artt. 12-23 DS-GVO)' },
					{ ref: '902.4', text: 'Sicherheit der Verarbeitung (Artt. 25, 32, 33, 34, 35 DS-GVO)' },
					{ ref: '902.5', text: 'Drittlandverarbeitung (Artt. 44-50 DS-GVO)' },
					{ ref: '902.6', text: 'Dokumentationspflichten (Artt. 5, 28, 30, 33, 37 DS-GVO)' }
				]
			}
		]
	}
];
