<!--
	@component
	The evaluation of a TOM review. A line on top says where the review stands:
	the rate against the target, how many answers are missing for it, the gaps
	and the next deadline. Five views read the same answers: "Netz" against the
	target, "Gesamt" with the plan to reach it, "Heatmap" with every question,
	"Sonnenrad" as one round picture, "Rückfragen" as a letter to the
	contractor. Clicking anything explains it in the panel beside the chart; the
	target slider starts at the entry's target and moves it for every view at
	once: the target line, the gaps, the answers still needed. The sections also read as a
	table, and the review downloads as an Excel workbook. On paper every view
	gets landscape pages of its own, the summary line on the first.
	Ticking a recommendation of the AI shows at once where it leads: every view
	counts its question as met, a line says what that changes and takes it back.
	Paper, Excel and the letter keep to the saved answers.
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import Icon from '#lib/ui/Icon.svelte';
	import type { ShownRecord } from '../../records/save-fields.js';
	import { text } from '../i18n.js';
	import Asks from './auswertung/Asks.svelte';
	import { Board } from './auswertung/board.svelte.js';
	import { day, LABEL } from './auswertung/text.js';
	import Detail from './auswertung/Detail.svelte';
	import Heat from './auswertung/Heat.svelte';
	import Overall from './auswertung/Overall.svelte';
	import Radar from './auswertung/Radar.svelte';
	import Sun from './auswertung/Sun.svelte';
	import { ANSWERS, percent, review, target, toTarget, type Answer } from './model.js';

	let {
		record,
		ai = false
	}: {
		record: ShownRecord;
		/** the organisation switched AI on, for recommendations against a gap */
		ai?: boolean;
	} = $props();

	type View = 'radar' | 'overall' | 'heat' | 'sun' | 'asks';
	const VIEWS: { id: View; label: () => string }[] = [
		{ id: 'radar', label: m.tomp_view_radar },
		{ id: 'overall', label: m.tomp_view_overall },
		{ id: 'heat', label: m.tomp_view_heat },
		{ id: 'sun', label: m.tomp_view_sun },
		{ id: 'asks', label: m.tomp_view_asks }
	];

	let view = $state<View>('radar');
	let table = $state(false);

	const board = new Board();
	// the pages on paper read the same answers, with nothing picked or hovered
	const paper = new Board();
	// an area no question has: no section stands out on paper
	paper.select({ kind: 'area', id: '' });
	let started = false;
	$effect.pre(() => {
		const sections = review(record.data);
		const goal = target(record.data);
		board.stored = paper.stored = sections;
		// the entry's target; the slider moves it for this view only
		board.goal = goal;
		if (started) return;
		started = true;
		// start on the section furthest below the target, so the panel says something at once
		const weakest = sections
			.filter((s) => s.tally.rate !== null)
			.toSorted((a, b) => (a.tally.rate ?? 0) - (b.tally.rate ?? 0))[0];
		if (weakest) board.selection = { kind: 'section', id: weakest.section.id };
	});

	// the pages on paper follow the target the slider sets
	$effect.pre(() => {
		paper.goal = board.goal;
	});

	/** where the review stands, on screen or on paper */
	const standing = (shown: Board) => ({
		total: shown.total,
		need: toTarget(shown.total, shown.goal),
		gaps: shown.areas.filter((area) => shown.under(area.tally.rate)).length
	});
	const { total, need, gaps } = $derived(standing(board));
	const saved = $derived(standing(paper));
	const dues = $derived(
		board.storedEntries.filter((entry) => entry.due).toSorted((a, b) => a.due.localeCompare(b.due))
	);
	// on paper: every point to ask the contractor about
	const asks = $derived(
		board.storedEntries.filter(
			(entry) => entry.answer === 'teilweise' || entry.answer === 'nein' || entry.answer === 'offen'
		)
	);
	/** what the ticked recommendations change: their sections and the whole, as far as it shows */
	const changes = $derived([
		...[
			...board.sections.map((stats) => ({
				name: `${m.tomp_section()} ${stats.section.id}`,
				before: board.before(stats),
				after: stats.tally.rate
			})),
			{ name: m.tomp_preview_total(), before: saved.total.rate, after: total.rate }
		]
			.filter(({ before, after }) => before !== null && percent(before) !== percent(after))
			.map(({ name, before, after }) =>
				m.tomp_preview_change({ name, before: percent(before), after: percent(after) })
			),
		...(saved.need === need ? [] : [m.tomp_preview_need({ before: saved.need, after: need })])
	]);
	const pickAnswer = (answer: Answer) => board.select({ kind: 'answer', id: answer });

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
			const today = new Date().toISOString().slice(0, 10);
			await downloadTomWorkbook(
				record,
				getLocale(),
				`tom-pruefung-${name || 'export'}-${today}.xlsx`,
				board.goal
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
			class="button quiet no-print"
			data-demo="excel"
			onclick={downloadExcel}
			disabled={exporting}
		>
			<Icon name="download" size={16} />{m.tomp_xlsx_download()}
		</button>
	</div>
	{#if failed}<p class="failed" role="alert">{m.tomp_xlsx_failed()}</p>{/if}

	<p class="summary no-print">
		<span class:under={board.under(total.rate)}
			><b>{percent(total.rate)}</b>
			{m.tomp_met_of({ target: board.goal })}{#if need}, {m.tomp_sum_need({
					count: need
				})}{/if}</span
		>
		<span>
			{#each ['nein', 'teilweise', 'offen'] as const as answer, index (answer)}
				{index ? ', ' : ''}<button type="button" class="link" onclick={() => pickAnswer(answer)}
					><b>{total[answer]}</b> {LABEL[answer]()}</button
				>
			{/each}
		</span>
		<span class:under={gaps > 0}
			>{m.tomp_sum_gaps({
				count: gaps,
				total: board.areas.length,
				threshold: board.goal
			})}</span
		>
		{#if dues.length}
			<span
				><button type="button" class="link" onclick={() => (view = 'overall')}
					>{m.tomp_sum_dues({ count: dues.length })}</button
				>, {m.tomp_sum_next({ date: day(dues[0]!.due) })}</span
			>
		{/if}
	</p>

	{#if board.planned.length}
		<p class="preview no-print">
			<span class="what"><Icon name="sparkles" size={14} />{m.tomp_preview()}</span>
			{#each board.planned as entry (entry.id)}
				<button
					type="button"
					class="chip"
					title={text(entry.text)}
					aria-label={m.tomp_preview_drop({ ref: entry.ref })}
					onclick={() => (board.ticked = board.ticked.filter((ref) => ref !== entry.ref))}
					>{entry.ref}<Icon name="x" size={12} /></button
				>
			{/each}
			<span role="status">{changes.join(', ')}</span>
			<button type="button" class="link" onclick={() => (board.ticked = [])}
				>{m.tomp_preview_reset()}</button
			>
			<span class="aside">{m.tomp_preview_note()}</span>
		</p>
	{/if}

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
		<label class="target">
			{m.tomp_threshold()}
			<input type="range" min="0" max="100" step="5" bind:value={board.goal} />
			<output>{board.goal} %</output>
		</label>
		<label class="as-table"><input type="checkbox" bind:checked={table} />{m.tomp_as_table()}</label
		>
	</div>

	<div class="frame no-print" bind:this={board.frame}>
		<div class="stage" class:wide={view === 'asks'}>
			<div>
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
							{#each board.sections as { section, tally: count } (section.id)}
								<tr>
									<th scope="row">{section.id} {text(section.title)}</th>
									{#each ANSWERS as answer (answer)}<td>{count[answer]}</td>{/each}
									<td class:under={board.under(count.rate)}>{percent(count.rate)}</td>
								</tr>
							{/each}
						</tbody>
						<tfoot>
							<tr>
								<th scope="row">{m.tomp_total()}</th>
								{#each ANSWERS as answer (answer)}<td>{total[answer]}</td>{/each}
								<td>{percent(total.rate)}</td>
							</tr>
						</tfoot>
					</table>
					<p class="note">{m.tomp_rate_note()}</p>
				{:else if view === 'radar'}
					<Radar {board} />
				{:else if view === 'overall'}
					<Overall {board} />
				{:else if view === 'heat'}
					<Heat {board} />
				{:else if view === 'sun'}
					<Sun {board} />
				{:else}
					<Asks {board} data={record.data} />
				{/if}
			</div>
			{#if !table && view !== 'asks'}<Detail {board} {record} {ai} />{/if}
		</div>

		{#if board.tip}
			<div class="tip" style:left="{board.tip.x}px" style:top="{board.tip.y}px" aria-hidden="true">
				<span class="strong">{board.tip.title}</span>
				{#each board.tip.lines as line, index (index)}<span>{line}</span>{/each}
				{#if board.tip.quote}<span class="quote">„{board.tip.quote}“</span>{/if}
				{#if board.tip.warn}<span class="warn">{board.tip.warn}</span>{/if}
			</div>
		{/if}
	</div>

	<!-- on paper: every view on pages of its own, read once more from the same board -->
	<div class="paper" aria-hidden="true" data-print-keep>
		{#each VIEWS as option, index (option.id)}
			<section class="sheet" class:flow={option.id === 'heat' || option.id === 'asks'}>
				<p class="eyebrow">{m.tomp_title()} · {index + 1} / {VIEWS.length}</p>
				<h3>{option.label()}</h3>
				{#if index === 0}
					<p class="line">
						<b class:under={paper.under(saved.total.rate)}>{percent(saved.total.rate)}</b>
						{m.tomp_met_of({ target: board.goal })}{#if saved.need}, {m.tomp_sum_need({
								count: saved.need
							})}{/if} · {#each ['nein', 'teilweise', 'offen'] as const as answer, i (answer)}{i
								? ', '
								: ''}<b>{saved.total[answer]}</b>
							{LABEL[answer]()}{/each} · {m.tomp_sum_gaps({
							count: saved.gaps,
							total: board.areas.length,
							threshold: board.goal
						})}{#if dues.length}
							· {m.tomp_sum_next({ date: day(dues[0]!.due) })}{/if}
					</p>
				{/if}
				{#if option.id === 'radar'}
					<Radar board={paper} />
				{:else if option.id === 'overall'}
					<Overall board={paper} />
				{:else if option.id === 'heat'}
					<Heat board={paper} />
				{:else if option.id === 'sun'}
					<Sun board={paper} />
				{:else}
					<p class="line">{m.tomp_print_asks({ count: asks.length })}</p>
					<table class="print-table asks">
						<thead>
							<tr>
								<th scope="col">{m.tomp_print_ref()}</th>
								<th scope="col">{m.tomp_print_question()}</th>
								<th scope="col">{m.tomp_print_answer()}</th>
								<th scope="col">{m.tomp_print_note()}</th>
								<th scope="col">{m.tomp_print_due()}</th>
							</tr>
						</thead>
						{#each paper.sections as stats (stats.section.id)}
							{@const list = asks.filter((entry) => entry.section === stats.section)}
							{#if list.length}
								<tbody>
									<tr class="group">
										<th colspan="5" scope="rowgroup"
											>{stats.section.id} {text(stats.section.title)}</th
										>
									</tr>
									{#each list as entry (entry.id)}
										<tr>
											<td class="ref">{entry.ref}</td>
											<td>{text(entry.text)}</td>
											<td class="answer" data-answer={entry.answer}>{LABEL[entry.answer]()}</td>
											<td>{entry.note}</td>
											<td class="due">{entry.due ? day(entry.due) : ''}</td>
										</tr>
									{/each}
								</tbody>
							{/if}
						{/each}
					</table>
				{/if}
			</section>
		{/each}
	</div>
</section>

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

		& .button {
			display: inline-flex;
			gap: 0.4rem;
			align-items: center;
		}
	}

	.failed {
		margin-top: 0.5rem;
		font-size: 13px;
		color: var(--risk-high-ink);
	}

	.summary {
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem 1.6rem;
		padding: 0.7rem 0;
		margin-top: 0.8rem;
		font-size: 14.5px;
		color: var(--ink2);
		border-block: 1px solid var(--rule2);

		& b {
			font-weight: 600;
			color: var(--ink);
		}

		& .under b {
			color: var(--wax);
		}
	}

	.link {
		padding: 0;
		font: inherit;
		color: inherit;
		cursor: pointer;
		background: none;
		border: 0;
		border-bottom: 1px dotted var(--ink3);
		border-radius: 0;

		&:hover {
			color: var(--ink);
			border-bottom-color: var(--ink);
		}
	}

	.preview {
		display: flex;
		flex-wrap: wrap;
		gap: 0.35rem 0.6rem;
		align-items: center;
		padding: 0.55rem 0.9rem;
		margin-top: 0.8rem;
		font-size: 14px;
		color: var(--ink);
		background: color-mix(in srgb, var(--area-ki-soft) 60%, var(--sheet));
		border-radius: 14px;

		& .what {
			display: inline-flex;
			gap: 0.35rem;
			align-items: center;
			color: var(--area-ki);
		}

		& .chip {
			display: inline-flex;
			gap: 0.25rem;
			align-items: center;
			min-height: 0;
			padding: 0.1rem 0.55rem;
			font-family: var(--mono);
			font-size: 12px;
			color: var(--ink);
			cursor: pointer;
			background: var(--sheet);
			border: 0;
			border-radius: 999px;

			&:hover {
				color: var(--area-ki);
			}
		}

		& .aside {
			flex-basis: 100%;
			font-size: 12.5px;
			color: var(--ink3);
		}
	}

	.controls {
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem 1.5rem;
		align-items: center;
		margin: 1rem 0 0.75rem;
	}

	.views {
		display: inline-flex;
		flex-wrap: wrap;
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

	.target,
	.as-table {
		display: inline-flex;
		gap: 0.5rem;
		align-items: center;
		font-size: 13px;
		color: var(--ink2);
	}

	.target {
		& input {
			width: 8rem;
			accent-color: var(--wax);
		}

		& output {
			min-width: 2.8rem;
			font-family: var(--mono);
			font-size: 12.5px;
		}
	}

	.frame {
		position: relative;
		container-type: inline-size;
	}

	.stage {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 22rem);
		gap: 1.5rem;

		/* the chart stays in view beside a long panel */
		&:not(.wide) > div {
			position: sticky;
			top: 1rem;
			align-self: start;
		}

		&.wide {
			grid-template-columns: minmax(0, 1fr);
		}

		@container (max-width: 52rem) {
			grid-template-columns: minmax(0, 1fr);

			&:not(.wide) > div {
				position: static;
			}
		}
	}

	.under {
		color: var(--wax);
	}

	.note {
		margin-top: 0.4rem;
		font-size: 13px;
		color: var(--ink3);
	}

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

		& td.under {
			font-weight: 600;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.dashboard :global(*) {
			transition: none;
		}
	}

	/* the pages of the evaluation exist only on paper */
	.paper {
		display: none;
	}

	@media print {
		/* an annex to the entry, on landscape pages after it */
		@page tom-dashboard {
			size: A4 landscape;
			margin: 12mm 14mm 14mm;
		}

		.dashboard {
			page: tom-dashboard;
			break-before: page;
			margin-top: 0;
			print-color-adjust: exact;

			& .head {
				display: none;
			}
		}

		.paper {
			display: block;
		}

		.sheet {
			break-inside: avoid;

			& + .sheet {
				break-before: page;
			}

			/* a long list may run on to the next page */
			&.flow {
				break-inside: auto;
			}

			& .eyebrow {
				font-size: 8pt;
				color: #6e6960;
				letter-spacing: 0.04em;
				text-transform: uppercase;
			}

			& h3 {
				margin: 0.5mm 0 2mm;
				font-family: var(--serif);
				font-size: 15pt;
			}

			& .line {
				margin-bottom: 3mm;
				font-size: 10pt;
				color: #3d3a35;

				& .under {
					color: var(--wax);
				}
			}

			/* a chart fills the page's height, not its width */
			& :global(svg[viewBox]) {
				max-height: 125mm;
			}

			/* the radar's switch between sections and sub-areas */
			& :global(.axes) {
				display: none;
			}

			/* buttons print as what they show */
			& :global(button) {
				cursor: default;
			}

			& .asks {
				font-size: 8.5pt;

				& .group th {
					padding-top: 3mm;
					font-family: var(--serif);
					font-size: 10pt;
				}

				& .ref,
				& .due {
					white-space: nowrap;
				}

				& .ref {
					font-family: var(--mono);
				}

				& .answer {
					font-weight: 600;

					&[data-answer='nein'] {
						color: var(--wax);
					}
				}
			}
		}
	}

	.tip {
		position: absolute;
		z-index: 2;
		display: grid;
		gap: 0.1rem;
		max-width: 20rem;
		padding: 0.55rem 0.75rem;
		font-size: 12.5px;
		line-height: 1.4;
		color: var(--ink2);
		pointer-events: none;
		background: var(--sheet);
		border: 1px solid var(--rule2);
		border-radius: var(--radius-card);
		box-shadow: var(--shadow-float);

		& .strong {
			font-weight: 600;
			color: var(--ink);
		}

		& .quote {
			font-style: italic;
		}

		& .warn {
			color: var(--wax);
		}
	}
</style>
