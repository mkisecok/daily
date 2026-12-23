<!--
	@component
	What the AI recommends for one weak spot of a record, such as a risk of a
	DPIA or a gap of a TOM review: why it is critical and up to three measures
	with the first step. The model picks from the tool's own measures; `selected`
	holds those the user ticked, and `actions` renders what to do with them.
	Without a model on the server the one on the user's computer answers, and
	its text appears as it is written. Wrap it in a key block on the weak spot,
	so a change of spot stops the running answer.
	With `auto` it asks at once, provided the AI has answered before in this
	browser; a model on the server is only asked on a click, as every request
	sends data there and costs money.
-->
<script lang="ts">
	import { onDestroy, onMount, type Snippet } from 'svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import Icon from '#lib/ui/Icon.svelte';
	import type { RecordData } from '../../records/types.js';
	import type { Advice, AdviceStep } from './advice.js';
	import { askAdvice, hasAdviceTopic, knownAdvice, type AdviceRequest } from './ask-advice.js';
	import LocalAiSetup from './LocalAiSetup.svelte';
	import { LOCAL_MODEL, LocalAiError } from './ollama.js';

	let {
		tool,
		topic,
		data,
		inPlace,
		ai = false,
		auto = false,
		selected = $bindable([]),
		intro = m.advice_intro(),
		question = m.advice_ask(),
		tag,
		actions,
		onadvice
	}: {
		tool: string;
		topic: string;
		data: RecordData;
		/** measures a linked entry already has */
		inPlace?: string[];
		/** the organisation switched AI on; otherwise the model on this computer answers */
		ai?: boolean;
		auto?: boolean;
		/** keys of the ticked measures */
		selected?: string[];
		/** what a click on the button brings */
		intro?: string;
		/** the button's label */
		question?: string;
		/** a note beside a measure, such as what it lowers */
		tag?: Snippet<[AdviceStep]>;
		/** shown below a finished answer, with the ticked measures and all of them */
		actions?: Snippet<[{ ticked: AdviceStep[]; all: AdviceStep[] }]>;
		/** the measures of a finished answer, empty while a new one is written */
		onadvice?: (steps: AdviceStep[]) => void;
	} = $props();

	const uid = $props.id();
	const request = $derived<AdviceRequest>({
		tool,
		topic,
		data,
		inPlace,
		locale: getLocale() === 'en' ? 'en' : 'de',
		local: !ai
	});
	const offered = $derived(hasAdviceTopic(request));

	type Phase =
		| { kind: 'idle' }
		| { kind: 'busy'; advice: Advice | null }
		| { kind: 'done'; advice: Advice }
		| { kind: 'error'; text: string };
	let phase = $state<Phase>({ kind: 'idle' });
	const advice = $derived('advice' in phase ? phase.advice : null);
	const ticked = $derived(advice?.steps.filter(({ key }) => selected.includes(key)) ?? []);
	let setupOpen = $state(false);
	let controller: AbortController | null = null;

	/** set once the AI has answered, so later clicks need no extra one */
	const READY_KEY = 'daily:ai-advice';

	function isReady() {
		try {
			return localStorage.getItem(READY_KEY) === '1';
		} catch {
			return false;
		}
	}

	function markReady() {
		try {
			localStorage.setItem(READY_KEY, '1');
		} catch {
			// without storage every answer takes a click
		}
	}

	function errorText(cause: unknown) {
		if (!(cause instanceof LocalAiError)) return m.advice_failed();
		if (cause.reason === 'model') return m.local_ai_model({ model: LOCAL_MODEL });
		if (cause.reason === 'browser') return m.local_ai_browser();

		return m.local_ai_offline();
	}

	async function ask() {
		controller?.abort();
		controller = new AbortController();
		const { signal } = controller;
		phase = { kind: 'busy', advice: null };
		onadvice?.([]);
		try {
			const answer = await askAdvice(request, signal, (partial) => {
				if (!signal.aborted) phase = { kind: 'busy', advice: partial };
			});
			if (signal.aborted) return;
			if (answer) {
				if (!ai) markReady();
				onadvice?.(answer.steps);
			}
			phase = answer
				? { kind: 'done', advice: answer }
				: { kind: 'error', text: m.advice_failed() };
		} catch (cause) {
			if (signal.aborted) return;
			setupOpen = cause instanceof LocalAiError && cause.reason !== 'browser';
			phase = { kind: 'error', text: errorText(cause) };
		}
	}

	function cancel() {
		controller?.abort();
		phase = { kind: 'idle' };
	}

	const toggle = (key: string) =>
		(selected = selected.includes(key)
			? selected.filter((other) => other !== key)
			: [...selected, key]);

	onMount(() => {
		const known = offered ? knownAdvice(request) : null;
		if (known) {
			phase = { kind: 'done', advice: known };
			onadvice?.(known.steps);
		} else if (offered && auto && !ai && isReady()) void ask();
	});
	onDestroy(() => controller?.abort());
</script>

{#if offered}
	<section class="advice no-print" aria-labelledby="{uid}-title" aria-busy={phase.kind === 'busy'}>
		<header>
			<span class="spark"><Icon name="sparkles" size={16} /></span>
			<h4 id="{uid}-title">{m.advice_title()}</h4>
			{#if !ai}
				<span class="local"><Icon name="lock" size={12} />{m.advice_local()}</span>
			{/if}
		</header>

		{#if phase.kind === 'idle'}
			<p class="intro">{intro}</p>
			<button type="button" class="ask" onclick={ask}>{question}</button>
		{:else if phase.kind === 'error'}
			<p class="failed" role="alert">{phase.text}</p>
			<button type="button" class="ask" onclick={ask}>{m.advice_retry()}</button>
			{#if !ai}<LocalAiSetup bind:open={setupOpen} />{/if}
		{:else}
			{#if advice?.summary}<p class="summary">{advice.summary}</p>{/if}
			{#if advice?.steps.length}
				<ol>
					{#each advice.steps as step (step.key)}
						<li>
							<label>
								<input
									type="checkbox"
									checked={selected.includes(step.key)}
									disabled={phase.kind === 'busy'}
									onchange={() => toggle(step.key)}
								/>
								<span class="step">
									<strong title={step.label}>{step.label}</strong>
									{@render tag?.(step)}
									<span class="why">{step.why}</span>
									{#if step.how}
										<span class="how"><b>{m.advice_first_step()}</b> {step.how}</span>
									{/if}
								</span>
							</label>
						</li>
					{/each}
				</ol>
			{/if}
			{#if phase.kind === 'busy'}
				<p class="busy" role="status">
					<span class="dots" aria-hidden="true"><i></i><i></i><i></i></span>
					{m.advice_busy()}
					<button type="button" class="link" onclick={cancel}>{m.advice_cancel()}</button>
				</p>
			{:else}
				{@render actions?.({ ticked, all: phase.advice.steps })}
				<p class="note">
					{m.advice_note()}
					<button type="button" class="link" onclick={ask}>{m.advice_again()}</button>
				</p>
			{/if}
		{/if}
	</section>
{/if}

<style>
	.advice {
		display: grid;
		gap: 0.6rem;
		justify-items: start;
		padding: 0.9rem 1rem;
		font-size: 14px;
		background: color-mix(in srgb, var(--area-ki-soft) 60%, var(--sheet));
		border-radius: 16px;

		& p {
			margin: 0;
		}
	}

	header {
		display: flex;
		flex-wrap: wrap;
		gap: 0.35rem 0.55rem;
		align-items: center;
		width: 100%;

		& h4 {
			margin: 0;
			font-family: var(--serif);
			font-size: 16px;
		}
	}

	.spark {
		display: grid;
		place-items: center;
		width: 1.8rem;
		height: 1.8rem;
		color: var(--area-ki);
		background: var(--sheet);
		border-radius: 10px;
	}

	.local {
		display: inline-flex;
		gap: 0.25rem;
		align-items: center;
		margin-left: auto;
		font-size: 12px;
		color: var(--ink3);
	}

	.intro,
	.summary {
		color: var(--ink2);
	}

	.ask {
		min-height: 0;
		padding: 0.4rem 0.95rem;
		font-size: 14px;
		font-weight: 500;
		color: var(--sheet);
		background: var(--area-ki);
		border: 0;
		border-radius: 999px;

		&:hover {
			background: color-mix(in srgb, var(--area-ki) 88%, var(--ink));
		}
	}

	ol {
		display: grid;
		gap: 0.35rem;
		width: 100%;
		margin: 0;
		padding: 0;
		list-style: none;

		& label {
			display: grid;
			grid-template-columns: 1.1rem minmax(0, 1fr);
			gap: 0.65rem;
			padding: 0.6rem 0.7rem;
			font: inherit;
			color: var(--ink);
			background: var(--sheet);
			border-radius: 12px;
			cursor: pointer;

			&:has(input:checked) {
				background: color-mix(in srgb, var(--area-ki-soft) 55%, var(--sheet));
				box-shadow: inset 0 0 0 1.5px color-mix(in srgb, var(--area-ki) 45%, transparent);
			}
		}

		& input {
			width: 1rem;
			height: 1rem;
			margin: 0.2rem 0 0;
			accent-color: var(--area-ki);
		}
	}

	.step {
		display: flex;
		flex-wrap: wrap;
		gap: 0.2rem 0.5rem;
		align-items: center;
		line-height: 1.45;

		/* a question of a review can run over many lines */
		& strong {
			display: -webkit-box;
			overflow: hidden;
			font-weight: 600;
			-webkit-line-clamp: 3;
			line-clamp: 3;
			-webkit-box-orient: vertical;
			hyphens: auto;
			overflow-wrap: anywhere;
		}
	}

	.why,
	.how {
		flex-basis: 100%;
		color: var(--ink2);
	}

	.how {
		font-size: 13px;

		& b {
			font-weight: 600;
			color: var(--area-ki);
		}
	}

	.failed {
		color: var(--risk-high-ink);
	}

	.busy,
	.note {
		display: flex;
		flex-wrap: wrap;
		gap: 0.2rem 0.55rem;
		align-items: center;
		font-size: 12.5px;
		color: var(--ink3);
	}

	.link {
		min-height: 0;
		padding: 0;
		font: inherit;
		color: var(--ink2);
		text-decoration: underline;
		text-underline-offset: 3px;
		background: none;
		border: 0;
	}

	.dots {
		display: inline-flex;
		gap: 3px;

		& i {
			width: 5px;
			height: 5px;
			background: var(--area-ki);
			border-radius: 50%;
			animation: wait 1.2s infinite ease-in-out;

			&:nth-child(2) {
				animation-delay: 0.15s;
			}

			&:nth-child(3) {
				animation-delay: 0.3s;
			}
		}
	}

	@keyframes wait {
		0%,
		80%,
		100% {
			opacity: 0.25;
		}

		40% {
			opacity: 1;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.dots i {
			animation: none;
		}
	}
</style>
