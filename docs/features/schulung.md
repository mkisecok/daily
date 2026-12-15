# Schulungen

4 training modules. They live in the area Schulungen (`/schulungen`), not in the tool catalogue: a module has no input or result, and the DSB plans, gives and records a session as one task. Each module has its page at `/schulungen/modul/<slug>`; the old addresses `/werkzeuge/<slug>` redirect there. The Schulungsnachweis that records the sessions is described among the [data protection tools](datenschutz.md#schulungsnachweis) and no longer listed in the catalogue either. Screenshots come from the public preview; see [the overview](README.md) for how Daily is built and how to refresh them.

| Tool                                                                | Kind   | Review  |
| ------------------------------------------------------------------- | ------ | ------- |
| [Datenschutz-Grundlagen](#datenschutz-grundlagen)                   | Lesson | ✅ Keep |
| [Datenpannen erkennen und melden](#datenpannen-erkennen-und-melden) | Lesson | ✅ Keep |
| [KI im Arbeitsalltag](#ki-im-arbeitsalltag)                         | Lesson | ✅ Keep |
| [Anfragen Betroffener erkennen](#anfragen-betroffener-erkennen)     | Lesson | ✅ Keep |

## Datenschutz-Grundlagen

`schulung-grundlagen` · Lesson · beta · **✅ Keep**

**Business need.** New staff must be instructed on data protection; the lesson gives a ready 30-minute session with handout.

**What it does.** Briefing for new colleagues, just under 30 minutes: data protection as a fundamental right, personal data, the GDPR principles, deleting by the deletion concept, only within one’s own tasks, workplace, passwords, e-mail, spotting and reporting phishing, and where requests, breaches and questions go.

**Audience and length.** New colleagues, about 28 minutes.

**Technology.**

- Frontend: lesson overview, slide view for presenting (`/vortrag`), printable handout.
- Backend: none needed; content is static and fills in the organisation’s details (DPO, contacts).
- Business rules: content and quiz in `src/lib/tools/schulung-grundlagen/`.

**Legal basis.** GRCh Art. 8, DSGVO Art. 5, DSGVO Art. 17 Abs. 1, DSGVO Art. 32 Abs. 4, DSGVO Art. 39 Abs. 1 lit. b.

**Review.** Training is a recurring billable service.

<p><img src="img/schulung-grundlagen-1.jpg" width="32%" alt="Datenschutz-Grundlagen, screenshot 1"> <img src="img/schulung-grundlagen-2.jpg" width="32%" alt="Datenschutz-Grundlagen, screenshot 2"> <img src="img/schulung-grundlagen-3.jpg" width="32%" alt="Datenschutz-Grundlagen, screenshot 3"></p>

## Datenpannen erkennen und melden

`schulung-datenpanne` · Lesson · beta · **✅ Keep**

**Business need.** Staff must recognise and report breaches fast, or the 72 hours are lost.

**What it does.** Briefing for all staff, about 20 minutes: what a data breach is, everyday examples, why even a suspicion is reported, the organisation’s reporting channel, the 72 hours and what happens next. To present and as a handout.

**Audience and length.** All staff, about 20 minutes.

**Technology.**

- Frontend: lesson overview, slide view for presenting (`/vortrag`), printable handout.
- Backend: none needed; content is static and fills in the organisation’s details (DPO, contacts).
- Business rules: content and quiz in `src/lib/tools/schulung-datenpanne/`.

**Legal basis.** DSGVO Art. 4 Nr. 12, DSGVO Art. 33.

**Review.** Short, high-value lesson.

<p><img src="img/schulung-datenpanne-1.jpg" width="32%" alt="Datenpannen erkennen und melden, screenshot 1"> <img src="img/schulung-datenpanne-2.jpg" width="32%" alt="Datenpannen erkennen und melden, screenshot 2"> <img src="img/schulung-datenpanne-3.jpg" width="32%" alt="Datenpannen erkennen und melden, screenshot 3"></p>

## KI im Arbeitsalltag

`schulung-ki` · Lesson · beta · **✅ Keep**

**Business need.** Art. 4 AI Act requires AI literacy of staff since 2 February 2025.

**What it does.** Briefing on AI literacy under Art. 4 AI Act, about 20 minutes: what AI can and cannot do, approved tools, what stays out of AI, checking results (the same question can give a different answer each time), instructions hidden in outside texts, decisions about people, labelling, the workplace ban on emotion recognition and where breaches go. Fills in the AI literacy part of the Schulungsnachweis.

**Audience and length.** All staff who use AI, about 20 minutes.

**Technology.**

- Frontend: lesson overview, slide view for presenting (`/vortrag`), printable handout.
- Backend: none needed; content is static and fills in the organisation’s details (DPO, contacts).
- Business rules: content and quiz in `src/lib/tools/schulung-ki/`.

**Legal basis.** KI-VO Art. 4, KI-VO Art. 5 Abs. 1 lit. f, DSGVO Art. 22.

**Review.** Legal duty; many clients still lack evidence.

<p><img src="img/schulung-ki-1.jpg" width="32%" alt="KI im Arbeitsalltag, screenshot 1"> <img src="img/schulung-ki-2.jpg" width="32%" alt="KI im Arbeitsalltag, screenshot 2"> <img src="img/schulung-ki-3.jpg" width="32%" alt="KI im Arbeitsalltag, screenshot 3"></p>

## Anfragen Betroffener erkennen

`schulung-anfragen` · Lesson · beta · **✅ Keep**

**Business need.** Front desk and service staff receive requests first and must pass them on in time.

**What it does.** Briefing for front office, customer care and HR, about 15 minutes: which rights there are, what a request looks like even without legal terms, why the deadline runs from receipt, where it goes the same day, who is asking, what not to deal with yourself, and objections to marketing.

**Audience and length.** Front office, customer care, HR and everyone in contact with outsiders, about 15 minutes.

**Technology.**

- Frontend: lesson overview, slide view for presenting (`/vortrag`), printable handout.
- Backend: none needed; content is static and fills in the organisation’s details (DPO, contacts).
- Business rules: content and quiz in `src/lib/tools/schulung-anfragen/`.

**Legal basis.** DSGVO Art. 12 Abs. 3, DSGVO Art. 15 bis 21.

**Review.** Cheap to keep; supports the request workflow.

<p><img src="img/schulung-anfragen-1.jpg" width="32%" alt="Anfragen Betroffener erkennen, screenshot 1"> <img src="img/schulung-anfragen-2.jpg" width="32%" alt="Anfragen Betroffener erkennen, screenshot 2"> <img src="img/schulung-anfragen-3.jpg" width="32%" alt="Anfragen Betroffener erkennen, screenshot 3"></p>
