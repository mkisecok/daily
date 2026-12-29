<!--
	@component
	Every value found in the text, by group: a switch to replace it or leave it
	readable, its placeholder, its category to correct, and where it came from.
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import Select from '#lib/ui/form/Select.svelte';
	import Switch from '#lib/ui/form/Switch.svelte';
	import { GROUP_ORDER, groupOf } from '../groups.js';
	import type { Finding, TokenType } from '../types.js';
	import './groups.css';
	import { GROUP_LABEL, typeItems } from './labels.js';

	let {
		rows,
		isByHand,
		ontoggle,
		onretype,
		onunmark
	}: {
		rows: Finding[];
		/** whether the user marked this value in the text */
		isByHand: (value: string) => boolean;
		ontoggle: (value: string) => void;
		onretype: (value: string, type: TokenType) => void;
		onunmark: (value: string) => void;
	} = $props();

	const items = typeItems();
	const groups = $derived(
		GROUP_ORDER.map((group) => ({
			group,
			rows: rows.filter((row) => groupOf(row) === group)
		})).filter((entry) => entry.rows.length > 0)
	);
</script>

<div class="finding-list">
	{#each groups as { group, rows: own } (group)}
		<h3 data-anon-group={group}>{GROUP_LABEL[group]()}</h3>
		<ul class="findings">
			{#each own as row (row.original)}
				{@const id = `finding-${rows.indexOf(row)}`}
				<li data-anon-group={group} data-muted={row.muted || undefined}>
					<span class="value">
						<Switch id="{id}-on" bind:checked={() => !row.muted, () => ontoggle(row.original)}
							>{row.original}</Switch
						>
						<span class="badges">
							{#if !row.confident}<span class="badge wax">{m.anon_unconfirmed()}</span>{/if}
							{#if isByHand(row.original)}
								<span class="badge">{m.anon_by_hand()}</span>
								<button type="button" class="button ghost" onclick={() => onunmark(row.original)}
									>{m.anon_unmark()}</button
								>
							{:else if row.manual}
								<span class="badge navy">{m.anon_own_term()}</span>
							{:else if row.ai}
								<span class="badge">{m.anon_ai_badge()}</span>
							{/if}
						</span>
					</span>
					<code class="token">{row.muted ? '—' : row.replacement}</code>
					<span class="category">
						<label class="visually-hidden" for="{id}-type"
							>{m.anon_category({ value: row.original })}</label
						>
						<Select
							id="{id}-type"
							required
							{items}
							placeholder={m.anon_manual_type()}
							bind:value={() => row.type, (type) => onretype(row.original, type as TokenType)}
						/>
					</span>
				</li>
			{/each}
		</ul>
	{/each}
</div>

<style>
	.finding-list {
		container-type: inline-size;

		& h3 {
			margin: 1rem 0 0.25rem;
			font-family: var(--sans);
			font-size: 13px;
			font-weight: 600;
			color: var(--mark);
		}

		& ul {
			margin: 0;
			padding: 0;
			list-style: none;
		}

		/* value on its own line in a narrow column, token and category below it */
		& li {
			display: grid;
			grid-template-columns: minmax(0, 1fr) minmax(9rem, 13rem);
			gap: 0.4rem 1rem;
			align-items: center;
			margin-inline: -0.75rem;
			padding: 0.3rem 0.75rem;
			border-radius: var(--radius-card);

			&:hover {
				background: var(--neutral-soft);
			}

			&[data-muted] {
				& .value,
				& .token {
					color: var(--ink3);
				}
			}

			@container (min-width: 36rem) {
				grid-template-columns: minmax(0, 1fr) auto minmax(10rem, 13rem);
			}
		}

		& .value {
			display: flex;
			flex-wrap: wrap;
			gap: 0.25rem 0.75rem;
			align-items: center;
			grid-column: 1 / -1;
			font-size: 14px;
			overflow-wrap: anywhere;

			@container (min-width: 36rem) {
				grid-column: auto;
			}
		}

		& .token {
			font-family: var(--mono);
			font-size: 12px;
			color: var(--mark);
		}

		& .badges {
			display: inline-flex;
			flex-wrap: wrap;
			gap: 0.5rem;
			align-items: center;
		}
	}
</style>
