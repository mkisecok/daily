<!--
	@component
	The Daily logo: the column D, then DAILY over DATA · AI · LAW · YIELD. The
	column's three lines are data (blue), law (khaki green) and AI (bordeaux);
	the AI line is cut and bends into the spark. In dark mode the monogram sits
	on a cream tile. The same D is the favicon.
-->
<script lang="ts">
	let { size = 'masthead' }: { size?: 'masthead' | 'hero' } = $props();
</script>

<span class="wordmark" data-size={size} role="img" aria-label="Daily">
	<svg class="mark" viewBox="40 30 530 512" aria-hidden="true">
		<g class="frame">
			<path
				d="M47 38H300C452 38 565 142 565 290S452 537 300 537H47Q45 537 45 535V514Q45 512 47 512H300C414 512 498 420 498 290S414 63 300 63H47Q45 63 45 61V40Q45 38 47 38Z"
			/>
			<path d="M72 85H252L244 108H80Z" />
			<path d="M80 467H244L252 490H72Z" />
		</g>
		<rect class="data" x="100" y="135" width="23" height="310" />
		<rect class="law" x="152" y="135" width="23" height="310" />
		<g class="ai">
			<path d="M205 135H228V276A62 62 0 0 0 205 297Z" />
			<path d="M205 445V331A52 52 0 0 1 257 279H302V302H257A29 29 0 0 0 228 331V445Z" />
			<path
				d="M300 279C328 279 337 252 342 206C347 258 372 284 424 289C372 294 347 320 342 376C337 326 328 302 300 302Z"
			/>
		</g>
	</svg>
	<span class="words">
		<span class="name"
			><span class="d">D</span><span class="ai">AI</span><span class="l">L</span><span class="y"
				>Y</span
			></span
		>
		<span class="tagline"
			><span class="d">Data</span> · <span class="ai">AI</span> · <span class="l">Law</span> ·
			<span class="y">Yield</span></span
		>
	</span>
</span>

<style>
	.wordmark {
		display: inline-flex;
		align-items: center;
		gap: 0.45em;
		font-size: 25px;
		line-height: 1;
		white-space: nowrap;
		user-select: none;

		&[data-size='hero'] {
			gap: 0.4em;
			font-size: clamp(34px, 6vw, 56px);
		}

		/* on a dark page the monogram keeps its own colours on a cream tile */
		& .mark {
			width: 1.9em;
			height: 1.84em;
			flex: none;
			padding: var(--brand-tile-pad);
			background: var(--brand-tile);
			border-radius: 0.18em;
		}

		& .frame,
		& .data {
			fill: var(--brand-mark-data);
		}

		& .law {
			fill: var(--brand-mark-law);
		}

		& g.ai {
			fill: var(--brand-mark-ai);
		}

		& .d {
			color: var(--brand-data);
		}

		& .l {
			color: var(--brand-law);
		}

		& span.ai {
			color: var(--brand-ai);
		}

		& .y {
			color: var(--ink);
		}

		& .words {
			display: grid;
			gap: 0.3em;
		}

		& .name {
			font-family: var(--serif);
			font-weight: 600;
			letter-spacing: 0.06em;
		}

		& .tagline {
			font-family: var(--sans);
			font-size: 0.36em;
			font-weight: 600;
			letter-spacing: 0.16em;
			text-transform: uppercase;
			color: var(--ink3);
		}
	}
</style>
