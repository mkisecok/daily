<!--
	@component
	PROTOTYPE: the page head of the bolder look, in four card styles to compare
	(`?karte=1|2|3`, none for the glossy one): 1 a flat colour band with the
	figures in a white key-figure strip, 2 a white file card with a colour bar,
	3 a colour block beside the figures. Not for merging as it is.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import Icon from '#lib/ui/Icon.svelte';
	import type { IconName } from '#lib/ui/icons.js';
	import { stil } from './stil.svelte.js';

	type Figure = { value: number | string; label: string; tone?: 'alert' };
	let {
		title,
		intro,
		icon,
		from,
		to,
		eyebrow,
		figures = [],
		actions
	}: {
		title: string;
		intro?: string;
		icon: IconName;
		/** the page's colour, and a lighter second one for the glossy style */
		from: string;
		to: string;
		eyebrow?: string;
		figures?: Figure[];
		actions?: Snippet;
	} = $props();

	const card = $derived(
		stil.warm
			? 'warm'
			: stil.offen
				? 'offen'
				: ['1', '2', '3'].includes(stil.karte)
					? stil.karte
					: 'glanz'
	);
</script>

<header class="hero no-print" data-karte={card} style="--from: {from}; --to: {to};">
	<div class="band">
		<span class="icon"
			><Icon name={icon} size={card === 'glanz' ? 30 : card === 'warm' ? 22 : 24} /></span
		>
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
</header>

<style>
	.hero {
		margin: 0 0 1.75rem;
	}

	.band {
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
	}

	.eyebrow {
		font-family: var(--mono);
		font-size: 11.5px;
		letter-spacing: 0.1em;
		text-transform: uppercase;
	}

	h1 {
		font-family: var(--sans);
		font-weight: 750;
		line-height: 1.1;
		letter-spacing: -0.02em;
	}

	.intro {
		max-width: 62ch;
		margin-top: 0.45rem;
		font-size: 15px;
		line-height: 1.5;
	}

	.actions {
		justify-content: flex-end;
	}

	.figures {
		display: flex;
		flex-wrap: wrap;
		margin: 0;
		padding: 0;
		list-style: none;

		& li {
			display: grid;
		}

		& strong {
			font-family: var(--sans);
			font-weight: 750;
			line-height: 1.05;
			letter-spacing: -0.02em;
		}
	}

	/* ---------- warm: a soft tint of the page colour, no frame; figures as small pills ---------- */
	[data-karte='warm'] {
		padding: 1.5rem 1.75rem;
		background: color-mix(in srgb, var(--to) 9%, var(--paper));
		border-radius: 22px;

		@media (max-width: 40rem) {
			padding: 1.25rem;
		}

		& .icon {
			width: 2.9rem;
			height: 2.9rem;
			color: var(--from);
			background: color-mix(in srgb, var(--from) 15%, var(--sheet));
			border-radius: 14px;
		}

		& .eyebrow {
			font-weight: 600;
			color: var(--from);
		}

		& h1 {
			margin-top: 0.15rem;
			font-family: var(--serif);
			font-size: clamp(28px, 3.2vw, 36px);
			font-weight: 650;
			letter-spacing: -0.01em;
			color: var(--ink);
		}

		& .intro {
			color: var(--ink2);
		}

		& .actions :global(button:not(.quiet)),
		& .actions :global(.button:not(.quiet)) {
			color: #fff;
			background: var(--from);
			border-color: var(--from);
			border-radius: 999px;
		}

		& .actions :global(button.quiet),
		& .actions :global(.button.quiet) {
			background: var(--sheet);
			border-color: transparent;
			border-radius: 999px;
		}

		& .figures {
			gap: 0.5rem;
			margin: 1rem 0 0 4.15rem;

			@media (max-width: 40rem) {
				margin-left: 0;
			}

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
				letter-spacing: 0;
				color: var(--from);
			}

			& span {
				font-size: 13.5px;
				color: var(--ink2);
			}
		}
	}

	/* ---------- offen: no box; a colour line, the title, figures in a row, a rule ---------- */
	[data-karte='offen'] {
		margin-bottom: 2rem;
		padding: 0.5rem 0 1.5rem;
		border-bottom: 3px solid var(--from);

		& .band {
			grid-template-columns: minmax(0, 1fr) auto;
		}

		& .icon {
			display: none;
		}

		& .eyebrow {
			display: flex;
			align-items: center;
			gap: 0.6rem;
			font-weight: 600;
			color: var(--from);

			&::before {
				content: '';
				width: 2rem;
				height: 3px;
				background: var(--from);
			}
		}

		& h1 {
			margin-top: 0.35rem;
			font-family: var(--serif);
			font-size: clamp(34px, 4.4vw, 52px);
			font-weight: 650;
			letter-spacing: -0.015em;
			color: var(--ink);
		}

		& .intro {
			max-width: 64ch;
			font-size: 16px;
			color: var(--ink2);
		}

		& .actions :global(button:not(.quiet)),
		& .actions :global(.button:not(.quiet)) {
			color: #fff;
			background: var(--from);
			border-color: var(--from);
		}

		& .figures {
			gap: 0.5rem 2.75rem;
			margin-top: 1.5rem;

			& li {
				display: flex;
				align-items: baseline;
				gap: 0.5rem;

				&[data-tone='alert'] strong {
					color: var(--risk-high);
				}
			}

			& strong {
				font-family: var(--serif);
				font-size: 40px;
				font-weight: 600;
				color: var(--from);
			}

			& span {
				font-size: 14px;
				color: var(--ink2);
			}
		}
	}

	/* ---------- glossy: the first prototype, for comparison ---------- */
	[data-karte='glanz'] {
		padding: 1.75rem 2rem;
		color: #fff;
		background:
			radial-gradient(circle at 90% -30%, rgba(255, 255, 255, 0.22), transparent 50%),
			linear-gradient(125deg, var(--from), var(--to));
		border-radius: 20px;
		box-shadow: 0 12px 30px color-mix(in srgb, var(--from) 30%, transparent);

		& .icon {
			width: 3.75rem;
			height: 3.75rem;
			background: rgba(255, 255, 255, 0.18);
			border: 1px solid rgba(255, 255, 255, 0.25);
			border-radius: 16px;
		}

		& .eyebrow,
		& .intro {
			color: rgba(255, 255, 255, 0.85);
		}

		& h1 {
			font-size: clamp(28px, 3.6vw, 40px);
			color: #fff;
		}

		& .figures {
			gap: 0.65rem;
			margin-top: 1.4rem;

			& li {
				min-width: 7.5rem;
				padding: 0.75rem 1rem;
				background: rgba(255, 255, 255, 0.14);
				border: 1px solid rgba(255, 255, 255, 0.22);
				border-radius: 14px;
			}

			& strong {
				font-size: 30px;
			}

			& span {
				font-size: 12.5px;
				color: rgba(255, 255, 255, 0.8);
			}
		}

		& .actions :global(button),
		& .actions :global(.button) {
			color: #fff;
			background: rgba(255, 255, 255, 0.14);
			border-color: rgba(255, 255, 255, 0.35);
		}
	}

	/* ---------- 1 Editorial: flat band, key figures in a white strip ---------- */
	[data-karte='1'] {
		overflow: hidden;
		border: 1px solid var(--rule);
		border-radius: 10px;

		& .band {
			padding: 1.5rem 1.75rem 1.4rem;
			color: #fff;
			background: var(--from);
		}

		& .icon {
			width: 3rem;
			height: 3rem;
			border: 1.5px solid rgba(255, 255, 255, 0.55);
			border-radius: 8px;
		}

		& .eyebrow,
		& .intro {
			color: rgba(255, 255, 255, 0.82);
		}

		& h1 {
			font-family: var(--serif);
			font-size: clamp(28px, 3.4vw, 38px);
			font-weight: 650;
			letter-spacing: -0.01em;
			color: #fff;
		}

		& .figures {
			background: var(--sheet);

			& li {
				flex: 1 1 9rem;
				gap: 0.15rem;
				padding: 1rem 1.75rem;
				border-left: 1px solid var(--rule2);

				&:first-child {
					border-left: 0;
				}

				&[data-tone='alert'] strong {
					color: var(--risk-high);
				}
			}

			& strong {
				font-size: 30px;
				color: var(--from);
			}

			& span {
				font-family: var(--mono);
				font-size: 11.5px;
				letter-spacing: 0.06em;
				text-transform: uppercase;
				color: var(--ink3);
			}
		}

		& .actions :global(button),
		& .actions :global(.button) {
			color: #fff;
			background: transparent;
			border-color: rgba(255, 255, 255, 0.6);
		}
	}

	/* ---------- 2 Akte: a white file card with a colour bar ---------- */
	[data-karte='2'] {
		padding: 1.5rem 1.75rem;
		background: var(--sheet);
		border: 1px solid var(--rule);
		border-left: 8px solid var(--from);
		border-radius: 6px;
		box-shadow: var(--shadow-raised);

		& .icon {
			width: 3rem;
			height: 3rem;
			color: #fff;
			background: var(--from);
			border-radius: 6px;
		}

		& .eyebrow {
			display: inline-block;
			margin-bottom: 0.3rem;
			padding: 0.15rem 0.5rem;
			font-weight: 600;
			color: var(--from);
			background: color-mix(in srgb, var(--from) 10%, transparent);
			border-radius: 4px;
		}

		& h1 {
			font-family: var(--serif);
			font-size: clamp(28px, 3.4vw, 38px);
			font-weight: 650;
			letter-spacing: -0.01em;
			color: var(--ink);
		}

		& .intro {
			color: var(--ink2);
		}

		& .figures {
			gap: 0;
			margin-top: 1.25rem;
			border-top: 1px solid var(--rule2);

			& li {
				gap: 0.1rem;
				padding: 0.9rem 2rem 0 0;
				margin-right: 2rem;
				border-right: 1px solid var(--rule2);

				&:last-child {
					border-right: 0;
				}

				&[data-tone='alert'] strong {
					color: var(--risk-high);
				}
			}

			& strong {
				font-size: 28px;
				color: var(--from);
			}

			& span {
				font-size: 13px;
				color: var(--ink3);
			}
		}
	}

	/* ---------- 3 Geteilt: a colour block beside the figures ---------- */
	[data-karte='3'] {
		display: grid;
		grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr);
		overflow: hidden;
		background: var(--sheet);
		border: 1px solid var(--rule);
		border-radius: 10px;
		box-shadow: var(--shadow-raised);

		@media (max-width: 56rem) {
			grid-template-columns: minmax(0, 1fr);
		}

		& .band {
			grid-template-columns: auto minmax(0, 1fr);
			padding: 1.6rem 1.75rem;
			color: #fff;
			background: var(--from);

			& .actions {
				grid-column: 1 / -1;
				justify-content: flex-start;
			}
		}

		& .icon {
			width: 3rem;
			height: 3rem;
			background: rgba(255, 255, 255, 0.14);
			border-radius: 8px;
		}

		& .eyebrow,
		& .intro {
			color: rgba(255, 255, 255, 0.82);
		}

		& h1 {
			font-family: var(--serif);
			font-size: clamp(28px, 3.2vw, 36px);
			font-weight: 650;
			letter-spacing: -0.01em;
			color: #fff;
		}

		& .figures {
			display: grid;
			grid-template-columns: repeat(auto-fit, minmax(7rem, 1fr));
			align-content: center;
			gap: 1.25rem 1.5rem;
			padding: 1.5rem 1.75rem;

			& li {
				gap: 0.25rem;
				padding-left: 0.85rem;
				border-left: 3px solid var(--from);

				&[data-tone='alert'] {
					border-left-color: var(--risk-high);

					& strong {
						color: var(--risk-high);
					}
				}
			}

			& strong {
				font-size: 34px;
				color: var(--ink);
			}

			& span {
				font-size: 13px;
				color: var(--ink3);
			}
		}

		& .actions :global(button),
		& .actions :global(.button) {
			color: #fff;
			background: transparent;
			border-color: rgba(255, 255, 255, 0.6);
		}
	}
</style>
