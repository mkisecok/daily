<!--
	@component
	"Heatmap": every question as a square, row by row per sub-area, coloured by
	its answer. A dot marks a note, a ring a deadline. Sub-areas at or above
	the highlight threshold step back so the gaps stand out.
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { text } from '../../i18n.js';
	import { percent } from '../model.js';
	import type { Board } from './board.svelte.js';

	let { board }: { board: Board } = $props();
</script>

{#each board.sections as stats (stats.section.id)}
	<section class="block">
		<button
			type="button"
			class="head"
			onclick={() => board.select({ kind: 'section', id: stats.section.id })}
		>
			{stats.section.id}
			{text(stats.section.title)}
			<span class:under={board.under(stats.tally.rate)}>{percent(stats.tally.rate)}</span>
		</button>
		{#each stats.areas as area (area.ref)}
			<div
				class="row"
				class:selected={board.selection.kind === 'area' && board.selection.id === area.ref}
				class:quiet={area.tally.rate !== null && !board.under(area.tally.rate)}
			>
				<button
					type="button"
					class="label"
					onclick={() => board.select({ kind: 'area', id: area.ref })}
					onpointermove={(event) => board.show(event, board.areaTip(area))}
					onpointerleave={board.hide}
				>
					<b>{area.ref.replace(`${stats.section.id}-`, '')}</b>{text(area.title)}
				</button>
				<span class="cells">
					{#each area.entries as entry (entry.id)}
						<button
							type="button"
							tabindex="-1"
							aria-label={entry.ref}
							class="cell"
							class:noted={entry.note}
							class:due={entry.due}
							class:hot={board.hot === entry.ref}
							class:planned={board.isPlanned(entry)}
							data-answer={entry.answer}
							onclick={() => board.select({ kind: 'area', id: area.ref }, entry.ref)}
							onpointermove={(event) => board.show(event, board.entryTip(entry))}
							onpointerleave={board.hide}
						></button>
					{/each}
				</span>
				<span class="pct" class:under={board.under(area.tally.rate)}
					>{percent(area.tally.rate)}</span
				>
			</div>
		{/each}
	</section>
{/each}
<p class="note">
	{m.tomp_heat_note({ threshold: board.goal })}{#if board.planned.length}
		{m.tomp_preview_heat()}{/if}
</p>

<style>
	button {
		font: inherit;
		color: inherit;
		text-align: left;
		cursor: pointer;
		background: none;
		border: 0;
		padding: 0;
	}

	.block {
		margin-bottom: 0.9rem;
	}

	.head {
		display: flex;
		justify-content: space-between;
		width: 100%;
		padding-bottom: 0.25rem;
		margin-bottom: 0.2rem;
		font-family: var(--serif);
		font-size: 15px;
		font-weight: 600;
		border-bottom: 1px solid var(--rule2);

		& span {
			font-family: var(--sans);
			font-size: 13px;
			font-weight: 400;
			color: var(--ink3);
		}
	}

	.under {
		font-weight: 600 !important;
		color: var(--wax) !important;
	}

	.row {
		display: grid;
		grid-template-columns: minmax(0, 15rem) minmax(0, 1fr) 3rem;
		gap: 0.75rem;
		align-items: center;
		padding: 0.2rem 0.3rem;
		margin: 0 -0.3rem;
		border-radius: 6px;
		transition: opacity 0.15s;

		&.quiet {
			opacity: 0.45;
		}

		&.quiet:hover,
		&.selected {
			opacity: 1;
		}

		&.selected {
			background: var(--rule2);
		}

		@container (max-width: 34rem) {
			grid-template-columns: minmax(0, 1fr) 3rem;

			& .cells {
				grid-column: 1 / -1;
				grid-row: 2;
			}
		}
	}

	.label {
		overflow: hidden;
		font-size: 13px;
		color: var(--ink2);
		text-overflow: ellipsis;
		white-space: nowrap;

		& b {
			margin-right: 0.4rem;
			font-family: var(--mono);
			font-size: 11.5px;
			font-weight: 400;
			color: var(--ink3);
		}
	}

	.cells {
		display: flex;
		flex-wrap: wrap;
		gap: 3px;
	}

	.cell {
		position: relative;
		width: 14px;
		height: 14px;
		background: var(--fill);
		border-radius: 3px;
		transition: background 0.4s;

		&:hover {
			outline: 2px solid var(--ink);
			outline-offset: 1px;
		}

		&.noted::after {
			position: absolute;
			inset: 4px;
			content: '';
			background: var(--sheet);
			border-radius: 50%;
		}

		&.due {
			box-shadow:
				0 0 0 1.5px var(--sheet),
				0 0 0 3px var(--wax);
		}

		&.planned {
			outline: 2px solid var(--area-ki);
			outline-offset: 1px;
		}

		&.hot {
			outline: 2px solid var(--ink);
			outline-offset: 1px;
		}
	}

	.cell[data-answer='offen'] {
		border: 1px dashed var(--answer-open-edge);
	}

	.pct {
		font-size: 13px;
		text-align: right;
		font-variant-numeric: tabular-nums;
		color: var(--ink3);
	}

	.note {
		font-size: 13px;
		color: var(--ink3);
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
</style>
