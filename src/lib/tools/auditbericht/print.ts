import { formatShortDate } from '../../i18n/date.js';
import type { PrintRow as HeadRow } from '../../print/meta.js';
import type { PrintPart, PrintRow } from '../../print/parts.js';
import { formatValue, stateLabel } from '../../records/format.js';
import type { Composed } from '../../records/links.js';
import type { RecordData, RecordToolDefinition, StoredRecord } from '../../records/types.js';
import { checkStatus, gap } from '../../records/checks.js';
import { fieldById } from '../../records/validate.js';
import { text } from '../i18n.js';
import { questionId, TEMPLATES } from '../pruefkatalog/definition.js';
import { rate, rated, sum, tally, type Tally } from '../pruefkatalog/tally.js';
import { signed, type AuditPoint } from '../auditprogramm/trend.js';
import type { Localized } from '../types.js';
import { isRepeat } from '../feststellungen/definition.js';
import { definition } from './definition.js';

const L = (de: string, en: string): Localized => ({ de, en });

/** the order of findings in the report: the most serious first */
const SEVERITY = ['wesentlich', 'gering', 'hinweis', 'positiv'];

const day = (value: unknown, locale: string) =>
	typeof value === 'string' && value ? formatShortDate(value, locale) : '';

/**
 * the head of the report: the organisation, the report's title, whether it
 * is approved and who receives it, without Daily's own lines
 */
export function auditHead(
	record: StoredRecord,
	organisation: string | null | undefined,
	locale: string
): HeadRow[] {
	const t = (value: Localized) => text(value, locale);
	const data = record.data;
	const rows: HeadRow[] = [];
	if (organisation) rows.push({ label: t(L('Organisation', 'Organisation')), value: organisation });
	rows.push({ label: t(L('Bericht', 'Report')), value: record.title });
	const approved = day(data.freigegeben_am, locale);
	const by = typeof data.freigegeben_von === 'string' ? data.freigegeben_von : '';
	rows.push({
		label: t(L('Stand', 'Status')),
		value: approved
			? t(L(`Freigegeben am ${approved}`, `Approved on ${approved}`)) + (by ? `, ${by}` : '')
			: t(L('Entwurf', 'Draft')) +
				(day(data.erstellt_am, locale) ? `, ${day(data.erstellt_am, locale)}` : '')
	});
	if (typeof data.verteiler === 'string' && data.verteiler) {
		rows.push({ label: t(L('Verteiler', 'Distribution')), value: data.verteiler });
	}
	return rows;
}

/**
 * the audit report in the order of ISO 19011, 6.5.1: objectives, scope and
 * criteria, the team, the conclusion with the note that audits rest on
 * samples, the findings (the most serious first), the checklists with their
 * answers, strengths and recommendations, diverging opinions and follow-up,
 * and the next audit. The audit and its findings and checklists come composed from
 * the report's `audit` field; without them those parts say so.
 */
export function auditParts(
	record: StoredRecord,
	composed: Composed[],
	locale: string,
	/** the previous audit of the same area, for the comparison of the fulfilment rate */
	previous: AuditPoint | null = null
): PrintPart[] {
	const t = (value: Localized) => text(value, locale);
	const valueOf = (def: RecordToolDefinition, data: RecordData, id: string) => {
		const field = fieldById(def, id);
		return field ? formatValue(field, data[id], locale) : '';
	};
	const row = (label: Localized | string, value: string): PrintRow => ({
		letter: '',
		label: typeof label === 'string' ? label : t(label),
		value
	});
	const field = (def: RecordToolDefinition, data: RecordData, id: string) =>
		row(fieldById(def, id)!.label, valueOf(def, data, id));
	const lines = (...parts: [Localized, string][]) =>
		parts
			.filter(([, value]) => value)
			.map(([label, value]) => `${t(label)}: ${value}`)
			.join('\n');

	const report = record.data;
	const own = (id: string) => field(definition, report, id);
	/** a field that may stay empty: none is a fine answer, so it is left out rather than shown as missing */
	const ifGiven = (id: string) => (valueOf(definition, report, id) ? [own(id)] : []);
	const audit = composed.find((part) => part.tool.manifest.slug === 'auditprogramm');
	const group = (slug: string) =>
		audit?.backlinks.find((g) => g.tool.manifest.slug === slug) ?? null;
	const missing = row(L('Audit', 'Audit'), '');

	const scope: PrintRow[] = audit
		? (() => {
				const def = audit.tool.definition;
				const data = audit.record.data;
				const conducted = valueOf(def, data, 'durchgefuehrt_am');
				// an audit not yet carried out shows the day it is planned for
				const when = conducted
					? row(L('Durchgeführt am', 'Conducted on'), conducted)
					: row(L('Geplant am', 'Planned for'), valueOf(def, data, 'geplant_am'));
				return [
					row(L('Audit', 'Audit'), audit.record.title),
					field(def, data, 'art'),
					field(def, data, 'ziele'),
					field(def, data, 'gegenstand'),
					row(
						L('Auditkriterien', 'Audit criteria'),
						[valueOf(def, data, 'kriterien'), valueOf(def, data, 'kriterien_details')]
							.filter(Boolean)
							.join('\n')
					),
					field(def, data, 'auditierte'),
					field(def, data, 'methoden'),
					field(def, data, 'form'),
					...(valueOf(def, data, 'sprache') ? [field(def, data, 'sprache')] : []),
					when,
					// the use of AI is named in the report, or that none was used (DSA 2.2.3)
					...(valueOf(def, data, 'ki')
						? [
								row(
									L('KI im Audit', 'AI in the audit'),
									(data.ki === 'ja' && valueOf(def, data, 'ki_einsatz')) || valueOf(def, data, 'ki')
								)
							]
						: [])
				];
			})()
		: [missing];

	const team: PrintRow[] = audit
		? [
				'auftraggeber',
				'auditleiter',
				'auditoren',
				'unabhaengig',
				'ansprechpartner',
				'teilnehmer',
				'eroeffnung',
				'abschlussbesprechung'
			]
				.filter(
					(id) =>
						!['auftraggeber', 'teilnehmer', 'eroeffnung'].includes(id) ||
						valueOf(audit.tool.definition, audit.record.data, id)
				)
				.map((id) => field(audit.tool.definition, audit.record.data, id))
		: [missing];

	const findings = group('feststellungen');
	const findingRows: PrintRow[] = [];
	if (findings && findings.records.length > 0) {
		const def = findings.tool.definition;
		const sorted = [...findings.records].sort(
			(a, b) =>
				SEVERITY.indexOf(String(a.data.kategorie)) - SEVERITY.indexOf(String(b.data.kategorie))
		);
		const counts = SEVERITY.map((category) => ({
			category,
			n: sorted.filter((f) => f.data.kategorie === category).length
		})).filter(({ n }) => n > 0);
		const option = fieldById(def, 'kategorie');
		const repeats = sorted.filter((f) => isRepeat(f)).length;
		findingRows.push(
			row(
				L('Übersicht', 'Overview'),
				counts
					.map(
						({ category, n }) =>
							`${n} × ${option ? formatValue(option, category, locale) : category}`
					)
					.join(', ') +
					(repeats
						? t(
								L(
									`; davon ${repeats} ${repeats === 1 ? 'Wiederholung' : 'Wiederholungen'}`,
									`; ${repeats} of them ${repeats === 1 ? 'a repeat' : 'repeats'}`
								)
							)
						: '')
			)
		);
		sorted.forEach((finding, index) => {
			const v = (id: string) => valueOf(def, finding.data, id);
			findingRows.push(
				row(
					`${index + 1}. ${finding.title}`,
					lines(
						[
							L('Einstufung', 'Classification'),
							v('kategorie') + (isRepeat(finding) ? t(L(' (Wiederholung)', ' (repeat)')) : '')
						],
						[L('Anforderung', 'Requirement'), v('anforderung')],
						[L('Bereich oder Tätigkeit', 'Area or activity'), v('ort')],
						[L('Sachverhalt', 'Facts'), v('sachverhalt')],
						[L('Nachweis', 'Evidence'), v('nachweis')],
						[L('Stellung der geprüften Stelle', 'Position of the auditee'), v('anerkannt')],
						[L('Sicht der geprüften Stelle', 'View of the auditee'), v('stellungnahme')],
						[L('Korrekturmaßnahme', 'Corrective action'), v('massnahme')],
						[L('Verantwortlich', 'Responsible'), v('verantwortlich')],
						[L('Umsetzen bis', 'Implement by'), v('frist')],
						[L('Stand', 'Status'), finding.state ? stateLabel(def, finding.state, locale) : '']
					)
				)
			);
		});
	} else {
		findingRows.push(row(L('Feststellungen', 'Findings'), t(L('Keine.', 'None.'))));
	}

	const checklists = group('pruefkatalog');
	const checklistRows: PrintRow[] =
		checklists && checklists.records.length > 0
			? checklists.records.map((item) => {
					const def = checklists.tool.definition;
					const v = (id: string) => valueOf(def, item.data, id);
					return row(
						item.title,
						lines(
							[L('Bereich', 'Area'), v('bereich')],
							[L('Vorlage', 'Template'), v('vorlage')],
							[L('Prüffragen', 'Questions'), answers(item.data)],
							[L('Nicht erfüllt', 'Not met'), unmet(item.data)],
							[
								L('Stichprobe', 'Sample'),
								[v('stichprobe_art'), v('stichprobe_umfang')].filter(Boolean).join(', ')
							],
							[L('Ergebnis', 'Result'), v('ergebnis')],
							[L('Bewertung', 'Assessment'), v('bewertung')]
						)
					);
				})
			: [row(L('Prüfkataloge', 'Checklists'), t(L('Keine angefügt.', 'None attached.')))];
	// across all checklists, once there is more than one or a previous audit to compare with
	const total = sum((checklists?.records ?? []).map((item) => tally(item.data)));
	const now = rate(total);
	const comparison = previous?.rate != null && now !== null ? previous : null;
	if (comparison) {
		const when = day(comparison.date, locale);
		checklistRows.unshift(
			row(
				L('Vergleich mit dem vorherigen Audit', 'Compared with the previous audit'),
				t(
					L(
						`${signed(now! - comparison.rate!)} Prozentpunkte; ${comparison.rate} % in „${comparison.title}“${when ? ` (${when})` : ''}`,
						`${signed(now! - comparison.rate!)} percentage points; ${comparison.rate} % in “${comparison.title}”${when ? ` (${when})` : ''}`
					)
				)
			)
		);
	}
	if (checklists && (checklists.records.length > 1 || comparison)) {
		const overall = fulfilment(total);
		if (overall)
			checklistRows.unshift(row(L('Erfüllungsgrad gesamt', 'Overall fulfilment'), overall));
	}

	const next = audit ? valueOf(audit.tool.definition, audit.record.data, 'naechstes_audit') : '';
	const disputed = (findings?.records ?? [])
		.filter((finding) => finding.data.anerkannt === 'strittig')
		.map((finding) => finding.title)
		.join(', ');

	return [
		{
			id: 'auftrag',
			title: t(L('1. Auditziel, Umfang und Kriterien', '1. Audit objective, scope and criteria')),
			rows: scope
		},
		{
			id: 'team',
			title: t(L('2. Auditteam und Beteiligte', '2. Audit team and auditees')),
			rows: team
		},
		{
			id: 'ergebnis',
			title: t(L('3. Gesamturteil', '3. Audit conclusion')),
			rows: [
				own('gesamturteil'),
				...ifGiven('ziele_erreicht'),
				...ifGiven('ziele_hinweis'),
				own('zusammenfassung'),
				...ifGiven('einschraenkungen'),
				row(
					L('Hinweis', 'Note'),
					t(
						L(
							'Ein Audit beruht auf Stichproben der verfügbaren Informationen. Das Gesamturteil schließt nicht aus, dass Abweichungen bestehen, die nicht erfasst wurden.',
							'An audit rests on samples of the information available. The conclusion does not rule out nonconformities that were not covered.'
						)
					)
				)
			]
		},
		{ id: 'feststellungen', title: t(L('4. Feststellungen', '4. Findings')), rows: findingRows },
		{ id: 'pruefkatalog', title: t(L('5. Prüfkataloge', '5. Checklists')), rows: checklistRows },
		{
			id: 'empfehlungen',
			title: t(L('6. Stärken und Empfehlungen', '6. Strengths and recommendations')),
			rows: [own('staerken'), own('empfehlungen')]
		},
		{
			id: 'folge',
			title: t(
				L('7. Meinungsverschiedenheiten und Folgemaßnahmen', '7. Diverging opinions and follow-up')
			),
			rows: [
				...(disputed ? [row(L('Strittige Feststellungen', 'Disputed findings'), disputed)] : []),
				...ifGiven('meinungen'),
				own('folgemassnahmen'),
				...(next ? [row(L('Nächstes Audit', 'Next audit'), next)] : [])
			]
		}
	];

	/** "12 ja, 1 nein, 1 entfällt, 2 offen · 92 % erfüllt" for the checklist's template questions */
	function answers(data: RecordData): string {
		const count = tally(data);
		if (rated(count) + count.entfaellt + count.offen === 0) return '';
		const label = (de: string, en: string) => t(L(de, en));
		const counts = [
			`${count.ja} ${label('ja', 'yes')}`,
			...(count.teilweise ? [`${count.teilweise} ${label('teilweise', 'partly')}`] : []),
			`${count.nein} ${label('nein', 'no')}`,
			...(count.entfaellt ? [`${count.entfaellt} ${label('entfällt', 'not applicable')}`] : []),
			...(count.offen ? [`${count.offen} ${label('offen', 'open')}`] : [])
		].join(', ');
		const percent = rate(count);
		return percent === null ? counts : `${counts} · ${percent} % ${label('erfüllt', 'met')}`;
	}

	/** "88 % (22 von 25 bewerteten Prüffragen erfüllt)" */
	function fulfilment(count: Tally): string {
		const percent = rate(count);
		if (percent === null) return '';
		return t(
			L(
				`${percent} % (${count.ja} von ${rated(count)} bewerteten Prüffragen erfüllt)`,
				`${percent} % (${count.ja} of ${rated(count)} rated questions met)`
			)
		);
	}

	/** the questions answered "no" or "partly", each on its own line with its note */
	function unmet(data: RecordData): string {
		const template = typeof data.vorlage === 'string' ? TEMPLATES[data.vorlage] : undefined;
		if (!template) return '';
		return template.questions
			.map((question, index) => ({ question, id: questionId(String(data.vorlage), index) }))
			.filter(({ id }) => gap(checkStatus(data[id])))
			.map(({ question, id }) => {
				const note = data[`${id}_notiz`];
				const partly =
					checkStatus(data[id]) === 'teilweise' ? ` – ${t(L('teilweise', 'partly'))}` : '';
				return `– ${t(question)}${partly}${typeof note === 'string' && note ? ` (${note})` : ''}`;
			})
			.join('\n');
	}
}
