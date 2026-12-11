import type { Cell, Row, Sheet } from 'write-excel-file/browser';
import { dueId, noteId } from '../../records/checks.js';
import type { RecordView } from '../../records/types.js';
import { m } from '#lib/paraglide/messages.js';
import { text } from '../i18n.js';
import { adviceId } from './definition.js';
import { groupTitle } from './questions.en.js';
import { groupStats, sectionStats, tally, target, type Answer, type Tally } from './model.js';

const RULE = '#D9D2C5';
/** the answer colours of the evaluation, as soft fills with a dark ink for cells */
const FILL: Record<Answer, { fill: string; ink: string } | null> = {
	ja: { fill: '#E9F0DE', ink: '#3F5C22' },
	teilweise: { fill: '#F8EDD6', ink: '#7A5A12' },
	nein: { fill: '#F6E3DD', ink: '#8F3A27' },
	entfaellt: { fill: '#EFECE6', ink: '#5F5A52' },
	offen: null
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

/**
 * the review as a workbook: the evaluation per section and sub-area, one
 * sheet per section with every question asked, own ones included, and the
 * source and licence the questions are shared under.
 */
export function tomWorkbook(record: RecordView, locale: string): Sheet<Blob>[] {
	const goal = target(record.data);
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

	return [
		{
			data: summary,
			sheet: sheetName(m.tomp_xlsx_sheet_summary()),
			showGridLines: false,
			columns: [{ width: 10 }, { width: 46 }, ...Array(6).fill({ width: 11 })]
		},
		...sectionSheets,
		{
			data: licence,
			sheet: sheetName(m.tomp_xlsx_sheet_licence()),
			showGridLines: false,
			columns: [{ width: 110 }]
		}
	];
}

/** writes the workbook and offers it for download; loads the writer on demand */
export async function downloadTomWorkbook(record: RecordView, locale: string, filename: string) {
	const { default: writeXlsxFile } = await import('write-excel-file/browser');
	await writeXlsxFile(tomWorkbook(record, locale), {
		fontFamily: 'Calibri',
		fontSize: 11
	}).toFile(filename);
}
