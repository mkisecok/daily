<!--
	@component
	"Netz": the fulfilment of each section, or each sub-area, against the target.
	Three lines: what is met, the target, and what is reachable once every
	partly answer is met. Wedges mark the gap below the highlight threshold,
	dots grow with the number of questions. With recommendations ticked the
	shape moves to where they lead and a thin line keeps the saved state.
-->
<script lang="ts">
	import { prefersReducedMotion, Tween } from 'svelte/motion';
	import { m } from '#lib/paraglide/messages.js';
	import { text } from '../../i18n.js';
	import { percent, reachable, type Tally } from '../model.js';
	import type { Board } from './board.svelte.js';
	import { short } from './text.js';

	let { board }: { board: Board } = $props();

	let axes = $state<'sections' | 'areas'>('sections');

	type Spoke = {
		key: string;
		label: string;
		tally: Tally;
		/** the saved rate where a ticked recommendation moves it */
		before: number | null;
		size: number;
		selected: boolean;
	};
	const spokes = $derived<Spoke[]>(
		axes === 'sections'
			? board.sections.map((s) => ({
					key: s.section.id,
					label: `${s.section.id} ${short(text(s.section.title))}`,
					tally: s.tally,
					before: board.before(s),
					size: s.entries.length,
					selected: board.selection.kind === 'section' && board.selection.id === s.section.id
				}))
			: board.areas
					.filter((a) => a.tally.rate !== null)
					.map((a) => ({
						key: a.ref,
						label: a.ref,
						tally: a.tally,
						before: board.before(a),
						size: a.entries.length,
						selected: board.selection.kind === 'area' && board.selection.id === a.ref
					}))
	);
	const rated = $derived(board.areas.filter((a) => a.tally.rate !== null).length);

	const R = 200;
	const CX = 340;
	const CY = 270;
	const point = (index: number, value: number) => {
		const angle = -Math.PI / 2 + (index * 2 * Math.PI) / spokes.length;
		return [CX + Math.cos(angle) * R * value, CY + Math.sin(angle) * R * value] as const;
	};
	const line = (values: number[]) =>
		values
			.map((value, index) =>
				point(index, value)
					.map((v) => v.toFixed(1))
					.join(',')
			)
			.join(' ');
	const rates = $derived(spokes.map((s) => s.tally.rate ?? 0));
	const moving = Tween.of(() => rates, {
		duration: () => (prefersReducedMotion.current ? 0 : 450),
		// switching the axes changes the number of spokes: nothing to move between
		interpolate: (from, to) => (t) =>
			from.length === to.length ? to.map((rate, i) => from[i]! + (rate - from[i]!) * t) : to
	});
	/** the drawn rates, on their way to the new ones; never of another set of spokes */
	const actual = $derived(moving.current.length === rates.length ? moving.current : rates);
	const moved = $derived(spokes.some((s) => s.before !== null));

	/** the gap between threshold and actual around a spoke, halfway to its neighbours */
	function wedge(index: number) {
		const n = spokes.length;
		const next = (index + 1) % n;
		const prev = (index - 1 + n) % n;
		const t = board.goal / 100;
		const mid = (a: number, b: number, va: number, vb: number) => {
			const [x1, y1] = point(a, va);
			const [x2, y2] = point(b, vb);
			return [(x1 + x2) / 2, (y1 + y2) / 2] as const;
		};
		return [
			mid(index, prev, t, t),
			point(index, t),
			mid(index, next, t, t),
			mid(index, next, actual[index]!, actual[next]!),
			point(index, actual[index]!),
			mid(index, prev, actual[index]!, actual[prev]!)
		]
			.map((p) => p.map((v) => v.toFixed(1)).join(','))
			.join(' ');
	}

	function pick(spoke: Spoke) {
		board.select({ kind: axes === 'sections' ? 'section' : 'area', id: spoke.key });
	}
	function hover(event: PointerEvent, spoke: Spoke) {
		if (axes === 'sections') {
			const stats = board.sections.find((s) => s.section.id === spoke.key);
			if (stats) board.show(event, board.sectionTip(stats));
		} else {
			const area = board.areas.find((a) => a.ref === spoke.key);
			if (area) board.show(event, board.areaTip(area));
		}
	}
</script>

<div class="axes" role="group" aria-label={m.tomp_axes()}>
	{m.tomp_axes()}
	<button type="button" aria-pressed={axes === 'sections'} onclick={() => (axes = 'sections')}
		>{m.tomp_axes_sections({ count: board.sections.length })}</button
	>
	<button type="button" aria-pressed={axes === 'areas'} onclick={() => (axes = 'areas')}
		>{m.tomp_axes_areas({ count: rated })}</button
	>
</div>

<svg viewBox="-60 0 800 545" role="img" aria-label={m.tomp_chart_label()}>
	{#each [0.25, 0.5, 0.75, 1] as level (level)}
		<polygon class="grid" points={line(spokes.map(() => level))} />
		<text class="tick" x={CX + 4} y={CY - R * level + 12}>{level * 100}</text>
	{/each}
	{#each spokes as spoke, index (spoke.key)}
		{@const [x, y] = point(index, 1)}
		<line class="grid" x1={CX} y1={CY} x2={x} y2={y} />
	{/each}
	<polygon class="reachable" points={line(spokes.map((s) => reachable(s.tally) ?? 0))} />
	<polygon class="goal" points={line(spokes.map(() => board.goal / 100))} />
	{#if moved}
		<polygon class="before" points={line(spokes.map((s) => s.before ?? s.tally.rate ?? 0))} />
	{/if}
	<polygon class="actual" points={line(actual)} />
	{#each spokes as spoke, index (spoke.key)}
		{#if board.under(spoke.tally.rate)}<polygon class="gap" points={wedge(index)} />{/if}
	{/each}
	{#each spokes as spoke, index (spoke.key)}
		{@const [px, py] = point(index, actual[index]!)}
		{@const [lx, ly] = point(index, axes === 'sections' ? 1.16 : 1.08)}
		{@const anchor = Math.abs(lx - CX) < 20 ? 'middle' : lx > CX ? 'start' : 'end'}
		{@const radius = axes === 'sections' ? 4 + Math.sqrt(spoke.size) / 1.6 : 4.5}
		{@const under = board.under(spoke.tally.rate)}
		<g
			class="spoke"
			role="button"
			tabindex="0"
			aria-label="{spoke.label}: {percent(spoke.tally.rate)}"
			onclick={() => pick(spoke)}
			onkeydown={(event) => (event.key === 'Enter' || event.key === ' ') && pick(spoke)}
			onpointermove={(event) => hover(event, spoke)}
			onpointerleave={board.hide}
		>
			<circle class="dot" class:under cx={px} cy={py} r={radius.toFixed(1)} />
			{#if spoke.selected}<circle class="ring" cx={px} cy={py} r={(radius + 5).toFixed(1)} />{/if}
			{#if axes === 'sections'}
				<text class="name" class:selected={spoke.selected} x={lx} y={ly - 4} text-anchor={anchor}
					>{spoke.label}</text
				>
				<text class="value" class:under x={lx} y={ly + 13} text-anchor={anchor}
					>{percent(spoke.tally.rate)}{spoke.before !== null
						? ` ${m.tomp_preview_before({ rate: percent(spoke.before) })}`
						: ''}{spoke.tally.offen
						? ` · ${m.tomp_open_count({ count: spoke.tally.offen })}`
						: ''}</text
				>
			{:else}
				<text
					class="ref"
					class:under
					class:selected={spoke.selected}
					x={lx}
					y={ly + 4}
					text-anchor={anchor}>{spoke.label}</text
				>
			{/if}
		</g>
	{/each}
</svg>

<p class="legend">
	<span
		><svg width="22" height="8" aria-hidden="true"
			><line class="actual" x1="0" y1="4" x2="22" y2="4" /></svg
		>{moved ? m.tomp_preview_actual() : m.tomp_actual()}</span
	>
	{#if moved}
		<span
			><svg width="22" height="8" aria-hidden="true"
				><line class="before" x1="0" y1="4" x2="22" y2="4" /></svg
			>{m.tomp_preview_stored()}</span
		>
	{/if}
	<span
		><svg width="22" height="8" aria-hidden="true"
			><line class="goal" x1="0" y1="4" x2="22" y2="4" /></svg
		>{m.tomp_target({ target: board.goal })}</span
	>
	<span
		><svg width="22" height="8" aria-hidden="true"
			><line class="reachable" x1="0" y1="4" x2="22" y2="4" /></svg
		>{m.tomp_reachable()}</span
	>
	<span><i class="gap-swatch"></i>{m.tomp_gap({ threshold: board.goal })}</span>
	{#if axes === 'sections'}<span>{m.tomp_dot_size()}</span>{/if}
</p>

<style>
	.axes {
		display: flex;
		gap: 2px;
		align-items: center;
		font-size: 13px;
		color: var(--ink3);

		& button {
			margin-left: 0.25rem;
			padding: 0.1rem 0.55rem;
			font: inherit;
			color: var(--ink3);
			cursor: pointer;
			background: none;
			border: 0;
			border-radius: 6px;

			&[aria-pressed='true'] {
				color: var(--ink);
				background: var(--rule2);
			}
		}
	}

	svg {
		display: block;
		width: 100%;
		height: auto;
		overflow: visible;

		& text {
			font-family: var(--sans);
			fill: var(--ink2);
		}
	}

	.grid {
		fill: none;
		stroke: var(--rule2);
	}

	.tick {
		font-size: 10.5px;
		fill: var(--ink3) !important;
	}

	.goal {
		fill: none;
		stroke: var(--ink);
		stroke-dasharray: 6 4;
		stroke-width: 1.3;
	}

	.reachable {
		fill: none;
		stroke: var(--answer-yes);
		stroke-dasharray: 2 4;
		stroke-width: 1.4;
	}

	.actual {
		fill: color-mix(in oklab, var(--answer-yes) 14%, transparent);
		stroke: var(--answer-yes);
		stroke-linejoin: round;
		stroke-width: 2.2;
	}

	.before {
		fill: none;
		stroke: var(--area-ki);
		stroke-width: 1.4;
	}

	.gap {
		fill: color-mix(in oklab, var(--answer-no) 20%, transparent);
	}

	.spoke {
		cursor: pointer;
		outline: none;

		&:focus-visible .dot {
			stroke: var(--ink);
		}
	}

	.dot {
		fill: var(--answer-yes);
		stroke: var(--sheet);
		stroke-width: 2;

		&.under {
			fill: var(--answer-no);
		}
	}

	.ring {
		fill: none;
		stroke: var(--ink);
		stroke-width: 1.5;
	}

	.name {
		font-size: 13.5px;
		fill: var(--ink) !important;

		&.selected {
			font-weight: 600;
		}
	}

	.value {
		font-size: 13px;
		fill: var(--ink3) !important;

		&.under {
			font-weight: 600;
			fill: var(--wax) !important;
		}
	}

	.ref {
		font-family: var(--mono) !important;
		font-size: 11px;
		fill: var(--ink3) !important;

		&.under {
			fill: var(--wax) !important;
		}

		&.selected {
			font-weight: 600;
		}
	}

	.legend {
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem 1.1rem;
		margin-top: 0.4rem;
		font-size: 12.5px;
		color: var(--ink3);

		& span {
			display: inline-flex;
			gap: 0.35rem;
			align-items: center;
		}

		& svg {
			display: inline;
			width: 22px;
		}
	}

	.gap-swatch {
		display: inline-block;
		width: 14px;
		height: 10px;
		background: color-mix(in oklab, var(--answer-no) 25%, transparent);
	}
</style>
