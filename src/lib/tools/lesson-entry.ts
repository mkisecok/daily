import type { RecordData } from '../records/types.js';
import { text } from './i18n.js';
import { lessonTools } from './lesson-tools.js';

/** the register a session of a lesson is recorded in */
export const LESSON_REGISTER = 'schulungsnachweis';

/** today as yyyy-mm-dd in local time, the format of a date field */
const today = (now: Date) =>
	[now.getFullYear(), now.getMonth() + 1, now.getDate()]
		.map((n) => String(n).padStart(2, '0'))
		.join('-');

/** a session: the modules shown and, when it was held for one department, what its slides showed */
export type Session = {
	/** slugs of the lessons; unknown ones are left out, the rest keep the order of a session */
	modules: string[];
	/** the department as written in the registers; empty for all staff */
	bereich?: string;
	/** how many processing activities and AI systems of the department the slides showed */
	shown?: { vvt: number; ki: number };
};

/** the note line on what the department slides showed, dated so it stays true when the registers change */
function shownLine(bereich: string, shown: { vvt: number; ki: number }, locale: string, now: Date) {
	const date = new Intl.DateTimeFormat(locale === 'en' ? 'en-GB' : 'de-DE', {
		dateStyle: 'medium'
	}).format(now);
	return locale === 'en'
		? `For the department ${bereich}: ${shown.vvt} processing activities from the record of processing and ${shown.ki} AI systems from the AI system register, as of ${date}.`
		: `Für den Bereich ${bereich}: ${shown.vvt} Verarbeitungen aus dem Verzeichnis und ${shown.ki} KI-Systeme aus dem KI-Register, Stand ${date}.`;
}

/**
 * a new Schulungsnachweis entry for a session of one or more lessons:
 * title, topics, modules, date, format, audience, department, the
 * lessons' own further fields (such as the AI literacy part) and, in the
 * notes, each module and its version plus what the department slides
 * showed. Participants and evidence stay for the person recording it.
 * Null when no slug names a lesson.
 */
export function sessionEntry(
	session: Session,
	locale: string,
	now = new Date()
): RecordData | null {
	const chosen = lessonTools.filter((tool) => session.modules.includes(tool.manifest.slug));
	if (chosen.length === 0) return null;

	const bereich = session.bereich?.trim() ?? '';
	const shown =
		bereich && session.shown && session.shown.vvt + session.shown.ki > 0 ? session.shown : null;
	const names = chosen.map((tool) => text(tool.manifest.name, locale));
	const topics = [...new Set(chosen.map((tool) => tool.lesson.topic))];
	if (shown && shown.vvt > 0) topics.push('fachbereich');

	const audiences = [...new Set(chosen.map((tool) => text(tool.lesson.audience, locale)))];
	const forWhom = locale === 'en' ? ' for ' : ' für ';
	const lines = chosen.map((tool) => {
		const name = text(tool.manifest.name, locale);
		const { version, quiz } = tool.lesson;
		return locale === 'en'
			? `Training module “${name}”, version ${version}, with ${quiz.length} review questions.`
			: `Schulungsmodul „${name}“, Stand ${version}, mit ${quiz.length} Wiederholungsfragen.`;
	});
	if (shown) lines.push(shownLine(bereich, shown, locale, now));

	return {
		...Object.assign({}, ...chosen.map((tool) => tool.lesson.entry ?? {})),
		titel: names.join(', ') + (bereich ? forWhom + bereich : ''),
		themen: topics,
		module: chosen.map((tool) => tool.manifest.slug),
		datum: today(now),
		form: 'praesenz',
		zielgruppe: audiences.join('; '),
		...(bereich ? { bereich } : {}),
		notizen: lines.join('\n')
	};
}

/** a new Schulungsnachweis entry for a session of one lesson; null when the slug names no lesson */
export function lessonEntry(slug: string, locale: string, now = new Date()): RecordData | null {
	return sessionEntry({ modules: [slug] }, locale, now);
}

/** what the planning page asks for */
export type Plan = {
	modules: string[];
	bereich: string;
	/** empty: named after the modules and the department */
	titel: string;
	/** yyyy-mm-dd */
	datum: string;
	/** hh:mm, may be empty */
	uhrzeit: string;
	form: string;
};

/** a planned session as a Schulungsnachweis entry; null when no module is chosen */
export function plannedEntry(plan: Plan, locale: string, now = new Date()): RecordData | null {
	const entry = sessionEntry({ modules: plan.modules, bereich: plan.bereich }, locale, now);
	if (!entry) return null;
	return {
		...entry,
		status: 'geplant',
		titel: plan.titel.trim() || entry.titel,
		datum: plan.datum,
		...(plan.uhrzeit.trim() ? { uhrzeit: plan.uhrzeit.trim() } : {}),
		form: plan.form || entry.form
	};
}

/**
 * a planned session once it was presented: held today, and its topics and
 * notes say what the department slides showed. Participants and evidence
 * stay for the person recording it.
 */
export function heldEntry(
	data: RecordData,
	shown: { vvt: number; ki: number },
	locale: string,
	now = new Date()
): RecordData {
	const modules = Array.isArray(data.module) ? data.module : [];
	const bereich = typeof data.bereich === 'string' ? data.bereich : '';
	const fresh = sessionEntry({ modules, bereich, shown }, locale, now);
	return {
		...data,
		status: 'gehalten',
		datum: today(now),
		...(fresh ? { themen: fresh.themen, notizen: fresh.notizen } : {})
	};
}
