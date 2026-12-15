# Areas

The pages around the tools. Technology common to all of them is described in the
[overview](README.md#how-daily-is-built).

## Start page and tool catalogue

**Business need.** A DPO starting the day needs to see what is due and find the right tool for what just
happened, without knowing its name.

**What it does.** The start page shows the next deadlines, open matters and gaps between registers: a processing activity with processors but no processor contract check, a required DPIA not started, no technical and organisational measures, or AI systems in use without evidenced AI training (Art. 4 AI Act). Each gap starts the missing entry, already linked to the one it belongs to. The catalogue under
Werkzeuge lists all tools by area (data protection, AI, audit; the training modules and the Schulungsnachweis live in the area Schulungen), and "Was steht an?" offers 27 everyday situations ("A data breach
happened", "Someone asks for access", "We are introducing an AI tool") that open the right tool. A
command palette (Ctrl K) searches tools, entries and provisions.

**Technology.**

- Frontend: `src/routes/+page.svelte`, `src/routes/werkzeuge/+page.svelte`, situations in
  `src/lib/tools/situations.ts`, the palette in `src/lib/ui`.
- Backend: deadlines from `/api/deadlines`; in the preview from browser storage.
- Business rules: situations with a running deadline come first; the gaps come from `src/lib/workspace/gaps.ts`, which reads every live entry of the VVT, AVV check, DSFA, TOM catalogue, AI register and training log. A new entry takes `?bezug=<field>:<id>` to point its reference field to the entry.

**Review.** ✅ Keep: the entry point.

<p><img src="img/area-start-1.jpg" width="32%" alt="Start page"> <img src="img/area-start-2.jpg" width="32%" alt="Tool catalogue"> <img src="img/area-start-3.jpg" width="32%" alt="Situations in the catalogue"></p>

## Nachrichten (news)

**Business need.** A DPO must follow authorities, courts and legislators, but reads dozens of sites.

**What it does.** One feed of titles and short excerpts from ten sources (EDPB, CJEU, BfDI, state
authorities, the EU Commission's digital strategy, BSI and the trade press), tagged by law (GDPR, AI Act, BDSG, …) and kind (fine, ruling,
guidance, …). Items can be saved as a note. With AI on, each item gets two summary lines, one for DPOs
and one for developers.

**Technology.**

- Frontend: `src/routes/nachrichten`.
- Backend: the worker fetches the feeds every 30 minutes (`src/lib/server/feed`), stores items in
  Postgres, tags them by rules and, with AI configured, summarises new items.
- Business rules: only title, excerpt and link are kept; the text stays with the source.

**Review.** ✅ Keep: a daily reason to open Daily.

<p><img src="img/area-news-1.jpg" width="32%" alt="News feed"> <img src="img/area-news-2.jpg" width="32%" alt="More news items"> <img src="img/area-news-3.jpg" width="32%" alt="News filtered by AI Act"></p>

## Normen (legal texts)

**Business need.** Advice must rest on the exact wording of the law, and tools must cite it.

**What it does.** GDPR, AI Act, Data Act, BDSG, TDDDG and BetrVG with contents, recitals, cross-links
and, for each provision, the tools that cite it. Full-text search across all laws. With AI on, a
question in plain words is answered only from the provisions Daily finds, each one linked.
In every tool, hovering or focusing a citation opens a card with the cited paragraph, number or
point under its lead-in (a range shows the titles; a bare article scrolls inside the card); a click
opens the provision in a new tab.

**Technology.**

- Frontend: `src/routes/normen`, search index loaded on demand (`/normen/suche/de.json`); citation
  cards in `src/lib/tools/_shared/Citation.svelte`, one static file per provision
  (`/normen/dsgvo/art-32.json`), cut down by `src/lib/normen/excerpt.ts`.
- Backend: texts as JSON in `src/lib/normen/data`; AI questions via `/api/ai/normen`.
- Business rules: a weekly GitHub workflow checks that the EU texts are still the versions in force
  and opens an issue when not; BDSG and TDDDG are checked locally.

**Review.** ✅ Keep: every tool's citations depend on it.

<p><img src="img/area-norms-1.jpg" width="32%" alt="Search in all laws"> <img src="img/area-norms-2.jpg" width="32%" alt="Contents of the GDPR"> <img src="img/area-norms-3.jpg" width="32%" alt="Art. 6 GDPR with citing tools"></p>

## Notizen (notes)

**Business need.** Not everything is a register entry: phone calls, ideas, a news item to follow up.

**What it does.** Free notes per organisation, linkable to entries and news items.

**Technology.** A record tool without workflow (`src/lib/notes`), stored like any entry.

**Review.** ✅ Keep. Further advice on a matter goes here, as a note on the matter.

<p><img src="img/area-notes-1.jpg" width="32%" alt="Notes list"> <img src="img/area-notes-2.jpg" width="32%" alt="New note"> <img src="img/area-deadlines-1.jpg" width="32%" alt="Deadlines"></p>

## Fristen (deadlines)

**Business need.** Data protection is full of deadlines: 72 hours for a breach, one month for a
request, review dates. Missing one is the most common avoidable failure.

**What it does.** Every deadline from every tool in one list, overdue first, with a badge in the menu
and a calendar file (ICS) to subscribe or import.

**Technology.**

- Frontend: `src/routes/fristen`.
- Backend: `/api/deadlines` gathers the deadlines each tool's `engine.ts` derives from its entries.
- Business rules: deadlines are computed, never typed in, so they follow the entry's state.

**Review.** ✅ Keep: one of Daily's main promises. The third screenshot above shows it.

## Berichte (reports)

**Business need.** A DPO reports to management at least once a year (Art. 38(3), 39(1) GDPR), and audits
need period reports.

**What it does.** A report for a period and area (all, data protection, AI, audit): entries per tool,
states, ratings, the time recorded on matters in the period (per matter, with the billable part and a
total; not in the audit report), gaps between registers, overdue and coming deadlines, saved assessments; for AI, a KI-Tests section per registered system with its acceptance criteria, how it changes, the next test (overdue in red, a warning when a changing system has none) and the guardrail and fairness runs of the period; with a free preface and outlook,
printed as PDF. With AI on, the preface can be drafted as a management summary from the figures.

**Technology.**

- Frontend: `src/routes/berichte`, composed in the browser by `src/lib/reports/compose.ts`.
- Backend: entries from the store; saved assessments from `/api/runs`; AI summary via `/api/ai/bericht`.

**Review.** ✅ Keep.

<p><img src="img/area-reports-1.jpg" width="32%" alt="Report settings"> <img src="img/area-reports-2.jpg" width="32%" alt="Report content"> <img src="img/area-organisation-1.jpg" width="32%" alt="Organisation details"></p>

## Organisation

**Business need.** Letters, lessons and prints need the organisation's name, DPO and contacts, typed
once.

**What it does.** The organisation's details (name, address, DPO, contacts for requests and breaches)
fill the placeholders in letters, lessons and prints. Backup and restore of all entries as one file.

**Technology.** `src/routes/organisation`, slots in `src/lib/organisation`; backup via `/api/backup`.

**Review.** ✅ Keep. The third screenshot of the reports row shows it.

## Meldelinks (report links for client staff)

**Business need.** A breach or a data subject's request reaches the officer late when staff do not know
whom to tell, and the 72 hours run from the moment the controller knows.

**What it does.** An owner creates a link per client and place it is published (intranet, notice
board). Behind `/melden/<token>` the client's staff, without an account, report a data breach, a request
of a data subject or a question, in plain words. Each report becomes an entry of that client: a
Datenpanne with its 72-hour deadline running from when it was noticed, a Betroffenenanfrage with its
month, or a Vorgang with the next number; the reporter, contact and link are named in the text. The
owners get an email that names client, kind and deadline but nothing of the report, with a link that
switches to the client and opens the entry. The page shows nothing of Daily but the client's name; a
switched-off link stops taking reports.

**Technology.** `src/routes/melden/[token]` (no app navigation, `noindex`, `no-referrer`),
`src/routes/(app)/meldelinks`, `src/lib/intake` (reading the form, the entry it becomes, the email),
`src/lib/server/intake`. Links sit in `intake_links` under row-level security; the public page finds a
token only through the database function `intake_link_for`, which returns the organisation and the
names it shows. Reports are limited per sender and link in memory, and a hidden field catches scripts.

## Mandanten (clients) and Konto (account)

**Business need.** An external DPO works for many clients and must keep their data strictly apart.

**What it does.** Your own organisation plus clients; create them, switch between them, and (as owner)
switch AI on or off per client. With more than one organisation, the page opens with all of them at a
glance: per client what is overdue, due this week, open and missing between registers and the hours
recorded this month, the client with most overdue first, the month's hours across all clients below it, then one list of everything overdue or due this week with its client. Opening
an entry there switches to that client first. The account page exports a user's data and deletes the
account, and switches on the weekly email: on Mondays at 07:00 German time, what is overdue or due that
week and the gaps between registers, across all the user's organisations. It names deadlines by tool,
kind, date and client, never by an entry's title, which may hold a data subject's name; with nothing due
no email goes out.

**Technology.**

- Frontend: `src/routes/(app)/mandanten`, `src/routes/(app)/konto`.
- Backend: organisations and memberships with owner role in Postgres; Keycloak for sign-in; every query is
  scoped to the active organisation. The overview reads each of the user's organisations through the same
  store (`src/lib/server/overview.ts`, counted by `src/lib/workspace/clients.ts`).
- Weekly email: worded by `src/lib/workspace/digest.ts`, sent by the worker (`src/lib/server/digest.ts`)
  over SMTP with `nodemailer`; it uses `SMTP_*` or else Keycloak's `KC_SMTP_*`, and stays off without
  them. `users.weekly_digest` is opt-in; `users.digest_sent_at` keeps a restarted worker from sending
  twice.
- Not in the preview: these pages need the server, so the screenshots come from a test page.

**Review.** ✅ Keep: the base of the business model.

<p><img src="img/area-clients-1.jpg" width="32%" alt="Clients with AI off"> <img src="img/area-clients-2.jpg" width="32%" alt="Clients with AI on"> <img src="img/area-clients-3.jpg" width="32%" alt="Clients on a phone"></p>
