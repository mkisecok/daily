<!--
	@component
	The filter above the text: one pill per group of findings, in the group's
	colour and with its count. A click leaves the whole group readable, another
	replaces it again.
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { GROUP_ORDER, groupOf, type FindingGroup } from '../groups.js';
	import type { Finding } from '../types.js';
	import './groups.css';
	import { GROUP_LABEL } from './labels.js';

	let {
		rows,
		ontoggle
	}: {
		/** replaced and readable findings alike */
		rows: Finding[];
		/** `replace` is what the group's findings should do from now on */
		ontoggle: (group: FindingGroup, replace: boolean) => void;
	} = $props();

	const pills = $derived(
		GROUP_ORDER.map((group) => {
			const own = rows.filter((row) => groupOf(row) === group);
			return { group, total: own.length, on: own.filter((row) => !row.muted).length };
		}).filter((pill) => pill.total > 0)
	);
</script>

{#if pills.length > 0}
	<div class="group-filter">
		<p id="anon-groups-hint">{m.anon_groups_hint()}</p>
		<div
			class="pills"
			role="group"
			aria-label={m.anon_groups()}
			aria-describedby="anon-groups-hint"
		>
			{#each pills as { group, total, on } (group)}
				<button
					type="button"
					class="pill"
					data-anon-group={group}
					aria-pressed={on > 0}
					onclick={() => ontoggle(group, on === 0)}
				>
					<span class="name">{GROUP_LABEL[group]()}</span>
					<span class="count"
						>{on > 0 && on < total
							? m.anon_group_partly({ on: String(on), total: String(total) })
							: total}</span
					>
				</button>
			{/each}
		</div>
	</div>
{/if}

<style>
	.group-filter {
		& p {
			margin: 0 0 0.5rem;
			font-size: 13px;
			color: var(--ink3);
		}

		& .pills {
			display: flex;
			flex-wrap: wrap;
			gap: 0.5rem;
		}

		& .pill {
			display: inline-flex;
			align-items: center;
			gap: 0.5rem;
			min-height: 2.5rem;
			padding: 0.3rem 1rem;
			font-size: 14.5px;
			font-weight: 500;
			color: var(--mark);
			background: var(--mark-soft);
			border: 1px solid transparent;
			border-radius: 99px;
			cursor: pointer;

			&:hover {
				background: color-mix(in srgb, var(--mark) 22%, transparent);
			}

			&[aria-pressed='false'] {
				color: var(--ink3);
				background: none;
				border-color: var(--rule);

				& .name {
					text-decoration: line-through;
				}
			}

			&:focus-visible {
				outline: 2px solid var(--navy);
				outline-offset: 2px;
			}
		}

		& .count {
			font-size: 13.5px;
			font-weight: 400;
			font-variant-numeric: tabular-nums;
		}
	}
</style>
