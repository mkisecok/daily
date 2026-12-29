/**
 * checks of an AI answer against the passage it rests on. A small model
 * reformats, completes and adds although it is told not to, so dates, numbers
 * and names are looked up in the passage before they are suggested.
 */

/** German and English numbers as digits */
export const NUMBER_WORDS = new Map(
	[
		['zwei', 'two'],
		['drei', 'three'],
		['vier', 'four'],
		['fünf', 'five'],
		['sechs', 'six'],
		['sieben', 'seven'],
		['acht', 'eight'],
		['neun', 'nine'],
		['zehn', 'ten'],
		['elf', 'eleven'],
		['zwölf', 'twelve']
	]
		.flatMap((words, index) => words.map((word) => [word, String(index + 2)] as const))
		.concat([
			['zwanzig', '20'],
			['twenty', '20'],
			['dreißig', '30'],
			['thirty', '30'],
			['vierzig', '40'],
			['forty', '40'],
			['fünfzig', '50'],
			['fifty', '50'],
			['sechzig', '60'],
			['sixty', '60'],
			['siebzig', '70'],
			['seventy', '70'],
			['achtzig', '80'],
			['eighty', '80'],
			['neunzig', '90'],
			['ninety', '90'],
			['hundert', '100'],
			['hundred', '100']
		])
);

/** the month by the first letters of its German or English name */
const MONTHS = new Map(
	[
		'jan|jän',
		'feb',
		'mär|mar|mrz',
		'apr',
		'mai|may',
		'jun',
		'jul',
		'aug',
		'sep',
		'okt|oct',
		'nov',
		'dez|dec'
	].flatMap((names, index) => names.split('|').map((name) => [name, index + 1] as const))
);
export const MONTH_NAME = `(?:${[...MONTHS.keys()].join('|')})\\p{L}*\\.?`;

/** "2026-12-28", "28.12.26", "28. Dezember 2026", "28 Dec 2026", "December 28, 2026" */
const DATE_RE = new RegExp(
	[
		'(?<y1>\\d{4})-(?<m1>\\d{2})-(?<d1>\\d{2})',
		'(?<d2>\\d{1,2})\\.\\s?(?<m2>\\d{1,2})\\.\\s?(?<y2>\\d{4}|\\d{2})(?!\\d)',
		`(?<d3>\\d{1,2})(?:\\.|st|nd|rd|th)?\\s+(?<m3>${MONTH_NAME})\\s+(?<y3>\\d{4})`,
		`(?<m4>${MONTH_NAME})\\s+(?<d4>\\d{1,2})(?:st|nd|rd|th)?,?\\s+(?<y4>\\d{4})`
	].join('|'),
	'giu'
);
/** "09:14", "9.14 Uhr", "9 Uhr", "9:14 pm" */
const TIME_RE =
	/(?:^|[^\d.:])(?<h>[01]?\d|2[0-3])(?::(?<min>[0-5]\d)(?::\d{2})?|\.(?<dotted>[0-5]\d)(?=\s*Uhr)|(?=\s*(?:Uhr|[ap]\.?m\b)))(?<half>\s*[ap]\.?m\b)?/giu;

export type Moment = { date: string; time: string | null };

const two = (value: number | string) => String(value).padStart(2, '0');

/** the calendar date, or null for one that does not exist, such as 31 February */
function isoDate(year: string, month: number, day: number): string | null {
	const iso = `${year.length === 2 ? `20${year}` : year}-${two(month)}-${two(day)}`;
	const parsed = new Date(`${iso}T00:00:00Z`);
	return Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== iso ? null : iso;
}

/** the times of day a text names, as HH:MM */
export function timesIn(text: string): string[] {
	return [...text.replace(DATE_RE, ' ; ').matchAll(TIME_RE)].map(({ groups }) => {
		const isAfternoon = /p/i.test(groups!.half ?? '');
		const hour = Number(groups!.h) % (groups!.half ? 12 : 24);
		return `${two(hour + (isAfternoon ? 12 : 0))}:${groups!.min ?? groups!.dotted ?? '00'}`;
	});
}

/** the dates a text names, each with the time that follows before the next date */
export function momentsIn(text: string): Moment[] {
	const found = [...text.matchAll(DATE_RE)];
	return found.flatMap((match, index) => {
		const groups = match.groups!;
		const pick = (part: string) =>
			[1, 2, 3, 4].map((form) => groups[`${part}${form}`]).find((value) => value !== undefined)!;
		const month = Number(pick('m')) || MONTHS.get(pick('m').slice(0, 3).toLowerCase())!;
		const date = isoDate(pick('y'), month, Number(pick('d')));
		if (!date) return [];

		const rest = text.slice(match.index + match[0].length, found[index + 1]?.index);
		// ISO joins date and time with a "T"
		return [{ date, time: timesIn(rest.replace(/^T/, ' '))[0] ?? null }];
	});
}

/** the line of an e-mail that says when it was sent, up to the time behind the date */
const SENT_RE =
	/^[ \t>*]*(?:gesendet|sent|datum|date)[*]?:.*?\d{2}[,\sT]+(?:(?:um|at)\s+)?\d{1,2}[:.]\d{2}(?::\d{2})?(?:\s*[ap]\.?m\b)?/gim;
const RECEIVED_RE = /^.*\b(?:eingegangen|posteingang|eingang|received)\b.*$/gim;

/** the first line that says when the message was sent, or null */
export const sentLine = (text: string) => text.match(SENT_RE)?.[0].trim() ?? null;

/** the text without the lines that only say when the message was sent */
export const withoutSentLine = (text: string) => text.replace(SENT_RE, ' ');

/**
 * when a message came in, with the line that says so: a note of receipt, or
 * else the time an e-mail was sent. Of several e-mails below each other the
 * earliest counts, since forwarding a request does not restart its period.
 * The date of a letter says nothing about its receipt.
 */
export function receiptIn(document: string): (Moment & { line: string }) | null {
	const read = (lines: RegExp) =>
		[...document.matchAll(lines)]
			.flatMap(([line]) => momentsIn(line).map((moment) => ({ ...moment, line: line.trim() })))
			.sort((a, b) => `${a.date}${a.time ?? ''}`.localeCompare(`${b.date}${b.time ?? ''}`));
	return read(RECEIVED_RE)[0] ?? read(SENT_RE).find(({ time }) => time) ?? null;
}

const dayBefore = (date: string, days: number) =>
	new Date(Date.parse(`${date}T00:00:00Z`) - days * 86_400_000).toISOString().slice(0, 10);

/**
 * the date, or null when the passage does not name it. "gestern" counts back
 * from the date of the message, so there the message's own date is wrong.
 */
export function groundedDate(date: string, passage: string): string | null {
	const back = /vorgestern|day before yesterday/i.test(passage)
		? 2
		: /gestern|yesterday|last night/i.test(passage)
			? 1
			: 0;
	return momentsIn(passage).some((moment) => dayBefore(moment.date, back) === date) ? date : null;
}

/** a date with its time as `YYYY-MM-DDTHH:MM`; `time` is null where the passage names none or several others */
export function groundedMoment(value: string, passage: string): Moment | null {
	const [day, time] = value.split('T');
	const date = groundedDate(day, passage);
	if (!date) return null;

	const times = [...new Set(timesIn(passage))];
	return { date, time: times.includes(time) ? time : times.length === 1 ? times[0] : null };
}

/** whether the passage names the number, in digits or as a word */
export function namesNumber(value: number, passage: string): boolean {
	const numbers = passage
		.replace(DATE_RE, ' ')
		.toLowerCase()
		.replace(
			/\p{L}+/gu,
			(word) => NUMBER_WORDS.get(word) ?? (/^(?:eine?[nrms]?|one)$/.test(word) ? '1' : word)
		)
		// "1.200", "1,200" and "1 200" are one number
		.replace(/(\d)[.,\s](?=\d{3}(?!\d))/g, '$1')
		.match(/\d+/g);
	return !!numbers?.some((number) => Number(number) === value);
}

const plain = (text: string) =>
	text
		.toLowerCase()
		.replace(/\p{L}+/gu, (word) => NUMBER_WORDS.get(word) ?? word)
		.normalize('NFD')
		.replace(/\p{M}/gu, '');

const FILLER = new Set(
	plain(
		'der die das den dem des und oder nach von vom bei für mit aus the and for from after'
	).split(' ')
);

/** whether every word and number of the value stands in the passage, whatever its ending */
export function isRestated(value: string, passage: string): boolean {
	const source = plain(passage);
	const words = plain(value).match(/\p{L}{3,}|\d+/gu) ?? [];
	return words.every((word) =>
		/\d/.test(word)
			? new RegExp(`(?:^|\\D)${word}(?!\\d)`).test(source)
			: FILLER.has(word) || source.includes(word.slice(0, Math.max(3, word.length - 2)))
	);
}
