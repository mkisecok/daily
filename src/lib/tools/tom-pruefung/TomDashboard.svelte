<!--
	@component
	The evaluation of a TOM review. A line on top says where the review stands:
	the rate against the target, how many answers are missing for it, the gaps
	and the next deadline. Five views read the same answers: "Netz" against the
	target, "Gesamt" with the plan to reach it, "Heatmap" with every question,
	"Sonnenrad" as one round picture, "Rückfragen" as a letter to the
	contractor. Clicking anything explains it in the panel beside the chart; a
	threshold slider brings weak areas forward. The sections also read as a
	table, and the review downloads as an Excel workbook.
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import Icon from '#lib/ui/Icon.svelte';
	import type { RecordView } from '../../records/types.js';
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

	let { record }: { record: RecordView } = $props();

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
	let started = false;
	$effect.pre(() => {
		board.sections = review(record.data);
		board.goal = target(record.data);
		if (started) return;
		started = true;
		board.threshold = board.goal;
		// start on the section furthest below the target, so the panel says something at once
		const weakest = board.sections
			.filter((s) => s.tally.rate !== null)
			.toSorted((a, b) => (a.tally.rate ?? 0) - (b.tally.rate ?? 0))[0];
		if (weakest) board.select({ kind: 'section', id: weakest.section.id });
	});

	const total = $derived(board.total);
	const need = $derived(toTarget(total, board.goal));
	const gaps = $derived(board.areas.filter((area) => board.below(area.tally.rate)).length);
	const dues = $derived(
		board.entries.filter((entry) => entry.due).toSorted((a, b) => a.due.localeCompare(b.due))
	);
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
				`tom-pruefung-${name || 'export'}-${today}.xlsx`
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

	<p class="summary">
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
				threshold: board.threshold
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
		<label class="threshold">
			{m.tomp_threshold()}
			<input type="range" min="0" max="100" step="5" bind:value={board.threshold} />
			<output>{board.threshold} %</output>
		</label>
		<label class="as-table"><input type="checkbox" bind:checked={table} />{m.tomp_as_table()}</label
		>
	</div>

	<div class="frame" bind:this={board.frame}>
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
									<td class:under={board.below(count.rate)}>{percent(count.rate)}</td>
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
			{#if !table && view !== 'asks'}<Detail {board} />{/if}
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

	.threshold,
	.as-table {
		display: inline-flex;
		gap: 0.5rem;
		align-items: center;
		font-size: 13px;
		color: var(--ink2);
	}

	.threshold {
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
		grid-template-columns: minmax(0, 1fr) minmax(0, 20rem);
		gap: 1.5rem;

		&.wide {
			grid-template-columns: minmax(0, 1fr);
		}

		@container (max-width: 52rem) {
			grid-template-columns: minmax(0, 1fr);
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
