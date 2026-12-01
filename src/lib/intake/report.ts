import { dayKey, formatShortDate, formatTime, fromBerlinInput } from '../i18n/date.js';
import type { RecordData } from '../records/types.js';

/**
 * what a client's staff report through a Meldelink, in their words, and
 * the entry it becomes in the officer's register. Pure: the page reads the
 * form with it, the server turns it into a record.
 */

export const KINDS = ['panne', 'anfrage', 'frage'] as const;
export type IntakeKind = (typeof KINDS)[number];

/** the tool each kind of report lands in */
export const TOOL: Record<IntakeKind, string> = {
	panne: 'datenpanne',
	anfrage: 'betroffenenanfrage',
	frage: 'vorgang'
};

/** the rights a data subject may ask for, named the way staff would */
export const RIGHTS = [
	'auskunft',
	'loeschung',
	'berichtigung',
	'widerspruch',
	'uebertragbarkeit',
	'einschraenkung'
] as const;

export const CHANNELS = [
	'email',
	'post',
	'telefon',
	'persoenlich',
	'formular',
	'sonstiges'
] as const;

export type Report = {
	kind: IntakeKind;
	name: string;
	kontakt: string;
	abteilung: string;
	/** what happened, what is asked or the question itself */
	was: string;
	/** panne: when it was noticed; anfrage: when it came in (`YYYY-MM-DDTHH:mm`, German time) */
	wann: string;
	/** panne: which data and people are concerned */
	daten: string;
	/** anfrage: who made the request */
	person: string;
	kanal: string;
	rechte: string[];
};

export type ReportErrors = Partial<Record<keyof Report, 'required' | 'invalid' | 'long'>>;

const LIMITS: Partial<Record<keyof Report, number>> = {
	name: 120,
	kontakt: 200,
	abteilung: 120,
	person: 200,
	was: 5000,
	daten: 2000
};

const DATETIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;

type Form = { get(name: string): unknown; getAll(name: string): unknown[] };

/** the form as sent; anything malformed or too long is named per field */
export function readReport(
	form: Form,
	now: Date
): { ok: true; report: Report } | { ok: false; report: Report; errors: ReportErrors } {
	const text = (name: string) => {
		const value = form.get(name);
		return typeof value === 'string' ? value.trim() : '';
	};
	const kind = (KINDS as readonly string[]).includes(text('kind'))
		? (text('kind') as IntakeKind)
		: 'frage';
	const report: Report = {
		kind,
		name: text('name'),
		kontakt: text('kontakt'),
		abteilung: text('abteilung'),
		was: text('was'),
		wann: text('wann'),
		daten: text('daten'),
		person: text('person'),
		kanal: (CHANNELS as readonly string[]).includes(text('kanal')) ? text('kanal') : '',
		rechte: form
			.getAll('rechte')
			.filter(
				(v): v is string => typeof v === 'string' && (RIGHTS as readonly string[]).includes(v)
			)
	};
	const errors: ReportErrors = {};
	const required: (keyof Report)[] = ['name', 'kontakt', 'was'];
	if (kind !== 'frage') required.push('wann');
	if (kind === 'anfrage') required.push('person');
	for (const field of required) if (report[field] === '') errors[field] = 'required';
	for (const [field, max] of Object.entries(LIMITS) as [keyof Report, number][]) {
		if (String(report[field]).length > max) errors[field] = 'long';
	}
	if (report.wann && !errors.wann) {
		const at = DATETIME.test(report.wann) ? fromBerlinInput(report.wann) : '';
		// a moment in the future, beyond a clock's drift, is a typo
		if (!at || Date.parse(at) > now.getTime() + 60 * 60 * 1000) errors.wann = 'invalid';
	}
	return Object.keys(errors).length === 0 ? { ok: true, report } : { ok: false, report, errors };
}

/** the first sentence or line of a text, cut to a title */
function titleOf(text: string, max = 70): string {
	const first = text.split('\n')[0]!.trim();
	const line = (/^(.+?[.!?])(\s|$)/.exec(first)?.[1] ?? first).replace(/\.$/, '');
	return line.length > max ? `${line.slice(0, max - 1).trimEnd()}…` : line;
}

export type Placed = { tool: string; data: RecordData };

/**
 * the entry a report becomes, in the tool's own fields. The reporter and
 * the link stay visible in the text, so the officer knows whom to ask.
 */
export function toRecord(
	report: Report,
	{ label, now, nummer }: { label: string; now: Date; nummer?: string }
): Placed {
	const reporter = [report.name, report.abteilung].filter(Boolean).join(', ');
	const at = now.toISOString();
	const note = `Eingegangen über den Meldelink „${label}“ am ${formatShortDate(at, 'de')} um ${formatTime(at, 'de')} Uhr. Gemeldet von ${reporter}; Kontakt: ${report.kontakt}.`;
	switch (report.kind) {
		case 'panne':
			return {
				tool: TOOL.panne,
				data: {
					bezeichnung: `Gemeldet: ${titleOf(report.was)}`,
					kenntnis: fromBerlinInput(report.wann),
					entdeckt_durch: reporter,
					beschreibung: [
						report.was,
						report.daten ? `Betroffene Daten und Personen: ${report.daten}` : '',
						note
					]
						.filter(Boolean)
						.join('\n\n')
				}
			};
		case 'anfrage':
			return {
				tool: TOOL.anfrage,
				data: {
					bezeichnung: `Anfrage von ${titleOf(report.person, 60)}`,
					eingang: fromBerlinInput(report.wann),
					kanal: report.kanal || null,
					rechte: report.rechte,
					anliegen: `${report.was}\n\n${note}`
				}
			};
		case 'frage':
			return {
				tool: TOOL.frage,
				data: {
					nummer: nummer ?? null,
					bezeichnung: titleOf(report.was),
					fuer_wen: reporter,
					begonnen_am: dayKey(at),
					worum: `${report.was}\n\n${note}`
				}
			};
	}
}
