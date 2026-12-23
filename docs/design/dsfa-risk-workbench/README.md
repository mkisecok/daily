# DSFA: from risk picture to risk workbench

Status on 15 December 2026: built. A click on a point in the Risikobild opens the workbench
(`RiskWorkbench.svelte`); the effect of each measure is in `treatment.ts`, the AI questions in
`ask.ts` and `/api/ai/risiko`. The HTML prototype is gone.

Since 24 December 2026 the workbench opens with the AI's recommendation (`_shared/Advice.svelte`):
up to three measures from the list below, each with a reason and a first step. A dashed marker shows
where the risk would land with all of them; the app works that out, not the model. Without AI on the
server, Ollama on the user's computer answers. This replaces the question "what helps most".

## The problem

The Risikobild shows where each risk sits before and after measures, but it is a report. When a point
sits in the red band, the user has to leave the dashboard, open the risk section, guess which TOMs
help, type them as free text and re-rate by hand. Nothing tells them which measures they already
have in the linked TOM entry, or whether a measure can move the point at all.

## What the method says (and the design must respect)

- **Most TOMs lower the likelihood, not the severity.** A breach of health data stays just as
  severe once MFA is on; it only becomes less likely. Severity drops only when less or less
  sensitive data is affected: pseudonymisation, aggregation, minimisation, shorter retention
  (DSK Kurzpapier Nr. 18; SDM V3.1, D3.1). So points move **left** much more often than **down**.
- **Only measures lower a risk.** Acceptance or transfer is not available (SDM D3.1). The engine
  already flags a lower residual rating with no named measure (`unbackedReductions`).
- **High residual risk means Art. 36 consultation.** The CNIL decision path is the same: add measures
  while they can help, consult the authority when none can.
- Heat maps are only worth something when they lead to action (MetricStream, ISACA). That is the
  gap here.

## Ideas, by value

1. **Click a point, see what lowers it**. A side panel per risk lists the TOM
   catalogue measures for that SDM goal, each tagged with the axis it moves (← likelihood or
   ↓ severity) and whether the linked TOM entry already has it.
2. **Live what-if**. Ticking a measure moves a solid point along a dashed trail;
   the panel says in plain words whether the risk leaves the red band and whether Art. 36 still
   applies. While a risk is open, one matrix with before and after takes the two matrices' place
   on screen; print keeps both.
3. **Shortest way out of the red**. The fewest measures that take the risk one
   band down, preferring ones already in the TOM entry. When none can, say so: then the processing
   itself must change.
4. **Apply writes the record.** Adds the new measures to `<risk>_massnahmen`, one per line, and
   sets `_rw`/`_rs`. The deadline stays the entry's own `massnahmen_bis`; no task per measure yet.
5. **Ask the AI about this risk** Two fixed questions plus a free
   one, scoped to one risk and its data: why is it rated so; what helps most (highlights the measures
   in the list, never ticks them on its own). Drafting the rating's reasons stays with the form's
   existing draft helper. Reuses
   the existing AI switch per organisation, so it appears only where AI is on.
6. Later, if wanted: a "Restrisiko-Ampel" on the Art. 36 card that jumps straight to the risk keeping
   it red; a print/Excel line per risk "lowered by …". Left out on purpose: drag-and-drop of points
   (it invites ratings without measures, which the method forbids), and scores or percentages
   (false precision on a 4×4 matrix).

## Fit with the code

- Risks: `src/lib/tools/dsfa/definition.ts` (`RISKS`, one per SDM goal, fields `_w _s _massnahmen
_rw _rs`). Matrix: `RiskMatrix.svelte` would take an `onselect` and an optional simulated point.
- TOM measures per goal: `src/lib/tools/tom-katalog/definition.ts` (`GOALS`); the link to the TOM
  entry and coverage already exist in `src/lib/tools/dsfa/tom.ts` (`compareWithTom`).
- The one new piece of data: for each catalogue measure, which axis it moves (likelihood, severity,
  or half a step). That is a small, reviewable table, not AI guesswork.
- AI: a new assist next to `DocumentAssist` and `DraftAssist` in `src/lib/tools/assists.ts`.

## Sources

- [DSK Kurzpapier Nr. 18 / SDM method v3.0 (HBDI)](https://datenschutz.hessen.de/sites/datenschutz.hessen.de/files/2024-02/sdm-methode-v30a-240213.pdf)
- [CNIL PIA principles infographic](https://cnil.fr/sites/cnil/files/2024-12/pia-principles-infography.pdf)
- [CNIL: Managing privacy risks – measures](https://www.cnil.fr/fileadmin/documents/en/CNILManagingPrivacyRisks-Measures.pdf)
- [IAPP on the CNIL PIA software](https://iapp.org/news/a/cnil-releases-pia-software-for-the-gdpr-heres-how-it-works)
- [MetricStream: Are risk heatmaps really dead?](https://www.metricstream.com/blog/are-risk-heatmaps-really-dead.html)
- [ISACA: What is a risk heat map](https://www.isaca.org/resources/news-and-trends/isaca-now-blog/2022/what-is-a-risk-heat-map-and-how-can-it-help-your-risk-management-strategy)
