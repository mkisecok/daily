<!--
	@component
	The text a citation points to, for the preview card: the cited paragraph,
	number or point under its lead-in, or for a range the provision titles.
	Loads each provision's static file on first show.
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import { excerpt, type Pinpoint } from '../excerpt.js';
	import { lawById, provisionLabel } from '../laws.js';
	import { loadProvision } from '../preview.js';
	import type { Block, Lang, Provision } from '../types.js';
	import type { ProvisionRef } from '../cite.js';

	let { refs, point }: { refs: ProvisionRef[]; point: Pinpoint } = $props();

	/** a range shows at most this many titles */
	const LIST = 8;
	/** more left-out siblings than this are counted, not listed */
	const OMITTED = 5;

	const lang: Lang = getLocale() === 'en' ? 'en' : 'de';
	const shown = $derived(refs.slice(0, LIST));
	const loading = $derived(Promise.all(shown.map((r) => loadProvision(r.law, r.id))));

	const pick = <T,>(value: Partial<Record<Lang, T>>) => value[lang] ?? value.de;
	const label = (p: Provision, law: string) =>
		`${provisionLabel(p, lang)} ${lawById(law)?.law ?? ''}`.trim();
</script>

{#snippet blocks(list: Block[])}
	{#each list as block, index (index)}
		<p class="block">
			{#if block.label}<span class="label">{block.label}</span>{/if}
			{block.text}
		</p>
		{#if block.children}<div class="children">{@render blocks(block.children)}</div>{/if}
	{/each}
{/snippet}

{#await loading}
	<p class="status">{m.normen_preview_loading()}</p>
{:then provisions}
	{#if provisions.some((p) => !p)}
		<p class="status">{m.normen_preview_failed()}</p>
	{:else if provisions.length === 1}
		{@const provision = provisions[0]!}
		{@const part = excerpt(pick(provision.blocks) ?? [], point)}
		<header>
			<span class="title">{pick(provision.title)}</span>
			<span class="cite">{label(provision, refs[0].law)}</span>
		</header>
		{#if part.lead.length > 0}<div class="lead">{@render blocks(part.lead)}</div>{/if}
		<div class="focus" data-whole={part.whole}>{@render blocks(part.focus)}</div>
		{#if part.omitted.length > 0}
			<p class="omitted">
				{part.omitted.length > OMITTED
					? m.normen_preview_omitted_count({ count: part.omitted.length })
					: m.normen_preview_omitted({ labels: part.omitted.join(', ') })}
			</p>
		{/if}
	{:else}
		<ul class="list">
			{#each provisions as provision, index (refs[index].id)}
				<li>
					<span class="cite">{label(provision!, refs[index].law)}</span>
					{pick(provision!.title)}
				</li>
			{/each}
		</ul>
		{#if refs.length > LIST}
			<p class="omitted">{m.normen_preview_more({ count: refs.length - LIST })}</p>
		{/if}
	{/if}
{/await}

<style>
	header {
		display: flex;
		gap: 0.75rem;
		align-items: baseline;
		justify-content: space-between;
		margin-bottom: 0.5rem;
	}

	.title {
		font-family: var(--serif);
		font-size: 15px;
		font-weight: 600;
		line-height: 1.3;
		color: var(--ink);
	}

	.cite {
		flex: none;
		font-family: var(--mono);
		font-size: 11px;
		color: var(--ink3);
	}

	.block {
		margin: 0 0 0.35rem;
		font-size: 13.5px;
		line-height: 1.55;
		color: var(--ink);
	}

	.label {
		margin-right: 0.3rem;
		color: var(--ink3);
	}

	.children {
		padding-left: 1rem;
	}

	/* the lead-in stays quiet and short; the cited unit carries the weight */
	.lead .block {
		display: -webkit-box;
		overflow: hidden;
		-webkit-line-clamp: 3;
		line-clamp: 3;
		-webkit-box-orient: vertical;
		color: var(--ink3);
	}

	.lead :global(.children) {
		display: none;
	}

	.lead + .focus {
		padding-left: 0.6rem;
		border-left: 2px solid var(--rule);
	}

	.omitted,
	.status {
		margin: 0.35rem 0 0;
		font-size: 12px;
		color: var(--ink3);
	}

	.list {
		margin: 0;
		padding: 0;
		list-style: none;

		& li {
			margin-bottom: 0.3rem;
			font-size: 13.5px;
			line-height: 1.4;
		}

		& .cite {
			margin-right: 0.4rem;
		}
	}
</style>
