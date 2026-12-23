<!--
	@component
	For a saved checklist with gaps: which of them the AI would settle first,
	with a first step each. The ticked steps go into the notes of their points.
	Shows nothing while no point is answered "no" or "partly".
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import type { StoredRecord } from '../../records/types.js';
	import Advice from './Advice.svelte';
	import AdviceSave from './AdviceSave.svelte';
	import { GAPS, noteSteps } from './gap-advice.js';

	let {
		record,
		ai = false
	}: {
		record: StoredRecord;
		/** the organisation switched AI on */
		ai?: boolean;
	} = $props();
</script>

<div class="gaps no-print">
	<Advice
		tool={record.toolSlug}
		topic={GAPS}
		data={record.data}
		{ai}
		intro={m.advice_gaps_intro()}
		question={m.advice_gaps_ask()}
	>
		{#snippet tag(step)}<span class="status">{step.status}</span>{/snippet}
		{#snippet actions({ ticked })}
			<AdviceSave
				{record}
				steps={ticked}
				target={m.advice_gaps_target()}
				changeFor={(chosen) => noteSteps(record.data, chosen, getLocale() === 'en' ? 'en' : 'de')}
			/>
		{/snippet}
	</Advice>
</div>

<style>
	.gaps:has(:global(.advice)) {
		margin-block: 1.5rem;
	}

	.status {
		padding: 0.05rem 0.45rem;
		font-size: 12px;
		color: var(--ink2);
		background: var(--neutral-soft);
		border-radius: var(--radius-badge);
	}
</style>
