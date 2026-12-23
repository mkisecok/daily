<!--
	@component
	The four tiers of the AI Act as a stepped pyramid with the system's tier picked
	out, from the result's outcome code. Systems outside the AI Act (not an AI
	system, out of scope) light no tier.
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import Icon from '#lib/ui/Icon.svelte';
	import type { QuestionnaireResult } from '../types.js';

	let { result }: { result: QuestionnaireResult } = $props();

	type Tier = 'verboten' | 'hoch' | 'transparenz' | 'minimal';

	const TIERS: { id: Tier; label: () => string; basis: () => string }[] = [
		{ id: 'verboten', label: m.aiact_tier_verboten, basis: () => 'Art. 5' },
		{ id: 'hoch', label: m.aiact_tier_hoch, basis: () => 'Art. 6, Anhang III' },
		{ id: 'transparenz', label: m.aiact_tier_transparenz, basis: () => 'Art. 50' },
		{ id: 'minimal', label: m.aiact_tier_minimal, basis: m.aiact_none }
	];

	/** outcome codes of the classification engine, by tier */
	const OUTCOME_TIER: Record<string, Tier> = {
		verboten: 'verboten',
		hochrisiko: 'hoch',
		art50: 'transparenz',
		'art6-3': 'minimal',
		minimal: 'minimal'
	};

	const tier = $derived(result.outcome ? OUTCOME_TIER[result.outcome] : undefined);
</script>

<section class="pyramid card" aria-label={m.aiact_title()}>
	<h2><Icon name="stack-2" size={18} />{m.aiact_title()}</h2>
	<ol>
		{#each TIERS as item (item.id)}
			<li data-tier={item.id} aria-current={item.id === tier ? 'true' : undefined}>
				<span class="name">{item.label()}</span>
				<span class="basis">{item.basis()}</span>
				{#if item.id === tier}<span class="yours">{m.aiact_yours()}</span>{/if}
			</li>
		{/each}
	</ol>
	{#if !tier}<p class="outside">{m.aiact_outside()}</p>{/if}
</section>

<style>
	.pyramid {
		padding: var(--card-pad-compact);

		& h2 {
			display: flex;
			align-items: center;
			gap: 0.5rem;
			margin-bottom: 0.75rem;
			font-size: 17px;

			& :global(svg) {
				color: var(--ink3);
			}
		}

		& ol {
			display: grid;
			gap: 0.375rem;
			justify-items: center;
			max-width: 30rem;
			padding: 0;
			margin-inline: auto;
			list-style: none;
		}
	}

	/* a step per tier, wider downwards; the system's tier stronger and outlined */
	li {
		--tone: var(--risk-low);

		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		justify-content: center;
		gap: 0.1rem 0.6rem;
		width: 100%;
		padding: 0.7rem 0.75rem;
		color: var(--ink2);
		text-align: center;
		background: color-mix(in srgb, var(--tone) 14%, var(--sheet));
		border-radius: var(--radius-card);

		&[data-tier='verboten'] {
			--tone: var(--risk-high);

			width: 60%;
		}

		&[data-tier='hoch'] {
			--tone: var(--area-audit);

			width: 72%;
		}

		&[data-tier='transparenz'] {
			--tone: var(--risk-mid);

			width: 86%;
		}

		&[aria-current] {
			color: var(--ink);
			background: color-mix(in srgb, var(--tone) 32%, var(--sheet));
			box-shadow: inset 0 0 0 2px var(--tone);
			print-color-adjust: exact;
		}
	}

	.name {
		font-size: 15px;
		font-weight: 650;
	}

	.basis {
		font-size: 13px;
	}

	.yours {
		padding: 0.05rem 0.55rem;
		font-size: 12px;
		font-weight: 600;
		color: var(--ink);
		background: var(--sheet);
		border-radius: 999px;
	}

	.outside {
		margin-top: 0.75rem;
		font-size: 14px;
		color: var(--ink2);
		text-align: center;
	}
</style>
