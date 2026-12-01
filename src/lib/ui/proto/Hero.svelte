<!--
	@component
	PROTOTYPE: a bold page head for the bolder look. A gradient band in the
	page's colour with a large icon, the title, a short intro, figures and the
	page's actions. Not for merging as it is.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import Icon from '#lib/ui/Icon.svelte';
	import type { IconName } from '#lib/ui/icons.js';

	type Figure = { value: number | string; label: string; tone?: 'alert' };
	let {
		title,
		intro,
		icon,
		from,
		to,
		eyebrow,
		figures = [],
		actions,
		children
	}: {
		title: string;
		intro?: string;
		icon: IconName;
		/** the gradient's two colours */
		from: string;
		to: string;
		eyebrow?: string;
		figures?: Figure[];
		actions?: Snippet;
		children?: Snippet;
	} = $props();
</script>

<header class="hero no-print" style="--from: {from}; --to: {to};">
	<div class="top">
		<span class="icon"><Icon name={icon} size={30} /></span>
		<div class="titles">
			{#if eyebrow}<p class="eyebrow">{eyebrow}</p>{/if}
			<h1>{title}</h1>
			{#if intro}<p class="intro">{intro}</p>{/if}
		</div>
		{#if actions}<div class="actions toolbar">{@render actions()}</div>{/if}
	</div>
	{#if figures.length > 0}
		<ul class="figures">
			{#each figures as figure (figure.label)}
				<li data-tone={figure.tone}>
					<strong>{figure.value}</strong><span>{figure.label}</span>
				</li>
			{/each}
		</ul>
	{/if}
	{#if children}<div class="extra">{@render children()}</div>{/if}
</header>

<style>
	.hero {
		position: relative;
		overflow: hidden;
		margin: 0 0 1.75rem;
		padding: 1.75rem 2rem;
		color: #fff;
		background:
			radial-gradient(circle at 90% -30%, rgba(255, 255, 255, 0.22), transparent 50%),
			linear-gradient(125deg, var(--from), var(--to));
		border-radius: 20px;
		box-shadow: 0 12px 30px color-mix(in srgb, var(--from) 30%, transparent);

		@media (max-width: 40rem) {
			padding: 1.25rem;
		}
	}

	.top {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr) auto;
		gap: 1rem 1.25rem;
		align-items: start;

		@media (max-width: 56rem) {
			grid-template-columns: auto minmax(0, 1fr);

			& .actions {
				grid-column: 1 / -1;
			}
		}
	}

	.icon {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 3.75rem;
		height: 3.75rem;
		background: rgba(255, 255, 255, 0.18);
		border: 1px solid rgba(255, 255, 255, 0.25);
		border-radius: 16px;
	}

	.eyebrow {
		font-family: var(--mono);
		font-size: 11.5px;
		letter-spacing: 0.1em;
		text-transform: uppercase;
		color: rgba(255, 255, 255, 0.75);
	}

	h1 {
		font-family: var(--sans);
		font-size: clamp(28px, 3.6vw, 40px);
		font-weight: 750;
		line-height: 1.1;
		letter-spacing: -0.02em;
		color: #fff;
	}

	.intro {
		max-width: 62ch;
		margin-top: 0.5rem;
		font-size: 15.5px;
		line-height: 1.5;
		color: rgba(255, 255, 255, 0.88);
	}

	/* the page's own buttons, white on the band */
	.actions {
		justify-content: flex-end;

		& :global(button),
		& :global(.button) {
			color: var(--from);
			background: #fff;
			border-color: #fff;
		}

		& :global(button.quiet),
		& :global(.button.quiet) {
			color: #fff;
			background: rgba(255, 255, 255, 0.14);
			border-color: rgba(255, 255, 255, 0.35);
		}
	}

	.figures {
		display: flex;
		flex-wrap: wrap;
		gap: 0.65rem;
		margin: 1.4rem 0 0;
		padding: 0;
		list-style: none;

		& li {
			display: grid;
			min-width: 7.5rem;
			padding: 0.75rem 1rem;
			background: rgba(255, 255, 255, 0.14);
			border: 1px solid rgba(255, 255, 255, 0.22);
			border-radius: 14px;

			&[data-tone='alert'] strong {
				color: #ffd2c9;
			}
		}

		& strong {
			font-family: var(--sans);
			font-size: 30px;
			font-weight: 750;
			line-height: 1.05;
			letter-spacing: -0.02em;
		}

		& span {
			font-size: 12.5px;
			color: rgba(255, 255, 255, 0.8);
		}
	}

	.extra {
		margin-top: 1.25rem;
	}
</style>
