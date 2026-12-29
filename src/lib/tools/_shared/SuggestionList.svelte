<!--
	@component
	What the AI suggests, one row each with a checkbox, the value and the passage
	behind it. A row whose passage was not found in the text cannot be ticked.
	`chosen` holds the ticks by the key of the row.
-->
<script lang="ts">
	import Icon from '#lib/ui/Icon.svelte';

	export type SuggestionRow = {
		key: string;
		label: string;
		value: string;
		where: string | null;
		quote: string | null;
		backed: boolean;
	};

	let {
		rows,
		chosen = $bindable(),
		unbacked
	}: {
		rows: SuggestionRow[];
		chosen: Record<string, boolean>;
		/** what a row says whose passage was not found */
		unbacked: string;
	} = $props();
</script>

<ul class="suggestions">
	{#each rows as row (row.key)}
		<li data-backed={row.backed}>
			<label>
				<input type="checkbox" bind:checked={chosen[row.key]} disabled={!row.backed} />
				<span class="what">
					<span class="field">{row.label}</span>
					<span class="value">{row.value}</span>
				</span>
			</label>
			{#if row.quote}
				<blockquote>
					{#if row.where}<span class="where">{row.where}</span>{/if}
					„{row.quote}“
				</blockquote>
			{/if}
			{#if !row.backed}
				<p class="unbacked"><Icon name="alert-triangle" size={14} /> {unbacked}</p>
			{/if}
		</li>
	{/each}
</ul>

<style>
	.suggestions {
		display: grid;
		list-style: none;
		border-top: 1px solid var(--rule2);

		& li {
			display: grid;
			gap: 0.35rem;
			padding: 0.65rem 0;
			border-bottom: 1px solid var(--rule2);
		}

		& label {
			display: flex;
			align-items: flex-start;
			gap: 0.6rem;
			cursor: pointer;
		}

		& input {
			flex: none;
			margin-top: 0.2rem;
		}

		& .what {
			display: flex;
			flex-wrap: wrap;
			gap: 0.15rem 0.75rem;
			min-width: 0;
		}

		& .field {
			font-size: 14px;
			overflow-wrap: anywhere;
		}

		& .value {
			font-size: 14px;
			font-weight: 600;
			overflow-wrap: anywhere;
			white-space: pre-line;
		}

		& blockquote {
			margin: 0 0 0 1.6rem;
			padding-left: 0.75rem;
			font-size: 13px;
			color: var(--ink2);
			border-left: 2px solid var(--rule2);
			overflow-wrap: anywhere;
		}

		& .where {
			margin-right: 0.35rem;
			font-weight: 600;
		}

		& .unbacked {
			display: flex;
			align-items: center;
			gap: 0.3rem;
			margin-left: 1.6rem;
			font-size: 13px;
			color: var(--wax);
		}

		& li[data-backed='false'] label {
			color: var(--ink3);
			cursor: default;
		}
	}
</style>
