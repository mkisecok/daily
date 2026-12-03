# Developers tools

1 tool. Screenshots come from the public preview with each tool’s example; see [the overview](README.md) for how Daily is built and how to refresh them.

| Tool                              | Kind    | Review  |
| --------------------------------- | ------- | ------- |
| [Guardrail-Test](#guardrail-test) | Utility | ✅ Keep |

## Guardrail-Test

`guardrail-test` · Utility · beta · **✅ Keep**

**Business need.** Chatbots must resist prompt injection and must not leak data; the test gives evidence of the security of processing (Art. 5(1)(f), 25, 32 GDPR), and for high-risk AI of risk management and robustness (Art. 9, 15 AI Act, from 2 December 2027).

**What it does.** Test prompt sets for injection, data leakage, discrimination and misuse plus control questions against a chatbot, by pasting answers or directly against an OpenAI-compatible endpoint; refusal, leak and over-refusal rates as evidence. The run can be recorded as an audit checklist: the prompts as the sample, the rates as evidence, the verdict as the result, linked to an audit so it appears in the audit report.

**What you get.** AI help: AI gives a second opinion on refusals; a person accepts or ignores it..

**Technology.**

- Frontend: own page `src/routes/werkzeuge/guardrail-test/`, runs entirely in the browser.
- Backend: none for the core function; AI second opinion via `/api/ai/guardrail`; AI via the gateway `src/lib/server/ai/` (pseudonymised, per-client switch, call log).
- Business rules: pure functions in `src/lib/tools/guardrail-test/`.

**Legal basis.** DSGVO Art. 5 Abs. 1 lit. f, Art. 25, Art. 32; for high-risk AI KI-VO Art. 9, 15.

**Review.** The only evidence tool for a chatbot's security; part of an AI system review in the audit suite.

<p><img src="img/guardrail-test-1.jpg" width="32%" alt="Guardrail-Test, screenshot 1"> <img src="img/guardrail-test-2.jpg" width="32%" alt="Guardrail-Test, screenshot 2"> <img src="img/guardrail-test-3.jpg" width="32%" alt="Guardrail-Test, screenshot 3"></p>
