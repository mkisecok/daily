import type { Deadline, StoredRecord } from '../records/types.js';
import { berlinMonth, inPeriod, totals, type Totals } from '../time/time.js';
import type { Gap } from './gaps.js';
import { dueNow } from './today.js';

/**
 * what is due across all of a user's organisations, for an external DPO
 * with many clients: per client the overdue and this week's deadlines, the
 * open cases, the gaps between registers and the time recorded this month,
 * and one list of everything pressing with the client it belongs to. Pure; the server gathers the input.
 */

export type ClientInput = {
	id: string;
	name: string;
	kind: 'eigene' | 'mandant';
	deadlines: Deadline[];
	cases: StoredRecord[];
	gaps: Gap[];
	/** the client's time entries; only this month's count */
	time: StoredRecord[];
};

export type ClientRow = {
	id: string;
	name: string;
	kind: 'eigene' | 'mandant';
	overdue: number;
	soon: number;
	cases: number;
	gaps: number;
	/** time recorded this month */
	time: Totals;
};

export type PressingDeadline = Deadline & { organisationId: string; organisationName: string };

export type Overview = {
	rows: ClientRow[];
	pressing: PressingDeadline[];
	/** `YYYY-MM` in German time, and all clients' time in it */
	month: string;
	time: Totals;
};

export function overview(clients: ClientInput[], now: Date, days = 7): Overview {
	const rows: ClientRow[] = [];
	const pressing: PressingDeadline[] = [];
	const month = berlinMonth(now);
	for (const client of clients) {
		const due = dueNow(client.deadlines, now, days);
		rows.push({
			id: client.id,
			name: client.name,
			kind: client.kind,
			overdue: due.overdue.length,
			soon: due.soon.length,
			cases: client.cases.length,
			gaps: client.gaps.length,
			time: totals(inPeriod(client.time, `${month}-01`, `${month}-31`))
		});
		for (const deadline of [...due.overdue, ...due.soon]) {
			pressing.push({ ...deadline, organisationId: client.id, organisationName: client.name });
		}
	}
	// the client with most overdue first, then most due this week; the own organisation leads a tie
	rows.sort(
		(a, b) =>
			b.overdue - a.overdue ||
			b.soon - a.soon ||
			Number(b.kind === 'eigene') - Number(a.kind === 'eigene')
	);
	pressing.sort((a, b) => a.dueAt.localeCompare(b.dueAt));
	const time = rows.reduce(
		(sum, row) => ({
			minutes: sum.minutes + row.time.minutes,
			billable: sum.billable + row.time.billable
		}),
		{ minutes: 0, billable: 0 }
	);
	return { rows, pressing, month, time };
}

/** a path inside Daily to go to after switching; anything else falls back to the start page */
export function safeTarget(value: unknown): string {
	if (typeof value !== 'string') return '/';
	return value.startsWith('/') && !value.startsWith('//') && !value.includes('\\') ? value : '/';
}
