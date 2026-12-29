<!--
	@component
	The button that searches a document with the language model in Ollama on
	this computer, for what no rule knows: names without a title, companies,
	and sensitive details. The user checks what it finds like any other
	finding. When Ollama does not answer, the set-up steps open.
-->
<script lang="ts">
	import { onDestroy } from 'svelte';
	import { m } from '#lib/paraglide/messages.js';
	import LocalAiSetup from '../../_shared/LocalAiSetup.svelte';
	import { LOCAL_MODEL } from '../../_shared/ollama.js';
	import type { LocalSearch } from './local-search.svelte.js';

	let {
		text,
		search,
		count
	}: {
		text: string;
		search: LocalSearch;
		/** values only the AI found */
		count: number;
	} = $props();

	let setupOpen = $state(false);
	const phase = $derived(search.phase);

	const status = $derived.by(() => {
		if (phase.kind === 'busy') {
			return m.anon_ai_busy({ n: String(phase.done + 1), total: String(phase.total) });
		}
		if (phase.kind === 'done') {
			if (phase.unread > 0) return m.anon_ai_unread({ count: String(phase.unread) });
			return count === 0 ? m.anon_ai_none() : m.anon_ai_done({ count: String(count) });
		}
		if (phase.kind === 'error') {
			if (phase.reason === 'offline') {
				return count === 0 ? m.anon_ai_offline() : m.local_ai_offline();
			}
			if (phase.reason === 'browser') return m.local_ai_browser();
			if (phase.reason === 'model') {
				const model = { model: LOCAL_MODEL };
				return count === 0 ? m.anon_ai_model(model) : m.local_ai_model(model);
			}
			return m.anon_ai_failed();
		}
		return '';
	});
	const alarming = $derived(phase.kind === 'error' || (phase.kind === 'done' && phase.unread > 0));

	async function start() {
		await search.search(text);
		const { phase } = search;
		if (phase.kind === 'error' && (phase.reason === 'offline' || phase.reason === 'model')) {
			setupOpen = true;
		}
	}

	onDestroy(() => search.cancel());
</script>

<div class="local-ai">
	<div class="row">
		{#if search.isReading}
			<button type="button" class="button quiet" onclick={() => search.cancel()}
				>{m.anon_ai_cancel()}</button
			>
		{:else}
			<button type="button" class="button quiet" disabled={!text.trim()} onclick={start}
				>{m.anon_ai_search()}</button
			>
		{/if}
		<span class="status" class:error={alarming} aria-live="polite">{status}</span>
	</div>
	<p class="hint">{m.anon_ai_hint()}</p>
	<LocalAiSetup bind:open={setupOpen} />
</div>

<style>
	.local-ai {
		margin-block: 0.75rem;

		& .row {
			display: flex;
			flex-wrap: wrap;
			align-items: center;
			gap: 0.5rem 0.75rem;
		}

		& .status {
			font-size: 13px;
			color: var(--ink2);
			font-variant-numeric: tabular-nums;

			&.error {
				color: var(--wax);
			}
		}

		& .hint {
			margin: 0.5rem 0;
			font-size: 13px;
			color: var(--ink3);
		}
	}
</style>
