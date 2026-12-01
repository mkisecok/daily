import type { StoredRecord } from '../records/types.js';

/**
 * a duration as typed: "90", "1:30", "1,5 h", "1.5h", "45 min", "2 Std".
 * Plain numbers are minutes; hours are rounded to whole minutes. Returns
 * null for anything else, or for nothing.
 */
export function parseDuration(input: string): number | null {
	const text = input.trim().toLowerCase().replace(/\s+/g, ' ');
	const clock = /^(\d{1,3}):([0-5]\d)$/.exec(text);
	if (clock) return positive(Number(clock[1]) * 60 + Number(clock[2]));
	const hours = /^(\d+(?:[.,]\d+)?) ?(?:h|std\.?|stunden?|hours?)$/.exec(text);
	if (hours) return positive(Math.round(Number(hours[1]!.replace(',', '.')) * 60));
	const minutes = /^(\d+) ?(?:m|min\.?|minuten?|minutes?)?$/.exec(text);
	if (minutes) return positive(Number(minutes[1]));
	return null;
}

function positive(minutes: number): number | null {
	return Number.isFinite(minutes) && minutes > 0 ? minutes : null;
}

/** minutes as hours and minutes, "1:30", the way time sheets show them */
export function formatDuration(minutes: number): string {
	return `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, '0')}`;
}

/** minutes as decimal hours for an invoice, "1,50" or "1.50" */
export function decimalHours(minutes: number, locale: string): string {
	return (minutes / 60).toLocaleString(locale === 'en' ? 'en-GB' : 'de-DE', {
		minimumFractionDigits: 2,
		maximumFractionDigits: 2
	});
}

export type Totals = { minutes: number; billable: number };

function minutesOf(entry: StoredRecord): number {
	return typeof entry.data.minuten === 'number' ? entry.data.minuten : 0;
}

/** all time and the billable part of it */
export function totals(entries: StoredRecord[]): Totals {
	return entries.reduce(
		(sum, entry) => ({
			minutes: sum.minutes + minutesOf(entry),
			billable: sum.billable + (entry.data.abrechenbar === true ? minutesOf(entry) : 0)
		}),
		{ minutes: 0, billable: 0 }
	);
}

/** the entries of one matter, newest day first */
export function entriesOf(entries: StoredRecord[], matter: string): StoredRecord[] {
	return entries
		.filter((entry) => entry.data.vorgang === matter)
		.sort((a, b) => String(b.data.datum).localeCompare(String(a.data.datum)));
}

export type MonthRow = { matter: string; entries: StoredRecord[] } & Totals;

/**
 * a month's time per matter, the matter with the most time first, as the
 * basis of an invoice or the activity report. `month` is `YYYY-MM`.
 */
export function monthSheet(entries: StoredRecord[], month: string): MonthRow[] {
	return periodSheet(entries, `${month}-01`, `${month}-31`);
}

/** the entries dated from `from` to `to`, both `YYYY-MM-DD` and inclusive */
export function inPeriod(entries: StoredRecord[], from: string, to: string): StoredRecord[] {
	return entries.filter((entry) => {
		const day = entry.data.datum;
		return typeof day === 'string' && day >= from && day <= to;
	});
}

/** a period's time per matter, the matter with the most time first, for the activity report */
export function periodSheet(entries: StoredRecord[], from: string, to: string): MonthRow[] {
	const within = inPeriod(entries, from, to);
	const matters = [...new Set(within.map((entry) => String(entry.data.vorgang)))];
	return matters
		.map((matter) => {
			const own = entriesOf(within, matter);
			return { matter, entries: own, ...totals(own) };
		})
		.sort((a, b) => b.minutes - a.minutes || a.matter.localeCompare(b.matter));
}

/** the month `now` falls in, in German time, as `YYYY-MM` */
export function berlinMonth(now: Date): string {
	return new Intl.DateTimeFormat('en-CA', {
		timeZone: 'Europe/Berlin',
		year: 'numeric',
		month: '2-digit'
	})
		.format(now)
		.slice(0, 7);
}

/** the month before or after `month`, both `YYYY-MM` */
export function shiftMonth(month: string, by: number): string {
	const [year, mon] = month.split('-').map(Number) as [number, number];
	const date = new Date(Date.UTC(year, mon - 1 + by, 1));
	return date.toISOString().slice(0, 7);
}

/** a month's entries as rows for the invoice, one per entry, with a header */
export function sheetRows(sheet: MonthRow[], matters: StoredRecord[], locale: string): string[][] {
	const de = locale !== 'en';
	const byId = new Map(matters.map((matter) => [matter.id, matter]));
	const header = de
		? ['Datum', 'Vorgang-Nr.', 'Vorgang', 'Für wen', 'Tätigkeit', 'Dauer', 'Stunden', 'Abrechenbar']
		: ['Date', 'Matter no.', 'Matter', 'For whom', 'Activity', 'Duration', 'Hours', 'Billable'];
	const rows = sheet.flatMap((row) => {
		const matter = byId.get(row.matter);
		return [...row.entries]
			.sort((a, b) => String(a.data.datum).localeCompare(String(b.data.datum)))
			.map((entry) => [
				String(entry.data.datum),
				String(matter?.data.nummer ?? ''),
				matter?.title ?? '',
				String(matter?.data.fuer_wen ?? ''),
				entry.title,
				formatDuration(minutesOf(entry)),
				decimalHours(minutesOf(entry), locale),
				entry.data.abrechenbar === true ? (de ? 'ja' : 'yes') : de ? 'nein' : 'no'
			]);
	});
	return [header, ...rows];
}
