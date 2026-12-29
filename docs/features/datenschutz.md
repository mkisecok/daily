# Data protection tools

26 tools. Screenshots come from the public preview with each tool’s example; see [the overview](README.md) for how Daily is built and how to refresh them.

| Tool                                                                                  | Kind          | Review              |
| ------------------------------------------------------------------------------------- | ------------- | ------------------- |
| [Verzeichnis von Verarbeitungstätigkeiten](#verzeichnis-von-verarbeitungstätigkeiten) | Register      | ✅ Keep             |
| [Datenschutz-Folgenabschätzung](#datenschutz-folgenabschätzung)                       | Workflow      | ✅ Keep             |
| [DSFA-Schwellwertanalyse](#dsfa-schwellwertanalyse)                                   | Questionnaire | ✅ Keep             |
| [Interessenabwägung](#interessenabwägung)                                             | Questionnaire | ✅ Keep             |
| [Cookie- und Einwilligungs-Check](#cookie--und-einwilligungs-check)                   | Questionnaire | ✅ Keep             |
| [Drittland-Transfer](#drittland-transfer)                                             | Questionnaire | ✅ Keep             |
| [Datenpanne](#datenpanne)                                                             | Workflow      | ✅ Keep             |
| [Betroffenenanfrage](#betroffenenanfrage)                                             | Workflow      | ✅ Keep             |
| [Pseudonymisierer](#pseudonymisierer)                                                 | Utility       | ✅ Keep             |
| [AVV-Prüfung](#avv-prüfung)                                                           | Register      | ✅ Keep             |
| [TOM-Katalog](#tom-katalog)                                                           | Register      | ✅ Keep             |
| [Neue Software einführen](#neue-software-einführen)                                   | Workflow      | ✅ Keep             |
| [Videoüberwachung einrichten](#videoüberwachung-einrichten)                           | Workflow      | ✅ Keep             |
| [Website oder Shop starten](#website-oder-shop-starten)                               | Workflow      | ✅ Keep             |
| [Anfrage der Aufsichtsbehörde](#anfrage-der-aufsichtsbehörde)                         | Workflow      | ✅ Keep             |
| [Homeoffice und mobiles Arbeiten](#homeoffice-und-mobiles-arbeiten)                   | Workflow      | ✅ Keep             |
| [Newsletter oder Werbekampagne](#newsletter-oder-werbekampagne)                       | Workflow      | ✅ Keep             |
| [Unternehmenskauf und Betriebsübergang](#unternehmenskauf-und-betriebsübergang)       | Workflow      | 🟡 Niche, your call |
| [Standort: Umzug oder Schließung](#standort-umzug-oder-schließung)                    | Workflow      | 🟡 Niche, your call |
| [Veranstaltung mit Fotos und Gästeliste](#veranstaltung-mit-fotos-und-gästeliste)     | Workflow      | ✅ Keep             |
| [Hinweisgebersystem einrichten](#hinweisgebersystem-einrichten)                       | Workflow      | ✅ Keep             |
| [Vorgänge](#vorgänge)                                                                 | Workflow      | ✅ Keep             |
| [Bestandsaufnahme](#bestandsaufnahme)                                                 | Workflow      | ✅ Keep             |
| [Personalprozesse](#personalprozesse)                                                 | Workflow      | ✅ Keep             |
| [Löschkonzept](#löschkonzept)                                                         | Register      | ✅ Keep             |
| [Schulungsnachweis](#schulungsnachweis)                                               | Register      | ✅ Keep             |

## Verzeichnis von Verarbeitungstätigkeiten

`vvt` · Register · beta · **✅ Keep**

**Business need.** Every controller must keep a record of processing activities (Art. 30 GDPR); authorities ask for it first in any audit or complaint.

**What it does.** Record per organisation under Art. 30(1) or (2): purposes, legal bases, data subjects, data categories, recipients, third countries, erasure periods, TOMs. Completeness check per letter, results from the DPIA screening and the transfer check, print version for the authority. Each entry prints its privacy notice under Art. 13 or 14; the list prints one notice per group of data subjects (Datenschutzhinweise für …), such as all processing of employees, with the controller, the DPO and the rights once (`src/lib/tools/vvt/audience.ts`). A record kept in Excel so far comes in through Importieren, row by row after a preview. “Aus Beschreibung ausfüllen” reads a department’s own words, such as an e-mail, and suggests up to 15 fields, each with the sentence it rests on; the user ticks what to take over. Daily checks each suggestion against that sentence: images no one mentions and a country of the EEA as a third country are left out, and where a deletion period, a recipient or the list of data goes beyond the sentence, the sentence itself is suggested. The role, legal bases, source of the data and the DPIA decision are never suggested.

**What you fill in.** Sections: Processing activity; Data subjects and data; Recipients and transfers; Erasure and security; Review and status.

**What you get.** A saved entry with history, its own rating, deadlines, print; a print document ready to send or file.

**Technology.**

- Frontend: generic record UI (`RecordForm`, record view, list) built from `src/lib/tools/vvt/definition.ts` (35 fields in 5 sections); an example entry (“Beispiel laden”); data-flow picture; print view with a dedicated document layout.
- Backend: records via `/api/records` in Postgres (Drizzle), per organisation, with history; in the static preview in browser storage; deadlines via `/api/deadlines`, shown under Fristen and in reports.
- Business rules: `engine.ts` rates each entry (verdict, reasons, citations); `engine.ts` derives the deadlines.
- AI: with a model on the server through `/api/ai/lesen`, otherwise from the browser with Ollama on the user's own computer (`_shared/local-reading.ts`, `_shared/ollama.ts`); the fields asked are in `vvt/reading.ts`.

**Legal basis.** DSGVO Art. 30, DSGVO Art. 5 Abs. 2.

**Review.** Core duty for every client; other tools (DSFA, TOM, AVV) link to it.

<p><img src="img/vvt-1.jpg" width="32%" alt="Verzeichnis von Verarbeitungstätigkeiten, screenshot 1"> <img src="img/vvt-2.jpg" width="32%" alt="Verzeichnis von Verarbeitungstätigkeiten, screenshot 2"> <img src="img/vvt-3.jpg" width="32%" alt="Verzeichnis von Verarbeitungstätigkeiten, screenshot 3"></p>

## Datenschutz-Folgenabschätzung

`dsfa` · Workflow · beta · **✅ Keep**

**Business need.** A full DPIA is mandatory for high-risk processing (Art. 35 GDPR) and is the longest piece of documentation a DPO writes.

**What it does.** Full DPIA under Art. 35(7) and the EDPB DPIA template: description, necessity and proportionality, principles and data subject rights, seven risks per protection goal before and after measures in a risk matrix, DPO advice, action plan, decision with approval or prior consultation under Art. 36 with the deadline for the opinion. Print version as report.

**What you fill in.** Sections: Description; Principles and data subject rights; Unauthorised disclosure; Unauthorised alteration; Loss or unavailability; Excessive processing; Function creep and linkage; Opaque processing; Impairment of data subject rights; Outcome.

**What you get.** A saved entry with history, its own rating, deadlines, print; a print document ready to send or file; AI help: AI words the risk in this case and the reasons for the rating; the level comes from the DSK matrix. A click on a point in the risk matrix opens the workbench: the AI recommends up to three measures with the first step, and the matrix shows where the risk would land with them. Answers to questions about a risk leave out provisions and periods the entry does not name.

**Technology.**

- Frontend: generic record UI (`RecordForm`, record view, list) built from `src/lib/tools/dsfa/definition.ts` (113 fields in 10 sections); an example entry (“Beispiel laden”); DPIA dashboard (risk matrix, TOM coverage); print view with a dedicated document layout.
- Backend: records via `/api/records` in Postgres (Drizzle), per organisation, with history; in the static preview in browser storage; deadlines via `/api/deadlines`, shown under Fristen and in reports; AI via the gateway `src/lib/server/ai/` (pseudonymised, per-client switch, call log), or for the workbench Ollama on the user's own computer.
- Recommendations: `_shared/advice.ts` (prompt, schema, reading), `_shared/Advice.svelte` and `/api/ai/massnahmen`, shared with the TOM-Katalog and the TOM-Prüfung. The model only picks from the catalogue's measures; how far they lower the risk is worked out in `treatment.ts`.
- Business rules: workflow Draft → Assessed → Consultation → Signed off with checked transitions; `engine.ts` rates each entry (verdict, reasons, citations); `engine.ts` derives the deadlines.

**Legal basis.** DSGVO Art. 35, DSGVO Art. 36.

**Review.** Core duty; risk matrix, TOM comparison, sign-off, print and Excel export make it a complete deliverable.

<p><img src="img/dsfa-1.jpg" width="32%" alt="Datenschutz-Folgenabschätzung, screenshot 1"> <img src="img/dsfa-2.jpg" width="32%" alt="Datenschutz-Folgenabschätzung, screenshot 2"> <img src="img/dsfa-3.jpg" width="32%" alt="Datenschutz-Folgenabschätzung, screenshot 3"></p>

## DSFA-Schwellwertanalyse

`dsfa-schwellwert` · Questionnaire · beta · **✅ Keep**

**Business need.** Before writing a DPIA, the DPO must decide and document whether one is needed.

**What it does.** Is a data protection impact assessment required? Checks the Art. 35(3) examples, the DSK must-list and the nine WP 248 criteria. AI help: from a short description of the processing, AI (from the server or from Ollama on the user's computer) suggests a “yes” with the sentence behind it for the three topics of the must-list and the nine WP 248 criteria; the cases of Art. 35(3), those of the list and the exemption stay with the user. The result still comes from the fixed rules.

**What you fill in.** Question groups: Statutory examples; DSK must-list; Nine criteria (WP 248); Exemption under Art. 35(10).

**What you get.** A verdict with reasons, notes and linked legal citations, printable.

**Technology.**

- Frontend: questionnaire runner (`/werkzeuge/dsfa-schwellwert/pruefen`) with 14 questions in 4 sections, answers revealed step by step.
- Backend: signed-in users save runs with date and catalogue version via `/api/runs`; results can be attached to a record.
- Business rules: `src/lib/tools/dsfa-schwellwert/engine.ts` turns the answers into a verdict with reasons, notes and linked citations.

**Legal basis.** DSGVO Art. 35 Abs. 3, DSGVO Art. 35 Abs. 4, WP29 WP 248 rev. 01.

**Review.** Asked for every new processing; short and decisive.

<p><img src="img/dsfa-schwellwert-1.jpg" width="32%" alt="DSFA-Schwellwertanalyse, screenshot 1"> <img src="img/dsfa-schwellwert-2.jpg" width="32%" alt="DSFA-Schwellwertanalyse, screenshot 2"> <img src="img/dsfa-schwellwert-3.jpg" width="32%" alt="DSFA-Schwellwertanalyse, screenshot 3"></p>

## Interessenabwägung

`interessenabwaegung` · Questionnaire · beta · **✅ Keep**

**Business need.** Legitimate interest (Art. 6(1)(f) GDPR) is the most used and most attacked legal basis; the balancing test must be documented.

**What it does.** Does Art. 6(1)(f) GDPR hold? Three-step test under EDPB Guidelines 1/2024: legitimate interest, necessity and a weighted balancing of children, Art. 9 data, expectations and safeguards.

**What you fill in.** Question groups: Applicability; Step 1: Legitimate interest; Step 2: Necessity; Step 3: Balancing.

**What you get.** A verdict with reasons, notes and linked legal citations, printable.

**Technology.**

- Frontend: questionnaire runner (`/werkzeuge/interessenabwaegung/pruefen`) with 15 questions in 4 sections, answers revealed step by step.
- Backend: signed-in users save runs with date and catalogue version via `/api/runs`; results can be attached to a record.
- Business rules: `src/lib/tools/interessenabwaegung/engine.ts` turns the answers into a verdict with reasons, notes and linked citations.

**Legal basis.** DSGVO Art. 6 Abs. 1 lit. f, EDPB Leitlinien 1/2024.

**Review.** Frequent question in daily advice.

<p><img src="img/interessenabwaegung-1.jpg" width="32%" alt="Interessenabwägung, screenshot 1"> <img src="img/interessenabwaegung-2.jpg" width="32%" alt="Interessenabwägung, screenshot 2"> <img src="img/interessenabwaegung-3.jpg" width="32%" alt="Interessenabwägung, screenshot 3"></p>

## Cookie- und Einwilligungs-Check

`einwilligung-check` · Questionnaire · beta · **✅ Keep**

**Business need.** Websites need valid consent for cookies and trackers (§ 25 TDDDG); banners are a top enforcement topic.

**What it does.** Does the website need consent under § 25 TDDDG, and is the banner valid? Blocking before consent, reject on the first layer, no pre-ticked boxes, information, withdrawal, proof and third-country transfers. Every defect with a remedy.

**What you fill in.** Question groups: Scope; Before consent; Consent banner; After consent.

**What you get.** A verdict with reasons, notes and linked legal citations, printable.

**Technology.**

- Frontend: questionnaire runner (`/werkzeuge/einwilligung-check/pruefen`) with 13 questions in 4 sections, answers revealed step by step.
- Backend: signed-in users save runs with date and catalogue version via `/api/runs`; results can be attached to a record.
- Business rules: `src/lib/tools/einwilligung-check/engine.ts` turns the answers into a verdict with reasons, notes and linked citations.

**Legal basis.** TDDDG § 25, DSGVO Art. 7.

**Review.** Common, enforcement-relevant; complements Website starten.

<p><img src="img/einwilligung-check-1.jpg" width="32%" alt="Cookie- und Einwilligungs-Check, screenshot 1"> <img src="img/einwilligung-check-2.jpg" width="32%" alt="Cookie- und Einwilligungs-Check, screenshot 2"> <img src="img/einwilligung-check-3.jpg" width="32%" alt="Cookie- und Einwilligungs-Check, screenshot 3"></p>

## Drittland-Transfer

`drittland-transfer` · Questionnaire · beta · **✅ Keep**

**Business need.** Transfers outside the EEA (US cloud services) need a Chapter V basis and often a transfer impact assessment.

**What it does.** Is the transfer outside the EEA lawful? Checked in the order of Chapter V: adequacy decision and Data Privacy Framework, standard contractual clauses or BCRs with transfer impact assessment and supplementary measures, Art. 49 derogations.

**What you fill in.** Question groups: Is there a transfer?; Adequacy; Appropriate safeguards; Derogations.

**What you get.** A verdict with reasons, notes and linked legal citations, printable; reachable from the start page as “Data goes to a third country”.

**Technology.**

- Frontend: questionnaire runner (`/werkzeuge/drittland-transfer/pruefen`) with 8 questions in 4 sections, answers revealed step by step.
- Backend: signed-in users save runs with date and catalogue version via `/api/runs`; results can be attached to a record.
- Business rules: `src/lib/tools/drittland-transfer/engine.ts` turns the answers into a verdict with reasons, notes and linked citations.

**Legal basis.** DSGVO Art. 44–49, EuGH C-311/18 (Schrems II).

**Review.** Asked with almost every new software.

<p><img src="img/drittland-transfer-1.jpg" width="32%" alt="Drittland-Transfer, screenshot 1"> <img src="img/drittland-transfer-2.jpg" width="32%" alt="Drittland-Transfer, screenshot 2"> <img src="img/drittland-transfer-3.jpg" width="32%" alt="Drittland-Transfer, screenshot 3"></p>

## Datenpanne

`datenpanne` · Workflow · beta · **✅ Keep**

**Business need.** A breach must be notified within 72 hours (Art. 33) and, at high risk, communicated to the people affected (Art. 34).

**What it does.** 72-hour clock from awareness, risk assessment (notify the authority? inform data subjects?), Art. 33(3) contents, status from recording to closure and documentation under Art. 33(5).

**What you fill in.** Sections: The breach; Data subjects and data; Risk assessment; Notification of the supervisory authority; Communication to data subjects; Debrief.

**What you get.** A saved entry with history, its own rating, deadlines, print; a print document ready to send or file; AI help: AI reads the internal report into the form (when it became known, whose data, how many, what was done; from the server or from Ollama on the user's computer), drafts the likely consequences and the Art. 34 letter to the people affected; Daily adds contact and closing itself. The time the report was sent is never taken for awareness; the risk stays with the user.; reachable from the start page as “A data breach happened”.

**Technology.**

- Frontend: generic record UI (`RecordForm`, record view, list) built from `src/lib/tools/datenpanne/definition.ts` (27 fields in 6 sections); an example entry (“Beispiel laden”); print view with a dedicated document layout.
- Backend: records via `/api/records` in Postgres (Drizzle), per organisation, with history; in the static preview in browser storage; deadlines via `/api/deadlines`, shown under Fristen and in reports; AI via the gateway `src/lib/server/ai/` (pseudonymised, per-client switch, call log).
- Business rules: workflow Recorded → Assessed → Notified → Not notifiable → Closed with checked transitions; `engine.ts` rates each entry (verdict, reasons, citations); `engine.ts` derives the deadlines.

**Legal basis.** DSGVO Art. 33, DSGVO Art. 34.

**Review.** Deadline-critical; print of the notification and AI letter draft.

<p><img src="img/datenpanne-1.jpg" width="32%" alt="Datenpanne, screenshot 1"> <img src="img/datenpanne-2.jpg" width="32%" alt="Datenpanne, screenshot 2"> <img src="img/datenpanne-3.jpg" width="32%" alt="Datenpanne, screenshot 3"></p>

## Betroffenenanfrage

`betroffenenanfrage` · Workflow · beta · **✅ Keep**

**Business need.** Access, erasure and other requests must be answered within one month (Art. 12(3)); missed deadlines lead to complaints and fines.

**What it does.** Track requests under Art. 15 to 22: one-month period from receipt with a two-month extension, identity check, checklist per right, refusal with reasons and a register of all requests.

**What you fill in.** Sections: Request; Identity; Handling; Content of the access reply.

**What you get.** A saved entry with history, its own rating, deadlines, print; a print document ready to send or file; AI help: AI reads the person's message (from the server or from Ollama on the user's computer) and suggests each right it invokes with the sentence behind it; receipt and channel come from the e-mail header. AI drafts the reply or refusal; Daily adds DPO contact and the Art. 77/79 remedies itself.; reachable from the start page as “Someone asks for access”.

**Technology.**

- Frontend: generic record UI (`RecordForm`, record view, list) built from `src/lib/tools/betroffenenanfrage/definition.ts` (27 fields in 4 sections); an example entry (“Beispiel laden”); print view with a dedicated document layout.
- Backend: records via `/api/records` in Postgres (Drizzle), per organisation, with history; in the static preview in browser storage; deadlines via `/api/deadlines`, shown under Fristen and in reports; AI via the gateway `src/lib/server/ai/` (pseudonymised, per-client switch, call log).
- Business rules: workflow Received → In progress → Answered → Refused with checked transitions; `engine.ts` rates each entry (verdict, reasons, citations); `engine.ts` derives the deadlines.

**Legal basis.** DSGVO Art. 12, DSGVO Art. 15–22.

**Review.** Frequent and deadline-driven; prints the Art. 15 access letter, AI replies.

<p><img src="img/betroffenenanfrage-1.jpg" width="32%" alt="Betroffenenanfrage, screenshot 1"> <img src="img/betroffenenanfrage-2.jpg" width="32%" alt="Betroffenenanfrage, screenshot 2"> <img src="img/betroffenenanfrage-3.jpg" width="32%" alt="Betroffenenanfrage, screenshot 3"></p>

## Pseudonymisierer

`pseudonymisierer` · Utility · beta · **✅ Keep**

**Business need.** Staff paste client data into AI chats; the tool replaces names and identifiers first and restores them in the answer.

**What it does.** Pseudonymise text in the browser before it goes into an AI chat, then restore the real values in the reply. Nothing leaves this computer.

**What you get.** AI help: A language model in Ollama on the user's own computer reads every text along by itself and marks names, companies and sensitive details no rule knows; it can be switched off, and copying waits for it. In the document view it runs on request. Its detection rules pseudonymise every text Daily sends to the AI model.; reachable from the start page as “A text is going into an AI chat”.

**Technology.**

- Frontend: own page `src/routes/werkzeuge/pseudonymisierer/`, runs entirely in the browser; the local AI calls Ollama on `127.0.0.1:11434` (`local-ai.ts`).
- Backend: none for the core function; AI via the gateway `src/lib/server/ai/` (pseudonymised, per-client switch, call log).
- Business rules: pure functions in `src/lib/tools/pseudonymisierer/`.

**Legal basis.** DSGVO Art. 4 Nr. 5, DSGVO Art. 25, DSGVO Art. 32, EDPB Leitlinien 01/2025 zur Pseudonymisierung (Entwurf), EDPB Leitlinien 02/2026 zur Anonymisierung (Entwurf, Juli 2026).

**Review.** Daily use; also the engine behind AI pseudonymisation on the server.

<p><img src="img/pseudonymisierer-1.jpg" width="32%" alt="Pseudonymisierer, screenshot 1"> <img src="img/pseudonymisierer-2.jpg" width="32%" alt="Pseudonymisierer, screenshot 2"> <img src="img/pseudonymisierer-3.jpg" width="32%" alt="Pseudonymisierer, screenshot 3"></p>

## AVV-Prüfung

`avv-pruefung` · Register · beta · **✅ Keep**

**Business need.** Every processor needs a contract that meets Art. 28(3); DPOs check dozens of them. Every SaaS vendor also announces new sub-processors, and the objection period is easy to miss. Joint controllers need an arrangement under Art. 26.

**What it does.** Register of processors with a checklist for Art. 28(3) first sentence and points (a) to (h), sub-processors, evidence of sufficient guarantees and review dates. An announced change of sub-processors is entered with its date, what changes and the deadline to object or approve; until a decision is entered the deadline shows under Fristen, and the result says what silence means (deemed approved with a general authorisation, not allowed without approval under a specific one). An entry can instead be a joint controller: then a checklist for Art. 26(1) to (3) replaces the Art. 28 points, guarantees and sub-processors, and the contract reader is not offered. A VVT activity marked as joint control without such an entry shows as a gap.

**What you fill in.** Sections: Counterparty and service (with its role); Checklist Art. 28(3) or Arrangement under Art. 26; Sub-processors, with an announced change; Guarantees and status.

**What you get.** A saved entry with history, its own rating, deadlines, print; AI help: AI reads the contract (PDF/DOCX); only points backed by a verbatim quote can be taken over.; reachable from the start page as “A service provider joins”.

**Technology.**

- Frontend: generic record UI (`RecordForm`, record view, list) built from `src/lib/tools/avv-pruefung/definition.ts` (74 fields in 5 sections, shown by role); an example entry (“Beispiel laden”); print view.
- Backend: records via `/api/records` in Postgres (Drizzle), per organisation, with history; in the static preview in browser storage; deadlines via `/api/deadlines`, shown under Fristen and in reports; AI via the gateway `src/lib/server/ai/` (pseudonymised, per-client switch, call log).
- Recommendations: with gaps, the AI names up to three to settle first, each with a first step for the note of its point, or for the entry's notes where a point has none (`_shared/GapAdvice.svelte`, `avv-pruefung/advice.ts`); from the server through `/api/ai/massnahmen` or from Ollama on the user's own computer.
- Business rules: `engine.ts` rates each entry (verdict, reasons, citations); `engine.ts` derives the deadlines.

**Legal basis.** DSGVO Art. 28, Art. 26, EDPB Leitlinien 07/2020.

**Review.** Frequent; AI contract reading saves hours.

<p><img src="img/avv-pruefung-1.jpg" width="32%" alt="AVV-Prüfung, screenshot 1"> <img src="img/avv-pruefung-2.jpg" width="32%" alt="AVV-Prüfung, screenshot 2"> <img src="img/avv-pruefung-3.jpg" width="32%" alt="AVV-Prüfung, screenshot 3"></p>

## TOM-Katalog

`tom-katalog` · Register · beta · **✅ Keep**

**Business need.** Security measures (Art. 32) must be documented per system; DPIA and RoPA refer to them.

**What it does.** Measures per system along the seven protection goals of the Standard Data Protection Model, with protection requirement, organisational and open measures, a check against Art. 32(1)(a) to (d) and review dates for effectiveness reviews. Each goal can also be rated on the three SDM levels (business process, application, infrastructure) and for the operations of the processing; the entry then shows the SDM cube in 3D with every gap, ranks what to fix first and lets a cell be rated in place. The cube was a tool of its own (SDM-Würfel) until 30 November 2026. “Maßnahmen aus Dokument übernehmen” reads a document such as the TOM annex of a contract and suggests which of the 52 measures it says are in place, each with the sentence it rests on; the user ticks what to take over. Planned or missing measures are left out, and the ratings are never suggested. For a goal with a gap the AI recommends which of the missing measures to take first; ticked ones go into the planned measures.

**What you fill in.** Sections: System; Confidentiality; Integrity; Availability; Data minimisation; Unlinkability; Transparency; Intervenability; Organisation; Open measures; Review.

**What you get.** A saved entry with history, its own rating, deadlines, print; with ratings, the SDM cube with its views a and b as tables (also in print).

**Technology.**

- Frontend: generic record UI (`RecordForm`, record view, list) built from `src/lib/tools/tom-katalog/definition.ts` (56 fields in 11 sections); an example entry (“Beispiel laden”); the SDM cube (`SdmCube.svelte`, `Cube3D.svelte`, CSS 3D, keyboard operable); print view.
- Backend: records via `/api/records` in Postgres (Drizzle), per organisation, with history; in the static preview in browser storage; deadlines via `/api/deadlines`, shown under Fristen and in reports.
- AI: with a model on the server through `/api/ai/lesen`, otherwise from the browser with Ollama on the user's own computer, part by part (`_shared/local-reading.ts`, `_shared/ollama.ts`); the measures and what a sentence has to mention are in `reading.ts`.
- Business rules: `engine.ts` rates each entry (verdict, reasons, citations) and derives the deadlines; `cube.ts` folds the ratings into the cube (the worse status wins) and `focus.ts` ranks what to fix first. Gaps rated in the cube are points to consider, never defects under Art. 32: they are the entry's own judgement.

**Legal basis.** DSGVO Art. 32, DSK Standard-Datenschutzmodell V3.1, D2.1–D2.6.

**Review.** Core documentation; DSFA compares its risks against it. Took over the SDM cube.

<p><img src="img/tom-katalog-1.jpg" width="32%" alt="TOM-Katalog, screenshot 1"> <img src="img/tom-katalog-2.jpg" width="32%" alt="TOM-Katalog, screenshot 2"> <img src="img/tom-katalog-3.jpg" width="32%" alt="TOM-Katalog, screenshot 3"></p>

## Neue Software einführen

`software-einfuehrung` · Workflow · beta · **✅ Keep**

**Business need.** Introducing software or a cloud service touches RoPA, processor contract, transfers, staff and works council.

**What it does.** Introducing a software or cloud service: a checklist for data protection, security, third countries, staff and approval that links the existing checks instead of repeating them, up to a documented approval. AI help: AI reads the provider’s documents, such as terms or a data sheet (from the server or from Ollama on the user's computer), against the points a provider can settle and shows the sentence behind each; what the organisation has to set up itself stays open. When it replaces a provider: notice, return or deletion under Art. 28(3)(g), deletion confirmed for sub-processors too and the Data Act’s switching rights.

**What you fill in.** Sections: The introduction; Checks and links; Data protection; Security; Third country; Staff; Special categories; Before giving notice; Switching under the Data Act; Before approval; Handover; Deletion at the previous provider; Approval.

**What you get.** A saved entry with history, its own rating, deadlines, print; reachable from the start page as “New software is coming”, “A provider is being changed”.

**Technology.**

- Frontend: generic record UI (`RecordForm`, record view, list) built from `src/lib/tools/software-einfuehrung/definition.ts` (136 fields in 13 sections); an example entry (“Beispiel laden”); print view.
- Backend: records via `/api/records` in Postgres (Drizzle), per organisation, with history; in the static preview in browser storage; deadlines via `/api/deadlines`, shown under Fristen and in reports.
- Business rules: workflow Under review → Approved → Rejected with checked transitions; `engine.ts` rates each entry (verdict, reasons, citations); `engine.ts` derives the deadlines.

**Legal basis.** DSGVO Art. 24, 25, 28, 32, BetrVG § 87 Abs. 1 Nr. 6.

**Review.** Most frequent project-type occasion.

<p><img src="img/software-einfuehrung-1.jpg" width="32%" alt="Neue Software einführen, screenshot 1"> <img src="img/software-einfuehrung-2.jpg" width="32%" alt="Neue Software einführen, screenshot 2"> <img src="img/software-einfuehrung-3.jpg" width="32%" alt="Neue Software einführen, screenshot 3"></p>

## Videoüberwachung einrichten

`videoueberwachung` · Workflow · beta · **✅ Keep**

**Business need.** CCTV is a classic complaint and fine topic (signage, retention, access).

**What it does.** Setting up cameras in a business, shop or association: purpose, coverage, warning sign, storage period, access, remote access and staff, linked to the legitimate-interest assessment and the DPIA screening, up to a documented approval.

**What you fill in.** Sections: The system; Checks and links; Purpose and necessity; Coverage; Notice; Storage and access; Remote access and providers; Staff; Before approval; Approval.

**What you get.** A saved entry with history, its own rating, deadlines, print; reachable from the start page as “Cameras are to be put up”.

**Technology.**

- Frontend: generic record UI (`RecordForm`, record view, list) built from `src/lib/tools/videoueberwachung/definition.ts` (92 fields in 10 sections); an example entry (“Beispiel laden”); print view.
- Backend: records via `/api/records` in Postgres (Drizzle), per organisation, with history; in the static preview in browser storage; deadlines via `/api/deadlines`, shown under Fristen and in reports.
- Business rules: workflow Under review → Approved → Rejected with checked transitions; `engine.ts` rates each entry (verdict, reasons, citations); `engine.ts` derives the deadlines.

**Legal basis.** DSGVO Art. 6 Abs. 1 lit. f, 13, DSK Orientierungshilfe Videoüberwachung.

**Review.** Frequent for SMEs, shops and clubs.

<p><img src="img/videoueberwachung-1.jpg" width="32%" alt="Videoüberwachung einrichten, screenshot 1"> <img src="img/videoueberwachung-2.jpg" width="32%" alt="Videoüberwachung einrichten, screenshot 2"> <img src="img/videoueberwachung-3.jpg" width="32%" alt="Videoüberwachung einrichten, screenshot 3"></p>

## Website oder Shop starten

`website-start` · Workflow · beta · **✅ Keep**

**Business need.** Launching or rebuilding a website needs imprint, privacy notice, banner and third-party checks.

**What it does.** Launching or rebuilding a website or shop: legal notice, privacy notice, cookie banner, third-party services, forms, shop, newsletter and chatbot, linked to the consent check, third-country check and transparency duties, up to a documented approval.

**What you fill in.** Sections: Website; Checks and links; Required information and operation; Cookies and consent; Third-party services; Forms; Shop and customer accounts; Newsletter; AI chatbot; Before launch; Approval.

**What you get.** A saved entry with history, its own rating, deadlines, print; reachable from the start page as “A website or shop goes live”.

**Technology.**

- Frontend: generic record UI (`RecordForm`, record view, list) built from `src/lib/tools/website-start/definition.ts` (103 fields in 11 sections); an example entry (“Beispiel laden”); print view.
- Backend: records via `/api/records` in Postgres (Drizzle), per organisation, with history; in the static preview in browser storage; deadlines via `/api/deadlines`, shown under Fristen and in reports.
- Business rules: workflow Under review → Approved → Rejected with checked transitions; `engine.ts` rates each entry (verdict, reasons, citations); `engine.ts` derives the deadlines.

**Legal basis.** TDDDG § 25, DDG § 5, DSGVO Art. 13.

**Review.** Frequent; complements the consent check.

<p><img src="img/website-start-1.jpg" width="32%" alt="Website oder Shop starten, screenshot 1"> <img src="img/website-start-2.jpg" width="32%" alt="Website oder Shop starten, screenshot 2"> <img src="img/website-start-3.jpg" width="32%" alt="Website oder Shop starten, screenshot 3"></p>

## Anfrage der Aufsichtsbehörde

`aufsichtsanfrage` · Workflow · beta · **✅ Keep**

**Business need.** A letter from the authority has short deadlines and needs a careful, consistent answer.

**What it does.** A letter, inspection or decision of a supervisory authority: deadline, competence, facts, the right to refuse, the reply and the remedy deadline, linked to the data subject request, the breach and the record of processing.

**What you fill in.** Sections: The procedure; Links; Receipt; Establishing the facts; Complaint; Breach; On-site inspection; Decision and remedy; Reply; Outcome.

**What you get.** A saved entry with history, its own rating, deadlines, print; AI help: AI reads the authority's letter (from the server or from Ollama on the user's computer) for authority, reference, deadline and every question in its own words; a deadline without a date, such as “within three weeks of receipt”, is put first among the questions.; reachable from the start page as “A letter from the supervisory authority”.

**Technology.**

- Frontend: generic record UI (`RecordForm`, record view, list) built from `src/lib/tools/aufsichtsanfrage/definition.ts` (82 fields in 10 sections); an example entry (“Beispiel laden”); print view.
- Backend: records via `/api/records` in Postgres (Drizzle), per organisation, with history; in the static preview in browser storage; deadlines via `/api/deadlines`, shown under Fristen and in reports.
- Business rules: workflow In progress → Replied → Closed with checked transitions; `engine.ts` rates each entry (verdict, reasons, citations); `engine.ts` derives the deadlines.

**Legal basis.** DSGVO Art. 31, 58, BDSG § 40 Abs. 4, 5.

**Review.** Rare but high-stakes; worth having ready.

<p><img src="img/aufsichtsanfrage-1.jpg" width="32%" alt="Anfrage der Aufsichtsbehörde, screenshot 1"> <img src="img/aufsichtsanfrage-2.jpg" width="32%" alt="Anfrage der Aufsichtsbehörde, screenshot 2"> <img src="img/aufsichtsanfrage-3.jpg" width="32%" alt="Anfrage der Aufsichtsbehörde, screenshot 3"></p>

## Homeoffice und mobiles Arbeiten

`mobiles-arbeiten` · Workflow · beta · **✅ Keep**

**Business need.** Home office and own devices need rules, device security and works-council involvement.

**What it does.** Rules for working from home, on the move and on own devices: rules and works council, devices and access, private devices, paper, abroad and loss, linked to the TOM catalogue, training records and the processing agreement check, up to a documented approval.

**What you fill in.** Sections: The arrangement; Links; Rules; Devices and access; Private devices; Paper; Abroad; Special categories; Loss and incidents; Before approval; Approval.

**What you get.** A saved entry with history, its own rating, deadlines, print; reachable from the start page as “Working from home or on own devices”.

**Technology.**

- Frontend: generic record UI (`RecordForm`, record view, list) built from `src/lib/tools/mobiles-arbeiten/definition.ts` (80 fields in 11 sections); an example entry (“Beispiel laden”); print view.
- Backend: records via `/api/records` in Postgres (Drizzle), per organisation, with history; in the static preview in browser storage; deadlines via `/api/deadlines`, shown under Fristen and in reports.
- Business rules: workflow Under review → Approved → Rejected with checked transitions; `engine.ts` rates each entry (verdict, reasons, citations); `engine.ts` derives the deadlines.

**Legal basis.** DSGVO Art. 32, BetrVG § 87 Abs. 1 Nr. 14.

**Review.** Common policy topic.

<p><img src="img/mobiles-arbeiten-1.jpg" width="32%" alt="Homeoffice und mobiles Arbeiten, screenshot 1"> <img src="img/mobiles-arbeiten-2.jpg" width="32%" alt="Homeoffice und mobiles Arbeiten, screenshot 2"> <img src="img/mobiles-arbeiten-3.jpg" width="32%" alt="Homeoffice und mobiles Arbeiten, screenshot 3"></p>

## Newsletter oder Werbekampagne

`werbekampagne` · Workflow · beta · **✅ Keep**

**Business need.** E-mail, phone and letter advertising need consent or the existing-customer rule (§ 7 UWG) and documentation.

**What it does.** Advertising by email, phone or letter: consent or the existing-customer rule, documentation under § 7a UWG, sender and unsubscribe, objection and suppression list, third-party address lists, tracking and mailing service, up to approval to send.

**What you fill in.** Sections: Campaign; Checks and links; Basis; Email; Existing-customer rule; Phone; Advertising letters; Bought or rented addresses; Tracking; Mailing service; Approval.

**What you get.** A saved entry with history, its own rating, deadlines, print; reachable from the start page as “A newsletter or campaign goes out”.

**Technology.**

- Frontend: generic record UI (`RecordForm`, record view, list) built from `src/lib/tools/werbekampagne/definition.ts` (68 fields in 11 sections); an example entry (“Beispiel laden”); print view.
- Backend: records via `/api/records` in Postgres (Drizzle), per organisation, with history; in the static preview in browser storage; deadlines via `/api/deadlines`, shown under Fristen and in reports.
- Business rules: workflow Under review → Approved → Rejected with checked transitions; `engine.ts` rates each entry (verdict, reasons, citations); `engine.ts` derives the deadlines.

**Legal basis.** UWG § 7, DSGVO Art. 21.

**Review.** Frequent in SME marketing.

<p><img src="img/werbekampagne-1.jpg" width="32%" alt="Newsletter oder Werbekampagne, screenshot 1"> <img src="img/werbekampagne-2.jpg" width="32%" alt="Newsletter oder Werbekampagne, screenshot 2"> <img src="img/werbekampagne-3.jpg" width="32%" alt="Newsletter oder Werbekampagne, screenshot 3"></p>

## Unternehmenskauf und Betriebsübergang

`unternehmenskauf` · Workflow · beta · **🟡 Niche, your call**

**Business need.** In M&A, the data room and the transfer of customer data must be lawful.

**What it does.** Buying, selling or merging: the data room in due diligence, customer data in an asset deal by the DSK case groups of 2024, group flows in a share deal, transfer of undertaking under § 613a BGB and the integration afterwards.

**What you fill in.** Sections: The transaction; Checks and links; Due diligence; Customer data in an asset deal; Share deal or conversion; Transfer of undertaking; Third country; After closing; Closing.

**What you get.** A saved entry with history, its own rating, deadlines, print; reachable from the start page as “A company is bought or sold”.

**Technology.**

- Frontend: generic record UI (`RecordForm`, record view, list) built from `src/lib/tools/unternehmenskauf/definition.ts` (74 fields in 9 sections); an example entry (“Beispiel laden”); print view.
- Backend: records via `/api/records` in Postgres (Drizzle), per organisation, with history; in the static preview in browser storage; deadlines via `/api/deadlines`, shown under Fristen and in reports.
- Business rules: workflow Negotiation → Closing → Done → Called off with checked transitions; `engine.ts` rates each entry (verdict, reasons, citations); `engine.ts` derives the deadlines.

**Legal basis.** DSGVO Art. 6, BGB § 613a.

**Review.** Rare for SME clients; keep only if consultants handle deals.

<p><img src="img/unternehmenskauf-1.jpg" width="32%" alt="Unternehmenskauf und Betriebsübergang, screenshot 1"> <img src="img/unternehmenskauf-2.jpg" width="32%" alt="Unternehmenskauf und Betriebsübergang, screenshot 2"> <img src="img/unternehmenskauf-3.jpg" width="32%" alt="Unternehmenskauf und Betriebsübergang, screenshot 3"></p>

## Standort: Umzug oder Schließung

`schliessung` · Workflow · beta · **🟡 Niche, your call**

**Business need.** Moving or closing a site needs secure destruction, retention and handover of records.

**What it does.** A site moves or closes, or the business is wound up: inventory and secure destruction; for a move transport, the server room, security at the new site and clearing the old one; for a closure retention against deletion, custody after liquidation, providers, online services and who stays reachable for access requests.

**What you fill in.** Sections: The closure; Links; Inventory; Retention; Custody after liquidation; Deleting and destroying; Before the move; Transport; Server room; Security at the new site; Clearing the old site; Documentation; Processors; Staff; Online services; After closing; Closing.

**What you get.** A saved entry with history, its own rating, deadlines, print; reachable from the start page as “A site closes or the business ends”, “An office or server room moves”.

**Technology.**

- Frontend: generic record UI (`RecordForm`, record view, list) built from `src/lib/tools/schliessung/definition.ts` (147 fields in 17 sections); an example entry (“Beispiel laden”); print view.
- Backend: records via `/api/records` in Postgres (Drizzle), per organisation, with history; in the static preview in browser storage; deadlines via `/api/deadlines`, shown under Fristen and in reports.
- Business rules: workflow Planning → Retention running → Done with checked transitions; `engine.ts` rates each entry (verdict, reasons, citations); `engine.ts` derives the deadlines.

**Legal basis.** DSGVO Art. 17, DSGVO Art. 32, GmbHG § 74 Abs. 2.

**Review.** Rare occasion with 147 fields; keep only if clients ask for it.

<p><img src="img/schliessung-1.jpg" width="32%" alt="Standort: Umzug oder Schließung, screenshot 1"> <img src="img/schliessung-2.jpg" width="32%" alt="Standort: Umzug oder Schließung, screenshot 2"> <img src="img/schliessung-3.jpg" width="32%" alt="Standort: Umzug oder Schließung, screenshot 3"></p>

## Veranstaltung mit Fotos und Gästeliste

`veranstaltung` · Workflow · beta · **✅ Keep**

**Business need.** Events collect registrations, dietary needs and photos; consent and notices are needed.

**What it does.** Party, trade fair or conference: registration and notices, dietary and accessibility needs, photos and objection, children, publication, recording and deleting the guest list afterwards.

**What you fill in.** Sections: The event; Checks and links; Invitation and registration; Photos and video; Children; Publication; Recording and stream; After the event; Closing.

**What you get.** A saved entry with history, its own rating, deadlines, print; reachable from the start page as “An event with photos is coming up”.

**Technology.**

- Frontend: generic record UI (`RecordForm`, record view, list) built from `src/lib/tools/veranstaltung/definition.ts` (61 fields in 9 sections); an example entry (“Beispiel laden”); print view.
- Backend: records via `/api/records` in Postgres (Drizzle), per organisation, with history; in the static preview in browser storage; deadlines via `/api/deadlines`, shown under Fristen and in reports.
- Business rules: workflow Planning → Held → Closed with checked transitions; `engine.ts` rates each entry (verdict, reasons, citations); `engine.ts` derives the deadlines.

**Legal basis.** DSGVO Art. 6, 13, KUG § 22, § 23.

**Review.** Recurring for associations and companies; small.

<p><img src="img/veranstaltung-1.jpg" width="32%" alt="Veranstaltung mit Fotos und Gästeliste, screenshot 1"> <img src="img/veranstaltung-2.jpg" width="32%" alt="Veranstaltung mit Fotos und Gästeliste, screenshot 2"> <img src="img/veranstaltung-3.jpg" width="32%" alt="Veranstaltung mit Fotos und Gästeliste, screenshot 3"></p>

## Hinweisgebersystem einrichten

`hinweisgebersystem` · Workflow · beta · **✅ Keep**

**Business need.** Employers with 50+ staff must run an internal reporting channel (HinSchG) with confidentiality.

**What it does.** Internal reporting office under the HinSchG: the duty from 50 employees, people in charge and channels, ombudsperson or platform, anonymity, confidentiality, the seven-day and three-month deadlines, deletion after three years and the DPIA question.

**What you fill in.** Sections: Reporting office; Checks and links; Setting up the office; Third parties and sharing; Platform and anonymity; Data protection; Handling reports; Going live.

**What you get.** A saved entry with history, its own rating, deadlines, print; reachable from the start page as “We need a reporting office for whistleblowers”.

**Technology.**

- Frontend: generic record UI (`RecordForm`, record view, list) built from `src/lib/tools/hinweisgebersystem/definition.ts` (68 fields in 8 sections); an example entry (“Beispiel laden”); print view.
- Backend: records via `/api/records` in Postgres (Drizzle), per organisation, with history; in the static preview in browser storage; deadlines via `/api/deadlines`, shown under Fristen and in reports.
- Business rules: workflow Being set up → Live with checked transitions; `engine.ts` rates each entry (verdict, reasons, citations); `engine.ts` derives the deadlines.

**Legal basis.** HinSchG §§ 8, 11, 12, 16, 17, DSGVO Art. 13, 35.

**Review.** Legal duty for many clients.

<p><img src="img/hinweisgebersystem-1.jpg" width="32%" alt="Hinweisgebersystem einrichten, screenshot 1"> <img src="img/hinweisgebersystem-2.jpg" width="32%" alt="Hinweisgebersystem einrichten, screenshot 2"> <img src="img/hinweisgebersystem-3.jpg" width="32%" alt="Hinweisgebersystem einrichten, screenshot 3"></p>

## Vorgänge

`vorgang` · Workflow · beta · **✅ Keep**

**Business need.** A consultant needs one list of open matters per client: next step and due date.

**What it does.** Your own work in hand: each matter with a running number, who it is for, what was asked and recommended and whether it was followed, the next step and by when. Open matters and steps due show on the start page. The advice section was a tool of its own (Beratungsvermerke) until 30 November 2026; further conversations go into notes on the matter, and asking again is the next step with a date. Time spent is recorded on the matter (day, duration as 1:30, 90 or 1,5 h, activity, billable or not) with its total; Zeiten (`/zeiten`) sums a month per matter with every entry, prints as a time sheet and exports CSV for the invoice (`src/lib/time`).

**What you fill in.** Sections: Matter; Advice; Next step; Filing.

**What you get.** A saved entry with history, deadlines, print. AI help (server model only): drafts the recommendation on the question asked. The model first names the provisions that matter, Daily gives it their text from Normen, and each one it cites is shown with a link; without a citation there is no draft.

**Technology.**

- Frontend: generic record UI (`RecordForm`, record view, list) built from `src/lib/tools/vorgang/definition.ts` (16 fields in 4 sections); an example entry (“Beispiel laden”); print view.
- Backend: records via `/api/records` in Postgres (Drizzle), per organisation, with history; in the static preview in browser storage; deadlines via `/api/deadlines`, shown under Fristen and in reports.
- Business rules: workflow Open → Waiting → Done with checked transitions; `engine.ts` derives the deadlines.

**Legal basis.** DSGVO Art. 39 Abs. 1 lit. a, b, Art. 38 Abs. 1.

**Review.** Daily work list; links to deadlines. Took over the advice memos.

<p><img src="img/vorgang-1.jpg" width="32%" alt="Vorgänge, screenshot 1"> <img src="img/vorgang-2.jpg" width="32%" alt="Vorgänge, screenshot 2"> <img src="img/vorgang-3.jpg" width="32%" alt="Vorgänge, screenshot 3"></p>

## Bestandsaufnahme

`bestandsaufnahme` · Workflow · beta · **✅ Keep**

**Business need.** The first visit to a new client: organisation, DPO appointment, security and documents at a glance.

**What it does.** The first look at a new organisation or client: org chart and appointment, security from the outside in, departments and software, existing documentation, control plan and report to management.

**What you fill in.** Sections: Organisation; Getting to know the organisation; Security from the outside in; Departments and software; Existing documentation; Control plan and report; Closing.

**What you get.** A saved entry with history, its own rating, deadlines, print; reachable from the start page as “I am starting with a new organisation”. AI help: from the gaps found, AI (from the server or from Ollama on the user's computer) says which to close first, with a first step each, and puts ticked steps into the notes.

**Technology.**

- Frontend: generic record UI (`RecordForm`, record view, list) built from `src/lib/tools/bestandsaufnahme/definition.ts` (84 fields in 7 sections); an example entry (“Beispiel laden”); print view.
- Backend: records via `/api/records` in Postgres (Drizzle), per organisation, with history; in the static preview in browser storage; deadlines via `/api/deadlines`, shown under Fristen and in reports.
- Business rules: workflow Planned → In progress → Closed with checked transitions; `engine.ts` rates each entry (verdict, reasons, citations); `engine.ts` derives the deadlines.

**Legal basis.** DSGVO Art. 38 Abs. 3, Art. 39 Abs. 1, BDSG § 38 Abs. 1.

**Review.** Starting point of every mandate.

<p><img src="img/bestandsaufnahme-1.jpg" width="32%" alt="Bestandsaufnahme, screenshot 1"> <img src="img/bestandsaufnahme-2.jpg" width="32%" alt="Bestandsaufnahme, screenshot 2"> <img src="img/bestandsaufnahme-3.jpg" width="32%" alt="Bestandsaufnahme, screenshot 3"></p>

## Personalprozesse

`personalprozesse` · Workflow · beta · **✅ Keep**

**Business need.** HR processes from application to exit, defined once: notices, access, retention.

**What it does.** The process from application to exit, set once: advertisement and selection, background checks, AI in selection, talent pool, erasure after the AGG period, joining with confidentiality and access, changes of role, leaving with accounts, returns and mailbox.

**What you fill in.** Sections: Process; Checks and links; Basics; Application; Background check; AI in selection; Talent pool; Joining; Change of role; Leaving; Special categories; Introduction.

**What you get.** A saved entry with history, its own rating, deadlines, print; reachable from the start page as “Someone joins or leaves”, “A job is being filled”.

**Technology.**

- Frontend: generic record UI (`RecordForm`, record view, list) built from `src/lib/tools/personalprozesse/definition.ts` (148 fields in 12 sections); an example entry (“Beispiel laden”); print view.
- Backend: records via `/api/records` in Postgres (Drizzle), per organisation, with history; in the static preview in browser storage; deadlines via `/api/deadlines`, shown under Fristen and in reports.
- Business rules: workflow Draft → In place with checked transitions; `engine.ts` rates each entry (verdict, reasons, citations); `engine.ts` derives the deadlines.

**Legal basis.** DSGVO Art. 6, 88, BDSG § 26.

**Review.** Replaces two retired tools; common.

<p><img src="img/personalprozesse-1.jpg" width="32%" alt="Personalprozesse, screenshot 1"> <img src="img/personalprozesse-2.jpg" width="32%" alt="Personalprozesse, screenshot 2"> <img src="img/personalprozesse-3.jpg" width="32%" alt="Personalprozesse, screenshot 3"></p>

## Löschkonzept

`loeschkonzept` · Register · beta · **✅ Keep**

**Business need.** Retention periods per data type with legal basis (HGB, AO) are needed for erasure and the RoPA.

**What it does.** Retention periods per data type with their legal basis (HGB, AO, EStG, AGG), start of the period, erasure rule and erasure runs as deadlines; checks periods that are too short or too long.

**What you fill in.** Sections: Data type; Period; Erasure.

**What you get.** A saved entry with history, its own rating, deadlines, print.

**Technology.**

- Frontend: generic record UI (`RecordForm`, record view, list) built from `src/lib/tools/loeschkonzept/definition.ts` (15 fields in 3 sections); an example entry (“Beispiel laden”); print view.
- Backend: records via `/api/records` in Postgres (Drizzle), per organisation, with history; in the static preview in browser storage; deadlines via `/api/deadlines`, shown under Fristen and in reports.
- Business rules: `engine.ts` rates each entry (verdict, reasons, citations); `engine.ts` derives the deadlines.

**Legal basis.** DSGVO Art. 5 Abs. 1 lit. e, DSGVO Art. 17, BDSG § 35.

**Review.** Core documentation.

<p><img src="img/loeschkonzept-1.jpg" width="32%" alt="Löschkonzept, screenshot 1"> <img src="img/loeschkonzept-2.jpg" width="32%" alt="Löschkonzept, screenshot 2"> <img src="img/loeschkonzept-3.jpg" width="32%" alt="Löschkonzept, screenshot 3"></p>

## Schulungsnachweis

`schulungsnachweis` · Register · beta · **✅ Keep**

**Business need.** Proof of training (GDPR, Art. 4 AI Act) is asked for in audits.

**What it does.** Training on data protection and AI literacy with topics, target group, attendance and evidence; for AI the content per role under Art. 4 AI Act, for oversight of high-risk systems under Art. 26(2). The repetition appears as a deadline.

**What you fill in.** Sections: Training; Attendance and evidence; AI literacy (Art. 4 AI Act).

**What you get.** A saved entry with history, its own rating, deadlines, print.

**Technology.**

- Frontend: generic record UI (`RecordForm`, record view, list) built from `src/lib/tools/schulungsnachweis/definition.ts` (17 fields in 3 sections); an example entry (“Beispiel laden”); print view.
- Backend: records via `/api/records` in Postgres (Drizzle), per organisation, with history; in the static preview in browser storage; deadlines via `/api/deadlines`, shown under Fristen and in reports.
- Business rules: `engine.ts` rates each entry (verdict, reasons, citations); `engine.ts` derives the deadlines.

**Legal basis.** DSGVO Art. 39 Abs. 1 lit. b, DSGVO Art. 32 Abs. 4, KI-VO Art. 4.

**Review.** Small, evidence-critical.

<p><img src="img/schulungsnachweis-1.jpg" width="32%" alt="Schulungsnachweis, screenshot 1"> <img src="img/schulungsnachweis-2.jpg" width="32%" alt="Schulungsnachweis, screenshot 2"> <img src="img/schulungsnachweis-3.jpg" width="32%" alt="Schulungsnachweis, screenshot 3"></p>
