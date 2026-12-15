import { addMonths } from '../records/deadlines.js';
import { nameKey } from '../records/names.js';
import type { Deadline, StoredRecord } from '../records/types.js';
import { fieldById } from '../records/validate.js';
import { text } from './i18n.js';
import { departments } from './lesson-department.js';
import { definition, isPlanned } from './schulungsnachweis/definition.js';

/** how long an AI literacy session counts for a department, in months; repetitions are usual every 12 to 24 */
export const AI_LITERACY_MONTHS = 24;

/** a repetition shows as due this many days before its date */
const DUE_AHEAD_DAYS = 30;

/** held sessions the overview lists; the register has the rest */
export const HELD_SHOWN = 3;

export type Due =
	/** a held session whose repetition is due or overdue */
	| { kind: 'wiederholung'; record: StoredRecord; dueAt: string }
	/** a department that uses AI systems but had no AI literacy session (Art. 4 KI-VO) */
	| { kind: 'ki-kompetenz'; department: string; systems: number };

export type Overview = {
	due: Due[];
	/** planned sessions, the next first */
	planned: StoredRecord[];
	/** held sessions, the latest first */
	held: StoredRecord[];
};

const date = (record: StoredRecord) =>
	typeof record.data.datum === 'string' ? record.data.datum : '';

const topics = (record: StoredRecord): string[] =>
	Array.isArray(record.data.themen) ? record.data.themen : [];

/** a held session without evidence of who took part: no list, no completion, no test */
export function lacksEvidence(record: StoredRecord): boolean {
	return !record.data.nachweis || record.data.nachweis === 'keiner';
}

/**
 * what the Schulungen area shows from the organisation's records: the
 * repetitions due within 30 days or overdue, the departments with AI systems
 * in the KI-Register but no AI literacy session in the last 24 months (a
 * session for all staff covers every department), the planned sessions and
 * the held ones. Archived entries do not count.
 */
export function overview(
	sessions: StoredRecord[],
	deadlines: Deadline[],
	vvt: StoredRecord[],
	ki: StoredRecord[],
	now = new Date()
): Overview {
	const live = sessions.filter((record) => !record.archivedAt);
	const planned = live.filter((record) => isPlanned(record.data));
	const held = live.filter((record) => !isPlanned(record.data));
	const byId = new Map(live.map((record) => [record.id, record]));

	const horizon = now.getTime() + DUE_AHEAD_DAYS * 24 * 60 * 60 * 1000;
	const repetitions: Due[] = deadlines
		.filter((deadline) => deadline.toolSlug === 'schulungsnachweis')
		.filter((deadline) => deadline.kind === 'wiederholung')
		.filter((deadline) => Date.parse(deadline.dueAt) <= horizon)
		.flatMap((deadline) => {
			const record = byId.get(deadline.recordId);
			return record ? [{ kind: 'wiederholung' as const, record, dueAt: deadline.dueAt }] : [];
		})
		.sort((a, b) => a.dueAt.localeCompare(b.dueAt));

	const since = addMonths(now.toISOString(), -AI_LITERACY_MONTHS).slice(0, 10);
	const aiSessions = held.filter(
		(record) => topics(record).includes('ki') && date(record) >= since
	);
	const coveredAll = aiSessions.some((record) => !nameKey(String(record.data.bereich ?? '')));
	const covered = new Set(aiSessions.map((record) => nameKey(String(record.data.bereich ?? ''))));
	const literacy: Due[] = coveredAll
		? []
		: departments(vvt, ki)
				.filter((department) => department.ki > 0 && !covered.has(nameKey(department.name)))
				.map((department) => ({
					kind: 'ki-kompetenz' as const,
					department: department.name,
					systems: department.ki
				}));

	return {
		due: [...repetitions, ...literacy],
		planned: planned.sort((a, b) => date(a).localeCompare(date(b))),
		held: held.sort((a, b) => date(b).localeCompare(date(a)))
	};
}

export type SessionFacts = {
	/** in person, online, e-learning; null when not given */
	form: string | null;
	people: number | null;
	topics: string[];
};

/** what a row of the overview says about a session besides its date and title */
export function sessionFacts(record: StoredRecord, locale: string): SessionFacts {
	const form = fieldById(definition, 'form');
	const formOption =
		form?.type === 'select'
			? form.options.find((option) => option.value === record.data.form)
			: undefined;
	const themen = fieldById(definition, 'themen');
	const chosen = topics(record);
	const people = record.data.anzahl;
	return {
		form: formOption ? text(formOption.label, locale) : null,
		people: typeof people === 'number' && people > 0 ? people : null,
		topics:
			themen?.type === 'multiselect'
				? themen.options
						.filter((option) => chosen.includes(option.value))
						.map((option) => text(option.label, locale))
				: []
	};
}
