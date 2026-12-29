<!--
	@component
	"Sonnenrad": the whole review in one round picture. Inside the sections,
	in the middle their sub-areas, outside every single question. The width of
	a piece is its number of questions; the colour runs from far below the
	target to met. Clicking a section brings it forward, the centre shows all.
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { text } from '../../i18n.js';
	import { percent } from '../model.js';
	import type { Board } from './board.svelte.js';
	import { short } from './text.js';

	let { board }: { board: Board } = $props();

	const CX = 300;
	const CY = 300;
	const RINGS = [
		[70, 150],
		[154, 232],
		[238, 262]
	] as const;

	const count = $derived(board.entries.length);
	const angle = (index: number) => (index / count) * 2 * Math.PI - Math.PI / 2;
	const p = (a: number, r: number) =>
		`${(CX + Math.cos(a) * r).toFixed(1)},${(CY + Math.sin(a) * r).toFixed(1)}`;
	/** a ring piece between two angles, shrunk by a gap on both ends */
	function arc(from: number, to: number, [r0, r1]: readonly [number, number], gap: number) {
		const a0 = angle(from) + gap;
		const a1 = angle(to) - gap;
		const large = a1 - a0 > Math.PI ? 1 : 0;
		return `M${p(a0, r1)} A${r1},${r1} 0 ${large} 1 ${p(a1, r1)} L${p(a1, r0)} A${r0},${r0} 0 ${large} 0 ${p(a0, r0)} Z`;
	}
	const centre = (from: number, to: number, [r0, r1]: readonly [number, number]) => {
		const a = (angle(from) + angle(to)) / 2;
		const r = (r0 + r1) / 2;
		return [CX + Math.cos(a) * r, CY + Math.sin(a) * r] as const;
	};

	/** each section with the index of its first question, and the same for each sub-area */
	const layout = $derived.by(() => {
		let at = 0;
		return board.sections.map((stats) => {
			const start = at;
			const areas = stats.areas.map((area) => {
				const from = at;
				at += area.entries.length;
				return { area, from, to: at };
			});
			return { stats, from: start, to: at, areas };
		});
	});

	const focus = $derived.by(() => {
		const selection = board.selection;
		if (selection.kind === 'section') return selection.id;
		if (selection.kind === 'area')
			return board.areas.find((a) => a.ref === selection.id)?.section.id ?? null;
		return null;
	});
	const focused = $derived(board.sections.find((s) => s.section.id === focus));
	const shown = $derived(focused?.tally ?? board.total);
	/** dark ink on light pieces, light on dark ones */
	const ink = (rate: number | null) => ((rate ?? 1) < 0.6 ? 'var(--sheet)' : 'var(--ink)');
</script>

<svg viewBox="0 0 600 600" role="img" aria-label={m.tomp_sun_label()}>
	{#each layout as { stats, from, to, areas } (stats.section.id)}
		{@const dim = focus !== null && focus !== stats.section.id}
		{#each areas as { area, from: a0 } (area.ref)}
			{#each area.entries as entry, index (entry.id)}
				<path
					role="presentation"
					class="piece"
					class:dim
					class:planned={board.isPlanned(entry)}
					data-answer={entry.answer}
					d={arc(a0 + index, a0 + index + 1, RINGS[2], 0.002)}
					onclick={() => board.select({ kind: 'area', id: area.ref }, entry.ref)}
					onpointermove={(event) => board.show(event, board.entryTip(entry))}
					onpointerleave={board.hide}
				/>
			{/each}
		{/each}
		{#each areas as { area, from: a0, to: a1 } (area.ref)}
			{@const [tx, ty] = centre(a0, a1, RINGS[1])}
			<path
				role="presentation"
				class="piece"
				class:dim
				class:selected={board.selection.kind === 'area' && board.selection.id === area.ref}
				style:fill={board.fill(area.tally.rate)}
				d={arc(a0, a1, RINGS[1], 0.004)}
				onclick={() => board.select({ kind: 'area', id: area.ref })}
				onpointermove={(event) => board.show(event, board.areaTip(area))}
				onpointerleave={board.hide}
			/>
			{#if angle(a1) - angle(a0) > 0.09}
				<text class="ref" x={tx} y={ty + 4} style:fill={ink(area.tally.rate)}
					>{area.ref.replace(`${stats.section.id}-`, `${stats.section.id.slice(1)}·`)}</text
				>
			{/if}
		{/each}
		{@const [sx, sy] = centre(from, to, RINGS[0])}
		<path
			role="button"
			tabindex="0"
			aria-label="{stats.section.id} {text(stats.section.title)}: {percent(stats.tally.rate)}"
			class="piece section"
			class:selected={focus === stats.section.id}
			style:fill={board.fill(stats.tally.rate)}
			d={arc(from, to, RINGS[0], 0.006)}
			onclick={() => board.select({ kind: 'section', id: stats.section.id })}
			onkeydown={(event) =>
				(event.key === 'Enter' || event.key === ' ') &&
				board.select({ kind: 'section', id: stats.section.id })}
			onpointermove={(event) => board.show(event, board.sectionTip(stats))}
			onpointerleave={board.hide}
		/>
		{#if angle(to) - angle(from) > 0.18}
			<text class="id" x={sx} y={sy - 2} style:fill={ink(stats.tally.rate)}>{stats.section.id}</text
			>
			<text class="rate" x={sx} y={sy + 13} style:fill={ink(stats.tally.rate)}
				>{percent(stats.tally.rate)}</text
			>
		{/if}
	{/each}
	<circle
		role="button"
		tabindex="0"
		aria-label={m.tomp_sun_reset()}
		class="middle"
		cx={CX}
		cy={CY}
		r="64"
		onclick={() => board.select({ kind: 'answer', id: 'nein' })}
		onkeydown={(event) =>
			(event.key === 'Enter' || event.key === ' ') && board.select({ kind: 'answer', id: 'nein' })}
	/>
	<text class="big" class:under={board.under(shown.rate)} x={CX} y={CY - 6}
		>{percent(shown.rate)}</text
	>
	<text class="what" x={CX} y={CY + 14}
		>{focused ? short(text(focused.section.title)) : m.tomp_sun_all()}</text
	>
	{#if focused}<text class="reset" x={CX} y={CY + 31}>{m.tomp_sun_reset()}</text>{/if}
</svg>

<p class="key">
	<span>{m.tomp_sun_rings({ count })}</span>
	<span><i class="scale"></i>{m.tomp_sun_scale()}</span>
</p>

<style>
	svg {
		display: block;
		width: 100%;
		max-width: 37rem;
		height: auto;
		margin: 0 auto;

		& text {
			font-family: var(--sans);
			text-anchor: middle;
			pointer-events: none;
		}
	}

	.piece {
		cursor: pointer;
		outline: none;
		fill: var(--fill);
		transition:
			opacity 0.15s,
			fill 0.4s;

		&.planned {
			stroke: var(--area-ki);
			stroke-width: 1.5;
		}

		&.dim {
			opacity: 0.25;
		}

		&.selected,
		&:focus-visible {
			stroke: var(--ink);
			stroke-width: 2;
		}

		&:hover {
			opacity: 0.85;
		}
	}

	.ref {
		font-family: var(--mono) !important;
		font-size: 10.5px;
	}

	.id {
		font-size: 12.5px;
		font-weight: 600;
	}

	.rate {
		font-size: 11px;
	}

	.middle {
		cursor: pointer;
		fill: var(--sheet);
		outline: none;
	}

	.big {
		font-family: var(--serif) !important;
		font-size: 26px;
		font-weight: 600;
		fill: var(--ink);

		&.under {
			fill: var(--wax);
		}
	}

	.what {
		font-size: 11.5px;
		fill: var(--ink3);
	}

	.reset {
		font-size: 10.5px;
		fill: var(--navy);
	}

	.key {
		display: flex;
		flex-wrap: wrap;
		gap: 0.3rem 1.1rem;
		justify-content: center;
		margin-top: 0.5rem;
		font-size: 12.5px;
		color: var(--ink3);

		& span {
			display: inline-flex;
			gap: 0.4rem;
			align-items: center;
		}
	}

	.scale {
		display: inline-block;
		width: 60px;
		height: 10px;
		background: linear-gradient(
			90deg,
			var(--answer-no),
			var(--answer-partly) 50%,
			color-mix(in oklab, var(--answer-yes) 40%, var(--sheet)) 75%,
			var(--answer-yes)
		);
		border-radius: 3px;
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
