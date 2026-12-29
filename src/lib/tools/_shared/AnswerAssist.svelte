<!--
	@component
	The AI reads the user's own description into a questionnaire: it suggests a
	"yes" with the sentence behind it, the user ticks what is right, and the
	rules of the questionnaire decide as before. `apply` sets the answers;
	`local` asks the model on the user's computer instead of the server's.
-->
<script lang="ts">
	import { onDestroy } from 'svelte';
	import { m } from '#lib/paraglide/messages.js';
	import Icon from '#lib/ui/Icon.svelte';
	import { text } from '../i18n.js';
	import { documentReadings } from '../readings.js';
	import type { Answers, QuestionnaireCatalog } from '../types.js';
	import LocalAiSetup from './LocalAiSetup.svelte';
	import { LOCAL_MODEL, LocalAiError } from './ollama.js';
	import type { Suggestion } from './reading.js';
	import SuggestionList from './SuggestionList.svelte';

	let {
		tool,
		catalog,
		answers,
		apply,
		local
	}: {
		/** slug of the questionnaire, which has a reading */
		tool: string;
		catalog: QuestionnaireCatalog;
		/** the answers given so far */
		answers: Answers;
		apply: (answers: Answers) => void;
		local: boolean;
	} = $props();
	const uid = $props.id();

	const reading = $derived(documentReadings[tool]!);

	type Phase =
		| { kind: 'idle' }
		| { kind: 'busy' }
		| { kind: 'note'; text: string; error?: boolean }
		| { kind: 'review'; suggestions: Suggestion[] };

	let phase = $state<Phase>({ kind: 'idle' });
	let description = $state('');
	let chosen = $state<Record<string, boolean>>({});
	let setupOpen = $state(false);
	let controller: AbortController | null = null;

	onDestroy(() => controller?.abort());

	const questions = $derived(catalog.sections.flatMap((section) => section.questions));
	const rows = $derived(
		phase.kind === 'review'
			? phase.suggestions.map(({ field, where, quote, backed }) => ({
					key: field,
					label: text(questions.find(({ id }) => id === field)!.text),
					value: m.answer_yes(),
					where,
					quote,
					backed
				}))
			: []
	);
	const picked = $derived(rows.filter(({ key, backed }) => backed && chosen[key]));

	function errorText(code: unknown) {
		switch (code) {
			case 'empty':
				return m.fb_ai_err_short();
			case 'too-long':
				return m.fb_ai_err_long();
			case 'offline':
				return m.local_ai_offline();
			case 'model':
				return m.local_ai_model({ model: LOCAL_MODEL });
			case 'browser':
				return m.local_ai_browser();
			default:
				return m.doc_ai_err_failed();
		}
	}

	async function askServer(document: string, signal: AbortSignal): Promise<Suggestion[]> {
		const response = await fetch('/api/ai/lesen', {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({ tool, text: document }),
			signal
		});
		const body = await response.json().catch(() => null);
		if (!body?.ok) throw new Error(body?.error);

		return body.suggestions;
	}

	async function askLocally(document: string, signal: AbortSignal): Promise<Suggestion[]> {
		const found: Suggestion[] = [];
		for (const part of reading.local!.partsOf!(document)) {
			const suggestions = await reading.local!.read(part, { signal });
			if (!suggestions) throw new Error();

			found.push(...suggestions);
		}
		return found;
	}

	async function ask() {
		const document = description.trim();
		if (document.length < reading.minChars || document.length > reading.maxChars) {
			const code = document.length < reading.minChars ? 'empty' : 'too-long';
			phase = { kind: 'note', text: errorText(code), error: true };
			return;
		}
		controller?.abort();
		controller = new AbortController();
		const { signal } = controller;
		phase = { kind: 'busy' };
		try {
			const found = await (local ? askLocally : askServer)(document, signal);
			if (signal.aborted) return;

			const suggestions = questions.flatMap(
				({ id }) => found.find(({ field }) => field === id && answers[id] !== 'yes') ?? []
			);
			chosen = Object.fromEntries(
				suggestions.map(({ field, backed }) => [field, !local && backed && !answers[field]])
			);
			phase =
				suggestions.length > 0
					? { kind: 'review', suggestions }
					: { kind: 'note', text: m.fb_ai_none() };
		} catch (cause) {
			if (signal.aborted) return;

			const code =
				cause instanceof LocalAiError
					? cause.reason
					: cause instanceof Error
						? cause.message
						: null;
			phase = { kind: 'note', text: errorText(code), error: true };
			setupOpen = code === 'offline' || code === 'model';
		}
	}

	function cancel() {
		controller?.abort();
		phase = { kind: 'idle' };
	}

	function take() {
		const count = picked.length;
		apply(Object.fromEntries(picked.map(({ key }) => [key, 'yes'])));
		phase = { kind: 'note', text: m.fb_ai_applied({ count }) };
	}
</script>

<section class="assist card no-print" aria-labelledby="{uid}-title">
	<h2 id="{uid}-title"><Icon name="sparkles" size={18} /> {m.fb_ai_title()}</h2>
	<p class="measure">{local ? m.fb_ai_intro_local() : m.fb_ai_intro()}</p>

	{#if phase.kind === 'review'}
		<p class="status" role="status">{m.fb_ai_found({ count: rows.length })}</p>
		<SuggestionList {rows} bind:chosen unbacked={m.ki_ai_unbacked()} />
		<div class="toolbar">
			<button type="button" onclick={take} disabled={picked.length === 0}>
				{m.doc_ai_apply({ count: picked.length })}
			</button>
			<button type="button" class="quiet" onclick={() => (phase = { kind: 'idle' })}>
				{m.doc_ai_discard()}
			</button>
		</div>
	{:else}
		{#if phase.kind === 'busy'}
			<p class="status" role="status">{m.fb_ai_asking()}</p>
		{:else if phase.kind === 'note'}
			<p class="status" class:error={phase.error} role={phase.error ? 'alert' : 'status'}>
				{phase.text}
			</p>
		{/if}
		<label class="daily-label" for="{uid}-text">{m.fb_ai_label()}</label>
		<textarea id="{uid}-text" rows="4" bind:value={description}></textarea>
		<div class="toolbar">
			<button
				type="button"
				class="quiet"
				onclick={ask}
				disabled={phase.kind === 'busy' || description.trim() === ''}
			>
				{m.fb_ai_ask()}
			</button>
			{#if phase.kind === 'busy'}
				<button type="button" class="quiet" onclick={cancel}>{m.local_ai_cancel()}</button>
			{/if}
		</div>
		{#if local}
			<LocalAiSetup bind:open={setupOpen} />
		{/if}
	{/if}
</section>

<style>
	.assist {
		display: grid;
		gap: 0.75rem;
		margin-block: 1.25rem 0.75rem;

		& h2 {
			display: flex;
			align-items: center;
			gap: 0.4rem;
			font-size: 17px;
		}

		& > p {
			font-size: 14px;
			color: var(--ink2);
		}

		& .status.error {
			color: var(--wax);
		}
	}
</style>
