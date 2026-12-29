# Audit tools

5 tools for data protection audits and AI audits, built along DIN EN ISO 19011 (guidelines for
auditing management systems) and clauses 9.2 and 10.2 of ISO 27001 and ISO 42001. Certification
audits for ISO 27001 and ISO 42001 follow the stages of ISO/IEC 17021-1. Questions are Daily's own wording with clause numbers; no text of a standard is
reproduced. Screenshots come from the public preview with each tool’s example; see [the overview](README.md) for how Daily is built and how to refresh them.

| Tool                                                                            | Kind     | Review  |
| ------------------------------------------------------------------------------- | -------- | ------- |
| [Audit als geprüfte Stelle vorbereiten](#audit-als-geprüfte-stelle-vorbereiten) | Workflow | ✅ Keep |
| [Auditprogramm](#auditprogramm)                                                 | Workflow | ✅ Keep |
| [Prüfkatalog](#prüfkatalog)                                                     | Register | ✅ Keep |
| [Feststellungen](#feststellungen)                                               | Workflow | ✅ Keep |
| [Auditbericht](#auditbericht)                                                   | Register | ✅ Keep |

## Audit als geprüfte Stelle vorbereiten

`auditvorbereitung` · Workflow · beta · **✅ Keep**

**Business need.** Certification and customer audits need evidence prepared in advance.

**What it does.** Certification to ISO 27001 or ISO 42001, with the kind of certification audit (stage 1, stage 2, surveillance, recertification, special) and the certificate's expiry as a deadline; or a customer audit. Frame and evidence, confidentiality, clauses 4 to 10 (context, policy and objectives, competence, monitoring, internal audit, management review, corrective action), the statement of applicability for ISO 27001 and 42001, the audit right in the processing agreement, the walk-through and the findings afterwards.

**What you fill in.** Sections: The audit (with the kind of certification audit and certificate expiry); Links; Frame and evidence; Management system; Customer audit; Walk-through; After the audit; Result.

**What you get.** A saved entry with history, its own rating, deadlines, print; reachable from the start page as “We are being audited or certified”. AI help: from the points not met, AI (from the server or from Ollama on the user's computer) says which to settle first, with a first step each, and puts ticked steps into the notes.

**Technology.**

- Frontend: generic record UI (`RecordForm`, record view, list) built from `src/lib/tools/auditvorbereitung/definition.ts` (82 fields in 8 sections); an example entry (“Beispiel laden”); print view.
- Backend: records via `/api/records` in Postgres (Drizzle), per organisation, with history; in the static preview in browser storage; deadlines via `/api/deadlines`, shown under Fristen and in reports.
- Business rules: workflow Preparation → Held → Closed with checked transitions; `engine.ts` rates each entry (verdict, reasons, citations); `engine.ts` derives the deadlines.

**Legal basis.** DSGVO Art. 5 Abs. 2, Art. 28 Abs. 3 lit. h, ISO 27001 Kap. 9.2, 10.2, ISO/IEC 17021-1 Kap. 9.3, 9.6.

**Review.** Feeds the audit suite.

<p><img src="img/auditvorbereitung-1.jpg" width="32%" alt="Audit als geprüfte Stelle vorbereiten, screenshot 1"> <img src="img/auditvorbereitung-2.jpg" width="32%" alt="Audit als geprüfte Stelle vorbereiten, screenshot 2"> <img src="img/auditvorbereitung-3.jpg" width="32%" alt="Audit als geprüfte Stelle vorbereiten, screenshot 3"></p>

## Auditprogramm

`auditprogramm` · Workflow · beta · **✅ Keep**

**Business need.** Audits must be planned and tracked with criteria and independence (ISO 27001 9.2).

**What it does.** Plan and track audits following ISO 19011: kind (internal data protection, ISMS or AIMS audit, audit at a processor, AI system review), objectives, subject and scope, criteria (GDPR, BDSG, AI Act, ISO 27001, ISO 42001, TISAX, internal policies), risk-based reason, risks to the audit itself (5.4), audit client, audit team leader, other auditors, team competence and independence, auditee participants, methods, on site or remote, audit language, the use of AI in the audit (which approved system, for what, who checks its results), audit plan, dates, opening and closing meeting; the report is due two weeks after the audit. Each audit can link the previous audit of the same area: the entry then shows the fulfilment rate of its checklists over up to five audits and the change in percentage points. Preparation cannot start while the team is not independent. Checklists, findings and the report link to the audit.

**What you fill in.** Sections: Audit; People; Conduct.

**What you get.** A saved entry with history, its own rating, deadlines, print; reachable from the start page as “An audit is coming up”.

**Technology.**

- Frontend: generic record UI (`RecordForm`, record view, list) built from `src/lib/tools/auditprogramm/definition.ts` (29 fields in 3 sections); an example entry (“Beispiel laden”); print view.
- Backend: records via `/api/records` in Postgres (Drizzle), per organisation, with history; in the static preview in browser storage; deadlines via `/api/deadlines`, shown under Fristen and in reports.
- Business rules: workflow Planned → In preparation → Conducted → Closed with checked transitions; `engine.ts` rates each entry (verdict, reasons, citations); `engine.ts` derives the deadlines.

**Legal basis.** ISO 19011 Kap. 5, 6, 7, Anhang A.16; ISO 27001 and 42001 Kap. 9.2.

**Review.** Part of the audit suite.

<p><img src="img/auditprogramm-1.jpg" width="32%" alt="Auditprogramm, screenshot 1"> <img src="img/auditprogramm-2.jpg" width="32%" alt="Auditprogramm, screenshot 2"> <img src="img/auditprogramm-3.jpg" width="32%" alt="Auditprogramm, screenshot 3"></p>

## Prüfkatalog

`pruefkatalog` · Register · beta · **✅ Keep**

**Business need.** Reusable question sets per audit topic.

**What it does.** Topics per audit with question sets for GDPR, TOMs (along the control areas of Art. 32 and 25), the site walk-through, staff interviews on awareness, data subject rights, processing on behalf, breaches, AI Act, AI testing, ISO 27001 (ISMS) and ISO 42001 (AIMS). Each question of the chosen set is rated on its own (yes, partly, no, not applicable) with a note on what is required and what was found, and a due date; a "no" or "partly" with a due date becomes a deadline, and the result lists every question not met or met only in part with the fulfilment rate (questions met out of those rated; partly met does not count as met; not applicable and open ones left out). Sampling records how the sample was drawn (judgement or statistical, ISO 19011 annex A.6) and its size.

**What you fill in.** Sections: Topic; Template questions; Review.

**What you get.** A saved entry with history, its own rating, print.

**Technology.**

- Frontend: generic record UI (`RecordForm`, record view, list) built from `src/lib/tools/pruefkatalog/definition.ts` (288 fields in 3 sections: each template question with its note and due date, shown for the chosen template); an example entry (“Beispiel laden”); print view.
- Backend: records via `/api/records` in Postgres (Drizzle), per organisation, with history; in the static preview in browser storage.
- Recommendations: with gaps, the AI names up to three to settle first, each with a first step for the note of its point (`_shared/GapAdvice.svelte`, `pruefkatalog/advice.ts`); from the server through `/api/ai/massnahmen` or from Ollama on the user's own computer.
- Business rules: `engine.ts` rates each entry (verdict, reasons, citations).

**Legal basis.** ISO 19011 Kap. 6.4.7, Anhang A.6, ISO 27001 Kap. 9.2, DSGVO Art. 39 Abs. 1 lit. b.

**Review.** Part of the audit suite.

<p><img src="img/pruefkatalog-1.jpg" width="32%" alt="Prüfkatalog, screenshot 1"> <img src="img/pruefkatalog-2.jpg" width="32%" alt="Prüfkatalog, screenshot 2"> <img src="img/pruefkatalog-3.jpg" width="32%" alt="Prüfkatalog, screenshot 3"></p>

## TOM-Prüfung nach Art. 32

`tom-pruefung` · Register · beta · **✅ Keep**

**Business need.** Checking the technical and organisational measures of a processor before the contract (Art. 28(1)) and during the engagement, or those of your own organisation, with a full question set and a picture of where the gaps are. Replaces the GMDS Excel workbook with its single radar chart.

**What it does.** The 300 questions of the GMDS working group DIG checklist on Art. 32, in nine sections, one per worksheet of the source: organisational, contractual, pseudonymisation, encryption, confidentiality, integrity, availability, resilience and certification. Each numbered sub-area (101, 102 …) opens with a heading; each question is rated yes, partly, no or not applicable, with how it is implemented or where the evidence is, and a due date that becomes a deadline for a gap. Up to five own questions per section count in the evaluation like the source ones. The evaluation compares the fulfilment (yes ÷ rated) with a target (80 % unless set). A line on top says how many answers must still become yes to reach it, the gaps and the next deadline; a slider starts at that target and moves it for the whole view (the target line, the gaps, the answers still needed, the print and the Excel download follow), without changing the entry. Five views: a radar per section or sub-area with actual, target and what is reachable once every partly answer is met; an overview with the answer ring, the partly answers closest to yes, the deadlines on a timeline, the weakest sub-areas and the recommendations; a heatmap with every question, its note and deadline; a sunburst of sections, sub-areas and questions; and the follow-up questions to the contractor, to tick and copy as a letter. Clicking anything explains it in a panel beside the chart, down to the notes; the sections also read as a table. The entry downloads as an Excel workbook: a dashboard with the key figures, a radar against the target and an answer ring as native Excel charts that read their cells (so they follow edits in Excel), the steps to the target, the action plan, the weakest sub-areas and the recommendations; the evaluation per section and sub-area; a heatmap with every question as a coloured cell; the open points to ask the contractor; one sheet per section with every question; and the source and licence. write-excel-file writes no charts, so `excel-charts.ts` adds the DrawingML chart parts to the finished file.

**Source and licence.** The questions are CC BY-SA 4.0 by the GMDS working group "Datenschutz und IT-Sicherheit im Gesundheitswesen" (gesundheitsdatenschutz.org). Changed: outdated references updated (GeschGehG, § 3 TDDDG, record of processing activities, adequacy decision instead of Privacy Shield), placeholders removed, lead-ins of sub-questions kept as hints; changed questions say so. The tool intro and the export's licence sheet carry the credit, the licence link, the changes and the share-alike note. The questions are translated into English for the English interface and export; the translation is part of the adaptation, and the German wording stays the reference.

**What you fill in.** Sections: Review; 01 to 09 (one per worksheet); Result.

**What you get.** A saved entry with history, its rating with every gap, deadlines, the evaluation with five views, Excel download, print with or without the evaluation (with it, each view follows on landscape pages of its own: Netz with the summary line, Gesamt, Heatmap, Sonnenrad, and the follow-ups as a table).

**Technology.**

- Frontend: generic record UI (`RecordForm`, record view, list) built from `src/lib/tools/tom-pruefung/definition.ts` (1,099 fields in 11 sections; the questions in `questions.ts`); sub-area headings and own questions use the record fields' `heading` and the check's `labelFrom`; the evaluation is `TomDashboard.svelte` with its views in `auswertung/`, the workbook `excel.ts` (write-excel-file); an example entry (“Beispiel laden”); print view, where the entry page's Drucken menu chooses with or without the evaluation for every tool with a dashboard.
- Backend: records via `/api/records` in Postgres (Drizzle), per organisation, with history; in the static preview in browser storage.
- AI: for a section or sub-area with gaps, up to three unmet questions to settle first, each with a first step (`tom-pruefung/advice.ts`); from the server through `/api/ai/massnahmen` or from Ollama on the user's own computer. Ticking one shows at once where it leads: every view counts its question as met beside the saved rate, and unticking takes it back (`withMet` in `model.ts`, `Board.ticked`). The answers stay as saved, and so do print, Excel and the letter to the contractor. On a click the ticked ones go into the section's recommendation.
- Business rules: `engine.ts` rates each entry (verdict, reasons, citations) and lists the deadlines; `model.ts` counts the answers per section and sub-area.

**Legal basis.** DSGVO Art. 32, Art. 28 Abs. 1.

**Review.** Part of the audit suite.

## Feststellungen

`feststellungen` · Workflow · beta · **✅ Keep**

**Business need.** Findings need cause, action, owner, deadline and effectiveness check (ISO 10.2).

**What it does.** Major and minor nonconformities, opportunities for improvement and positive findings from internal, certification, customer or supplier audits, the management review or incidents. Each step of clause 10.2: correction (a), root cause and similar cases elsewhere (b), corrective action with owner and deadline (c), effectiveness (d) and changes to the management system (e). A repeat nonconformity links the earlier finding: the result asks for a fresh root cause analysis, a recurring minor one for a check of the grading, and the earlier finding shows the repeat as a linked entry. Each finding says what was found, against which requirement and where (area or activity); judging or generalising words such as “umfassend” or “gut” in the facts get a note asking for verifiable wording, and the AI wording follows the same rule. Whether the auditee accepts or disputes the finding (ISO 19011 6.4.10); a nonconformity from a certification audit notes the certification body's deadline (ISO/IEC 17021-1 9.4.9, 9.4.10).

**What you fill in.** Sections: Finding; Correction; Effectiveness.

**What you get.** A saved entry with history, its own rating, deadlines, print; AI help: AI words the finding from short notes and proposes a corrective action against the root cause..

**Technology.**

- Frontend: generic record UI (`RecordForm`, record view, list) built from `src/lib/tools/feststellungen/definition.ts` (21 fields in 3 sections); an example entry (“Beispiel laden”); print view.
- Backend: records via `/api/records` in Postgres (Drizzle), per organisation, with history; in the static preview in browser storage; deadlines via `/api/deadlines`, shown under Fristen and in reports; AI via the gateway `src/lib/server/ai/` (pseudonymised, per-client switch, call log).
- Business rules: workflow Open → Action set → Implemented → Effective → Closed with checked transitions; `engine.ts` rates each entry (verdict, reasons, citations); `engine.ts` derives the deadlines.

**Legal basis.** ISO 27001 and 42001 Kap. 10.2, ISO 19011 Kap. 6.4.8, 6.4.10.

**Review.** Part of the audit suite; AI wording.

<p><img src="img/feststellungen-1.jpg" width="32%" alt="Feststellungen, screenshot 1"> <img src="img/feststellungen-2.jpg" width="32%" alt="Feststellungen, screenshot 2"> <img src="img/feststellungen-3.jpg" width="32%" alt="Feststellungen, screenshot 3"></p>

## Auditbericht

`auditbericht` · Register · beta · **✅ Keep**

**Business need.** Each audit ends with a report and an overall verdict.

**What it does.** Report per audit in the order of ISO 19011 6.5.1: objectives, scope and criteria, form (on site or remote), audit language and the use of AI in the audit, audit client, audit team, auditee participants, opening and closing meeting, whether the audit objectives were achieved, conclusion with the note that an audit rests on samples, limitations and obstacles, findings (most serious first, with the auditee's position, repeats marked and counted), checklists with their answer counts, fulfilment rate and the questions not met, an overall rate when an audit has several checklists and the comparison with the previous audit of the same area, strengths and recommendations, disputed findings and unresolved diverging opinions, follow-up (6.7) and the next audit.

**What you fill in.** Sections: Report; Distribution and approval.

**What you get.** A saved entry with history, its own rating, print; a print document ready to send or file. AI help (server model only): drafts the summary for management from the conclusion the auditor recorded, the linked audit, its findings and the checklist figures; Daily does the counting and marks any figure in the draft that the facts do not hold.

**Technology.**

- Frontend: generic record UI (`RecordForm`, record view, list) built from `src/lib/tools/auditbericht/definition.ts` (15 fields in 2 sections); print view with a dedicated document layout.
- Backend: records via `/api/records` in Postgres (Drizzle), per organisation, with history; in the static preview in browser storage.
- Business rules: `engine.ts` rates each entry (verdict, reasons, citations).

**Legal basis.** ISO 19011 Kap. 6.5, 6.7, ISO 27001 Kap. 9.2.2, ISO 42001 Kap. 9.2.

**Review.** Part of the audit suite; prints the report.

<p><img src="img/auditbericht-1.jpg" width="32%" alt="Auditbericht, screenshot 1"> <img src="img/auditbericht-2.jpg" width="32%" alt="Auditbericht, screenshot 2"> <img src="img/auditbericht-3.jpg" width="32%" alt="Auditbericht, screenshot 3"></p>
