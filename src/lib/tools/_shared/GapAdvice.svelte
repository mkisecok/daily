<!--
	@component
	For a saved checklist with gaps: which of them the AI would settle first,
	with a first step each. The ticked steps go into the notes of their points, or into
	the entry's notes for a point without its own.
	Shows nothing while no point is answered "no" or "partly".
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import type { StoredRecord } from '../../records/types.js';
	import { getRecordTool } from '../registry.js';
	import Advice from './Advice.svelte';
	import AdviceSave from './AdviceSave.svelte';
	import type { AdviceStep } from './advice.js';
	import { GAPS, noteSteps } from './gap-advice.js';

	let {
		record,
		ai = false
	}: {
		record: StoredRecord;
		/** the organisation switched AI on */
		ai?: boolean;
	} = $props();

	function changeFor(steps: AdviceStep[]) {
		const tool = getRecordTool(record.toolSlug);
		if (!tool) return {};

		return noteSteps(tool.definition, record.data, steps, getLocale() === 'en' ? 'en' : 'de');
	}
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
			<AdviceSave {record} steps={ticked} target={m.advice_gaps_target()} {changeFor} />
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
