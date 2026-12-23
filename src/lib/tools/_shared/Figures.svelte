<!--
	@component
	The key figures above a dashboard in one soft band: a caption, the figure
	and a hint each. A `tone` tints a figure that calls for action or shows
	that none is needed; the others stay neutral.
-->
<script lang="ts">
	import Icon from '#lib/ui/Icon.svelte';
	import type { IconName } from '#lib/ui/icons.js';

	type Figure = {
		icon: IconName;
		caption: string;
		value: string | number;
		hint: string;
		tone?: 'good' | 'mid' | 'bad';
	};

	let { figures }: { figures: Figure[] } = $props();
</script>

<div class="figures">
	{#each figures as figure (figure.caption)}
		<div class="figure" data-tone={figure.tone}>
			<span class="icon"><Icon name={figure.icon} size={18} /></span>
			<span class="caption">{figure.caption}</span>
			<strong class:word={typeof figure.value === 'string'}>{figure.value}</strong>
			<span class="hint">{figure.hint}</span>
		</div>
	{/each}
</div>

<style>
	.figures {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: 0.6rem;

		@media (max-width: 64rem) {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}

	.figure {
		--tone-soft: var(--neutral-soft);
		--tone-ink: var(--ink2);

		display: grid;
		grid-template-columns: auto minmax(0, 1fr);
		gap: 0.1rem 0.75rem;
		align-content: start;
		align-items: center;
		padding: 0.85rem 1rem;
		background: color-mix(in srgb, var(--tone-soft) 70%, transparent);
		border-radius: 18px;

		&[data-tone='good'] {
			--tone-soft: var(--risk-low-soft);
			--tone-ink: var(--risk-low-ink);
		}

		&[data-tone='mid'] {
			--tone-soft: var(--risk-mid-soft);
			--tone-ink: var(--risk-mid-ink);
		}

		&[data-tone='bad'] {
			--tone-soft: var(--risk-high-soft);
			--tone-ink: var(--risk-high-ink);
		}

		& .icon {
			display: grid;
			grid-row: span 2;
			align-self: start;
			place-items: center;
			width: 2.2rem;
			height: 2.2rem;
			color: var(--tone-ink);
			background: var(--sheet);
			border-radius: 11px;
		}

		& .caption {
			font-size: 13px;
			color: var(--ink2);
		}

		& strong {
			font-family: var(--serif);
			font-size: 24px;
			font-weight: 600;
			line-height: 1.2;
			font-variant-numeric: tabular-nums;

			&.word {
				font-size: 18px;
				line-height: 1.6;
			}
		}

		& .hint {
			grid-column: 2;
			font-size: 12.5px;
			color: var(--tone-ink);
		}
	}

	/* two narrow columns on a phone: the icon makes room for the words */
	@media screen and (width <= 40rem) {
		.figure {
			grid-template-columns: minmax(0, 1fr);
			padding: 0.75rem 0.85rem;

			& .icon {
				display: none;
			}

			& .hint {
				grid-column: 1;
			}
		}
	}

	@media print {
		.figures {
			grid-template-columns: repeat(4, minmax(0, 1fr));
			gap: 3mm;
		}

		.figure {
			grid-template-columns: minmax(0, 1fr);
			padding: 2mm 3mm;
			print-color-adjust: exact;
			break-inside: avoid;

			& .icon {
				display: none;
			}

			& .hint {
				grid-column: 1;
			}

			& strong,
			& strong.word {
				font-size: 13pt;
			}
		}
	}
</style>
