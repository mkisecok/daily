<!--
	@component
	The DSK risk matrix: severity up, likelihood across, each cell tinted by
	the band Kurzpapier Nr. 18 puts it in, stronger towards the top right. Each
	risk sits as a numbered marker in its cell; several in one cell spread out.
	`filled` draws the markers solid (residual risk) instead of hollow, and a
	point with `from` trails back to where it came from. With `onselect` the
	markers are buttons; the `selected` one stands out and `ghost` draws where
	it lands with the measures chosen, `advised` where the AI's would take it.
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { text } from '../i18n.js';
	import { riskLevel, SCALE, type Rating } from './definition.js';

	type Point = { n: number; rating: Rating; from?: Rating };

	let {
		points,
		filled = false,
		label,
		selected = null,
		onselect,
		ghost = null,
		advised = null,
		markerLabel = (n) => String(n)
	}: {
		points: Point[];
		filled?: boolean;
		/** accessible name: the phase and every risk with its rating */
		label: string;
		/** the number of the risk in focus; the others fade */
		selected?: number | null;
		onselect?: (n: number) => void;
		/** where the selected risk lands with the chosen measures */
		ghost?: Rating | null;
		/** where it would land with the measures the AI recommends */
		advised?: Rating | null;
		/** accessible name of a marker button */
		markerLabel?: (n: number) => string;
	} = $props();

	const CELL = 100;
	const GAP = 34;
	const RADIUS = 15;
	const STEPS = [1, 2, 3, 4];

	/** marker positions in the 400 × 400 plot, at most two in a row per cell */
	function place(list: { n: number; rating: Rating }[]) {
		const cells: Record<string, typeof list> = {};
		for (const point of list) {
			(cells[`${point.rating.likelihood},${point.rating.severity}`] ??= []).push(point);
		}
		return Object.values(cells).flatMap((group) => {
			const perRow = group.length > 4 ? 3 : 2;
			const gap = group.length > 4 ? 30 : GAP;
			const rows = Math.ceil(group.length / perRow);
			return group.map((point, index) => {
				const row = Math.floor(index / perRow);
				const inRow = row === rows - 1 ? group.length - row * perRow : perRow;
				const column = index % perRow;
				return {
					n: point.n,
					x: (point.rating.likelihood - 0.5) * CELL + (column - (inRow - 1) / 2) * gap,
					y: 400 - (point.rating.severity - 0.5) * CELL + (row - (rows - 1) / 2) * gap
				};
			});
		});
	}

	const placed = $derived(place(points));
	const levelOf = (rating: Rating) => riskLevel(rating.likelihood, rating.severity);
	const isSame = (a: Rating, b: Rating) =>
		a.likelihood === b.likelihood && a.severity === b.severity;

	type Trail = { n: number; path: string; x: number; y: number };

	/** a gentle arc that starts and ends at the edge of the two markers */
	function toTrail(
		n: number,
		from: { x: number; y: number },
		to: { x: number; y: number }
	): Trail | null {
		const [dx, dy] = [to.x - from.x, to.y - from.y];
		const length = Math.hypot(dx, dy);
		if (length < RADIUS * 2.6) return null;

		const [ux, uy] = [dx / length, dy / length];
		const start = { x: from.x + ux * 7, y: from.y + uy * 7 };
		const end = { x: to.x - ux * (RADIUS + 6), y: to.y - uy * (RADIUS + 6) };
		const bend = length * 0.12;
		const middle = {
			x: (start.x + end.x) / 2 + uy * bend,
			y: (start.y + end.y) / 2 - ux * bend
		};
		return {
			n,
			path: `M${start.x},${start.y} Q${middle.x},${middle.y} ${end.x},${end.y}`,
			x: from.x,
			y: from.y
		};
	}

	/** where the points with `from` came from */
	const trails = $derived.by(() => {
		const moved = points.flatMap(({ n, rating, from }) =>
			from && !isSame(from, rating) ? [{ n, rating: from }] : []
		);
		return place(moved).flatMap((start) => {
			const end = placed.find(({ n }) => n === start.n);
			return (end && toTrail(start.n, start, end)) ?? [];
		});
	});

	/** the way of the selected marker to another cell, null when it stays */
	function landingOn(rating: Rating | null) {
		if (selected === null || !rating) return null;
		const start = placed.find(({ n }) => n === selected);
		const point = points.find(({ n }) => n === selected);
		if (!start || !point || isSame(point.rating, rating)) return null;

		const to = {
			x: (rating.likelihood - 0.5) * CELL,
			y: 400 - (rating.severity - 0.5) * CELL
		};
		return { ...to, trail: toTrail(selected, start, to), level: levelOf(rating) };
	}

	const landing = $derived(landingOn(ghost));
	const proposal = $derived(advised && ghost && isSame(advised, ghost) ? null : landingOn(advised));
	const target = $derived(ghost ?? points.find(({ n }) => n === selected)?.rating);
	const uid = $props.id();
</script>

<svg class="matrix" viewBox="-120 -8 536 484" role="img" aria-label={label}>
	<defs>
		<marker
			id="{uid}-tip"
			viewBox="0 0 8 8"
			refX="6"
			refY="4"
			markerWidth="7"
			markerHeight="7"
			orient="auto-start-reverse"
		>
			<path d="M1,1 L6.5,4 L1,7" class="tip" />
		</marker>
	</defs>

	{#each STEPS as severity (severity)}
		{#each STEPS as likelihood (likelihood)}
			<rect
				class="cell"
				class:target={selected !== null && !!target && isSame(target, { likelihood, severity })}
				data-level={levelOf({ likelihood, severity })}
				style:--heat="{(likelihood + severity) * 5}%"
				x={(likelihood - 1) * CELL + 3}
				y={400 - severity * CELL + 3}
				width={CELL - 6}
				height={CELL - 6}
				rx="14"
			/>
		{/each}
	{/each}

	{#each trails as trail (trail.n)}
		<g class="trail" class:dim={selected !== null && trail.n !== selected} aria-hidden="true">
			<circle cx={trail.x} cy={trail.y} r="4.5" />
			<path d={trail.path} marker-end="url(#{uid}-tip)" />
		</g>
	{/each}
	{#if landing?.trail}
		<g class="trail" aria-hidden="true">
			<path d={landing.trail.path} marker-end="url(#{uid}-tip)" />
		</g>
	{/if}

	{#if proposal}
		<g class="trail proposal" aria-hidden="true">
			{#if proposal.trail}<path d={proposal.trail.path} />{/if}
			<circle class="goal" cx={proposal.x} cy={proposal.y} r={RADIUS + 1} />
			<text x={proposal.x} y={proposal.y + 5}>{selected}</text>
		</g>
	{/if}

	{#each placed as marker (marker.n)}
		{@const level = levelOf(points.find(({ n }) => n === marker.n)!.rating)}
		{@const dim = selected !== null && marker.n !== selected}
		{#if onselect}
			<g
				class={['marker', 'pick', { filled, dim, active: marker.n === selected }]}
				data-level={level}
				style:transform="translate({marker.x}px, {marker.y}px)"
				role="button"
				tabindex="0"
				aria-pressed={marker.n === selected}
				aria-label={markerLabel(marker.n)}
				onclick={() => onselect(marker.n)}
				onkeydown={(event) => {
					if (event.key === 'Enter' || event.key === ' ') {
						event.preventDefault();
						onselect(marker.n);
					}
				}}
			>
				<circle class="hit" r="22" />
				<circle class="dot" r={RADIUS} />
				<text y="5">{marker.n}</text>
			</g>
		{:else}
			<g
				class={['marker', { filled }]}
				data-level={level}
				style:transform="translate({marker.x}px, {marker.y}px)"
			>
				<circle class="dot" r={RADIUS} />
				<text y="5">{marker.n}</text>
			</g>
		{/if}
	{/each}

	{#if landing}
		<g
			class="marker filled ghost"
			data-level={landing.level}
			style:transform="translate({landing.x}px, {landing.y}px)"
			aria-hidden="true"
		>
			<circle class="dot" r={RADIUS + 1} />
			<text y="5">{selected}</text>
		</g>
	{/if}

	<g class="axis" aria-hidden="true">
		{#each SCALE as step, k (step.value)}
			<text class="tick" x="-10" y={400 - (k + 0.5) * CELL + 4} text-anchor="end"
				>{text(step.label)}</text
			>
			<text class="tick" x={(k + 0.5) * CELL} y="422" text-anchor="middle">{text(step.label)}</text>
		{/each}
		<text class="title" x="200" y="456" text-anchor="middle">{m.dsfa_dash_likelihood()} →</text>
		<text class="title" transform="translate(-106,200) rotate(-90)" text-anchor="middle"
			>{m.dsfa_dash_severity()} →</text
		>
	</g>
</svg>

<style>
	.matrix {
		display: block;
		width: 100%;
		max-width: 34rem;
		margin-inline: auto;
		font-family: var(--sans);
	}

	[data-level='gering'] {
		--fill: var(--risk-low);
		--level-ink: var(--risk-low-ink);
	}

	[data-level='risiko'] {
		--fill: var(--risk-mid);
		--level-ink: var(--risk-mid-ink);
	}

	[data-level='hoch'] {
		--fill: var(--risk-high);
		--level-ink: var(--risk-high-ink);
	}

	.cell {
		fill: color-mix(in srgb, var(--fill) calc(18% + var(--heat)), var(--sheet));
		transition: stroke-width 0.2s;

		&.target {
			stroke: var(--level-ink);
			stroke-width: 2.5;
		}
	}

	/* hollow before measures, solid after, in the colour of its band */
	.marker {
		transition:
			transform 0.45s cubic-bezier(0.3, 0.7, 0.2, 1),
			opacity 0.2s;

		& .dot {
			fill: var(--sheet);
			stroke: var(--level-ink);
			stroke-width: 2.5;
			transition: r 0.15s;
		}

		& text {
			font-size: 13.5px;
			font-weight: 700;
			fill: var(--ink);
			text-anchor: middle;
		}

		&.filled {
			& .dot {
				fill: var(--level-ink);
				stroke: var(--sheet);
				stroke-width: 2;
			}

			& text {
				fill: var(--sheet);
			}
		}

		&.dim {
			opacity: 0.4;
		}
	}

	.pick {
		cursor: pointer;
		outline: none;

		& .hit {
			fill: transparent;
		}

		&:hover .dot,
		&:focus-visible .dot,
		&.active .dot {
			r: 18px;
		}

		&:focus-visible .dot {
			stroke: var(--ink);
			stroke-width: 3.5;
		}
	}

	.trail {
		& path {
			fill: none;
			stroke: var(--ink2);
			stroke-width: 1.75;
			stroke-dasharray: 1 5;
			stroke-linecap: round;
		}

		& circle {
			fill: var(--sheet);
			stroke: var(--ink2);
			stroke-width: 1.75;
		}

		&.dim {
			opacity: 0.3;
		}
	}

	/* the AI's proposal: dashed, as nothing is decided yet */
	.proposal {
		animation: appear 0.4s ease-out;

		& path,
		& .goal {
			stroke: var(--area-ki);
		}

		& .goal {
			stroke-width: 2;
			stroke-dasharray: 4 3;
		}

		& text {
			font-size: 13.5px;
			font-weight: 700;
			fill: var(--area-ki);
			text-anchor: middle;
		}
	}

	@keyframes appear {
		from {
			opacity: 0;
		}
	}

	.tip {
		fill: none;
		stroke: var(--ink2);
		stroke-width: 1.5;
		stroke-linecap: round;
		stroke-linejoin: round;
	}

	.axis {
		& .tick {
			font-size: 13px;
			fill: var(--ink3);
		}

		& .title {
			font-size: 13px;
			font-weight: 600;
			fill: var(--ink2);
		}
	}

	/* on a phone the drawing shrinks, so its text grows to stay readable */
	@media (width <= 40rem) {
		.axis .tick {
			font-size: 15px;
		}

		.axis .title {
			font-size: 16px;
		}

		.marker .dot,
		.proposal .goal {
			r: 18px;
		}

		.marker text,
		.proposal text {
			font-size: 17px;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.cell,
		.marker,
		.marker .dot {
			transition: none;
		}

		.proposal {
			animation: none;
		}
	}
</style>
