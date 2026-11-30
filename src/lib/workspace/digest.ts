import { formatShortDate } from '../i18n/date.js';
import type { Localized } from '../tools/types.js';
import type { Overview } from './clients.js';

/** the most deadlines one email lists; the rest are counted */
const LIMIT = 20;

export type DigestInput = {
	overview: Overview;
	name: string;
	locale: string;
	/** the address of Daily, e.g. `https://daily.example.de`, for the links */
	origin: string;
	now: Date;
	toolName: (slug: string) => Localized | undefined;
};

export type Digest = { subject: string; text: string };

/** a count with its noun in singular or plural */
const n = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;

const T = {
	de: {
		hello: (name: string) => `Guten Morgen ${name},`,
		intro: (day: string) => `das steht in Daily an (Stand ${day}):`,
		pressing: 'Überfällig und diese Woche fällig',
		overdue: 'überfällig',
		more: (n: number) => `… und ${n} weitere`,
		clients: 'Je Organisation',
		counts: (o: number, s: number, c: number, g: number) =>
			[
				o && `${o} überfällig`,
				s && `${s} diese Woche fällig`,
				c && n(c, 'offener Vorgang', 'offene Vorgänge'),
				g && n(g, 'Lücke zwischen Registern', 'Lücken zwischen Registern')
			]
				.filter(Boolean)
				.join(', '),
		open: 'Öffnen',
		privacy:
			'Diese E-Mail nennt keine Titel von Einträgen, damit keine personenbezogenen Daten aus den Registern per E-Mail gehen.',
		stop: 'Abbestellen unter Konto',
		subject: (o: number, s: number) =>
			`Daily: ${[o && `${o} überfällig`, s && `${s} diese Woche fällig`].filter(Boolean).join(', ') || 'Ihre Woche'}`
	},
	en: {
		hello: (name: string) => `Good morning ${name},`,
		intro: (day: string) => `this is what is due in Daily (as of ${day}):`,
		pressing: 'Overdue and due this week',
		overdue: 'overdue',
		more: (n: number) => `… and ${n} more`,
		clients: 'Per organisation',
		counts: (o: number, s: number, c: number, g: number) =>
			[
				o && `${o} overdue`,
				s && `${s} due this week`,
				c && n(c, 'open matter', 'open matters'),
				g && n(g, 'gap between registers', 'gaps between registers')
			]
				.filter(Boolean)
				.join(', '),
		open: 'Open',
		privacy:
			'This email names no entry titles, so no personal data from the registers goes out by email.',
		stop: 'Unsubscribe under Account',
		subject: (o: number, s: number) =>
			`Daily: ${[o && `${o} overdue`, s && `${s} due this week`].filter(Boolean).join(', ') || 'your week'}`
	}
};

/**
 * the weekly email of what is due across a user's organisations, as plain
 * text. It names deadlines by tool, kind and date, never by the entry's
 * title, which may hold a data subject's name. Returns null when nothing
 * is overdue, due this week or missing between registers: no email then.
 */
export function composeDigest(input: DigestInput): Digest | null {
	const { overview, locale, origin, now } = input;
	const t = locale === 'en' ? T.en : T.de;
	const pick = (value: Localized) => (locale === 'en' ? value.en : value.de);
	const overdue = overview.rows.reduce((sum, row) => sum + row.overdue, 0);
	const soon = overview.rows.reduce((sum, row) => sum + row.soon, 0);
	const gaps = overview.rows.reduce((sum, row) => sum + row.gaps, 0);
	if (overdue + soon + gaps === 0) return null;

	const several = overview.rows.length > 1;
	const lines = [t.hello(input.name), '', t.intro(formatShortDate(now.toISOString(), locale)), ''];

	if (overview.pressing.length > 0) {
		lines.push(t.pressing, '');
		for (const deadline of overview.pressing.slice(0, LIMIT)) {
			const tool = input.toolName(deadline.toolSlug);
			const late = deadline.dueAt < now.toISOString() ? ` (${t.overdue})` : '';
			lines.push(
				`- ${[
					formatShortDate(deadline.dueAt, locale),
					several ? deadline.organisationName : null,
					`${tool ? `${pick(tool)}: ` : ''}${pick(deadline.label)}${late}`
				]
					.filter(Boolean)
					.join(' · ')}`
			);
		}
		if (overview.pressing.length > LIMIT) lines.push(t.more(overview.pressing.length - LIMIT));
		lines.push('');
	}

	const busy = overview.rows.filter((row) => row.overdue + row.soon + row.cases + row.gaps > 0);
	if (busy.length > 0) {
		lines.push(t.clients, '');
		for (const row of busy) {
			lines.push(`- ${row.name}: ${t.counts(row.overdue, row.soon, row.cases, row.gaps)}`);
		}
		lines.push('');
	}

	const base = origin.replace(/\/$/, '');
	const prefix = locale === 'en' ? '/en' : '';
	lines.push(
		`${t.open}: ${base}${prefix}${several ? '/mandanten' : '/'}`,
		'',
		'-- ',
		t.privacy,
		`${t.stop}: ${base}${prefix}/konto`
	);
	return { subject: t.subject(overdue, soon), text: lines.join('\n') };
}
