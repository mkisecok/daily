import { m } from '#lib/paraglide/messages.js';
import { text } from '../../i18n.js';
import {
	percent,
	tally,
	toTarget,
	withMet,
	type Answer,
	type AreaStats,
	type Entry,
	type SectionStats,
	type Tally
} from '../model.js';
import { day, LABEL } from './text.js';

/** what the panel beside the chart explains */
export type Selection =
	{ kind: 'section'; id: string } | { kind: 'area'; id: string } | { kind: 'answer'; id: Answer };

/** the hover box: a title, plain lines, an optional quote and an optional warning */
export type Tip = { title: string; lines: string[]; quote?: string; warn?: string };

/** the shared state of the evaluation: data, target, selection and hover box */
export class Board {
	/** the review as saved; raw, so a question's section stays the very object its section list holds */
	stored: SectionStats[] = $state.raw([]);
	/** refs of the AI's recommendations the user ticked, kept while moving between sections */
	ticked = $state<string[]>([]);
	/** the target in percent: from the entry, moved by the slider for this view */
	goal = $state(80);
	selection = $state<Selection>({ kind: 'section', id: '01' });
	/** a question to mark in the panel, by ref */
	hot = $state<string | null>(null);
	/** the user picked something; before that the panel only shows the start */
	touched = $state(false);
	tip = $state<(Tip & { x: number; y: number }) | null>(null);
	frame: HTMLElement | undefined;

	storedEntries = $derived(this.stored.flatMap((section) => section.entries));
	/** the unmet questions the ticked recommendations would settle */
	planned = $derived(
		this.storedEntries.filter(
			({ ref, answer }) =>
				this.ticked.includes(ref) && (answer === 'nein' || answer === 'teilweise')
		)
	);
	/** what every view shows: the saved review, with the planned questions counted as met */
	sections = $derived(
		this.planned.length
			? withMet(
					this.stored,
					this.planned.map(({ ref }) => ref)
				)
			: this.stored
	);
	areas = $derived(this.sections.flatMap((section) => section.areas));
	entries = $derived(this.sections.flatMap((section) => section.entries));
	total = $derived(tally(this.entries));

	isPlanned = (entry: Entry) => this.planned.some(({ ref }) => ref === entry.ref);

	/** the answer in words; for a planned question, that it is only met once done */
	answerOf = (entry: Entry) =>
		this.isPlanned(entry) ? m.tomp_preview_planned() : LABEL[entry.answer]();

	/** the saved rate of a section or sub-area; null where the ticked recommendations leave it as it is */
	before = (stats: SectionStats | AreaStats) => {
		if (!stats.entries.some(this.isPlanned)) return null;

		const [first] = stats.entries;
		return tally(
			this.storedEntries.filter((entry) =>
				'ref' in stats ? entry.area === first!.area : entry.section === first!.section
			)
		).rate;
	};

	/** under the target */
	under = (rate: number | null) => rate !== null && rate * 100 < this.goal;

	select = (selection: Selection, hot: string | null = null) => {
		this.selection = selection;
		this.touched = true;
		this.hot = hot;
	};

	show = (event: PointerEvent | MouseEvent, tip: Tip) => {
		const box = this.frame?.getBoundingClientRect();
		if (!box) return;
		this.tip = { ...tip, x: event.clientX - box.left + 14, y: event.clientY - box.top + 14 };
	};

	hide = () => (this.tip = null);

	/** the hover box of a section or sub-area */
	countTip = (title: string, sub: string, count: Tally): Tip => {
		const need = toTarget(count, this.goal);
		return {
			title,
			lines: [
				sub,
				m.tomp_tip_rate({ rate: percent(count.rate), target: this.goal }),
				m.tomp_tip_counts({
					yes: count.ja,
					partly: count.teilweise,
					no: count.nein,
					open: count.offen
				})
			],
			warn: need ? m.tomp_tip_need({ count: need }) : undefined
		};
	};

	sectionTip = (stats: SectionStats) =>
		this.countTip(
			`${stats.section.id} ${text(stats.section.title)}`,
			m.tomp_tip_scope({ areas: stats.areas.length, count: stats.entries.length }),
			stats.tally
		);

	areaTip = (area: AreaStats) =>
		this.countTip(`${area.ref} ${text(area.title)}`, text(area.section.title), area.tally);

	entryTip = (entry: Entry): Tip => ({
		title: `${entry.ref} ${text(entry.areaTitle)}`,
		lines: [text(entry.text), this.answerOf(entry)],
		quote: entry.note || undefined,
		warn: entry.due ? m.tomp_due({ date: day(entry.due) }) : undefined
	});

	/** fill by fulfilment: wax to ochre below the target, light to full moss above */
	fill = (rate: number | null) => {
		if (rate === null) return 'var(--rule2)';
		if (rate * 100 < this.goal) {
			const far = Math.round((1 - (rate * 100) / this.goal) * 100);
			return `color-mix(in oklab, var(--answer-no) ${far}%, var(--answer-partly))`;
		}
		return `color-mix(in oklab, var(--answer-yes) ${Math.round(40 + rate * 60)}%, var(--sheet))`;
	};
}
