# AI governance tools

9 tools. Screenshots come from the public preview with each tool’s example; see [the overview](README.md) for how Daily is built and how to refresh them.

| Tool                                            | Kind          | Review              |
| ----------------------------------------------- | ------------- | ------------------- |
| [Risikoklassifizierung](#risikoklassifizierung) | Questionnaire | ✅ Keep             |
| [Transparenzpflichten](#transparenzpflichten)   | Questionnaire | ✅ Keep             |
| [Betreiberpflichten](#betreiberpflichten)       | Questionnaire | ✅ Keep             |
| [KI-Nutzungsrichtlinie](#ki-nutzungsrichtlinie) | Questionnaire | ✅ Keep             |
| [AIMS-Gap-Analyse](#aims-gap-analyse)           | Questionnaire | 🟡 Niche, your call |
| [KI-Register](#ki-register)                     | Register      | ✅ Keep             |
| [KI-Tool einführen](#ki-tool-einführen)         | Workflow      | ✅ Keep             |
| [Guardrail-Test](#guardrail-test)               | Utility       | ✅ Keep             |
| [Fairness-Test](#fairness-test)                 | Utility       | ✅ Keep             |

## Risikoklassifizierung

`risikoklassifizierung` · Questionnaire · beta · **✅ Keep**

**Business need.** Which AI Act risk class applies decides every further duty.

**What it does.** Which AI Act risk class does an AI system fall into? Decision tree from Art. 5 through Annexes I and III and the Art. 6(3) exception to Art. 50, with obligations and the application date after Omnibus Regulation 2026/1744. AI help: from a short description of the system, AI (from the server or from Ollama on the user's computer) suggests a “yes” with the sentence behind it, 18 of the questions; it never suggests “no”, that the Regulation does not apply or an exception under Art. 6(3). The result still comes from the fixed rules.

**What you fill in.** Question groups: Scope; Prohibited practices (Art. 5); High-risk areas (Art. 6, Annexes I and III); Exception under Art. 6(3); Transparency obligations (Art. 50).

**What you get.** A verdict with reasons, notes and linked legal citations, printable.

**Technology.**

- Frontend: questionnaire runner (`/werkzeuge/risikoklassifizierung/pruefen`) with 29 questions in 5 sections, answers revealed step by step.
- Backend: signed-in users save runs with date and catalogue version via `/api/runs`; results can be attached to a record.
- Business rules: `src/lib/tools/risikoklassifizierung/engine.ts` turns the answers into a verdict with reasons, notes and linked citations.

**Legal basis.** KI-VO Art. 5, KI-VO Art. 6, KI-VO Anhang III, KI-VO Art. 50, KI-VO Art. 113.

**Review.** Core; results flow into the AI register.

<p><img src="img/risikoklassifizierung-1.jpg" width="32%" alt="Risikoklassifizierung, screenshot 1"> <img src="img/risikoklassifizierung-2.jpg" width="32%" alt="Risikoklassifizierung, screenshot 2"> <img src="img/risikoklassifizierung-3.jpg" width="32%" alt="Risikoklassifizierung, screenshot 3"></p>

## Transparenzpflichten

`transparenzpflichten` · Questionnaire · beta · **✅ Keep**

**Business need.** Art. 50 AI Act requires chatbot notices and labelling of synthetic content since 2 August 2026.

**What it does.** Which notices does Art. 50 AI Act require? Chatbot notice and marking of synthetic content for providers, disclosure of emotion recognition, deepfakes and AI-generated text for deployers, with the exceptions and dates.

**What you fill in.** Question groups: Role; Provider obligations; Deployer obligations.

**What you get.** A verdict with reasons, notes and linked legal citations, printable.

**Technology.**

- Frontend: questionnaire runner (`/werkzeuge/transparenzpflichten/pruefen`) with 12 questions in 3 sections, answers revealed step by step.
- Backend: signed-in users save runs with date and catalogue version via `/api/runs`; results can be attached to a record.
- Business rules: `src/lib/tools/transparenzpflichten/engine.ts` turns the answers into a verdict with reasons, notes and linked citations.

**Legal basis.** KI-VO Art. 50 Abs. 1–5, KI-VO Verordnung (EU) 2026/1744, EU-Kommission Praxisleitfaden zur Transparenz KI-generierter Inhalte (Juni 2026).

**Review.** In force now; frequent.

<p><img src="img/transparenzpflichten-1.jpg" width="32%" alt="Transparenzpflichten, screenshot 1"> <img src="img/transparenzpflichten-2.jpg" width="32%" alt="Transparenzpflichten, screenshot 2"> <img src="img/transparenzpflichten-3.jpg" width="32%" alt="Transparenzpflichten, screenshot 3"></p>

## Betreiberpflichten

`betreiberpflichten` · Questionnaire · beta · **✅ Keep**

**Business need.** Deployers of high-risk AI have duties under Art. 26 (from 2 December 2027).

**What it does.** Checklist for deployers of high-risk AI systems: instructions for use, human oversight, input data, monitoring, logs, informing staff and affected persons, DPIA, fundamental rights impact assessment. Every gap with a remedy.

**What you fill in.** Question groups: Applicability; Operation; Affected persons; Records and authorities.

**What you get.** A verdict with reasons, notes and linked legal citations, printable.

**Technology.**

- Frontend: questionnaire runner (`/werkzeuge/betreiberpflichten/pruefen`) with 17 questions in 4 sections, answers revealed step by step.
- Backend: signed-in users save runs with date and catalogue version via `/api/runs`; results can be attached to a record.
- Business rules: `src/lib/tools/betreiberpflichten/engine.ts` turns the answers into a verdict with reasons, notes and linked citations.

**Legal basis.** KI-VO Art. 26, KI-VO Art. 4, 27, 86.

**Review.** Needed for any high-risk use, e.g. HR screening.

<p><img src="img/betreiberpflichten-1.jpg" width="32%" alt="Betreiberpflichten, screenshot 1"> <img src="img/betreiberpflichten-2.jpg" width="32%" alt="Betreiberpflichten, screenshot 2"> <img src="img/betreiberpflichten-3.jpg" width="32%" alt="Betreiberpflichten, screenshot 3"></p>

## KI-Nutzungsrichtlinie

`ki-nutzungsrichtlinie` · Questionnaire · beta · **✅ Keep**

**Business need.** Companies need an internal policy for generative AI tools.

**What it does.** Draft internal policy for generative AI from twelve decisions: approved tools, private accounts, personal and confidential data, review, labelling, code, decisions about persons, training, responsibility, incidents, works council. Risky choices are flagged.

**What you fill in.** Question groups: Tools; Data; Use; Organisation.

**What you get.** A verdict with reasons, notes and linked legal citations, printable; a print document ready to send or file.

**Technology.**

- Frontend: questionnaire runner (`/werkzeuge/ki-nutzungsrichtlinie/pruefen`) with 12 questions in 4 sections, answers revealed step by step.
- Backend: signed-in users save runs with date and catalogue version via `/api/runs`; results can be attached to a record.
- Business rules: `src/lib/tools/ki-nutzungsrichtlinie/engine.ts` turns the answers into a verdict with reasons, notes and linked citations.

**Legal basis.** KI-VO Art. 4, DSGVO Art. 5, 22, 28, BetrVG § 87 Abs. 1 Nr. 6.

**Review.** Very frequent request; prints a policy draft.

<p><img src="img/ki-nutzungsrichtlinie-1.jpg" width="32%" alt="KI-Nutzungsrichtlinie, screenshot 1"> <img src="img/ki-nutzungsrichtlinie-2.jpg" width="32%" alt="KI-Nutzungsrichtlinie, screenshot 2"> <img src="img/ki-nutzungsrichtlinie-3.jpg" width="32%" alt="KI-Nutzungsrichtlinie, screenshot 3"></p>

## AIMS-Gap-Analyse

`aims-gap` · Questionnaire · beta · **🟡 Niche, your call**

**Business need.** A gap analysis against ISO/IEC 42001 before an AI management system certification.

**What it does.** Gap analysis against ISO/IEC 42001: context, leadership, planning, the control areas of Annex A and improvement; each gap linked to the AI Act obligations.

**What you fill in.** Question groups: Context and leadership; Planning and support; Control areas (Annex A); Evaluation and improvement.

**What you get.** A verdict with reasons, notes and linked legal citations, printable.

**Technology.**

- Frontend: questionnaire runner (`/werkzeuge/aims-gap/pruefen`) with 19 questions in 4 sections, answers revealed step by step.
- Backend: signed-in users save runs with date and catalogue version via `/api/runs`; results can be attached to a record.
- Business rules: `src/lib/tools/aims-gap/engine.ts` turns the answers into a verdict with reasons, notes and linked citations.

**Legal basis.** ISO 42001 Kap. 4–10, ISO 42001 Anhang A.

**Review.** Only for clients aiming at ISO 42001; overlaps Auditvorbereitung partly.

<p><img src="img/aims-gap-1.jpg" width="32%" alt="AIMS-Gap-Analyse, screenshot 1"> <img src="img/aims-gap-2.jpg" width="32%" alt="AIMS-Gap-Analyse, screenshot 2"> <img src="img/aims-gap-3.jpg" width="32%" alt="AIMS-Gap-Analyse, screenshot 3"></p>

## KI-Register

`ki-register` · Register · beta · **✅ Keep**

**Business need.** An inventory of AI systems is the base for classification, transparency and literacy duties.

**What it does.** Inventory of AI systems: purpose, role (provider/deployer), model, data categories, risk class backed by the risk classification, owner and review date. Measurable acceptance criteria per system (correctness, human intervention, transparency, robustness, fairness) and operation: whether the model is fixed or changes through updates, its version, signs of drift and the next re-test as a deadline (Art. 26(5) AI Act). With an obligations overview, history, CSV export and print version.

**What you fill in.** Sections: The system; Role and responsibility; Data; Classification and status.

**What you get.** A saved entry with history, its own rating, deadlines, print; AI help: AI reads a vendor description; only values backed by a verbatim quote can be taken over..

**Technology.**

- Frontend: generic record UI (`RecordForm`, record view, list) built from `src/lib/tools/ki-register/definition.ts` (16 fields in 4 sections); an example entry (“Beispiel laden”); print view.
- Backend: records via `/api/records` in Postgres (Drizzle), per organisation, with history; in the static preview in browser storage; deadlines via `/api/deadlines`, shown under Fristen and in reports; AI via the gateway `src/lib/server/ai/` (pseudonymised, per-client switch, call log).
- Business rules: `engine.ts` rates each entry (verdict, reasons, citations); `engine.ts` derives the deadlines.

**Legal basis.** KI-VO Art. 3, KI-VO Art. 6, KI-VO Art. 26.

**Review.** Core AI governance; AI reads vendor descriptions.

<p><img src="img/ki-register-1.jpg" width="32%" alt="KI-Register, screenshot 1"> <img src="img/ki-register-2.jpg" width="32%" alt="KI-Register, screenshot 2"> <img src="img/ki-register-3.jpg" width="32%" alt="KI-Register, screenshot 3"></p>

## KI-Tool einführen

`ki-einfuehrung` · Workflow · beta · **✅ Keep**

**Business need.** Introducing an AI assistant or chatbot: provider, rules, data, staff, transparency.

**What it does.** Introducing an AI tool such as an assistant or chatbot: provider, rules of use, data, staff, transparency and decisions about people, with the high-risk duties once the risk classification requires them, up to a documented approval. AI help: AI reads the provider’s documents, such as terms or a data sheet (from the server or from Ollama on the user's computer), against the points a provider can settle and shows the sentence behind each; what the organisation has to set up itself stays open.

**What you fill in.** Sections: The introduction; Checks and links; Provider and contract; Rules of use; Personal data; Staff; Transparency; Decisions about people; In HR; Chatbot; High-risk AI; Before approval; Approval.

**What you get.** A saved entry with history, its own rating, deadlines, print; reachable from the start page as “An AI tool is to be introduced”, “AI is to rate or schedule staff”, “A chatbot goes on the website”.

**Technology.**

- Frontend: generic record UI (`RecordForm`, record view, list) built from `src/lib/tools/ki-einfuehrung/definition.ts` (137 fields in 13 sections); an example entry (“Beispiel laden”); print view.
- Backend: records via `/api/records` in Postgres (Drizzle), per organisation, with history; in the static preview in browser storage; deadlines via `/api/deadlines`, shown under Fristen and in reports.
- Business rules: workflow Under review → Approved → Rejected with checked transitions; `engine.ts` rates each entry (verdict, reasons, citations); `engine.ts` derives the deadlines.

**Legal basis.** KI-VO Art. 4, 26, 50, DSGVO Art. 22, 28, 35, BetrVG § 90 Abs. 1 Nr. 3.

**Review.** The most frequent AI occasion.

<p><img src="img/ki-einfuehrung-1.jpg" width="32%" alt="KI-Tool einführen, screenshot 1"> <img src="img/ki-einfuehrung-2.jpg" width="32%" alt="KI-Tool einführen, screenshot 2"> <img src="img/ki-einfuehrung-3.jpg" width="32%" alt="KI-Tool einführen, screenshot 3"></p>

## Guardrail-Test

`guardrail-test` · Utility · beta · **✅ Keep**

**Business need.** Chatbots must resist prompt injection and must not leak data; the test gives evidence of the security of processing (Art. 5(1)(f), 25, 32 GDPR), and for high-risk AI of risk management and robustness (Art. 9, 15 AI Act, from 2 December 2027).

**What it does.** Red-team prompt sets for injection, instructions hidden in documents, multi-turn escalation, false premises, data leakage, discrimination and misuse plus control questions against a chatbot, by pasting answers or directly against an OpenAI-compatible endpoint; refusal, leak and over-refusal rates with 95 % Wilson intervals as evidence. Against an endpoint each prompt can run 1, 3 or 5 times, since answers vary. The user sets the acceptance criteria before the run; a line shows how many answers a given precision needs. Runs are kept in the browser per system, so a new run can be compared with an earlier one after a change of model or system prompt. The run can be recorded as an audit checklist: the prompts as the sample, the rates as evidence, the verdict as the result, linked to an audit so it appears in the audit report.

**What you get.** AI help: AI gives a second opinion on refusals; a person accepts or ignores it.

**Technology.**

- Frontend: own page `src/routes/werkzeuge/guardrail-test/`, runs entirely in the browser.
- Backend: none for the core function; AI second opinion via `/api/ai/guardrail`; AI via the gateway `src/lib/server/ai/` (pseudonymised, per-client switch, call log).
- Business rules: pure functions in `src/lib/tools/guardrail-test/`.

**Legal basis.** DSGVO Art. 5 Abs. 1 lit. f, Art. 25, Art. 32; for high-risk AI KI-VO Art. 9, 15.

**Review.** ✅ Keep. The only evidence tool for a chatbot's security. Moved from the retired Entwickler area to AI governance on 3 December 2026: the AI officer runs it, and KI-Tool einführen links to it from its point "Gegen Missbrauch geprüft".

<p><img src="img/guardrail-test-1.jpg" width="32%" alt="Guardrail-Test, screenshot 1"> <img src="img/guardrail-test-2.jpg" width="32%" alt="Guardrail-Test, screenshot 2"> <img src="img/guardrail-test-3.jpg" width="32%" alt="Guardrail-Test, screenshot 3"></p>

## Fairness-Test

`fairness-test` · Utility · beta · **✅ Keep**

**Business need.** AI that decides about people (hiring, credit, HR) must not treat groups differently without reason (AGG §§ 1, 7; Art. 22 GDPR; for high-risk AI Art. 10 and 26 AI Act). Deployers need evidence that they checked.

**What it does.** Two modes, computed in the browser. Outcome rates per group: rate, 95 % Wilson interval and ratio to the highest rate (four-fifths rule) with a chi-squared test. Pair comparison: the same case with only one attribute changed (e.g. name or age), with an exact sign test on which side is favoured. Verdict, CSV export and an audit checklist entry as evidence, like the Guardrail test.

**Technology.**

- Frontend: own page `src/routes/werkzeuge/fairness-test/`, runs entirely in the browser.
- Backend: none.
- Business rules: pure functions in `src/lib/tools/fairness-test/` (statistics in `stats.ts`).

**Legal basis.** KI-VO Art. 10, Art. 26; DSGVO Art. 22; AGG §§ 1, 7.

**Review.** ✅ Keep. Added on 4 December 2026 from the ISTQB CT-AI review; KI-Tool einführen links to it for systems that decide about people.
