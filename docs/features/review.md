# Tool review: keep, merge or delete

Reviewed on 30 November 2026 against one question: does a data protection or AI officer, working for
small and mid-sized clients, need this tool often enough, or for a legal duty, to justify keeping it?
The owner decided on 30 November 2026 to delete the retired tools only; the merges and niche tools
stay as they are for now.

## Summary

- **7 retired tools: deleted.** They were hidden from the catalogue and only kept so that old entries
  stayed readable. Production has never run, so no customer had such entries.
- **1 retired tool kept: KI und DSGVO.** It is hidden from the catalogue, but KI einführen attaches it
  as the check “KI und DSGVO (bei personenbezogenen Daten)”, so it is still in use.
- **2 tools: merge proposed, not done.** SDM-Würfel overlaps the TOM catalogue and the DPIA. Beratungsvermerke overlap
  Vorgang and Notizen.
- **8 tools: niche, your call.** Legally correct but for a narrow audience: high-risk AI providers,
  ISO 42001, M&A, site closures, model training, developers. Keep them if your clients include that
  audience; otherwise they add maintenance and catalogue noise.
- **40 tools: keep.** Core duties or frequent occasions.

The legal state behind the AI tools is current: Daily already uses the dates of the AI omnibus,
Regulation (EU) 2026/1744 (in force since 27 July 2026). High-risk duties under Annex III apply from
2 December 2027 and Art. 50 transparency since 2 August 2026. The GDPR part of the Digital Omnibus is not
law yet: the Council agreed its mandate on 21 October 2026, and Parliament has no position. No tool
needs to change for it now.

## Retired tools

| Tool                                                                 | Decision                                                                             |
| -------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| Standortwechsel (`standortwechsel`)                                  | Deleted; replaced by Standort: Umzug oder Schließung (`schliessung`).                |
| Eintritt und Austritt von Beschäftigten (`personalwechsel`)          | Deleted; replaced by Personalprozesse.                                               |
| Dienstleister wechseln oder Vertrag beenden (`dienstleisterwechsel`) | Deleted; covered by the AVV check and Software einführen.                            |
| Bewerbungsverfahren (`bewerbungsverfahren`)                          | Deleted; replaced by Personalprozesse.                                               |
| KI-Kompetenz (`ki-kompetenz`)                                        | Deleted; replaced by Schulungsnachweis and the AI lesson.                            |
| KI im Personalbereich (`ki-personal`)                                | Deleted; covered by KI einführen, Risikoklassifizierung and Betreiberpflichten.      |
| Chatbot auf der Website (`chatbot`)                                  | Deleted; covered by KI einführen and Transparenzpflichten.                           |
| KI und DSGVO (`ki-dsgvo-schnittstelle`)                              | **Kept**: KI einführen attaches it as a check. Remove only together with that field. |

## Active tools

| Tool                                                             | Area            | Proposal            | Reason                                                                                                                                                                         |
| ---------------------------------------------------------------- | --------------- | ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| SDM-Würfel (`sdm-wuerfel`)                                       | Training        | 🔁 Merge            | Overlaps the TOM catalogue (same seven protection goals) and the DPIA's SDM risks; 48 fields of mostly didactic value. Fold the cube picture into the TOM catalogue or remove. |
| Beratungsvermerke (`beratungsvermerk`)                           | Data protection | 🔁 Merge            | Overlaps Vorgang (matters) and Notizen (notes); a third note-like register. Merge into Vorgang as an advice note.                                                              |
| Unternehmenskauf und Betriebsübergang (`unternehmenskauf`)       | Data protection | 🟡 Niche, your call | Rare for SME clients; keep only if consultants handle deals.                                                                                                                   |
| Standort: Umzug oder Schließung (`schliessung`)                  | Data protection | 🟡 Niche, your call | Rare occasion with 147 fields; keep only if clients ask for it.                                                                                                                |
| Eigenes Modell trainieren (`modelltraining`)                     | AI governance   | 🟡 Niche, your call | Few SME clients train models; keep for AI-heavy clients only.                                                                                                                  |
| Technische Dokumentation (`technische-dokumentation`)            | AI governance   | 🟡 Niche, your call | Only for providers of high-risk AI; most clients are deployers.                                                                                                                |
| AIMS-Gap-Analyse (`aims-gap`)                                    | AI governance   | 🟡 Niche, your call | Only for clients aiming at ISO 42001; overlaps Auditvorbereitung partly.                                                                                                       |
| Vorfallmeldung (`vorfallmeldung`)                                | AI governance   | 🟡 Niche, your call | Only for high-risk AI; duties apply from 2 December 2027.                                                                                                                      |
| Grundrechte-Folgenabschätzung (`grundrechte-folgenabschaetzung`) | AI governance   | 🟡 Niche, your call | Narrow audience; keep for those clients.                                                                                                                                       |
| Repo-Check (`repo-check`)                                        | Developers      | 🟡 Niche, your call | Few DPOs use it; generic scanners exist. Its scanner is also used by the Guardrail test, so only the page could go.                                                            |
| Verzeichnis von Verarbeitungstätigkeiten (`vvt`)                 | Data protection | ✅ Keep             | Core duty for every client; other tools (DSFA, TOM, AVV) link to it.                                                                                                           |
| Datenschutz-Folgenabschätzung (`dsfa`)                           | Data protection | ✅ Keep             | Core duty; risk matrix, TOM comparison, sign-off, print and Excel export make it a complete deliverable.                                                                       |
| DSFA-Schwellwertanalyse (`dsfa-schwellwert`)                     | Data protection | ✅ Keep             | Asked for every new processing; short and decisive.                                                                                                                            |
| Risikoklassifizierung (`risikoklassifizierung`)                  | AI governance   | ✅ Keep             | Core; results flow into the AI register.                                                                                                                                       |
| Transparenzpflichten (`transparenzpflichten`)                    | AI governance   | ✅ Keep             | In force now; frequent.                                                                                                                                                        |
| Betreiberpflichten (`betreiberpflichten`)                        | AI governance   | ✅ Keep             | Needed for any high-risk use, e.g. HR screening.                                                                                                                               |
| Interessenabwägung (`interessenabwaegung`)                       | Data protection | ✅ Keep             | Frequent question in daily advice.                                                                                                                                             |
| Cookie- und Einwilligungs-Check (`einwilligung-check`)           | Data protection | ✅ Keep             | Common, enforcement-relevant; complements Website starten.                                                                                                                     |
| Drittland-Transfer (`drittland-transfer`)                        | Data protection | ✅ Keep             | Asked with almost every new software.                                                                                                                                          |
| Datenpanne (`datenpanne`)                                        | Data protection | ✅ Keep             | Deadline-critical; print of the notification and AI letter draft.                                                                                                              |
| Betroffenenanfrage (`betroffenenanfrage`)                        | Data protection | ✅ Keep             | Frequent and deadline-driven; prints the Art. 15 access letter, AI replies.                                                                                                    |
| Pseudonymisierer (`pseudonymisierer`)                            | Data protection | ✅ Keep             | Daily use; also the engine behind AI pseudonymisation on the server.                                                                                                           |
| AVV-Prüfung (`avv-pruefung`)                                     | Data protection | ✅ Keep             | Frequent; AI contract reading saves hours.                                                                                                                                     |
| TOM-Katalog (`tom-katalog`)                                      | Data protection | ✅ Keep             | Core documentation; DSFA compares its risks against it.                                                                                                                        |
| Datenschutz-Grundlagen (`schulung-grundlagen`)                   | Training        | ✅ Keep             | Training is a recurring billable service.                                                                                                                                      |
| Datenpannen erkennen und melden (`schulung-datenpanne`)          | Training        | ✅ Keep             | Short, high-value lesson.                                                                                                                                                      |
| KI im Arbeitsalltag (`schulung-ki`)                              | Training        | ✅ Keep             | Legal duty; many clients still lack evidence.                                                                                                                                  |
| Anfragen Betroffener erkennen (`schulung-anfragen`)              | Training        | ✅ Keep             | Cheap to keep; supports the request workflow.                                                                                                                                  |
| Neue Software einführen (`software-einfuehrung`)                 | Data protection | ✅ Keep             | Most frequent project-type occasion.                                                                                                                                           |
| Videoüberwachung einrichten (`videoueberwachung`)                | Data protection | ✅ Keep             | Frequent for SMEs, shops and clubs.                                                                                                                                            |
| Website oder Shop starten (`website-start`)                      | Data protection | ✅ Keep             | Frequent; complements the consent check.                                                                                                                                       |
| Anfrage der Aufsichtsbehörde (`aufsichtsanfrage`)                | Data protection | ✅ Keep             | Rare but high-stakes; worth having ready.                                                                                                                                      |
| Homeoffice und mobiles Arbeiten (`mobiles-arbeiten`)             | Data protection | ✅ Keep             | Common policy topic.                                                                                                                                                           |
| Newsletter oder Werbekampagne (`werbekampagne`)                  | Data protection | ✅ Keep             | Frequent in SME marketing.                                                                                                                                                     |
| Veranstaltung mit Fotos und Gästeliste (`veranstaltung`)         | Data protection | ✅ Keep             | Recurring for associations and companies; small.                                                                                                                               |
| Hinweisgebersystem einrichten (`hinweisgebersystem`)             | Data protection | ✅ Keep             | Legal duty for many clients.                                                                                                                                                   |
| Audit als geprüfte Stelle vorbereiten (`auditvorbereitung`)      | Audit           | ✅ Keep             | Feeds the audit suite.                                                                                                                                                         |
| Vorgänge (`vorgang`)                                             | Data protection | ✅ Keep             | Daily work list; links to deadlines.                                                                                                                                           |
| Bestandsaufnahme (`bestandsaufnahme`)                            | Data protection | ✅ Keep             | Starting point of every mandate.                                                                                                                                               |
| Personalprozesse (`personalprozesse`)                            | Data protection | ✅ Keep             | Replaces two retired tools; common.                                                                                                                                            |
| Löschkonzept (`loeschkonzept`)                                   | Data protection | ✅ Keep             | Core documentation.                                                                                                                                                            |
| Schulungsnachweis (`schulungsnachweis`)                          | Data protection | ✅ Keep             | Small, evidence-critical.                                                                                                                                                      |
| KI-Nutzungsrichtlinie (`ki-nutzungsrichtlinie`)                  | AI governance   | ✅ Keep             | Very frequent request; prints a policy draft.                                                                                                                                  |
| KI-Register (`ki-register`)                                      | AI governance   | ✅ Keep             | Core AI governance; AI reads vendor descriptions.                                                                                                                              |
| KI-Tool einführen (`ki-einfuehrung`)                             | AI governance   | ✅ Keep             | The most frequent AI occasion.                                                                                                                                                 |
| Auditprogramm (`auditprogramm`)                                  | Audit           | ✅ Keep             | Part of the audit suite.                                                                                                                                                       |
| Prüfkatalog (`pruefkatalog`)                                     | Audit           | ✅ Keep             | Part of the audit suite.                                                                                                                                                       |
| Feststellungen (`feststellungen`)                                | Audit           | ✅ Keep             | Part of the audit suite; AI wording.                                                                                                                                           |
| Auditbericht (`auditbericht`)                                    | Audit           | ✅ Keep             | Part of the audit suite; prints the report.                                                                                                                                    |
| Guardrail-Test (`guardrail-test`)                                | Developers      | ✅ Keep             | Unique evidence tool for AI deployments.                                                                                                                                       |

## What deleting means

For each tool removed: its folder in `src/lib/tools/<slug>/`, its registry entry, its messages, its
examples, demo scripts and e2e tests, and any links from other tools or situations. Saved entries of a
removed tool would no longer open, which matters only once production has users.
