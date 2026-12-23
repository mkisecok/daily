<!--
	@component
	Takes the ticked recommendations of the AI over into a stored entry: the
	button, where they go, and how the last save ended. Hidden for an entry
	that cannot be saved.
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { isSavable, saveFields, type ShownRecord } from '../../records/save-fields.js';
	import type { AdviceStep } from './advice.js';

	let {
		record,
		steps,
		target,
		changeFor
	}: {
		record: ShownRecord;
		/** the ticked measures */
		steps: AdviceStep[];
		/** the field they go into, as its label */
		target: string;
		changeFor: (steps: AdviceStep[]) => Record<string, unknown>;
	} = $props();

	let saving = $state(false);
	let outcome = $state<'saved' | 'conflict' | 'failed' | null>(null);
	const TEXT = {
		saved: () => m.advice_saved({ target }),
		conflict: m.advice_conflict,
		failed: m.advice_save_failed
	};

	async function save() {
		saving = true;
		outcome = await saveFields(record, changeFor(steps));
		saving = false;
	}
</script>

{#if isSavable(record)}
	<div class="save">
		<button type="button" class="button quiet" disabled={saving || !steps.length} onclick={save}>
			{m.advice_save({ target })}
		</button>
		{#if outcome}
			<span class:error={outcome !== 'saved'} role={outcome === 'saved' ? 'status' : 'alert'}
				>{TEXT[outcome]()}</span
			>
		{/if}
	</div>
{/if}

<style>
	.save {
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem 0.75rem;
		align-items: center;
		font-size: 13px;

		& button {
			min-height: 0;
			padding: 0.4rem 0.9rem;
			font-size: 13.5px;
			border-radius: 999px;
		}

		& span {
			color: var(--risk-low-ink);

			&.error {
				color: var(--risk-high-ink);
			}
		}
	}
</style>
