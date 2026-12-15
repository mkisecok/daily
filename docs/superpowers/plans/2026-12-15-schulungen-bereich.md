# Schulungen: an area of its own

Written 2026-12-15 against `main` at `fe884d7`. It plans moving the four training modules out of the
tool catalogue into an area **Schulungen**, with planned sessions, sessions that combine modules,
and slides for one department generated from the organisation's own registers. It follows
[the Schulung plan of 16 Nov](2026-11-16-schulung.md) and is meant to work without the conversation
it came from.

The owner approved two prototypes, which are the reference for every screen below:

- `.claude/vorschau/schulungen-bereich-vorschau.html`: the area overview and planning a session
- `.claude/vorschau/schulung-fachbereich-vorschau.html`: picking a department, the two generated
  slides and the pre-filled record

## 1. Why

A DSB plans, holds and records trainings as one task. Daily splits it today: the lessons are tools
under Werkzeuge, and the Schulungsnachweis that records the session is a register in another place.
A lesson is not a tool either. It has nothing to fill in, nothing to save and no result. Counting
the four lessons as tools pads the catalogue, which goes against the rule that only tools carrying
real daily work belong there.

Two things are missing besides:

- **The seminar for colleagues.** A session often combines several modules, such as new joiners
  getting Grundlagen and KI together. Today each module is presented and recorded on its own.
- **Content for the department in the room.** Art. 4 KI-VO asks for AI literacy that fits people's
  knowledge and the context they use AI in. The Commission's AI literacy Q&A (May 2025) says that
  asking staff to read the instructions for use is not enough. For data protection, practice agrees
  that training only helps if it covers the department's own processing. The VVT
  (`fachbereich`) and the KI-Register (`abteilung`) already hold that content for each department.

## 2. Owner's decisions (15 Dec 2026)

| Question               | Decision                                                                                                                       |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| Where trainings live   | Their own area "Schulungen" in the sidebar, between Werkzeuge and Normen. The lessons leave the tool catalogue.                |
| What the area is about | Sessions, planned and held. Modules are material you pick for a session.                                                       |
| Department content     | Generated from the VVT and the KI-Register for a department chosen when planning or presenting. The module's text stays fixed. |
| Editing modules        | Still not possible (unchanged from 16 Nov). No slide editor, no editable PowerPoint export.                                    |
| PDF export of slides   | Open; to be decided separately (section 9).                                                                                    |

## 3. Data: a planned session is a Schulungsnachweis entry

No new register. A planned session is a Schulungsnachweis entry whose date is still to come. It
becomes evidence once it has been held. This keeps one list, one set of deadlines and one place in
backups, reports and CSV export.

Records are stored as JSONB for each tool (`records.data`), so the new fields need no database
migration. The definition's `version` goes from 1 to 2.

New fields in `schulungsnachweis/definition.ts`, section `schulung`:

| Field     | Type        | Purpose                                                                                                                                             |
| --------- | ----------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `status`  | select      | `geplant` or `gehalten`. Defaults to `gehalten`, so every existing entry and every entry made by hand stays as it is.                               |
| `uhrzeit` | text        | Start time of a planned session, `hh:mm`. Optional.                                                                                                 |
| `module`  | multiselect | The lessons of the session, in order (slugs of `schulung-*`). Options come from the lesson registry, so a new module appears without a change here. |
| `bereich` | text        | The department the session is for, as written in the VVT or KI-Register. Empty means all staff.                                                     |

How they relate to the fields that exist today:

- `themen` stays the field that counts. When modules are chosen, it is filled from each lesson's
  `topic`, plus `fachbereich` if a VVT slide was shown and `ki` if a KI-Register slide was shown.
  You can still edit it.
- `zielgruppe` stays free text. Planning fills it with the lessons' audience and the department, as
  the prototype shows.
- `notizen` keeps the line naming each module and its version that `lessonEntry` writes today. For
  a session with a department it adds a line: "dazu 4 Verarbeitungen und 2 KI-Werkzeuge des Bereichs
  Personal, Stand 15.12.2026". This records what was shown without copying the register rows into
  the evidence.

Rules in the engine (`schulungsnachweis/engine.ts`):

- **A planned session gets one deadline:** `kind: 'termin'`, due at the date and time, so it shows
  under Fristen and on Heute. The `wiederholung` deadline only applies to held sessions.
- **No assessment notes for planned sessions.** Notes such as "no evidence" or "breaches not covered"
  only make sense once the session has taken place.
- **Marking a session as held** is an ordinary save with `status: gehalten`. The form then asks for
  `anzahl`, `teilnehmende` and `nachweis` as it does today. It is not a workflow, so no transition
  table is needed.

`lessonEntry(slug, locale)` becomes `sessionEntry({ modules, bereich, counts }, locale)` and builds
the entry for one or more modules. The old single-module call stays as a thin wrapper until the
routes are moved (step 4).

## 4. Department slides

A pure function in `src/lib/tools/lesson-department.ts`:

```ts
type DepartmentSlides = {
	processing: { name: string; data: string; recipients: string; keep: string; special: boolean }[];
	ai: { name: string; use: 'erlaubt' | 'warten' | 'nicht'; note: string }[];
};

function departmentSlides(
	bereich: string,
	vvt: StoredRecord[],
	ki: StoredRecord[]
): DepartmentSlides;
function departments(
	vvt: StoredRecord[],
	ki: StoredRecord[]
): { name: string; vvt: number; ki: number }[];
```

- **Matching names.** `fachbereich` and `abteilung` are free text. Two values count as the same
  department if they are equal after trimming, collapsing spaces and ignoring case. The name shown is
  the most frequent spelling. There is no fixed list of departments and no list of synonyms
  ("Personal" and "HR" stay two departments). The VVT and KI-Register forms get suggestions from
  existing values while typing, so new entries match.
- **Processing slide.** It shows VVT entries of the department that are not archived, at most six on
  a slide. Entries with Art. 9 data come first, then the rest by name. The full list goes on the
  handout. Columns: `bezeichnung`; `datenkategorien` as labels; `empfaenger`; `loeschfristen` (first
  line). If the deletion period is empty, the row shows "Frist fehlt" in amber instead of hiding the
  gap. `special` is true when `datenkategorien` contains `art9`.
- **AI slide.** It shows KI-Register entries of the department, except those with `status:
ausser_betrieb`. The label comes from the register's own values, and the register has no separate
  approval field:
  - `risikoklasse: verboten` → "nicht verwenden" (red), whatever the status
  - `status: aktiv` → "im Einsatz" (green)
  - `status: geplant` or `pruefung` → "in Prüfung, noch nicht verwenden" (amber)
  - `risikoklasse: hochriskant` adds a small label "Hochrisiko" with the citation, because people who
    oversee such systems need the competence expressly (Art. 26 Abs. 2 KI-VO).

  The prototype says "freigegeben"; the build uses "im Einsatz", which is what the register records.
  The note under each tool comes from `zweck`. The closing line "Was hier nicht steht, ist nicht freigegeben" is
  fixed lesson text with a citation, not register data.

- **Where they go.** The processing slide follows the Grundlagen slide "Nur im Rahmen der eigenen
  Aufgaben". If Grundlagen is not part of the session, it comes first. The AI slide follows the last
  slide of KI im Arbeitsalltag. If that module is not part of the session, the AI slide is left out
  and the session counts no `ki` topic.
- **No department or no entries.** No extra slides, and the planning view says so, as the prototype
  does.

Where the data comes from: the slide view loads in the browser (`ssr = false`), so it reads
`getStore().list('vvt')` and `getStore().list('ki-register')` the same way it loads the
organisation's details today. That works in the full app and in the public preview. What the slides
show is computed when the session is presented, and the record notes say how many rows were shown
and on which date.

## 5. Screens and routes

| Route                      | What                                                                                                                                                                                           |
| -------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/schulungen`              | Overview as in the prototype: what is due (sentences), Geplant, Gehalten (last three, link to all), Module.                                                                                    |
| `/schulungen/planen`       | New session: title, date, time, format, department chips with counts, modules with minutes, outline with total time and topics. Save creates a Schulungsnachweis entry with `status: geplant`. |
| `/schulungen/[id]/vortrag` | Presents a session: all modules in order with the department slides, one quiz after each module, and at the end "Als gehalten erfassen", which opens the entry.                                |
| `/schulungen/[id]/liste`   | Printable attendance list: organisation, title, date, modules and their versions, department, empty rows for name, department and signature. Uses the print layout in `src/lib/print/`.        |
| `/schulungen/modul/[slug]` | One module on its own: overview, handout, and a "Vortragen" link that presents it without a session (today's `/werkzeuge/[slug]`).                                                             |

What "due" means on the overview, computed from existing data:

1. Open `wiederholung` deadlines of held sessions, labelled by the session's `bereich` or title.
2. A department that has entries in the KI-Register but no held session with topic `ki` in the last
   24 months. Text: "Vertrieb nutzt 2 KI-Werkzeuge, hat aber noch keine Schulung zur KI-Kompetenz
   (Art. 4 KI-VO)."
3. Held sessions with `nachweis` set to `keiner` or empty, shown in that row as "Teilnahme ohne
   Nachweis", not in the "due" box.

No more rules than these three. No counts or charts on the overview (see the warm look in
`docs/design/2026-12-01-warm-look.md`).

**Moving out of the catalogue**

- Add `src/lib/ui/nav.ts`: a "Schulungen" entry with the icon `graduation` (add it to `src/lib/ui/icons.ts`).
  It is visible without signing in, like Werkzeuge, because the modules work without records. The
  planned and held sessions need records, so without them the overview shows only Module.
- Drop `'schulung'` from `categories` in `registry.ts` and filter lessons out of `listedTools`
  (`getLesson(tool.slug)`). The manifests stay, because their `legalBasis`, `version`, review and
  Rechtsstand checks run on them.
- Redirect `/werkzeuge/schulung-*` and `/werkzeuge/schulung-*/vortrag` to `/schulungen/modul/*`
  with 301 (`+page.server.ts` / `+page.ts` per route; static builds need the redirect pages to be
  prerendered).
- The Schulungsnachweis stays a record tool, but it no longer appears under Werkzeuge. Its list at
  `/werkzeuge/schulungsnachweis/eintraege` keeps working for links and backups. The overview's "Alle
  Nachweise" link points there.
- The command palette finds the area, the modules and "Schulung planen".
- Reports: `src/lib/reports/compose.ts` maps report kinds to categories. Keep the Schulungsnachweis
  in the Datenschutz and Gesamt reports by tool slug instead of category `schulung`.
- `docs/features/schulung.md`: the four lessons move from the tool count to a short "Schulungen"
  section. The catalogue has four tools fewer; in `docs/features/README.md` the line "Training
  tools (4)" becomes a link to the area.

## 6. Order of work

Each step ends green and with screenshots for the owner before merging.

1. **Data.** Add `status`, `uhrzeit`, `module` and `bereich`, bump the definition version, add the
   `termin` deadline and the planned-session rule in the engine, and add `sessionEntry`. Unit tests
   in `engine.spec.ts` and `lesson-entry.spec.ts`. Nothing visible changes.
2. **Department slides.** Add `lesson-department.ts` with `departments` and `departmentSlides`, and
   unit tests for matching names, ordering, the limit of six, "Frist fehlt" and empty departments.
   Add the suggestions to the VVT and KI-Register forms.
3. **Area and overview.** Add `/schulungen`, the nav entry, the overview and `/schulungen/modul/[slug]`.
   The lessons stay in the catalogue for this step, so nothing disappears before its new place
   exists.
4. **Planning and presenting a session.** Add `/schulungen/planen`, `/schulungen/[id]/vortrag` (built
   from today's slide view, extracted into a component that both routes use) and the attendance list.
5. **Leaving the catalogue.** Remove the lessons from `listedTools` and `categories`, add the
   redirects, and update the reports mapping, the command palette, the docs and screenshots.

Steps 1 and 2 can be built in either order. Step 5 comes last.

## 7. Tests

- Unit tests: `engine.spec.ts` (deadlines and notes for planned and held sessions),
  `lesson-entry.spec.ts` (`sessionEntry` with one and with several modules, with and without a
  department), `lesson-department.spec.ts`.
- `lessons.spec.ts`: lessons no longer have a catalogue category; every lesson is reachable at
  `/schulungen/modul/[slug]`.
- e2e in the preview (`lesson.preview.e2e.ts`, `print.preview.e2e.ts`, a new
  `schulungen.preview.e2e.ts`): plan a session for "Personal" with two modules, present it to the
  end, the department slides appear in the right places, mark it as held, and the entry has the
  right topics, notes and repetition deadline. Old `/werkzeuge/schulung-*` links redirect.
- Accessibility: department chips and module checkboxes work with the keyboard and have labels; the
  presenter's keyboard shortcuts still work.

## 8. Not in scope

- Editing module text, or your own slides inside Daily.
- An editable PowerPoint export.
- Tracking per person (who passed which quiz), e-learning, reminder emails to participants.
- Training topics outside data protection and AI, such as IT security in general.
- A fixed list of departments or a synonym list.

## 9. Open questions

- **PDF export of a session's slides** (including the department slides, with version and date on
  every page), for the client's projector, offline use and sending to participants. Not part of
  this plan until the owner decides.
- **Approval in the KI-Register.** The register records whether a system is in use, not whether a
  department may use it. If "im Einsatz" is not enough for the slide, an approval field belongs in
  the KI-Register or the KI-Nutzungsrichtlinie, not in this plan.
- **The 24 months** in the AI literacy rule match the usual 12 to 24 month repetition. Confirm with
  the owner before step 3.
