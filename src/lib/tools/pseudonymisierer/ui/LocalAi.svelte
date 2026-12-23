<!--
	@component
	Searches the text with a language model that runs in Ollama on this
	computer, for what no rule knows: names without a title, companies, and
	sensitive details. What it finds goes into `marks` piece by piece, so the
	page marks it while the search goes on; the user checks it like any other
	finding. When Ollama does not answer, the set-up steps open.
-->
<script lang="ts">
	import { onDestroy } from 'svelte';
	import type { SvelteMap } from 'svelte/reactivity';
	import { m } from '#lib/paraglide/messages.js';
	import { LOCAL_MODEL, LocalAiError, searchWithLocalAi } from '../local-ai.js';
	import type { TokenType } from '../types.js';

	let {
		text,
		marks
	}: {
		text: string;
		/** what the model found: value as written → placeholder type */
		marks: SvelteMap<string, TokenType>;
	} = $props();

	type Phase =
		| { kind: 'idle' }
		| { kind: 'busy'; done: number; total: number }
		| { kind: 'done'; searched: string; unread: number }
		| { kind: 'error'; reason: LocalAiError['reason'] | 'failed' };

	let phase = $state<Phase>({ kind: 'idle' });
	let setupOpen = $state(false);
	let controller: AbortController | null = null;

	/** Ollama answers pages of this computer; any other address has to be allowed once */
	const origin = typeof location === 'undefined' ? '' : location.origin;
	const needsOrigin = !/^https?:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?$/.test(origin);

	const status = $derived.by(() => {
		if (phase.kind === 'busy') {
			return m.anon_ai_busy({ n: String(phase.done + 1), total: String(phase.total) });
		}
		if (phase.kind === 'done') {
			if (phase.searched !== text) return m.anon_ai_changed();
			if (phase.unread > 0) return m.anon_ai_unread({ count: String(phase.unread) });
			return marks.size === 0 ? m.anon_ai_none() : m.anon_ai_done({ count: String(marks.size) });
		}
		if (phase.kind === 'error') {
			if (phase.reason === 'offline') return m.anon_ai_offline();
			if (phase.reason === 'model') return m.anon_ai_model({ model: LOCAL_MODEL });
			return m.anon_ai_failed();
		}
		return '';
	});
	const alarming = $derived(phase.kind === 'error' || (phase.kind === 'done' && phase.unread > 0));

	async function search() {
		cancel();
		const own = new AbortController();
		controller = own;
		const searched = text;
		marks.clear();
		phase = { kind: 'busy', done: 0, total: 1 };
		try {
			const unread = await searchWithLocalAi(searched, {
				signal: own.signal,
				onprogress: (done, total) => (phase = { kind: 'busy', done, total }),
				onmarks: (found) => {
					for (const [value, type] of found) if (!marks.has(value)) marks.set(value, type);
				}
			});
			phase = { kind: 'done', searched, unread };
		} catch (error) {
			if (own.signal.aborted) return;
			const reason = error instanceof LocalAiError ? error.reason : 'failed';
			phase = { kind: 'error', reason };
			if (reason !== 'failed') setupOpen = true;
		}
	}

	/** stops a running search; what it found so far stays marked */
	export function cancel() {
		controller?.abort();
		controller = null;
		phase = { kind: 'idle' };
	}

	onDestroy(() => controller?.abort());
</script>

<div class="local-ai">
	<div class="row">
		{#if phase.kind === 'busy'}
			<button type="button" class="button quiet" onclick={cancel}>{m.anon_ai_cancel()}</button>
		{:else}
			<button type="button" class="button quiet" disabled={!text.trim()} onclick={search}
				>{m.anon_ai_search()}</button
			>
		{/if}
		<span class="status" class:error={alarming} aria-live="polite">{status}</span>
	</div>
	<p class="hint">{m.anon_ai_hint()}</p>
	<details bind:open={setupOpen}>
		<summary>{m.anon_ai_setup()}</summary>
		<ol>
			<li>
				{m.anon_ai_setup_install()}
				<a href="https://ollama.com/download" target="_blank" rel="noreferrer external"
					>ollama.com/download</a
				>
			</li>
			<li>{m.anon_ai_setup_model()} <code>ollama pull {LOCAL_MODEL}</code></li>
			{#if needsOrigin}
				<li>
					{m.anon_ai_setup_origin()}
					<code>launchctl setenv OLLAMA_ORIGINS "{origin}"</code> (Mac)
					<code>setx OLLAMA_ORIGINS "{origin}"</code> (Windows)
				</li>
			{/if}
		</ol>
	</details>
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

		& summary {
			width: fit-content;
			font-size: 14px;
			font-weight: 500;
			color: var(--navy);
			cursor: pointer;
		}

		& ol {
			display: grid;
			gap: 0.4rem;
			margin: 0.5rem 0 0;
			padding-left: 1.25rem;
			font-size: 14px;
		}

		& code {
			font-family: var(--mono);
			font-size: 13px;
			overflow-wrap: anywhere;
		}
	}
</style>
