<!--
	@component
	Head of a workspace page in the warm look: a soft tint of the page's colour
	with no frame, a small icon in a coloured square, a coloured label above
	the serif title and a short intro. The main action is a rounded button in
	the page colour, `.quiet` ones are rounded white. Figures show as small
	pills below, only where they drive action; `alert` turns one red.
-->
<script module lang="ts">
	export type PageArea =
		'nachrichten' | 'normen' | 'notizen' | 'fristen' | 'berichte' | 'schulungen';
	export type PageFigure = { value: number; label: string; tone?: 'alert' };
</script>

<script lang="ts">
	import type { Snippet } from 'svelte';
	import Icon from './Icon.svelte';
	import type { IconName } from './icons.js';

	let {
		title,
		eyebrow,
		intro,
		icon,
		area,
		figures = [],
		actions
	}: {
		title: string;
		eyebrow?: string;
		intro?: string;
		icon: IconName;
		/** the page whose colour pair from `tokens.css` tints the header */
		area: PageArea;
		figures?: PageFigure[];
		actions?: Snippet;
	} = $props();
</script>

<header
	class="page-hero no-print"
	style="--tone: var(--page-{area}); --tint: var(--page-{area}-tint);"
>
	<span class="icon" aria-hidden="true"><Icon name={icon} size={22} /></span>
	<div class="titles">
		{#if eyebrow}<p class="eyebrow">{eyebrow}</p>{/if}
		<h1>{title}</h1>
	</div>
	{#if intro}<p class="intro">{intro}</p>{/if}
	{#if actions}<div class="actions toolbar">{@render actions()}</div>{/if}
	{#if figures.length > 0}
		<ul class="figures">
			{#each figures as figure (figure.label)}
				<li data-tone={figure.tone}>
					<strong>{figure.value}</strong>
					<span>{figure.label}</span>
				</li>
			{/each}
		</ul>
	{/if}
</header>

<style>
	/* beside the icon the title, below it the intro; on a phone the intro takes the full width */
	.page-hero {
		display: grid;
		grid-template:
			'icon titles actions'
			'. intro actions'
			'. figures figures' / auto minmax(0, 1fr) auto;
		gap: 0 1.25rem;
		align-items: start;
		margin: 0 0 1.75rem;
		padding: 1.5rem 1.75rem;
		background: color-mix(in srgb, var(--tint) 9%, var(--paper));
		border-radius: 22px;

		@media (max-width: 56rem) {
			grid-template:
				'icon titles'
				'. intro'
				'actions actions'
				'figures figures' / auto minmax(0, 1fr);
		}

		@media (max-width: 40rem) {
			grid-template:
				'icon titles'
				'intro intro'
				'actions actions'
				'figures figures' / auto minmax(0, 1fr);
			column-gap: 0.9rem;
			padding: 1.25rem;
		}
	}

	.titles {
		grid-area: titles;
		align-self: center;
	}

	.icon {
		grid-area: icon;
		display: inline-grid;
		place-items: center;
		width: 2.9rem;
		height: 2.9rem;
		color: var(--tone);
		background: color-mix(in srgb, var(--tone) 15%, var(--sheet));
		border-radius: 14px;
	}

	.eyebrow {
		font-family: var(--mono);
		font-size: 11.5px;
		font-weight: 600;
		letter-spacing: 0.1em;
		text-transform: uppercase;
		color: var(--tone);
	}

	h1 {
		margin-top: 0.15rem;
		font-family: var(--serif);
		font-size: clamp(28px, 3.2vw, 34px);
		font-weight: 650;
		line-height: 1.1;
		letter-spacing: -0.01em;
		color: var(--ink);
		overflow-wrap: anywhere;
	}

	.intro {
		grid-area: intro;
		max-width: 62ch;
		margin-top: 0.45rem;
		font-size: 15px;
		line-height: 1.5;
		color: var(--ink2);
	}

	.actions {
		grid-area: actions;
		justify-content: flex-end;

		@media (max-width: 56rem) {
			justify-content: flex-start;
			margin-top: 1rem;
		}

		& :global(:is(button, .button)) {
			color: var(--on-page);
			background: var(--tone);
			border-color: var(--tone);
			border-radius: 999px;

			&:hover:not(:disabled) {
				background: color-mix(in srgb, var(--tone) 85%, var(--ink));
				border-color: transparent;
			}
		}

		& :global(:is(button, .button).quiet) {
			color: var(--ink);
			background: var(--sheet);
			border-color: transparent;

			&:hover:not(:disabled) {
				background: color-mix(in srgb, var(--tone) 8%, var(--sheet));
			}
		}
	}

	.figures {
		grid-area: figures;
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
		margin: 1rem 0 0;
		padding: 0;
		list-style: none;

		& li {
			display: inline-flex;
			align-items: baseline;
			gap: 0.35rem;
			padding: 0.3rem 0.85rem;
			background: var(--sheet);
			border-radius: 999px;

			&[data-tone='alert'] {
				background: var(--risk-high-soft);

				& strong {
					color: var(--risk-high-ink);
				}
			}
		}

		& strong {
			font-size: 15px;
			font-weight: 700;
			font-variant-numeric: tabular-nums;
			color: var(--tone);
		}

		& span {
			font-size: 13.5px;
			color: var(--ink2);
		}
	}
</style>
