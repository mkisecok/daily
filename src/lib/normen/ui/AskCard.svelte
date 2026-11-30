<!--
	@component
	Asks a question about the law and shows the AI's answer with the
	provisions it rests on, each linked to its text in Daily. The answer is
	held against the provisions Daily found: without a citation there is no
	answer, and provisions named but not cited are flagged.
-->
<script lang="ts">
	import { resolve } from '$app/paths';
	import { localized } from '#lib/i18n/links.js';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import Icon from '#lib/ui/Icon.svelte';
	import type { Answer } from '../ask.js';

	let question = $state('');
	let phase = $state<
		| { kind: 'idle' }
		| { kind: 'busy' }
		| { kind: 'error'; text: string }
		| { kind: 'done'; asked: string; result: Answer }
	>({ kind: 'idle' });

	async function ask(event: SubmitEvent) {
		event.preventDefault();
		const asked = question.trim();
		if (asked.length < 8) {
			phase = { kind: 'error', text: m.normen_ai_short() };
			return;
		}
		phase = { kind: 'busy' };
		try {
			const response = await fetch(resolve('/api/ai/normen'), {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ question: asked, locale: getLocale() === 'en' ? 'en' : 'de' })
			});
			const body = await response.json().catch(() => null);
			if (!body?.ok) {
				phase = { kind: 'error', text: m.normen_ai_failed() };
				return;
			}
			phase = {
				kind: 'done',
				asked,
				result: { answer: body.answer, cites: body.cites, unbacked: body.unbacked }
			};
		} catch {
			phase = { kind: 'error', text: m.normen_ai_failed() };
		}
	}
</script>

<form class="ask card" onsubmit={ask} aria-labelledby="ask-title">
	<h2 id="ask-title"><Icon name="sparkles" size={18} /> {m.normen_ai_title()}</h2>
	<p class="intro">{m.normen_ai_intro()}</p>
	<label class="visually-hidden" for="ask-question">{m.normen_ai_title()}</label>
	<textarea
		id="ask-question"
		rows="2"
		maxlength="500"
		bind:value={question}
		placeholder={m.normen_ai_placeholder()}></textarea>
	<div class="toolbar">
		<button type="submit" disabled={phase.kind === 'busy'}>{m.normen_ai_ask()}</button>
		{#if phase.kind === 'busy'}
			<span class="status" role="status" aria-live="polite">{m.normen_ai_busy()}</span>
		{:else if phase.kind === 'error'}
			<span class="status error" role="alert">{phase.text}</span>
		{/if}
	</div>

	{#if phase.kind === 'done'}
		{@const result = phase.result}
		<div class="answer" aria-live="polite">
			{#if result.answer}
				<p class="text">{result.answer}</p>
				{#if result.unbacked.length > 0}
					<p class="warn">
						<Icon name="alert-triangle" size={14} />
						{m.normen_ai_unbacked({ refs: result.unbacked.join(', ') })}
					</p>
				{/if}
				<h3>{m.normen_ai_cites()}</h3>
				<ul class="cites">
					{#each result.cites as cite (cite.law + cite.id)}
						<li>
							<a href={resolve(localized(`/normen/${cite.law}/${cite.id}`))}>
								<span class="ref">{cite.label}</span>
								{cite.title}
							</a>
							{#if cite.why}<p>{cite.why}</p>{/if}
						</li>
					{/each}
				</ul>
				<p class="note">{m.normen_ai_note()}</p>
			{:else}
				<p class="text">{m.normen_ai_none()}</p>
			{/if}
		</div>
	{/if}
</form>

<style>
	.ask {
		display: grid;
		gap: 0.75rem;
		margin-top: 1rem;

		& h2 {
			display: flex;
			align-items: center;
			gap: 0.4rem;
			font-size: 17px;
		}

		& .intro {
			font-size: 14px;
			color: var(--ink2);
		}

		& textarea {
			width: 100%;
			font-size: 16px;
		}

		& .toolbar {
			display: flex;
			flex-wrap: wrap;
			align-items: center;
			gap: 0.5rem 0.75rem;
		}
	}

	.status {
		font-size: 14px;
		color: var(--ink2);

		&.error {
			color: var(--wax);
		}
	}

	.answer {
		display: grid;
		gap: 0.6rem;
		padding-top: 0.75rem;
		border-top: 1px solid var(--rule2);

		& .text {
			font-size: 15px;
			line-height: 1.6;
			white-space: pre-line;
		}

		& h3 {
			margin-top: 0.25rem;
			font-size: 14px;
		}
	}

	.cites {
		display: grid;
		gap: 0.5rem;
		list-style: none;

		& a {
			font-family: var(--serif);
			font-weight: 600;
		}

		& .ref {
			margin-right: 0.35rem;
			font-family: var(--mono);
			font-size: 13px;
			color: var(--navy);
		}

		& p {
			font-size: 14px;
			color: var(--ink2);
		}
	}

	.warn {
		display: flex;
		align-items: center;
		gap: 0.3rem;
		font-size: 13px;
		color: var(--wax);
	}

	.note {
		font-size: 13px;
		color: var(--ink3);
	}
</style>
