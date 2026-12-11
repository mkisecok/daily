<!--
	@component
	The evaluation of a TOM review: the fulfilment of each section against the
	target, in one of four views the user switches between. "Netz" draws actual
	against target per section, "Balken" every answer of a section including
	open ones, "Heatmap" each numbered sub-area as a tile, "Gesamt" the whole
	review as a ring with the weakest sub-areas. Every view also reads as a
	table, and the review downloads as an Excel workbook.
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import Icon from '#lib/ui/Icon.svelte';
	import type { RecordView } from '../../records/types.js';
	import { text } from '../i18n.js';
	import {
		ANSWERS,
		groupStats,
		percent,
		sectionStats,
		tally,
		target,
		type Answer,
		type Tally
	} from './model.js';

	let { record }: { record: RecordView } = $props();

	type View = 'radar' | 'bars' | 'heat' | 'overall';
	const VIEWS: { id: View; label: () => string }[] = [
		{ id: 'radar', label: m.tomp_view_radar },
		{ id: 'bars', label: m.tomp_view_bars },
		{ id: 'heat', label: m.tomp_view_heat },
		{ id: 'overall', label: m.tomp_view_overall }
	];
	const LABEL: Record<Answer, () => string> = {
		ja: m.answer_yes,
		teilweise: m.answer_partly,
		nein: m.answer_no,
		entfaellt: m.answer_na,
		offen: m.tomp_open
	};

	let view = $state<View>('radar');
	let table = $state(false);

	const goal = $derived(target(record.data));
	const sections = $derived(sectionStats(record.data));
	const groups = $derived(groupStats(record.data));
	const all = $derived(tally(sections.flatMap((section) => section.items)));
	const below = (rate: number | null) => rate !== null && rate * 100 < goal;
	/** the section's title without its number and the long tail, for chart labels */
	const short = (title: string) =>
		title.replace(' und Ausfallsicherheit', '').replace(' Fragen', '').replace(' questions', '');

	const counts = (count: Tally) =>
		m.tomp_tip_counts({
			yes: count.ja,
			partly: count.teilweise,
			no: count.nein,
			open: count.offen
		});

	/* ---------- the hover tooltip ---------- */
	let tip = $state<{ x: number; y: number; lines: string[] } | null>(null);
	let frame = $state<HTMLElement>();
	function show(event: PointerEvent, lines: string[]) {
		const box = frame?.getBoundingClientRect();
		if (!box) return;
		tip = { x: event.clientX - box.left + 14, y: event.clientY - box.top + 14, lines };
	}
	const hide = () => (tip = null);

	/* ---------- radar ---------- */
	const R = 170;
	const CX = 330;
	const CY = 240;
	const point = (index: number, value: number) => {
		const angle = -Math.PI / 2 + (index * 2 * Math.PI) / sections.length;
		return [CX + Math.cos(angle) * R * value, CY + Math.sin(angle) * R * value] as const;
	};
	const ring = (value: number) =>
		sections.map((_, index) => point(index, value).join(',')).join(' ');

	/* ---------- heatmap ---------- */
	const TILE = 62;
	const ROW = 44;
	const widest = $derived(
		Math.max(...sections.map(({ section }) => groups.filter((g) => g.section === section).length))
	);
	/** paper to moss green by fulfilment */
	const shade = (rate: number) =>
		`color-mix(in oklab, var(--answer-yes) ${Math.round(rate * 100)}%, var(--rule2))`;

	/* ---------- overall ---------- */
	const RING = 112;
	const CIRCLE = 2 * Math.PI * RING;
	const arcs = $derived.by(() => {
		let offset = 0;
		return ANSWERS.filter((answer) => all[answer] > 0).map((answer) => {
			const length = (CIRCLE * all[answer]) / all.total;
			const arc = { answer, length, offset };
			offset += length;
			return arc;
		});
	});
	const weakest = $derived(
		groups
			.filter((group) => group.tally.rated >= 2 && (group.tally.rate ?? 0) < 1)
			.toSorted((a, b) => (a.tally.rate ?? 0) - (b.tally.rate ?? 0))
			.slice(0, 5)
	);

	/* ---------- export ---------- */
	let exporting = $state(false);
	let failed = $state(false);
	async function downloadExcel() {
		exporting = true;
		failed = false;
		try {
			const { downloadTomWorkbook } = await import('./excel.js');
			const name = String(record.data.auftragnehmer ?? '')
				.replace(/[^\p{L}\p{N}]+/gu, '-')
				.replace(/^-|-$/g, '');
			const day = new Date().toISOString().slice(0, 10);
			await downloadTomWorkbook(
				record,
				getLocale(),
				`tom-pruefung-${name || 'export'}-${day}.xlsx`
			);
		} catch {
			failed = true;
		} finally {
			exporting = false;
		}
	}
</script>

<section class="dashboard card" aria-labelledby="tomp-title">
	<div class="head">
		<h2 id="tomp-title"><Icon name="chart-dots" size={18} />{m.tomp_title()}</h2>
		<button
			type="button"
			class="quiet no-print"
			data-demo="excel"
			onclick={downloadExcel}
			disabled={exporting}
		>
			<Icon name="download" size={16} />{m.tomp_xlsx_download()}
		</button>
	</div>
	{#if failed}<p class="failed" role="alert">{m.tomp_xlsx_failed()}</p>{/if}

	<div class="controls no-print">
		<div class="views" role="group" aria-label={m.tomp_view()}>
			{#each VIEWS as option (option.id)}
				<button
					type="button"
					aria-pressed={view === option.id && !table}
					onclick={() => {
						view = option.id;
						table = false;
					}}>{option.label()}</button
				>
			{/each}
		</div>
		<label class="as-table"><input type="checkbox" bind:checked={table} />{m.tomp_as_table()}</label
		>
	</div>

	<div class="frame" bind:this={frame}>
		{#if table}
			<table class="data">
				<thead>
					<tr>
						<th scope="col">{m.tomp_section()}</th>
						{#each ANSWERS as answer (answer)}<th scope="col">{LABEL[answer]()}</th>{/each}
						<th scope="col">{m.tomp_rated()}</th>
					</tr>
				</thead>
				<tbody>
					{#each sections as { section, tally: count } (section.id)}
						<tr>
							<th scope="row">{section.id} {text(section.title)}</th>
							{#each ANSWERS as answer (answer)}<td>{count[answer]}</td>{/each}
							<td class:below={below(count.rate)}>{percent(count.rate)}</td>
						</tr>
					{/each}
				</tbody>
				<tfoot>
					<tr>
						<th scope="row">{m.tomp_total()}</th>
						{#each ANSWERS as answer (answer)}<td>{all[answer]}</td>{/each}
						<td>{percent(all.rate)}</td>
					</tr>
				</tfoot>
			</table>
		{:else if view === 'radar'}
			<p class="legend">
				<span><i class="swatch actual"></i>{m.tomp_actual()}</span>
				<span><i class="swatch goal"></i>{m.tomp_target({ target: goal })}</span>
				<span class="below">{m.tomp_below()}</span>
			</p>
			<svg viewBox="0 0 660 480" role="img" aria-label={m.tomp_chart_label()}>
				{#each [0.25, 0.5, 0.75, 1] as level (level)}
					<polygon class="grid" points={ring(level)} />
				{/each}
				{#each sections as { section }, index (section.id)}
					{@const [x, y] = point(index, 1)}
					<line class="grid" x1={CX} y1={CY} x2={x} y2={y} />
				{/each}
				{#each [0.5, 1] as level (level)}
					{@const [x, y] = point(0, level)}
					<text class="tick" x={x + 6} y={y + 4}>{level * 100} %</text>
				{/each}
				<polygon class="goal" points={ring(goal / 100)} />
				<polygon
					class="actual"
					points={sections
						.map(({ tally: count }, index) => point(index, count.rate ?? 0).join(','))
						.join(' ')}
				/>
				{#each sections as { section, tally: count }, index (section.id)}
					{@const [px, py] = point(index, count.rate ?? 0)}
					{@const [lx, ly] = point(index, 1.18)}
					{@const anchor = Math.abs(lx - CX) < 20 ? 'middle' : lx > CX ? 'start' : 'end'}
					<circle class="dot" class:empty={count.rate === null} cx={px} cy={py} r="5" />
					<circle
						role="presentation"
						class="hit"
						cx={px}
						cy={py}
						r="14"
						onpointermove={(event) =>
							show(event, [
								`${section.id} ${text(section.title)}`,
								m.tomp_tip_rate({ rate: percent(count.rate), target: goal }),
								counts(count)
							])}
						onpointerleave={hide}
					/>
					<text class="name" x={lx} y={ly} text-anchor={anchor}
						>{section.id} {short(text(section.title))}</text
					>
					<text
						class="value"
						class:below={below(count.rate)}
						x={lx}
						y={ly + 16}
						text-anchor={anchor}>{percent(count.rate)}</text
					>
				{/each}
			</svg>
			<p class="note">{m.tomp_rate_note()}</p>
		{:else if view === 'bars'}
			{@render answerLegend()}
			<svg
				viewBox="0 0 660 {sections.length * 34 + 8}"
				role="img"
				aria-label={m.tomp_chart_label()}
			>
				{#each sections as { section, tally: count }, index (section.id)}
					{@const y = index * 34 + 4}
					<text class="name" x="0" y={y + 15}>{section.id} {short(text(section.title))}</text>
					{#each ANSWERS.filter((answer) => count[answer] > 0) as answer, at (answer)}
						{@const start = ANSWERS.slice(0, ANSWERS.indexOf(answer)).reduce(
							(sum, a) => sum + count[a],
							0
						)}
						{@const x = 190 + (414 * start) / count.total}
						{@const width = (414 * count[answer]) / count.total}
						<rect
							role="presentation"
							class="bar"
							data-answer={answer}
							data-first={at === 0}
							{x}
							{y}
							width={Math.max(width - 2, 1)}
							height="20"
							rx="3"
							onpointermove={(event) =>
								show(event, [
									`${section.id} ${text(section.title)}`,
									m.tomp_tip_answer({
										answer: LABEL[answer](),
										count: count[answer],
										total: count.total
									})
								])}
							onpointerleave={hide}
						/>
					{/each}
					<text
						class="value end"
						class:below={below(count.rate)}
						x="660"
						y={y + 15}
						text-anchor="end">{percent(count.rate)}</text
					>
				{/each}
			</svg>
			<p class="note">{m.tomp_bars_note()}</p>
		{:else if view === 'heat'}
			<p class="legend">
				<span>
					0 %
					{#each [0, 0.25, 0.5, 0.75, 1] as level (level)}<i
							class="swatch"
							style:background={shade(level)}
						></i>{/each}
					100 %
				</span>
				<span><i class="swatch marker"></i>{m.tomp_below()}</span>
				<span><i class="swatch unrated"></i>{m.tomp_unrated()}</span>
			</p>
			<svg
				viewBox="0 0 {190 + widest * (TILE + 4)} {sections.length * ROW}"
				role="img"
				aria-label={m.tomp_chart_label()}
			>
				{#each sections as { section }, index (section.id)}
					{@const y = index * ROW}
					<text class="name" x="0" y={y + 25}>{section.id} {short(text(section.title))}</text>
					{#each groups.filter((group) => group.section === section) as group, at (group.ref)}
						{@const x = 190 + at * (TILE + 4)}
						{@const rate = group.tally.rate}
						{@const dark = rate !== null && rate > 0.55}
						<rect
							role="presentation"
							class="tile"
							class:unrated={rate === null}
							{x}
							{y}
							width={TILE}
							height={ROW - 4}
							rx="5"
							style:fill={rate === null ? null : shade(rate)}
							onpointermove={(event) =>
								show(event, [
									`${group.ref} ${text(group.title)}`,
									m.tomp_tip_rate({ rate: percent(rate), target: goal }),
									counts(group.tally)
								])}
							onpointerleave={hide}
						/>
						<text class="tile-ref" class:dark x={x + 8} y={y + 16}
							>{group.ref.replace(`${section.id}-`, '')}</text
						>
						<text class="tile-rate" class:dark x={x + 8} y={y + 31}>{percent(rate)}</text>
						{#if below(rate)}
							<circle class="marker" cx={x + TILE - 9} cy={y + 10} r="4" />
						{/if}
					{/each}
				{/each}
			</svg>
			<p class="note">{m.tomp_heat_note()}</p>
		{:else}
			<div class="overall">
				<svg viewBox="0 0 300 300" role="img" aria-label={m.tomp_chart_label()}>
					<circle class="track" cx="150" cy="150" r={RING} />
					{#each arcs as arc (arc.answer)}
						<circle
							role="presentation"
							class="arc"
							data-answer={arc.answer}
							cx="150"
							cy="150"
							r={RING}
							stroke-dasharray="{Math.max(arc.length - 3, 1)} {CIRCLE}"
							stroke-dashoffset={-arc.offset}
							transform="rotate(-90 150 150)"
							onpointermove={(event) =>
								show(event, [
									m.tomp_tip_answer({
										answer: LABEL[arc.answer](),
										count: all[arc.answer],
										total: all.total
									})
								])}
							onpointerleave={hide}
						/>
					{/each}
					<text class="big" x="150" y="148" text-anchor="middle">{percent(all.rate)}</text>
					<text class="name" x="150" y="172" text-anchor="middle"
						>{m.tomp_met_of({ target: goal })}</text
					>
				</svg>
				<div>
					<table class="data compact">
						<tbody>
							{#each ANSWERS as answer (answer)}
								<tr>
									<th scope="row"><i class="swatch" data-answer={answer}></i>{LABEL[answer]()}</th>
									<td>{all[answer]}</td>
								</tr>
							{/each}
						</tbody>
						<tfoot>
							<tr><th scope="row">{m.tomp_total()}</th><td>{all.total}</td></tr>
						</tfoot>
					</table>
					<h3>{m.tomp_weakest()}</h3>
					{#if weakest.length > 0}
						<ol class="weakest">
							{#each weakest as group (group.ref)}
								<li>
									<span class="ref">{group.ref}</span>
									{text(group.title)}
									<span class="muted">({short(text(group.section.title))})</span> –
									{percent(group.tally.rate)}
								</li>
							{/each}
						</ol>
					{:else}
						<p class="muted">{m.tomp_weakest_none()}</p>
					{/if}
				</div>
			</div>
		{/if}

		{#if tip}
			<div class="tip" style:left="{tip.x}px" style:top="{tip.y}px" aria-hidden="true">
				{#each tip.lines as line, index (index)}<span class:strong={index === 0}>{line}</span
					>{/each}
			</div>
		{/if}
	</div>
</section>

{#snippet answerLegend()}
	<p class="legend">
		{#each ANSWERS as answer (answer)}
			<span><i class="swatch" data-answer={answer}></i>{LABEL[answer]()}</span>
		{/each}
	</p>
{/snippet}

<style>
	.dashboard {
		margin-top: 1.5rem;
		padding: var(--card-pad);
	}

	.head {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem 1rem;
		align-items: center;
		justify-content: space-between;

		& h2 {
			display: flex;
			align-items: center;
			gap: 0.5rem;
			font-size: 17px;

			& :global(svg) {
				color: var(--primary);
			}
		}
	}

	.failed {
		margin-top: 0.5rem;
		font-size: 13px;
		color: var(--risk-high-ink);
	}

	.controls {
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem 1.5rem;
		align-items: center;
		margin: 1rem 0 0.5rem;
	}

	.views {
		display: inline-flex;
		padding: 3px;
		background: var(--paper);
		border: 1px solid var(--rule);
		border-radius: 999px;

		& button {
			padding: 0.3rem 0.9rem;
			font-size: 14px;
			color: var(--ink2);
			background: none;
			border: 0;
			border-radius: 999px;

			&:hover {
				background: var(--rule2);
			}

			&[aria-pressed='true'] {
				font-weight: 600;
				color: var(--ink);
				background: var(--rule2);
			}
		}
	}

	.as-table {
		display: inline-flex;
		gap: 0.4rem;
		align-items: center;
		font-size: 13px;
		color: var(--ink2);
	}

	.frame {
		position: relative;
		container-type: inline-size;
	}

	svg {
		display: block;
		width: 100%;
		max-width: 46rem;
		height: auto;
		overflow: visible;

		& text {
			font-family: var(--sans);
			fill: var(--ink2);
		}
	}

	.legend {
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem 1rem;
		margin: 0.25rem 0 0.5rem;
		font-size: 12.5px;
		color: var(--ink2);

		& span {
			display: inline-flex;
			gap: 0.35rem;
			align-items: center;
		}
	}

	.swatch {
		display: inline-block;
		width: 11px;
		height: 11px;
		border-radius: 3px;

		&.actual {
			background: var(--answer-yes);
		}

		&.goal {
			border: 1.5px dashed var(--ink3);
		}

		&.marker {
			background: var(--answer-no);
			border-radius: 50%;
		}

		&.unrated {
			border: 1px dashed var(--answer-open-edge);
		}
	}

	[data-answer='ja'] {
		--fill: var(--answer-yes);
	}

	[data-answer='teilweise'] {
		--fill: var(--answer-partly);
	}

	[data-answer='nein'] {
		--fill: var(--answer-no);
	}

	[data-answer='entfaellt'] {
		--fill: var(--answer-na);
	}

	[data-answer='offen'] {
		--fill: var(--answer-open);
	}

	.swatch[data-answer] {
		background: var(--fill);
	}

	.swatch[data-answer='offen'] {
		border: 1px dashed var(--answer-open-edge);
	}

	.below {
		font-weight: 600;
		color: var(--answer-no);
	}

	.note,
	.muted {
		margin-top: 0.4rem;
		font-size: 13px;
		color: var(--ink3);
	}

	/* radar */
	.grid {
		fill: none;
		stroke: var(--rule2);
	}

	.tick {
		font-size: 11px;
		fill: var(--ink3) !important;
	}

	.goal {
		fill: none;
		stroke: var(--ink3);
		stroke-dasharray: 5 4;
		stroke-width: 1.5;
	}

	.actual {
		fill: color-mix(in oklab, var(--answer-yes) 16%, transparent);
		stroke: var(--answer-yes);
		stroke-linejoin: round;
		stroke-width: 2;
	}

	.dot {
		fill: var(--answer-yes);
		stroke: var(--surface, var(--paper));
		stroke-width: 2;

		&.empty {
			fill: var(--paper);
			stroke: var(--answer-yes);
		}
	}

	.hit {
		fill: transparent;
	}

	.name {
		font-size: 13px;
	}

	.value {
		font-size: 12px;
		fill: var(--ink3) !important;
		font-variant-numeric: tabular-nums;

		&.end {
			font-size: 13px;
			fill: var(--ink2) !important;
		}

		&.below {
			font-weight: 600;
			fill: var(--answer-no) !important;
		}
	}

	/* bars and ring */
	.bar {
		fill: var(--fill);
	}

	.bar[data-answer='offen'],
	.tile.unrated {
		fill: var(--answer-open);
		stroke: var(--answer-open-edge);
		stroke-dasharray: 3 2;
	}

	.arc {
		fill: none;
		stroke: var(--fill);
		stroke-width: 30;
	}

	.arc[data-answer='offen'] {
		stroke: color-mix(in oklab, var(--answer-open-edge) 15%, var(--answer-open));
	}

	.track {
		fill: none;
		stroke: var(--rule2);
		stroke-width: 30;
	}

	.big {
		font-family: var(--serif) !important;
		font-size: 34px;
		font-weight: 600;
		fill: var(--ink) !important;
	}

	/* heatmap */
	.tile-ref,
	.tile-rate {
		font-size: 11.5px;
		pointer-events: none;

		&.dark {
			fill: #fff !important;
		}
	}

	.tile-rate {
		font-weight: 600;
	}

	circle.marker {
		fill: var(--answer-no);
		stroke: var(--paper);
		stroke-width: 2;
		pointer-events: none;
	}

	/* overall */
	.overall {
		display: grid;
		grid-template-columns: minmax(0, 18rem) minmax(0, 1fr);
		gap: 2rem;
		align-items: center;

		@container (max-width: 34rem) {
			grid-template-columns: minmax(0, 1fr);
		}

		& h3 {
			margin: 1.25rem 0 0.35rem;
			font-size: 15px;
		}
	}

	.weakest {
		padding-left: 1.2rem;
		font-size: 13.5px;
		color: var(--ink2);

		& .ref {
			font-family: var(--mono);
			font-size: 12px;
			color: var(--ink3);
		}
	}

	/* tables */
	.data {
		width: 100%;
		font-size: 13.5px;
		font-variant-numeric: tabular-nums;
		border-collapse: collapse;

		& th,
		& td {
			padding: 0.35rem 0.5rem;
			text-align: right;
			border-bottom: 1px solid var(--rule2);
		}

		& th:first-child {
			font-weight: 400;
			text-align: left;
		}

		& thead th {
			font-size: 12.5px;
			font-weight: 600;
			color: var(--ink3);
		}

		& tfoot th,
		& tfoot td {
			font-weight: 600;
		}

		&.compact {
			max-width: 16rem;

			& th {
				display: flex;
				gap: 0.5rem;
				align-items: center;
			}
		}
	}

	.tip {
		position: absolute;
		z-index: 2;
		display: grid;
		gap: 0.1rem;
		max-width: 18rem;
		padding: 0.45rem 0.65rem;
		font-size: 12.5px;
		line-height: 1.4;
		color: var(--paper);
		pointer-events: none;
		background: var(--ink);
		border-radius: 6px;

		& .strong {
			font-weight: 600;
		}
	}
</style>
