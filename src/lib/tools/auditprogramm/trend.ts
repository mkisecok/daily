import type { StoredRecord } from '../../records/types.js';
import { rate, sum, tally } from '../pruefkatalog/tally.js';

/** one audit in the history of an area, with the fulfilment rate of its checklists */
export interface AuditPoint {
	id: string;
	title: string;
	/** the day it was conducted, or planned for while not yet conducted */
	date: string | null;
	/** questions met out of those rated across its checklists; null while none is rated */
	rate: number | null;
}

/** how many audits back the history reaches */
const DEPTH = 5;

const str = (value: unknown) => (typeof value === 'string' && value !== '' ? value : null);

/**
 * the audit and the ones before it, oldest first, following each audit's
 * link to the previous audit of the same area. A loop of links ends the walk.
 */
export function history(
	audit: StoredRecord,
	audits: StoredRecord[],
	checklists: StoredRecord[]
): AuditPoint[] {
	const byId = new Map(audits.map((a) => [a.id, a]));
	const chain: StoredRecord[] = [];
	const seen = new Set<string>();
	for (
		let current: StoredRecord | undefined = audit;
		current && !seen.has(current.id) && chain.length < DEPTH;
		current = byId.get(str(current.data.vorheriges_audit) ?? '')
	) {
		seen.add(current.id);
		chain.push(current);
	}
	return chain.reverse().map((a) => ({
		id: a.id,
		title: a.title,
		date: str(a.data.durchgefuehrt_am) ?? str(a.data.geplant_am),
		rate: rate(sum(checklists.filter((c) => c.data.audit === a.id).map((c) => tally(c.data))))
	}));
}

/** the change in percentage points from the previous audit, when both have a rate */
export function change(points: AuditPoint[]): number | null {
	const [before, now] = points.slice(-2);
	return points.length >= 2 && before?.rate != null && now?.rate != null
		? now.rate - before.rate
		: null;
}

/** "+11", "−4" or "±0", with a real minus sign */
export const signed = (points: number) =>
	points > 0 ? `+${points}` : points < 0 ? `−${Math.abs(points)}` : '±0';
