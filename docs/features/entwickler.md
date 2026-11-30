# Developers tools

2 tools. Screenshots come from the public preview with each tool’s example; see [the overview](README.md) for how Daily is built and how to refresh them.

| Tool                              | Kind    | Review              |
| --------------------------------- | ------- | ------------------- |
| [Repo-Check](#repo-check)         | Utility | 🟡 Niche, your call |
| [Guardrail-Test](#guardrail-test) | Utility | ✅ Keep             |

## Repo-Check

`repo-check` · Utility · beta · **🟡 Niche, your call**

**Business need.** Developers can scan code for secrets, personal data, AI calls and trackers before release.

**What it does.** Check source code in the browser for secrets, personal-data patterns, calls to external AI services and trackers; findings list with masked excerpts for the DPO, exportable as CSV. Nothing is uploaded.

**Technology.**

- Frontend: own page `src/routes/werkzeuge/repo-check/`, runs entirely in the browser.
- Backend: none for the core function.
- Business rules: pure functions in `src/lib/tools/repo-check/`.

**Legal basis.** DSGVO Art. 25, DSGVO Art. 32.

**Review.** Few DPOs use it; generic scanners exist. Its scanner is also used by the Guardrail test, so only the page could go.

<p><img src="img/repo-check-1.jpg" width="32%" alt="Repo-Check, screenshot 1"> <img src="img/repo-check-2.jpg" width="32%" alt="Repo-Check, screenshot 2"> <img src="img/repo-check-3.jpg" width="32%" alt="Repo-Check, screenshot 3"></p>

## Guardrail-Test

`guardrail-test` · Utility · beta · **✅ Keep**

**Business need.** Chatbots must resist prompt injection and data leakage; the test gives evidence for Art. 9 and 15 AI Act.

**What it does.** Test prompt sets for injection, data leakage, discrimination and misuse plus control questions against a chatbot, by pasting answers or directly against an OpenAI-compatible endpoint; refusal, leak and over-refusal rates as risk-management evidence.

**What you get.** AI help: AI gives a second opinion on refusals; a person accepts or ignores it..

**Technology.**

- Frontend: own page `src/routes/werkzeuge/guardrail-test/`, runs entirely in the browser.
- Backend: none for the core function; AI second opinion via `/api/ai/guardrail`; AI via the gateway `src/lib/server/ai/` (pseudonymised, per-client switch, call log).
- Business rules: pure functions in `src/lib/tools/guardrail-test/`.

**Legal basis.** KI-VO Art. 9, KI-VO Art. 15.

**Review.** Unique evidence tool for AI deployments.

<p><img src="img/guardrail-test-1.jpg" width="32%" alt="Guardrail-Test, screenshot 1"> <img src="img/guardrail-test-2.jpg" width="32%" alt="Guardrail-Test, screenshot 2"> <img src="img/guardrail-test-3.jpg" width="32%" alt="Guardrail-Test, screenshot 3"></p>
