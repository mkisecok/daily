<!--
	@component
	The index of a long form's sections, each with how far it is filled. As
	`side` it stands beside the form and stays in view, from 56rem of the
	nearest size container; as `menu` it opens upwards from the form's action
	bar below that width. Both are rendered; the width decides which shows.
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import Icon from '#lib/ui/Icon.svelte';
	import type { SectionItem, SectionState, SectionTracker } from './tracker.svelte.js';

	let {
		items,
		tracker,
		placement
	}: { items: SectionItem[]; tracker: SectionTracker; placement: 'side' | 'menu' } = $props();

	let open = $state(false);
	const position = $derived(Math.max(1, items.findIndex((s) => s.id === tracker.active) + 1));

	const STATE_LABEL: Record<SectionState, () => string> = {
		skipped: m.form_section_skipped,
		done: m.form_section_done,
		partial: m.form_section_partial,
		empty: m.form_section_empty,
		error: m.form_section_error
	};

	function jump(id: string) {
		open = false;
		tracker.jump(id);
	}
</script>

{#snippet list()}
	<ol class="section-list">
		{#each items as { id, title, count, total, state } (id)}
			<li>
				<button
					type="button"
					class="section-link"
					aria-current={tracker.active === id ? 'location' : undefined}
					onclick={() => jump(id)}
				>
					<span class="mark" data-state={state} aria-hidden="true"></span>
					<span class="name">{title}</span>
					<span class="count">{state === 'skipped' ? '–' : `${count}/${total}`}</span>
					<span class="visually-hidden">{STATE_LABEL[state]()}</span>
				</button>
			</li>
		{/each}
	</ol>
{/snippet}

{#if placement === 'side'}
	<nav class="index" aria-label={m.form_sections()}>
		<p class="index-title">{m.form_sections()}</p>
		{@render list()}
	</nav>
{:else}
	<details class="sections-menu" bind:open>
		<summary aria-label="{m.form_sections()} {position}/{items.length}">
			<Icon name="list-details" size={16} />
			<span class="summary-label">{m.form_sections()}</span>
			<span class="summary-count">{position}/{items.length}</span>
		</summary>
		<div class="menu">{@render list()}</div>
	</details>
{/if}

<style>
	.index {
		display: none;
	}

	@container (min-width: 56rem) {
		.index {
			position: sticky;
			top: 5rem;
			display: block;
			max-height: calc(100dvh - 6rem);
			overflow-y: auto;
		}

		.sections-menu {
			display: none;
		}
	}

	.index-title {
		margin-bottom: 0.5rem;
		font-size: 11px;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--ink3);
	}

	.section-list {
		display: grid;
		gap: 1px;
		list-style: none;
	}

	/* reset, since the phone menu sits in the toolbar, whose buttons are filled */
	.section-link {
		display: grid;
		margin: 0;
		font-family: var(--sans);
		font-weight: 400;
		background: none;
		border: 0;
		box-shadow: none;
		grid-template-columns: 0.75rem minmax(0, 1fr) auto;
		gap: 0.6rem;
		align-items: center;
		width: 100%;
		min-height: 2.25rem;
		padding: 0.3rem 0.5rem;
		font-size: 13px;
		line-height: 1.3;
		text-align: left;
		color: var(--ink2);
		border-radius: var(--radius);

		&:hover {
			color: var(--ink);
			background: var(--sheet);
		}

		&[aria-current='location'] {
			font-weight: 600;
			color: var(--ink);
			background: var(--sheet);
			box-shadow: inset 2px 0 0 var(--primary);
		}

		& .count {
			font-family: var(--mono);
			font-size: 11px;
			font-variant-numeric: tabular-nums;
			color: var(--ink3);
		}

		/* empty ring, half-filled, full, or an error dot */
		& .mark {
			width: 0.7rem;
			height: 0.7rem;
			border: 1.5px solid var(--ink3);
			border-radius: 50%;

			&[data-state='partial'] {
				background: linear-gradient(90deg, var(--primary) 50%, transparent 50%);
				border-color: var(--primary);
			}

			&[data-state='done'] {
				background: var(--risk-low);
				border-color: var(--risk-low);
			}

			&[data-state='error'] {
				background: var(--wax);
				border-color: var(--wax);
			}

			&[data-state='skipped'] {
				border-style: dashed;
			}
		}
	}

	/* the section list in the action bar, opening upwards */
	.sections-menu {
		position: relative;
		flex: 1 1 auto;

		& summary {
			display: inline-flex;
			gap: 0.4rem;
			align-items: center;
			white-space: nowrap;
			min-height: 44px;
			padding: 0 0.9rem;
			font-size: 14px;
			font-weight: 500;
			list-style: none;
			cursor: pointer;
			border: 1px solid var(--rule);
			border-radius: var(--radius);

			&::-webkit-details-marker {
				display: none;
			}
		}

		& .summary-count {
			font-variant-numeric: tabular-nums;
		}

		/* phones: the count says enough */
		@media (max-width: 40rem) {
			& .summary-label {
				display: none;
			}
		}

		& .menu {
			position: absolute;
			bottom: calc(100% + 0.5rem);
			left: 0;
			width: min(20rem, calc(100vw - 2rem));
			max-height: 60dvh;
			padding: 0.4rem;
			overflow-y: auto;
			background: var(--sheet);
			border: 1px solid var(--rule2);
			border-radius: var(--radius-card);
			box-shadow: var(--shadow-raised);
		}
	}
</style>
