import type { Cell, Row, Sheet } from 'write-excel-file/browser';
import { dueId, noteId } from '../../records/checks.js';
import type { RecordView } from '../../records/types.js';
import { m } from '#lib/paraglide/messages.js';
import { text } from '../i18n.js';
import { adviceId } from './definition.js';
import { groupTitle } from './questions.en.js';
import type { Chart } from './excel-charts.js';
import {
	groupStats,
	reachable,
	review,
	sectionStats,
	tally,
	target,
	toTarget,
	type Answer,
	type Entry,
	type Tally
} from './model.js';

const RULE = '#D9D2C5';
/** the answer colours of the evaluation, as soft fills with a dark ink for cells */
const FILL: Record<Answer, { fill: string; ink: string } | null> = {
	ja: { fill: '#E9F0DE', ink: '#3F5C22' },
	teilweise: { fill: '#F8EDD6', ink: '#7A5A12' },
	nein: { fill: '#F6E3DD', ink: '#8F3A27' },
	entfaellt: { fill: '#EFECE6', ink: '#5F5A52' },
	offen: null
};
/** the full answer colours of the charts and the question grid */
const STRONG: Record<Answer, string> = {
	ja: '5B7F35',
	teilweise: 'C8912A',
	nein: 'B4513A',
	entfaellt: 'B3ADA2',
	offen: 'E2D9C6'
};
const ANSWER_LABEL: Record<Answer, () => string> = {
	ja: m.answer_yes,
	teilweise: m.answer_partly,
	nein: m.answer_no,
	entfaellt: m.answer_na,
	offen: m.tomp_open
};
const NAME = { de: 'TOM-Prüfung nach Art. 32', en: 'TOM review under Art. 32' };
const ORDER: Answer[] = ['ja', 'teilweise', 'nein', 'entfaellt', 'offen'];

const head = (value: string): Cell => ({
	value,
	fontWeight: 'bold',
	backgroundColor: '#F1EEE6',
	bottomBorderColor: RULE,
	bottomBorderStyle: 'thin',
	wrap: true,
	alignVertical: 'center'
});
const title = (value: string, columnSpan = 1): Cell => ({
	value,
	fontWeight: 'bold',
	fontSize: 14,
	columnSpan
});
const plain = (value: string): Cell => ({ value, wrap: true, alignVertical: 'top' });
const count = (value: number): Cell => ({ value, type: Number, alignVertical: 'top' });
const rate = (value: number | null, goal: number): Cell =>
	value === null
		? { value: '–', align: 'right' }
		: {
				value,
				type: Number,
				format: '0%',
				fontWeight: 'bold',
				...(value * 100 < goal ? { textColor: '#8F3A27' } : {})
			};
const answerCell = (answer: Answer): Cell => {
	const colour = FILL[answer];
	return {
		value: answer === 'offen' ? '' : ANSWER_LABEL[answer](),
		alignVertical: 'top',
		...(colour ? { backgroundColor: colour.fill, textColor: colour.ink, fontWeight: 'bold' } : {})
	};
};
const tallyCells = (value: Tally, goal: number): Cell[] => [
	...ORDER.map((answer) => count(value[answer])),
	rate(value.rate, goal)
];

/** Excel allows 31 characters and no `: \ / ? * [ ]` in a sheet name */
const sheetName = (name: string) =>
	name
		.replace(/[:\\/?*[\]]/g, ' ')
		.slice(0, 31)
		.trim();

/** a cell address such as `$B$12` for 0-based column and 1-based row */
const at = (col: number, row: number) => `$${String.fromCharCode(65 + col)}$${row}`;
const short = (title: string) =>
	title.replace(' und Ausfallsicherheit', '').replace(' Fragen', '').replace(' questions', '');

/**
 * the review as a workbook: a dashboard with the key figures, a radar and an
 * answer ring as native Excel charts, the evaluation per section and
 * sub-area, every question as a coloured cell, the open points to ask the
 * contractor, one sheet per section with every question asked, own ones
 * included, and the source and licence the questions are shared under;
 * measured against `goal`, the entry's target unless the view moved it.
 */
export function tomWorkbook(
	record: RecordView,
	locale: string,
	goal = target(record.data)
): { sheets: Sheet<Blob>[]; charts: Chart[] } {
	const sections = sectionStats(record.data);
	const all = tally(sections.flatMap((section) => section.items));
	const reviewed = String(record.data.auftragnehmer ?? '');
	const day = new Date().toLocaleDateString(locale === 'en' ? 'en-GB' : 'de-DE');
	const value = (id: string) => {
		const stored = record.data[id];
		return typeof stored === 'string' ? stored : '';
	};
	const answerHeads = ORDER.map((answer) => head(ANSWER_LABEL[answer]()));

	const summary: Row[] = [
		[title(`${text(NAME, locale)} – ${m.tomp_title()}`, 8)],
		[{ value: `${m.tomp_xlsx_reviewed()}: ${reviewed}`, columnSpan: 8 }],
		[{ value: m.tomp_xlsx_exported({ date: day }), columnSpan: 8, textColor: '#6E6960' }],
		[{ value: m.tomp_xlsx_target({ target: goal }), columnSpan: 8, textColor: '#6E6960' }],
		[],
		[head(m.tomp_section()), head(''), ...answerHeads, head(m.tomp_rated())],
		...sections.map(({ section, tally: counted }) => [
			plain(section.id),
			plain(text(section.title, locale)),
			...tallyCells(counted, goal)
		]),
		[{ value: m.tomp_total(), fontWeight: 'bold', columnSpan: 2 }, null, ...tallyCells(all, goal)],
		[],
		[head(m.tomp_xlsx_subarea()), head(''), ...answerHeads, head(m.tomp_rated())],
		...groupStats(record.data).map((group) => [
			plain(group.ref),
			plain(text(group.title, locale)),
			...tallyCells(group.tally, goal)
		])
	];

	const columns = [
		{ width: 10 },
		{ width: 62 },
		{ width: 13 },
		{ width: 46 },
		{ width: 12 },
		{ width: 14 }
	];
	const sectionSheets: Sheet<Blob>[] = sections.map(({ section, items }) => {
		const rows: Row[] = [
			[title(`${section.id} ${text(section.title, locale)}`, 6)],
			[
				head(m.tomp_xlsx_ref()),
				head(m.tomp_xlsx_question()),
				head(m.tomp_xlsx_answer()),
				head(m.tomp_xlsx_note()),
				head(m.tomp_xlsx_due()),
				head(m.tomp_xlsx_source())
			]
		];
		let group = '';
		for (const item of items) {
			if (item.group !== group) {
				group = item.group;
				const heading = item.own
					? m.tomp_xlsx_own()
					: `${group} ${text(groupTitle(section.groups.find((g) => g.ref === group)!), locale)}`;
				rows.push([
					{ value: heading, fontWeight: 'bold', backgroundColor: '#F7F4EE', columnSpan: 6 }
				]);
			}
			rows.push([
				plain(item.ref),
				plain(text(item.text, locale)),
				answerCell(item.answer),
				plain(value(noteId(item.id))),
				plain(value(dueId(item.id))),
				plain(item.own ? m.tomp_xlsx_own() : item.changed ? m.tomp_xlsx_changed() : '')
			]);
		}
		const advice = value(adviceId(section.id));
		if (advice) {
			rows.push([], [{ value: m.tomp_xlsx_advice(), fontWeight: 'bold', columnSpan: 6 }]);
			rows.push([{ value: advice, wrap: true, columnSpan: 6, alignVertical: 'top' }]);
		}
		return {
			data: rows,
			sheet: sheetName(`${section.id} ${text(section.title, locale)}`),
			orientation: 'landscape',
			stickyRowsCount: 2,
			columns
		};
	});

	const licence: Row[] = [
		[title(m.tomp_xlsx_sheet_licence())],
		[],
		...[
			m.tomp_xlsx_licence_1,
			m.tomp_xlsx_licence_2,
			m.tomp_xlsx_licence_3,
			m.tomp_xlsx_licence_4
		].map((line) => [plain(line())])
	];

	const reviewData = review(record.data);
	const entries = reviewData.flatMap((stats) => stats.entries);
	const areas = reviewData.flatMap((stats) => stats.areas);
	const localDay = (iso: string) => {
		const date = new Date(`${iso}T00:00:00`);
		return Number.isNaN(date.getTime())
			? iso
			: date.toLocaleDateString(locale === 'en' ? 'en-GB' : 'de-DE');
	};
	const muted = (value: string, columnSpan = 1): Cell => ({
		value,
		textColor: '#6E6960',
		columnSpan
	});
	const section = (value: string, columnSpan: number): Cell => ({
		value,
		fontWeight: 'bold',
		fontSize: 12,
		columnSpan,
		bottomBorderColor: RULE,
		bottomBorderStyle: 'thin'
	});
	/** an answer as a cell; an open one says so, as it is listed to be asked */
	const answerOf = (entry: Entry): Cell =>
		entry.answer === 'offen'
			? { value: ANSWER_LABEL.offen(), textColor: '#6E6960', alignVertical: 'top' }
			: answerCell(entry.answer);

	/* ---------- dashboard: key figures, two native charts and the plan ---------- */
	const need = toTarget(all, goal);
	const gaps = areas.filter((a) => a.tally.rate !== null && a.tally.rate * 100 < goal).length;
	const dues = entries.filter((e) => e.due).toSorted((a, b) => a.due.localeCompare(b.due));
	const big = (value: string | number, columnSpan: number, extra: Partial<Cell> = {}): Cell =>
		({
			value,
			fontSize: 20,
			fontWeight: 'bold',
			align: 'left',
			columnSpan,
			...(typeof value === 'number' ? { type: Number } : {}),
			...extra
		}) as Cell;
	const dashboard: Row[] = [
		[title(`${text(NAME, locale)} – ${m.tomp_xlsx_sheet_dashboard()}`, 12)],
		[muted([reviewed, value('verarbeitung')].filter(Boolean).join(' · '), 12)],
		[],
		[
			muted(m.tomp_xlsx_reviewed(), 2),
			null,
			muted(m.tomp_xlsx_kpi_met({ target: goal }), 2),
			null,
			muted(m.tomp_xlsx_kpi_need(), 2),
			null,
			muted(m.tomp_xlsx_kpi_gaps(), 2),
			null,
			muted(m.tomp_xlsx_kpi_answered(), 2),
			null,
			muted(m.tomp_xlsx_kpi_next(), 2),
			null
		],
		[
			big(reviewed, 2, { fontSize: 14, wrap: true }),
			null,
			all.rate === null
				? big('–', 2)
				: big(all.rate, 2, {
						format: '0%',
						...(all.rate * 100 < goal ? { textColor: '#8F3A27' } : {})
					}),
			null,
			big(need, 2, need ? { textColor: '#8F3A27' } : {}),
			null,
			big(m.tomp_xlsx_of({ count: gaps, total: areas.length }), 2),
			null,
			big(m.tomp_xlsx_of({ count: all.total - all.offen, total: all.total }), 2),
			null,
			big(dues.length ? localDay(dues[0]!.due) : '–', 2),
			null
		]
	];
	// rows 6 to 30 stay free for the charts
	while (dashboard.length < 31) dashboard.push([]);

	const netzHead = dashboard.length + 2;
	dashboard.push(
		[
			section(m.tomp_chart_label(), 5),
			null,
			null,
			null,
			null,
			null,
			section(m.tomp_all_answers(), 2)
		],
		[
			head(m.tomp_section()),
			head(''),
			head(m.tomp_xlsx_actual()),
			head(m.tomp_xlsx_goal()),
			head(m.tomp_xlsx_reachable()),
			null,
			head(m.tomp_xlsx_answer()),
			head(m.tomp_xlsx_count())
		]
	);
	const first = netzHead + 1;
	reviewData.forEach((stats, index) => {
		const answer = ORDER[index];
		dashboard.push([
			plain(stats.section.id),
			plain(short(text(stats.section.title, locale))),
			stats.tally.rate === null
				? plain('')
				: { value: stats.tally.rate, type: Number, format: '0%' },
			{ value: goal / 100, type: Number, format: '0%' },
			reachable(stats.tally) === null
				? plain('')
				: { value: reachable(stats.tally)!, type: Number, format: '0%' },
			null,
			answer ? plain(ANSWER_LABEL[answer]()) : null,
			answer ? count(all[answer]) : null
		]);
	});
	const last = first + reviewData.length - 1;
	const sheetRef = `'${sheetName(m.tomp_xlsx_sheet_dashboard())}'!`;
	const col = (c: number) => `${sheetRef}${at(c, first)}:${at(c, last)}`;
	const categories = {
		ref: col(1),
		values: reviewData.map((st) => short(text(st.section.title, locale)))
	};
	const charts: Chart[] = [
		{
			kind: 'radar',
			title: m.tomp_chart_label(),
			categories,
			anchor: { from: [0, 6], to: [6, 30] },
			series: [
				{
					name: { ref: `${sheetRef}${at(3, netzHead)}`, values: [m.tomp_xlsx_goal()] },
					values: { ref: col(3), values: reviewData.map(() => goal / 100) },
					color: '1C1B19',
					dash: 'dash'
				},
				{
					name: { ref: `${sheetRef}${at(4, netzHead)}`, values: [m.tomp_xlsx_reachable()] },
					values: { ref: col(4), values: reviewData.map((st) => reachable(st.tally)) },
					color: '9DB57E',
					dash: 'sysDot'
				},
				{
					name: { ref: `${sheetRef}${at(2, netzHead)}`, values: [m.tomp_xlsx_actual()] },
					values: { ref: col(2), values: reviewData.map((st) => st.tally.rate) },
					color: STRONG.ja,
					markers: true
				}
			]
		},
		{
			kind: 'doughnut',
			title: m.tomp_all_answers(),
			name: { ref: `${sheetRef}${at(7, netzHead)}`, values: [m.tomp_xlsx_count()] },
			categories: {
				ref: `${sheetRef}${at(6, first)}:${at(6, first + ORDER.length - 1)}`,
				values: ORDER.map((answer) => ANSWER_LABEL[answer]())
			},
			values: {
				ref: `${sheetRef}${at(7, first)}:${at(7, first + ORDER.length - 1)}`,
				values: ORDER.map((answer) => all[answer])
			},
			colors: ORDER.map((answer) => STRONG[answer]),
			anchor: { from: [6, 6], to: [12, 30] }
		}
	];

	const listRow = (entry: Entry, lead: Cell): Row => [
		lead,
		plain(entry.note || text(entry.text, locale)),
		answerOf(entry),
		plain(entry.ref),
		{ ...plain(text(entry.areaTitle, locale)), columnSpan: 4 },
		null,
		null,
		null
	];
	if (need) {
		const closest = entries
			.filter((e) => e.answer === 'teilweise')
			.toSorted((a, b) => Number(!(a.note || a.due)) - Number(!(b.note || b.due)))
			.slice(0, Math.max(need, 3));
		dashboard.push(
			[],
			[section(m.tomp_goal_need({ count: need, target: goal }), 8)],
			[muted(m.tomp_closest(), 8)],
			...closest.map((entry) => listRow(entry, plain('')))
		);
	}
	dashboard.push(
		[],
		[section(m.tomp_plan(), 8)],
		...(dues.length
			? dues.map((entry) => listRow(entry, { ...plain(localDay(entry.due)), fontWeight: 'bold' }))
			: [[muted(m.tomp_plan_none(), 8)]])
	);
	const weakest = areas
		.filter((a) => a.tally.rated >= 2 && (a.tally.rate ?? 1) < 1)
		.toSorted((a, b) => (a.tally.rate ?? 0) - (b.tally.rate ?? 0))
		.slice(0, 5);
	if (weakest.length)
		dashboard.push(
			[],
			[section(m.tomp_weakest(), 8)],
			...weakest.map((area) => [
				plain(area.ref),
				plain(text(area.title, locale)),
				rate(area.tally.rate, goal),
				{ ...muted(short(text(area.section.title, locale))), columnSpan: 5 }
			])
		);
	const advised = reviewData.filter((st) => st.advice);
	if (advised.length)
		dashboard.push(
			[],
			[section(m.tomp_advices(), 8)],
			...advised.map((st) => [plain(st.section.id), { ...plain(st.advice), columnSpan: 7 }])
		);

	/* ---------- heatmap: one coloured cell per question ---------- */
	const widest = Math.max(...areas.map((a) => a.entries.length));
	const key = (answer: Answer): Cell => ({
		value: '',
		backgroundColor: `#${STRONG[answer]}`,
		borderColor: '#FFFFFF',
		borderStyle: 'thin'
	});
	const heat: Row[] = [
		[title(`${text(NAME, locale)} – ${m.tomp_xlsx_sheet_heat()}`, 3 + Math.min(widest, 20))],
		[muted(m.tomp_xlsx_heat_key(), 3 + Math.min(widest, 20))],
		[
			null,
			{
				value: ORDER.map((answer) => ANSWER_LABEL[answer]()).join(' · '),
				textColor: '#6E6960',
				align: 'right'
			},
			null,
			...ORDER.map(key)
		],
		[]
	];
	for (const stats of reviewData) {
		heat.push([
			{
				...section(`${stats.section.id} ${text(stats.section.title, locale)}`, 2),
				fontSize: 11
			},
			null,
			rate(stats.tally.rate, goal)
		]);
		for (const area of stats.areas) {
			heat.push([
				{ ...plain(area.ref), textColor: '#6E6960' },
				plain(text(area.title, locale)),
				rate(area.tally.rate, goal),
				...area.entries.map((entry): Cell => ({
					value: `${entry.due ? '!' : ''}${entry.note ? '•' : ''}`,
					align: 'center',
					fontSize: 9,
					fontWeight: 'bold',
					textColor: entry.answer === 'offen' ? '#5F5A52' : '#FFFFFF',
					backgroundColor: `#${STRONG[entry.answer]}`,
					borderColor: '#FFFFFF',
					borderStyle: 'thin'
				}))
			]);
		}
		heat.push([]);
	}

	/* ---------- the open points to ask the contractor ---------- */
	const open = entries.filter((e) => ['teilweise', 'nein', 'offen'].includes(e.answer));
	const asks: Row[] = [
		[title(m.tomp_xlsx_asks_title(), 6)],
		[
			head(m.tomp_section()),
			head(m.tomp_xlsx_ref()),
			head(m.tomp_xlsx_question()),
			head(m.tomp_xlsx_answer()),
			head(m.tomp_xlsx_note()),
			head(m.tomp_xlsx_due())
		],
		...open.map((entry) => [
			plain(`${entry.section.id} ${short(text(entry.section.title, locale))}`),
			plain(entry.ref),
			plain(text(entry.text, locale)),
			answerOf(entry),
			plain(entry.note),
			plain(entry.due ? localDay(entry.due) : '')
		])
	];

	const sheets: Sheet<Blob>[] = [
		{
			data: dashboard,
			sheet: sheetName(m.tomp_xlsx_sheet_dashboard()),
			showGridLines: false,
			orientation: 'landscape',
			columns: [{ width: 11 }, { width: 46 }, ...Array(10).fill({ width: 11 })]
		},
		{
			data: summary,
			sheet: sheetName(m.tomp_xlsx_sheet_summary()),
			showGridLines: false,
			columns: [{ width: 10 }, { width: 46 }, ...Array(6).fill({ width: 11 })]
		},
		{
			data: heat,
			sheet: sheetName(m.tomp_xlsx_sheet_heat()),
			showGridLines: false,
			orientation: 'landscape',
			stickyRowsCount: 3,
			columns: [{ width: 8 }, { width: 44 }, { width: 9 }, ...Array(widest).fill({ width: 3 })]
		},
		{
			data: asks,
			sheet: sheetName(m.tomp_xlsx_sheet_asks()),
			orientation: 'landscape',
			stickyRowsCount: 2,
			columns: [
				{ width: 24 },
				{ width: 9 },
				{ width: 60 },
				{ width: 12 },
				{ width: 40 },
				{ width: 12 }
			]
		},
		...sectionSheets,
		{
			data: licence,
			sheet: sheetName(m.tomp_xlsx_sheet_licence()),
			showGridLines: false,
			columns: [{ width: 110 }]
		}
	];
	return { sheets, charts };
}

/** writes the workbook with its charts and offers it for download; loads the writer on demand */
export async function downloadTomWorkbook(
	record: RecordView,
	locale: string,
	filename: string,
	goal?: number
) {
	const [{ default: writeXlsxFile }, { addCharts }] = await Promise.all([
		import('write-excel-file/browser'),
		import('./excel-charts.js')
	]);
	const { sheets, charts } = tomWorkbook(record, locale, goal);
	const blob = await writeXlsxFile(sheets, { fontFamily: 'Calibri', fontSize: 11 }).toBlob();
	const bytes = addCharts(new Uint8Array(await blob.arrayBuffer()), 1, charts);
	const url = URL.createObjectURL(
		new Blob([bytes as BlobPart], {
			type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
		})
	);
	const link = Object.assign(document.createElement('a'), { href: url, download: filename });
	link.click();
	setTimeout(() => URL.revokeObjectURL(url), 1000);
}
