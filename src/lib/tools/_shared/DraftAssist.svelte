<!--
	@component
	Drafts a text from the record with AI: a letter, such as the communication
	of a breach to the people affected, or the wording of a field, such as a
	DPIA risk or an audit finding. The model writes from the facts in the form;
	for a letter Daily adds the salutation, the contacts and rights the law
	requires, and the closing. The draft can be edited here and is taken into
	the record's text field only on request; it is saved with the record. The
	card shows only while a draft of the tool is due.
-->
<script lang="ts">
	import { resolve } from '$app/paths';
	import { localized } from '#lib/i18n/links.js';
	import type { Citation } from '#lib/normen/ask.js';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import { m } from '#lib/paraglide/messages.js';
	import { fieldById } from '#lib/records/validate.js';
	import { text } from '#lib/tools/i18n.js';
	import Icon from '#lib/ui/Icon.svelte';
	import type { AssistProps } from '../assists.js';
	import { letterDrafts } from '../drafts.js';
	import { compose, missing, type LetterDraft } from './letters.js';

	let { definition, apply, data, details }: AssistProps = $props();

	const locale = $derived(getLocale() === 'en' ? 'en' : 'de');
	const due = $derived((letterDrafts[definition.slug] ?? []).filter((d) => d.applies(data)));

	type Phase =
		| { kind: 'idle' }
		| { kind: 'busy'; draft: LetterDraft }
		| { kind: 'error'; text: string }
		| {
				kind: 'review';
				draft: LetterDraft;
				leftover: string[];
				cites: Citation[];
				unbacked: string[];
				stray: string[];
		  }
		| { kind: 'applied'; draft: LetterDraft };

	let phase = $state<Phase>({ kind: 'idle' });
	let draftText = $state('');
	/** whether the card speaks of letters: the draft at hand decides, else those due */
	const letters = $derived('draft' in phase ? !!phase.draft.close : due.some((d) => d.close));

	/** a field's label, with its section where the label repeats, as in the DPIA's risks */
	const label = (id: string) => {
		const field = fieldById(definition, id);
		if (!field) return id;
		const sections = definition.sections.filter((section) =>
			section.fields.some((f) => f.label.de === field.label.de)
		);
		const own = definition.sections.find((section) => section.fields.some((f) => f.id === id));
		return sections.length > 1 && own
			? `${text(field.label)} – ${text(own.title)}`
			: text(field.label);
	};

	async function write(draft: LetterDraft) {
		phase = { kind: 'busy', draft };
		try {
			const response = await fetch('/api/ai/entwurf', {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ tool: definition.slug, draft: draft.id, data, locale })
			});
			const body = await response.json().catch(() => null);
			if (!body?.ok) {
				phase = { kind: 'error', text: m.draft_ai_failed() };
				return;
			}
			draftText = compose(draft, body.text, data, locale, details);
			phase = {
				kind: 'review',
				draft,
				leftover: body.leftover ?? [],
				cites: body.cites ?? [],
				unbacked: body.unbacked ?? [],
				stray: body.stray ?? []
			};
		} catch {
			phase = { kind: 'error', text: m.draft_ai_failed() };
		}
	}

	function take(draft: LetterDraft) {
		apply({ [draft.field]: draftText });
		phase = { kind: 'applied', draft };
	}

	const filledAlready = (draft: LetterDraft) =>
		typeof data[draft.field] === 'string' && (data[draft.field] as string).trim() !== '';
</script>

<!-- a draft taken over may end what is due; the card stays to say where it went -->
{#if due.length > 0 || phase.kind === 'applied'}
	<section class="assist card" aria-labelledby="draft-title">
		<h2 id="draft-title">
			<Icon name="sparkles" size={18} />
			{letters ? m.draft_ai_title() : m.draft_ai_title_text()}
		</h2>
		<p class="measure">{letters ? m.draft_ai_intro() : m.draft_ai_intro_text()}</p>
		{#each due as draft (draft.id)}
			{#if draft.also}<p class="measure">{text(draft.also)}</p>{/if}
		{/each}

		{#if phase.kind === 'review'}
			{@const draft = phase.draft}
			<label class="daily-label" for="draft-text">{text(draft.label)}</label>
			<textarea id="draft-text" bind:value={draftText} rows={draft.close ? 16 : 8}></textarea>
			{#if phase.leftover.length > 0}
				<p class="warn">
					<Icon name="alert-triangle" size={14} />
					{m.draft_ai_leftover({ tokens: phase.leftover.join(', ') })}
				</p>
			{/if}
			{#if phase.stray.length > 0}
				<p class="warn">
					<Icon name="alert-triangle" size={14} />
					{m.draft_ai_stray({ figures: phase.stray.join('; ') })}
				</p>
			{/if}
			{#if phase.unbacked.length > 0}
				<p class="warn">
					<Icon name="alert-triangle" size={14} />
					{m.normen_ai_unbacked({ refs: phase.unbacked.join(', ') })}
				</p>
			{/if}
			{#if phase.cites.length > 0}
				<h3>{m.normen_ai_cites()}</h3>
				<ul class="cites">
					{#each phase.cites as cite (cite.law + cite.id)}
						<li>
							<a
								href={resolve(localized(`/normen/${cite.law}/${cite.id}`))}
								target="_blank"
								rel="noopener"
							>
								{cite.label}{cite.title ? ` · ${cite.title}` : ''}
							</a>
							{#if cite.why}<p>{cite.why}</p>{/if}
						</li>
					{/each}
				</ul>
			{/if}
			{#if filledAlready(draft)}
				<p class="note">{m.draft_ai_replaces({ field: label(draft.field) })}</p>
			{/if}
			<div class="toolbar">
				<button type="button" onclick={() => take(draft)}>
					{m.draft_ai_apply({ field: label(draft.field) })}
				</button>
				<button type="button" class="quiet" onclick={() => (phase = { kind: 'idle' })}>
					{m.draft_ai_discard()}
				</button>
			</div>
		{:else}
			{#if phase.kind === 'busy'}
				<p class="status" role="status" aria-live="polite">{m.draft_ai_busy()}</p>
			{:else if phase.kind === 'error'}
				<p class="status error" role="alert">{phase.text}</p>
			{:else if phase.kind === 'applied'}
				<p class="status" role="status">
					{m.draft_ai_applied({ field: label(phase.draft.field) })}
				</p>
			{/if}
			<ul class="drafts">
				{#each due as draft (draft.id)}
					{@const open = missing(draft, data)}
					<li>
						<button
							type="button"
							class="button quiet"
							onclick={() => write(draft)}
							disabled={open.length > 0 || phase.kind === 'busy'}
						>
							<Icon name="edit" size={16} />
							{m.draft_ai_write({ letter: text(draft.label) })}
						</button>
						{#if open.length > 0}
							<span class="note">{m.draft_ai_needs({ fields: open.map(label).join(', ') })}</span>
						{/if}
					</li>
				{/each}
			</ul>
		{/if}
	</section>
{/if}

<style>
	.assist {
		display: grid;
		gap: 0.75rem;
		margin-bottom: 1.5rem;

		& h2 {
			display: flex;
			align-items: center;
			gap: 0.4rem;
			font-size: 17px;
		}

		& > p.measure {
			font-size: 14px;
			color: var(--ink2);
		}

		& h3 {
			font-size: 14px;
		}

		& textarea {
			width: 100%;
			font-size: 14px;
			line-height: 1.55;
		}
	}

	.cites {
		display: grid;
		gap: 0.5rem;
		list-style: none;
		font-size: 14px;

		& p {
			color: var(--ink2);
		}
	}

	.status {
		font-size: 14px;

		&.error {
			color: var(--wax);
		}
	}

	.note {
		font-size: 13px;
		color: var(--ink3);
	}

	.warn {
		display: flex;
		align-items: center;
		gap: 0.3rem;
		font-size: 13px;
		color: var(--wax);
	}

	.drafts {
		display: grid;
		gap: 0.5rem;
		list-style: none;

		& li {
			display: flex;
			flex-wrap: wrap;
			align-items: center;
			gap: 0.35rem 0.75rem;
		}

		& button {
			display: inline-flex;
			align-items: center;
			gap: 0.45rem;
		}
	}
</style>
