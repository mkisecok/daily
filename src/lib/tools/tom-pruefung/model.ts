import { checkStatus, type CheckStatus } from '../../records/checks.js';
import type { RecordData } from '../../records/types.js';
import type { Localized } from '../types.js';
import { adviceId, OWN_SLOTS, ownId, ownTextId, questionId } from './definition.js';
import { groupTitle, questionText } from './questions.en.js';
import { SECTIONS, type Section } from './questions.js';

/** an answer as counted; `offen` for a question not answered yet */
export type Answer = CheckStatus | 'offen';
export const ANSWERS: Answer[] = ['ja', 'teilweise', 'nein', 'entfaellt', 'offen'];

/** one question of an entry as asked: from the source or written by the user */
export type Item = {
	/** the answer field */
	id: string;
	ref: string;
	/** own questions read the same in both languages */
	text: Localized;
	/** the numbered sub-area, e.g. `101`; `eigene` for own questions */
	group: string;
	own: boolean;
	changed: boolean;
	answer: Answer;
};

export type Tally = Record<Answer, number> & {
	total: number;
	/** answered yes, partly or no; not applicable and open ones are left out */
	rated: number;
	/** share of rated questions met, 0–1; null while none is rated */
	rate: number | null;
};

/** the target fulfilment of an entry in percent; 80 when not set */
export function target(data: RecordData): number {
	const value = data.ziel;
	return typeof value === 'number' && value >= 0 && value <= 100 ? value : 80;
}

const answer = (data: RecordData, id: string): Answer => checkStatus(data[id]) ?? 'offen';

/** the own questions of a section whose wording is written, numbered after the section, e.g. `01-E1` */
export function ownItems(section: Section, data: RecordData): Item[] {
	return Array.from({ length: OWN_SLOTS }, (_, index) => index + 1).flatMap((n) => {
		const text = data[ownTextId(section.id, n)];
		if (typeof text !== 'string' || !text.trim()) return [];
		const id = ownId(section.id, n);
		return [
			{
				id,
				ref: `${section.id}-E${n}`,
				text: { de: text.trim(), en: text.trim() },
				group: 'eigene',
				own: true,
				changed: false,
				answer: answer(data, id)
			}
		];
	});
}

/** every question of a section as the entry asks it: the source ones, then the user's own */
export function items(section: Section, data: RecordData): Item[] {
	const source = section.groups.flatMap((group) =>
		group.questions.map((question) => {
			const id = questionId(question.ref);
			return {
				id,
				ref: question.ref,
				text: questionText(question),
				group: group.ref,
				own: false,
				changed: question.changed === true,
				answer: answer(data, id)
			};
		})
	);
	return [...source, ...ownItems(section, data)];
}

export function tally(list: Item[]): Tally {
	const count: Record<Answer, number> = { ja: 0, teilweise: 0, nein: 0, entfaellt: 0, offen: 0 };
	for (const item of list) count[item.answer] += 1;
	const rated = count.ja + count.teilweise + count.nein;
	return { ...count, total: list.length, rated, rate: rated ? count.ja / rated : null };
}

/** a percentage as shown, e.g. `72 %`; a dash while nothing is rated */
export const percent = (rate: number | null) =>
	rate === null ? '–' : `${Math.round(rate * 100)} %`;

/** each section with its questions and their count */
export function sectionStats(data: RecordData) {
	return SECTIONS.map((section) => {
		const list = items(section, data);
		return { section, items: list, tally: tally(list) };
	});
}

/** each numbered sub-area of each section with its count; own questions form one more */
export function groupStats(data: RecordData) {
	return sectionStats(data).flatMap(({ section, items: list }) => {
		const groups = section.groups.map((group) => ({
			section,
			ref: group.ref,
			title: groupTitle(group),
			tally: tally(list.filter((item) => item.group === group.ref))
		}));
		const own = list.filter((item) => item.own);
		return own.length > 0
			? [
					...groups,
					{
						section,
						ref: `${section.id}-E`,
						title: { de: 'Eigene Fragen', en: 'Own questions' },
						tally: tally(own)
					}
				]
			: groups;
	});
}

/** answers still to turn into yes before the rate reaches the target; 0 once it does */
export function toTarget(count: Tally, goal: number): number {
	return Math.max(0, Math.ceil((goal / 100) * count.rated - count.ja - 1e-9));
}

/** the rate reached if every partly answer were met */
export const reachable = (count: Tally) =>
	count.rated ? (count.ja + count.teilweise) / count.rated : null;

/** a question as the evaluation shows it, with where it sits and what the reviewer wrote */
export type Entry = Item & {
	section: Section;
	/** the sub-area as counted, e.g. `101`, or `01-E` for the own questions */
	area: string;
	areaTitle: Localized;
	note: string;
	/** ISO date, empty when none is set */
	due: string;
};

export type AreaStats = {
	section: Section;
	ref: string;
	title: Localized;
	entries: Entry[];
	tally: Tally;
};

export type SectionStats = {
	section: Section;
	entries: Entry[];
	tally: Tally;
	advice: string;
	areas: AreaStats[];
};

const written = (data: RecordData, id: string) => {
	const value = data[id];
	return typeof value === 'string' ? value.trim() : '';
};

/** the whole review as the evaluation reads it: sections, their sub-areas and every question */
export function review(data: RecordData): SectionStats[] {
	return SECTIONS.map((section) => {
		const own: Localized = { de: 'Eigene Fragen', en: 'Own questions' };
		const entries: Entry[] = items(section, data).map((item) => {
			const group = section.groups.find((g) => g.ref === item.group);
			return {
				...item,
				section,
				area: item.own ? `${section.id}-E` : item.group,
				areaTitle: group ? groupTitle(group) : own,
				note: written(data, `${item.id}_notiz`),
				due: written(data, `${item.id}_frist`)
			};
		});
		const refs = [...new Set(entries.map((entry) => entry.area))];
		const areas = refs.map((ref) => {
			const list = entries.filter((entry) => entry.area === ref);
			return { section, ref, title: list[0]!.areaTitle, entries: list, tally: tally(list) };
		});
		return {
			section,
			entries,
			tally: tally(entries),
			advice: written(data, adviceId(section.id)),
			areas
		};
	});
}

/** the review as it would stand with these questions met; every rate is counted anew */
export function withMet(sections: SectionStats[], refs: string[]): SectionStats[] {
	const met = (entry: Entry): Entry =>
		refs.includes(entry.ref) ? { ...entry, answer: 'ja' } : entry;
	const counted = <T extends SectionStats | AreaStats>(stats: T): T => {
		const entries = stats.entries.map(met);
		return { ...stats, entries, tally: tally(entries) };
	};
	return sections.map((stats) => ({ ...counted(stats), areas: stats.areas.map(counted) }));
}
