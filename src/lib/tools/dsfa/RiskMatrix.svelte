<!--
	@component
	The DSK risk matrix: severity up, likelihood across, the three bands drawn
	as curves the way Kurzpapier Nr. 18 shows them. Each risk sits as a
	numbered marker in the centre of its cell; several in one cell spread out.
	`filled` draws the markers solid (residual risk) instead of hollow.
	With `onselect` the markers are buttons; the `selected` one stands out and
	`ghost` draws where it lands with the measures chosen, on a dashed trail.
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { text } from '../i18n.js';
	import { SCALE, type Rating } from './definition.js';

	let {
		points,
		filled = false,
		label,
		selected = null,
		onselect,
		ghost = null,
		markerLabel = (n) => String(n)
	}: {
		points: { n: number; rating: Rating }[];
		filled?: boolean;
		/** accessible name: the phase and every risk with its rating */
		label: string;
		/** the number of the risk in focus; the others fade */
		selected?: number | null;
		onselect?: (n: number) => void;
		/** where the selected risk lands with the chosen measures */
		ghost?: Rating | null;
		/** accessible name of a marker button */
		markerLabel?: (n: number) => string;
	} = $props();

	const CELL = 100;
	const GAP = 32;

	/** marker positions in the 400 × 400 plot, at most three in a row per cell */
	const placed = $derived.by(() => {
		const cells: Record<string, { n: number; rating: Rating }[]> = {};
		for (const point of points) {
			(cells[`${point.rating.likelihood},${point.rating.severity}`] ??= []).push(point);
		}
		return Object.values(cells).flatMap((group) => {
			const rows = Math.ceil(group.length / 3);
			return group.map((point, index) => {
				const row = Math.floor(index / 3);
				const inRow = row === rows - 1 ? group.length - row * 3 : 3;
				const col = index % 3;
				return {
					n: point.n,
					x: (point.rating.likelihood - 0.5) * CELL + (col - (inRow - 1) / 2) * GAP,
					y: 400 - (point.rating.severity - 0.5) * CELL + (row - (rows - 1) / 2) * GAP
				};
			});
		});
	});

	const centre = (rating: Rating) => ({
		x: (rating.likelihood - 0.5) * CELL,
		y: 400 - (rating.severity - 0.5) * CELL
	});
	/** the trail from the selected marker to its simulated place, when it moves */
	const trail = $derived.by(() => {
		if (selected === null || !ghost) return null;
		const from = placed.find((marker) => marker.n === selected);
		const point = points.find((p) => p.n === selected);
		if (!from || !point) return null;
		const moved =
			ghost.likelihood !== point.rating.likelihood || ghost.severity !== point.rating.severity;
		return moved ? { from, to: centre(ghost) } : null;
	});
</script>

<svg class="matrix" viewBox="-116 -10 536 486" role="img" aria-label={label}>
	<rect width="400" height="400" fill="var(--risk-mid)" />
	<path d="M0,400 L0,217 C70,255 150,330 193,400 Z" fill="var(--risk-low)" />
	<path
		d="M73,0 L400,0 L400,238 C340,222 300,190 268,140 C228,80 150,22 73,0 Z"
		fill="var(--risk-high)"
	/>
	<g class="grid">
		{#each [1, 2, 3] as k (k)}
			<line x1={k * CELL} y1="0" x2={k * CELL} y2="400" />
			<line x1="0" y1={k * CELL} x2="400" y2={k * CELL} />
		{/each}
		<rect width="400" height="400" fill="none" />
	</g>

	{#if trail}
		<line class="trail" x1={trail.from.x} y1={trail.from.y} x2={trail.to.x} y2={trail.to.y} />
	{/if}

	{#each placed as marker (marker.n)}
		{@const dim = selected !== null && marker.n !== selected}
		{#if onselect}
			<g
				class={['marker', 'pick', { filled, dim, active: marker.n === selected }]}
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
				<circle cx={marker.x} cy={marker.y} r="14" />
				<text x={marker.x} y={marker.y + 5}>{marker.n}</text>
			</g>
		{:else}
			<g class={['marker', { filled }]}>
				<circle cx={marker.x} cy={marker.y} r="14" />
				<text x={marker.x} y={marker.y + 5}>{marker.n}</text>
			</g>
		{/if}
	{/each}

	{#if trail}
		<g class="marker filled ghost" aria-hidden="true">
			<circle cx={trail.to.x} cy={trail.to.y} r="15" />
			<text x={trail.to.x} y={trail.to.y + 5}>{selected}</text>
		</g>
	{/if}

	<g class="axis" aria-hidden="true">
		{#each SCALE as step, k (step.value)}
			<text class="tick" x="-10" y={400 - (k + 0.5) * CELL + 4} text-anchor="end"
				>{text(step.label)}</text
			>
			<text class="tick" x={(k + 0.5) * CELL} y="424" text-anchor="middle">{text(step.label)}</text>
		{/each}
		<text class="title" x="200" y="458" text-anchor="middle">{m.dsfa_dash_likelihood()} →</text>
		<text class="title" transform="translate(-102,200) rotate(-90)" text-anchor="middle"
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

	.grid {
		fill: none;
		stroke: #1c1b19;
		stroke-opacity: 0.5;
		stroke-width: 1.5;
	}

	/* hollow before measures, solid after; the colours stay fixed on the bands */
	.marker {
		& circle {
			fill: #fff;
			stroke: #1c1b19;
			stroke-width: 2.5;
		}

		& text {
			font-size: 13px;
			font-weight: 700;
			fill: #1c1b19;
			text-anchor: middle;
		}

		&.pick {
			cursor: pointer;
			outline: none;

			&:hover circle,
			&:focus-visible circle,
			&.active circle {
				r: 17;
			}

			&.active circle,
			&:focus-visible circle {
				stroke-width: 3.5;
			}
		}

		&.dim {
			opacity: 0.35;
		}

		&.filled {
			& circle {
				fill: #1c1b19;
				stroke: #fff;
				stroke-width: 2;
			}

			& text {
				fill: #fff;
			}
		}
	}

	.trail {
		stroke: #1c1b19;
		stroke-width: 2.5;
		stroke-dasharray: 5 5;
	}

	.axis {
		& .tick {
			font-size: 13px;
			fill: var(--ink2);
		}

		& .title {
			font-size: 13px;
			font-weight: 600;
			fill: var(--ink);
		}
	}
</style>
