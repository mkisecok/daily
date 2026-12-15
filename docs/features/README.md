# Daily features

Daily is a workspace for data protection and AI compliance work: registers, assessments, workflows with
deadlines, training and the legal texts, kept per organisation and per client. This folder documents
every feature: what business need it answers, what you put in, what you get out, how it works and
which technology carries it. Each tool has three screenshots from the public preview.

- [Areas](areas.md): start page, catalogue, news, norms, notes, deadlines, reports, organisation,
  report links for client staff, clients, account
- [Data protection tools](datenschutz.md) (26)
- [AI governance tools](ki.md) (9)
- [Audit tools](audit.md) (5)
- [Schulungen](schulung.md): the training modules, an area of its own outside the tool catalogue
- [AI features across tools](#ai-features)
- [Tool review: keep, merge or delete](review.md)
- [Deployment status](#deployment-status)

## How Daily is built

| Layer          | Technology                                                                                                                                                                                                                                                                                     | Where                                                   |
| -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| Frontend       | SvelteKit 3 with Svelte 5 runes, TypeScript, Paraglide i18n (German and English), own CSS with light and dark theme                                                                                                                                                                            | `src/routes`, `src/lib/ui`, `messages/`                 |
| Records        | One generic record engine for all registers and workflows: a tool declares sections, fields, workflow and example; Daily draws the form, view, list, print and history                                                                                                                         | `src/lib/records`, `src/lib/tools/<tool>/definition.ts` |
| Business rules | Pure TypeScript per tool: `engine.ts` rates an entry or a questionnaire (verdict, reasons, notes, legal citations) and derives deadlines; questionnaires are JSON catalogues                                                                                                                   | `src/lib/tools/<tool>/`                                 |
| Legal texts    | GDPR, AI Act, Data Act, BDSG, TDDDG and BetrVG as structured JSON with cross-references; every citation in a tool links to its text; a weekly job checks the EU texts are current                                                                                                              | `src/lib/normen`, `.github/workflows/rechtsstand.yml`   |
| Backend        | SvelteKit server routes (`/api/records`, `/api/deadlines`, `/api/runs`, `/api/backup`, `/api/ai/*`), Postgres 17 with Drizzle, Keycloak (OIDC) for sign-in, organisations and clients with roles; clients kept apart by row-level security, the app connecting as a role that cannot bypass it | `src/routes/api`, `src/lib/server`, `drizzle/`          |
| Worker         | node-cron: fetches the news feeds every 30 minutes, writes AI summaries, purges old AI logs and other data nightly, sends the weekly email on Mondays                                                                                                                                          | `worker/index.ts`                                       |
| AI             | One server gateway to an OpenAI-compatible model in the EU: text is pseudonymised first, AI is off by default and switched on per client, every call is logged without its text                                                                                                                | `src/lib/server/ai`                                     |
| Preview        | The same app as a static build on GitHub Pages: no server, records in the browser                                                                                                                                                                                                              | `PUBLIC_PREVIEW`, `.github/workflows/pages.yml`         |
| Operations     | Docker image on GHCR, Caddy for TLS, Keycloak and Postgres in one Compose stack on a Hetzner server                                                                                                                                                                                            | `infra/`, `.github/workflows/image.yml`                 |

Tools come in five kinds, and the kind decides most of the technology. Every form of more than one
section, of a register, workflow or questionnaire, has an index of its sections (Abschnitte) beside it,
or in the action bar on narrow screens, showing how far each section is filled
(`src/lib/ui/sections`).

- **Questionnaire**: questions revealed step by step, a verdict from `engine.ts`, printable; signed-in
  users save runs, and a run can be attached to a record (for example a risk class into the AI register).
- **Register**: a list of entries of one kind, such as processing activities or processors. A register
  can be filled from a client's existing Excel or CSV list (Importieren): Daily matches columns to fields
  by name, shows for every row what it creates and what it leaves out (unknown choices, missing required
  fields, titles already there), and creates nothing before the person confirms. Nothing is overwritten
  (`src/lib/records/import.ts`, read with `read-excel-file` in the browser).
- **Evidence (Nachweise)**: every entry of a register or workflow takes files as evidence: a signed
  contract, an approval, a screenshot, an email. PDF, images, Office, OpenDocument and text files up to
  10 MB, at most 50 per entry. The type is decided by the extension and confirmed by the file's first
  bytes; Daily serves a file only as a download with that type, never as a page. On the server the bytes
  sit in Postgres (`record_files`) under the same row-level security as the entries, with a SHA-256
  checksum; filing and removing are part of the entry's history. In the preview files stay in the
  browser's IndexedDB and are not part of the backup (`src/lib/files`, `src/lib/server/files.ts`).
- **Workflow**: a register whose entries move through states with checked transitions and deadlines,
  such as a breach from discovery to notification.
- **Lesson**: a training session with slides, handout and quiz, filled with the organisation's details.
- **Utility**: a page that runs in the browser, such as the pseudonymiser.

## AI features

All AI features stay off until a model is configured (`AI_URL`, `AI_MODEL`, `AI_KEY`) and an owner
switches AI on for a client under Mandanten. The rules behind all of them:

1. AI never decides. Ratings, risk levels, deadlines and verdicts come from the engines; the model only
   words, reads or gives a second opinion.
2. A person takes over every suggestion; nothing is saved without the form being saved.
3. Text is pseudonymised before it leaves Daily, and placeholders the model invents are flagged.
4. Answers cite their source: quotes are looked up in the document, provisions must be among those
   Daily found.

| Where                          | What the AI does                                               | Guard                                                                                |
| ------------------------------ | -------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| News                           | Two lines per item, one for DPOs and one for developers        | Only title and excerpt go in; marked as AI summary                                   |
| AVV-Prüfung                    | Reads a processor contract into the checklist                  | Every point needs a quote found in the contract                                      |
| KI-Register                    | Reads a vendor description into the entry                      | Every value needs a quote found in the text; role and risk class are never suggested |
| Datenpanne, Betroffenenanfrage | Drafts the letter to the people affected, replies and refusals | Daily writes contact, rights and remedies itself                                     |
| DSFA                           | Words the risk and the reasons for the rating                  | The level comes from the DSK matrix and is given as a fact                           |
| Feststellungen                 | Words the finding, proposes a corrective action                | Grading stays with the auditor                                                       |
| Berichte                       | Drafts the preface as a management summary                     | Only counts go in, no entry titles                                                   |
| Normen                         | Answers a question from the provisions Daily found             | No citation, no answer; uncited articles are flagged                                 |
| Guardrail-Test                 | Second opinion on whether a reply refused                      | Only a person's click changes a result                                               |

## Deployment status

As of 30 November 2026:

- The public preview runs on GitHub Pages: <https://mkisecok.github.io/daily/>.
- The production site **dai-ly.de is not live**. The domain is registered but has no DNS record, and
  no server runs the Compose stack yet.
- What is missing before go-live is tracked in GitHub issues:
  - mkisecok/daily#153: the production server, DNS and `/opt/daily/.env`
  - mkisecok/daily#154: encrypted backups with 30-day rotation
  - mkisecok/daily#155: outgoing mail for Keycloak
  - mkisecok/daily#156: the EU AI endpoint and a test of each AI feature
  - mkisecok/daily#11: operator details in the privacy notice and imprint
- Every tool is `beta`: none has had the legal review described in [legal-review.md](../legal-review.md).

## Refreshing the screenshots

```bash
pnpm docs:shots
```

It builds the static preview, serves it on port 4175 and runs `scripts/feature-shots.ts`, which opens
every active tool with its example and writes three JPEGs per tool to `docs/features/img`. For one tool,
add `-g <slug>`. The Mandanten screenshots come from `docs/design/ai-foundation`, because that page
needs a server.
