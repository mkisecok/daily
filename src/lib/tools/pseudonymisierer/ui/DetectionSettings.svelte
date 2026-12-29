<!--
	@component
	The settings most texts never need, folded away: whether the local AI reads
	along, the note above the outgoing text, the user's own terms and the
	single rules.
-->
<script lang="ts">
	import type { SvelteSet } from 'svelte/reactivity';
	import { m } from '#lib/paraglide/messages.js';
	import Switch from '#lib/ui/form/Switch.svelte';
	import LocalAiSetup from '../../_shared/LocalAiSetup.svelte';
	import { DEFAULT_OFF, RULE_GROUPS } from '../rules.js';
	import { termList, type Terms } from '../terms.js';
	import type { RuleKey } from '../types.js';
	import { RULE_LABEL } from './labels.js';

	let {
		terms,
		active,
		saved,
		onterms
	}: {
		terms: Terms;
		/** the rules switched on */
		active: SvelteSet<RuleKey>;
		/** whether `active` is the user's saved standard */
		saved: boolean;
		onterms: (change: Partial<Terms>) => void;
	} = $props();

	const GROUP_TITLE: Record<(typeof RULE_GROUPS)[number]['id'], () => string> = {
		standard: m.anon_group_standard,
		financial: m.anon_group_financial,
		art9: m.anon_group_art9
	};

	const termCount = $derived(termList(terms.always).length + termList(terms.never).length);

	/**
	 * a group counts as on when its everyday rules are; the rules a standard run
	 * leaves off (every date) stay out of the group button
	 */
	const everyday = (keys: readonly RuleKey[]) => keys.filter((key) => !DEFAULT_OFF.has(key));
	const isGroupOn = (keys: readonly RuleKey[]) => everyday(keys).every((key) => active.has(key));

	/** switches a group's rules together: all off when they were on, else on */
	function toggleGroup(keys: readonly RuleKey[]) {
		if (isGroupOn(keys)) {
			for (const key of keys) active.delete(key);
		} else {
			for (const key of everyday(keys)) active.add(key);
		}
	}
</script>

<div class="detection-settings">
	<div class="switches">
		<Switch id="anon-ai" bind:checked={() => terms.ai, (on) => onterms({ ai: on })}
			>{m.anon_ai_always()}</Switch
		>
		<Switch id="anon-note" bind:checked={() => terms.note, (on) => onterms({ note: on })}
			>{m.anon_note()}</Switch
		>
	</div>
	<LocalAiSetup />

	<details>
		<summary
			>{m.anon_terms()}{#if termCount > 0}
				<span class="badge">{termCount}</span>{/if}</summary
		>
		<p class="hint">{m.anon_terms_hint()}</p>
		<div class="term-lists">
			<label>
				<span class="daily-label">{m.anon_terms_always()}</span>
				<textarea
					rows="4"
					value={terms.always}
					oninput={(event) => onterms({ always: event.currentTarget.value })}
					placeholder={m.anon_terms_always_placeholder()}></textarea>
			</label>
			<label>
				<span class="daily-label">{m.anon_terms_never()}</span>
				<textarea
					rows="4"
					value={terms.never}
					oninput={(event) => onterms({ never: event.currentTarget.value })}
					placeholder={m.anon_terms_never_placeholder()}></textarea>
			</label>
		</div>
	</details>

	<details>
		<summary>{m.anon_rules_single()}</summary>
		<div class="rule-groups">
			{#each RULE_GROUPS as group (group.id)}
				<fieldset data-art9={group.art9 || undefined}>
					<legend>{GROUP_TITLE[group.id]()}</legend>
					<button type="button" class="button ghost all" onclick={() => toggleGroup(group.keys)}
						>{isGroupOn(group.keys) ? m.anon_group_all_off() : m.anon_group_all_on()}</button
					>
					{#each group.keys as key (key)}
						<Switch
							id="rule-{key}"
							bind:checked={
								() => active.has(key), (on) => (on ? active.add(key) : active.delete(key))
							}>{RULE_LABEL[key]()}</Switch
						>
					{/each}
				</fieldset>
			{/each}
		</div>
		<button
			type="button"
			class="button quiet"
			disabled={saved}
			onclick={() => onterms({ mine: [...active] })}
			>{saved ? m.anon_mine_saved() : m.anon_mine_save()}</button
		>
	</details>
</div>

<style>
	.detection-settings {
		display: grid;
		gap: 1rem;
		padding-top: 1rem;

		& .switches {
			display: flex;
			flex-wrap: wrap;
			gap: 0.75rem 2rem;
			font-size: 15px;
		}

		& summary {
			width: fit-content;
			font-size: 14px;
			font-weight: 500;
			color: var(--navy);
			cursor: pointer;
		}

		& .hint {
			margin: 0.5rem 0;
			font-size: 13px;
			color: var(--ink3);
		}

		& .term-lists {
			display: grid;
			grid-template-columns: repeat(auto-fit, minmax(min(100%, 16rem), 1fr));
			gap: 1rem 1.5rem;

			& textarea {
				width: 100%;
			}
		}

		& .rule-groups {
			display: grid;
			grid-template-columns: repeat(auto-fill, minmax(min(100%, 15rem), 1fr));
			align-items: start;
			gap: 0 2rem;
			margin-bottom: 1.25rem;
		}

		/* every column keeps its own rhythm, however long the others are */
		& fieldset {
			position: relative;
			display: grid;
			align-content: start;
			gap: 0.5rem;
			margin: 0.75rem 0 0;
			padding: 0;
			border: 0;
		}

		& legend {
			max-width: calc(100% - 4.5rem);
			margin-bottom: 0.5rem;
			font-size: 13px;
			font-weight: 600;
			color: var(--ink3);
		}

		& fieldset[data-art9] legend {
			color: var(--wax);
		}

		/* "Alle an/aus" on the line of the group title */
		& fieldset .all {
			position: absolute;
			top: 0;
			right: 0;
			padding-block: 0.2rem;
			font-size: 13px;
			translate: 0 calc(-100% - 0.45rem);
		}
	}
</style>
