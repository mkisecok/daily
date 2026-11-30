# Audit tools

5 tools. Screenshots come from the public preview with each tool’s example; see [the overview](README.md) for how Daily is built and how to refresh them.

| Tool                                                                            | Kind     | Review  |
| ------------------------------------------------------------------------------- | -------- | ------- |
| [Audit als geprüfte Stelle vorbereiten](#audit-als-geprüfte-stelle-vorbereiten) | Workflow | ✅ Keep |
| [Auditprogramm](#auditprogramm)                                                 | Workflow | ✅ Keep |
| [Prüfkatalog](#prüfkatalog)                                                     | Register | ✅ Keep |
| [Feststellungen](#feststellungen)                                               | Workflow | ✅ Keep |
| [Auditbericht](#auditbericht)                                                   | Register | ✅ Keep |

## Audit als geprüfte Stelle vorbereiten

`auditvorbereitung` · Workflow · beta · **✅ Keep**

**Business need.** Certification and customer audits (ISO 27001, ISO 42001) need evidence prepared in advance.

**What it does.** Certification to ISO 27001 or ISO 42001, surveillance audit or customer audit: frame and evidence, confidentiality, management system, the audit right in the processing agreement, the walk-through and the findings afterwards.

**What you fill in.** Sections: The audit; Links; Frame and evidence; Management system; Customer audit; Walk-through; After the audit; Result.

**What you get.** A saved entry with history, its own rating, deadlines, print; reachable from the start page as “We are being audited or certified”.

**Technology.**

- Frontend: generic record UI (`RecordForm`, record view, list) built from `src/lib/tools/auditvorbereitung/definition.ts` (65 fields in 8 sections); an example entry (“Beispiel laden”); print view.
- Backend: records via `/api/records` in Postgres (Drizzle), per organisation, with history; in the static preview in browser storage; deadlines via `/api/deadlines`, shown under Fristen and in reports.
- Business rules: workflow Preparation → Held → Closed with checked transitions; `engine.ts` rates each entry (verdict, reasons, citations); `engine.ts` derives the deadlines.

**Legal basis.** DSGVO Art. 5 Abs. 2, Art. 28 Abs. 3 lit. h, ISO 27001 Kap. 9.2, 10.2.

**Review.** Feeds the audit suite.

<p><img src="img/auditvorbereitung-1.jpg" width="32%" alt="Audit als geprüfte Stelle vorbereiten, screenshot 1"> <img src="img/auditvorbereitung-2.jpg" width="32%" alt="Audit als geprüfte Stelle vorbereiten, screenshot 2"> <img src="img/auditvorbereitung-3.jpg" width="32%" alt="Audit als geprüfte Stelle vorbereiten, screenshot 3"></p>

## Auditprogramm

`auditprogramm` · Workflow · beta · **✅ Keep**

**Business need.** Audits must be planned and tracked with criteria and independence (ISO 27001 9.2).

**What it does.** Plan and track audits: subject, criteria (GDPR, BDSG, AI Act, ISO 27001, ISO 42001, TISAX), independent auditors, methods and dates; checklists, findings and the report link to the audit.

**What you fill in.** Sections: Audit; People; Conduct.

**What you get.** A saved entry with history, its own rating, deadlines, print; reachable from the start page as “An audit is coming up”.

**Technology.**

- Frontend: generic record UI (`RecordForm`, record view, list) built from `src/lib/tools/auditprogramm/definition.ts` (15 fields in 3 sections); an example entry (“Beispiel laden”); print view.
- Backend: records via `/api/records` in Postgres (Drizzle), per organisation, with history; in the static preview in browser storage; deadlines via `/api/deadlines`, shown under Fristen and in reports.
- Business rules: workflow Planned → In preparation → Conducted → Closed with checked transitions; `engine.ts` rates each entry (verdict, reasons, citations); `engine.ts` derives the deadlines.

**Legal basis.** ISO 27001 Kap. 9.2, ISO 42001 Kap. 9.2.

**Review.** Part of the audit suite.

<p><img src="img/auditprogramm-1.jpg" width="32%" alt="Auditprogramm, screenshot 1"> <img src="img/auditprogramm-2.jpg" width="32%" alt="Auditprogramm, screenshot 2"> <img src="img/auditprogramm-3.jpg" width="32%" alt="Auditprogramm, screenshot 3"></p>

## Prüfkatalog

`pruefkatalog` · Register · beta · **✅ Keep**

**Business need.** Reusable question sets per audit topic.

**What it does.** Topics per audit with question sets for GDPR, TOMs, data subject rights, processing on behalf, breaches, AI Act, ISMS and AIMS, plus samples, interview notes, evidence and result.

**What you fill in.** Sections: Topic; Review.

**What you get.** A saved entry with history, its own rating, print.

**Technology.**

- Frontend: generic record UI (`RecordForm`, record view, list) built from `src/lib/tools/pruefkatalog/definition.ts` (10 fields in 2 sections); print view.
- Backend: records via `/api/records` in Postgres (Drizzle), per organisation, with history; in the static preview in browser storage.
- Business rules: `engine.ts` rates each entry (verdict, reasons, citations).

**Legal basis.** ISO 27001 Kap. 9.2, DSGVO Art. 39 Abs. 1 lit. b.

**Review.** Part of the audit suite.

<p><img src="img/pruefkatalog-1.jpg" width="32%" alt="Prüfkatalog, screenshot 1"> <img src="img/pruefkatalog-2.jpg" width="32%" alt="Prüfkatalog, screenshot 2"> <img src="img/pruefkatalog-3.jpg" width="32%" alt="Prüfkatalog, screenshot 3"></p>

## Feststellungen

`feststellungen` · Workflow · beta · **✅ Keep**

**Business need.** Findings need cause, action, owner, deadline and effectiveness check (ISO 10.2).

**What it does.** Major and minor nonconformities, opportunities for improvement and positive findings with evidence, root cause, corrective action, deadline and effectiveness check.

**What you fill in.** Sections: Finding; Correction; Effectiveness.

**What you get.** A saved entry with history, its own rating, deadlines, print; AI help: AI words the finding from short notes and proposes a corrective action against the root cause..

**Technology.**

- Frontend: generic record UI (`RecordForm`, record view, list) built from `src/lib/tools/feststellungen/definition.ts` (14 fields in 3 sections); an example entry (“Beispiel laden”); print view.
- Backend: records via `/api/records` in Postgres (Drizzle), per organisation, with history; in the static preview in browser storage; deadlines via `/api/deadlines`, shown under Fristen and in reports; AI via the gateway `src/lib/server/ai/` (pseudonymised, per-client switch, call log).
- Business rules: workflow Open → Action set → Implemented → Effective → Closed with checked transitions; `engine.ts` rates each entry (verdict, reasons, citations); `engine.ts` derives the deadlines.

**Legal basis.** ISO 27001 Kap. 10.2, ISO 42001 Kap. 10.2.

**Review.** Part of the audit suite; AI wording.

<p><img src="img/feststellungen-1.jpg" width="32%" alt="Feststellungen, screenshot 1"> <img src="img/feststellungen-2.jpg" width="32%" alt="Feststellungen, screenshot 2"> <img src="img/feststellungen-3.jpg" width="32%" alt="Feststellungen, screenshot 3"></p>

## Auditbericht

`auditbericht` · Register · beta · **✅ Keep**

**Business need.** Each audit ends with a report and an overall verdict.

**What it does.** Report per audit with summary, overall conclusion, strengths and recommendations; audit, checklists and findings are appended and printed with it.

**What you fill in.** Sections: Report; Distribution and approval.

**What you get.** A saved entry with history, its own rating, print; a print document ready to send or file.

**Technology.**

- Frontend: generic record UI (`RecordForm`, record view, list) built from `src/lib/tools/auditbericht/definition.ts` (10 fields in 2 sections); print view with a dedicated document layout.
- Backend: records via `/api/records` in Postgres (Drizzle), per organisation, with history; in the static preview in browser storage.
- Business rules: `engine.ts` rates each entry (verdict, reasons, citations).

**Legal basis.** ISO 27001 Kap. 9.2.2, ISO 42001 Kap. 9.2.

**Review.** Part of the audit suite; prints the report.

<p><img src="img/auditbericht-1.jpg" width="32%" alt="Auditbericht, screenshot 1"> <img src="img/auditbericht-2.jpg" width="32%" alt="Auditbericht, screenshot 2"> <img src="img/auditbericht-3.jpg" width="32%" alt="Auditbericht, screenshot 3"></p>
