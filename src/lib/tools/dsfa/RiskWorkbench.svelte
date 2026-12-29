<!--
	@component
	One risk of a DPIA beside the measures that lower it: the TOM catalogue's
	measures for its SDM goal, those the linked TOM entry has ticked from the
	start, each with the axis it moves the risk on. Ticking a measure moves
	the point `onsimulate` reports, which the matrix beside it draws. The
	shortest way one band down ticks the fewest measures that get there. Taking it over writes the
	measures and the rating after measures into the stored entry. The AI, on the
	server with `ai` and otherwise on the user's computer, recommends measures,
	which are never ticked on their own, and answers questions about this risk.
-->
<script lang="ts">
	import { onDestroy, untrack } from 'svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import Icon from '#lib/ui/Icon.svelte';
	import { isSavable, saveFields, type ShownRecord } from '../../records/save-fields.js';
	import type { RecordView } from '../../records/types.js';
	import Advice from '../_shared/Advice.svelte';
	import type { AdviceStep } from '../_shared/advice.js';
	import LocalAiSetup from '../_shared/LocalAiSetup.svelte';
	import { askOllama, LOCAL_MODEL, LocalAiError } from '../_shared/ollama.js';
	import { text } from '../i18n.js';
	import { readAnswer, riskPrompt, type Question } from './ask.js';
	import {
		riskLevel,
		SCALE,
		type AssessedRisk,
		type Rating,
		type RiskLevel
	} from './definition.js';
	import {
		applyTreatment,
		shortestPath,
		simulate,
		treatmentsFor,
		type Effect
	} from './treatment.js';

	let {
		record,
		risk,
		tom,
		ai = false,
		onsimulate,
		onadvise
	}: {
		record: ShownRecord;
		/** a rated risk with its number in the matrix */
		risk: AssessedRisk & { n: number; initial: Rating };
		/** the linked TOM entry, null while none is linked or found */
		tom: RecordView | null;
		/** the organisation switched AI on */
		ai?: boolean;
		/** where the risk lands with the measures ticked, on every change */
		onsimulate?: (rating: Rating) => void;
		/** where it would land with all measures the AI recommends, null without an answer */
		onadvise?: (rating: Rating | null) => void;
	} = $props();

	const uid = $props.id();
	const locale = $derived(getLocale() === 'en' ? 'en' : 'de');
	const treatments = $derived(treatmentsFor(risk.goal, tom));
	const inPlace = $derived(new Set(treatments.filter((t) => t.inPlace).map((t) => t.key)));

	/** changes only with the risk or what the TOM entry has, not on every reload */
	const startKey = $derived(`${risk.id}|${[...inPlace].join(',')}`);

	let chosen = $state<Set<string>>(new Set());
	let pathNone = $state(false);
	/** the measures the AI recommends */
	let advised = $state<AdviceStep[]>([]);
	$effect.pre(() => {
		void startKey;
		chosen = new Set(untrack(() => inPlace));
		pathNone = false;
		advised = [];
	});

	const result = $derived(simulate(risk.initial, treatments, chosen));
	$effect.pre(() => {
		onsimulate?.(result);
	});

	const LEVEL: Record<RiskLevel, () => string> = {
		gering: m.risk_low,
		risiko: m.risk_mid,
		hoch: m.risk_high
	};
	const before = $derived(riskLevel(risk.initial.likelihood, risk.initial.severity));
	const now = $derived(riskLevel(result.likelihood, result.severity));
	const stored = $derived(risk.residual);
	const differs = $derived(
		!!stored && (stored.likelihood !== result.likelihood || stored.severity !== result.severity)
	);
	const outcome = $derived(
		now === 'hoch'
			? m.dsfa_bench_out_hoch()
			: now === 'gering'
				? m.dsfa_bench_out_gering()
				: before === 'hoch'
					? m.dsfa_bench_out_left()
					: m.dsfa_bench_out_risiko()
	);
	const step = (value: number) => text(SCALE[value - 1].label);
	/** chosen measures the risk's text does not name yet: what taking over adds */
	const fresh = $derived.by(() => {
		const current = String(record.data[`${risk.id}_massnahmen`] ?? '').toLowerCase();
		return treatments.filter(
			(t) => chosen.has(t.key) && !current.includes(t.label[locale].toLowerCase())
		).length;
	});

	function toggle(key: string, on: boolean) {
		chosen = new Set(on ? [...chosen, key] : [...chosen].filter((k) => k !== key));
		message = null;
	}

	function pick(keys: string[]) {
		chosen = new Set(keys);
		message = null;
	}

	function shortest() {
		const path = shortestPath(risk.initial, treatments);
		pathNone = path === null;
		if (path) chosen = path;
		message = null;
	}

	function reset() {
		chosen = new Set(inPlace);
		pathNone = false;
		message = null;
	}

	let saving = $state(false);
	let message = $state<{ text: string; tone: 'status' | 'alert' } | null>(null);
	const canSave = $derived(isSavable(record));
	const SAVED = {
		saved: { text: m.dsfa_bench_applied, tone: 'status' },
		conflict: { text: m.dsfa_bench_conflict, tone: 'alert' },
		failed: { text: m.dsfa_bench_failed, tone: 'alert' }
	} as const;

	async function take() {
		saving = true;
		message = null;
		const patch = applyTreatment(record, risk.id, treatments, chosen, result, locale);
		const { text: outcomeText, tone } = SAVED[await saveFields(record, patch)];
		message = { text: outcomeText(), tone };
		saving = false;
	}

	const effectLabel = (effect: Effect) => {
		if (effect.axis === 's') return effect.weight === 1 ? m.dsfa_bench_s() : m.dsfa_bench_s_part();

		return effect.weight === 1 ? m.dsfa_bench_w() : m.dsfa_bench_w_part();
	};
	const effectOf = (step: AdviceStep) => treatments.find((t) => t.key === step.key)?.effect;

	/** where the risk lands with all measures the AI recommends on top of the ticked ones */
	const ratingWith = (steps: AdviceStep[]) =>
		simulate(risk.initial, treatments, new Set([...chosen, ...steps.map(({ key }) => key)]));
	$effect.pre(() => {
		onadvise?.(advised.length > 0 ? ratingWith(advised) : null);
	});

	type Answer =
		| { kind: 'busy'; text: string }
		| { kind: 'error'; text: string; setup: boolean }
		| { kind: 'done'; text: string };
	let answer = $state<Answer | null>(null);
	let own = $state('');
	let controller: AbortController | null = null;
	onDestroy(() => controller?.abort());

	async function askServer(question: Question, signal: AbortSignal): Promise<string | null> {
		const response = await fetch('/api/ai/risiko', {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({ data: record.data, risk: risk.id, question, text: own, locale }),
			signal
		});
		const body = await response.json().catch(() => null);
		return body?.ok ? String(body.text) : null;
	}

	async function askLocally(question: Question, signal: AbortSignal): Promise<string | null> {
		const prompt = riskPrompt(question, record.data, risk.id, locale, own);
		const reply = await askOllama({
			...prompt,
			contextTokens: 8192,
			answerTokens: 400,
			signal,
			onPartial: (partial) => {
				if (!signal.aborted) {
					answer = { kind: 'busy', text: readAnswer(partial, prompt.input) ?? '' };
				}
			}
		});
		return reply === null ? null : readAnswer(reply, prompt.input);
	}

	async function ask(question: Question) {
		if (question === 'frei' && !own.trim()) return;

		controller?.abort();
		controller = new AbortController();
		const { signal } = controller;
		answer = { kind: 'busy', text: '' };
		try {
			const reply = await (ai ? askServer(question, signal) : askLocally(question, signal));
			if (signal.aborted) return;
			answer = reply
				? { kind: 'done', text: reply }
				: { kind: 'error', text: m.dsfa_bench_ai_failed(), setup: false };
		} catch (cause) {
			if (signal.aborted) return;
			const setup = cause instanceof LocalAiError && cause.reason !== 'browser';
			answer = { kind: 'error', text: failure(cause), setup };
		}
	}

	function failure(cause: unknown) {
		if (!(cause instanceof LocalAiError)) return m.dsfa_bench_ai_failed();
		if (cause.reason === 'model') return m.local_ai_model({ model: LOCAL_MODEL });
		if (cause.reason === 'browser') return m.local_ai_browser();

		return m.local_ai_offline();
	}
</script>

<div class="bench">
	<header>
		<span class="number">{risk.n}</span>
		<div>
			<h3>{text(risk.title)}</h3>
			<p class="levels">
				<span class="level" data-level={before}>{LEVEL[before]()}</span>
				<span aria-hidden="true">→</span>
				<span class="level" data-level={now}>{LEVEL[now]()}</span>
				<small>{step(result.likelihood)} · {step(result.severity)}</small>
				{#if differs && stored}
					<small class="stored">
						{m.dsfa_bench_stored({
							level: LEVEL[riskLevel(stored.likelihood, stored.severity)]()
						})}
					</small>
				{/if}
			</p>
		</div>
	</header>

	<!-- asked anew once the linked TOM entry says what is in place -->
	{#key startKey}
		<Advice
			tool="dsfa"
			topic={risk.id}
			data={record.data}
			inPlace={[...inPlace]}
			{ai}
			auto
			onadvice={(steps) => (advised = steps)}
			bind:selected={() => [...chosen], (keys) => pick(keys)}
		>
			{#snippet tag(step)}
				{@const effect = effectOf(step)}
				{#if effect}
					<span class="effect" class:severity={effect.axis === 's'}>{effectLabel(effect)}</span>
				{/if}
			{/snippet}
			{#snippet actions({ all })}
				{@const reached = ratingWith(all)}
				{@const level = riskLevel(reached.likelihood, reached.severity)}
				<p class="reach">
					{m.dsfa_bench_ai_reach({ count: all.length })}
					<span class="level" data-level={level}>{LEVEL[level]()}</span>
					<small>{step(reached.likelihood)} · {step(reached.severity)}</small>
					{#if all.some(({ key }) => !chosen.has(key))}
						<button
							type="button"
							class="link"
							onclick={() => pick([...chosen, ...all.map(({ key }) => key)])}
						>
							{m.dsfa_bench_ai_take()}
						</button>
					{/if}
				</p>
			{/snippet}
		</Advice>
	{/key}

	<div class="label">
		<h4 id="{uid}-measures">{m.dsfa_bench_measures()}</h4>
		{#if before !== 'gering'}
			<button type="button" class="link" onclick={shortest}>
				<Icon name="target" size={15} />{m.dsfa_bench_path()}
			</button>
		{/if}
	</div>
	{#if pathNone}<p class="note" role="status">{m.dsfa_bench_path_none()}</p>{/if}

	<ul class="measures" aria-labelledby="{uid}-measures">
		{#each treatments as t (t.key)}
			<li>
				<label>
					<input
						type="checkbox"
						checked={chosen.has(t.key)}
						onchange={(event) => toggle(t.key, event.currentTarget.checked)}
					/>
					<span class="what">
						{text(t.label)}
						<small>
							{#if t.inPlace}<span class="in-place">✓ {m.dsfa_bench_in_place()}</span>
							{:else}{m.dsfa_bench_new()}{/if}
						</small>
					</span>
					<span class="effect" class:severity={t.effect.axis === 's'}>
						{effectLabel(t.effect)}
					</span>
				</label>
			</li>
		{/each}
	</ul>
	<p class="principle">{m.dsfa_bench_rule()} <small>({m.dsfa_bench_rule_cite()})</small></p>

	<p class="outcome" data-level={now}>{outcome}</p>

	{#if canSave}
		<div class="actions">
			<button
				type="button"
				class="button"
				onclick={take}
				disabled={saving || (!differs && fresh === 0)}
			>
				{m.dsfa_bench_apply()}
			</button>
			<button type="button" class="button quiet" onclick={reset}>{m.dsfa_bench_reset()}</button>
		</div>
		<p class="hint">{m.dsfa_bench_apply_hint({ count: fresh })}</p>
	{/if}
	{#if message}
		<p class="message" class:alert={message.tone === 'alert'} role={message.tone}>
			{message.text}
		</p>
	{/if}

	<section class="ai" aria-labelledby="{uid}-ai">
		<h4 id="{uid}-ai">
			<span class="ai-icon"><Icon name="sparkles" size={14} /></span>{m.dsfa_bench_ai_title()}
		</h4>
		<div class="asks">
			<button
				type="button"
				class="ask"
				onclick={() => ask('warum')}
				disabled={answer?.kind === 'busy'}
			>
				{m.dsfa_bench_ai_why()}
			</button>
		</div>
		<form
			class="own"
			onsubmit={(event) => {
				event.preventDefault();
				ask('frei');
			}}
		>
			<input
				type="text"
				maxlength="300"
				bind:value={own}
				placeholder={m.dsfa_bench_ai_placeholder()}
				aria-label={m.dsfa_bench_ai_placeholder()}
			/>
			<button type="submit" class="button quiet" disabled={answer?.kind === 'busy' || !own.trim()}>
				{m.dsfa_bench_ai_ask()}
			</button>
		</form>
		<div aria-live="polite">
			{#if answer?.kind === 'error'}
				<p class="answer alert" role="alert">{answer.text}</p>
				{#if answer.setup}<LocalAiSetup open />{/if}
			{:else if answer?.text}
				<div class="answer">
					<p class="reply">{answer.text}</p>
					<small>{answer.kind === 'busy' ? m.dsfa_bench_ai_busy() : m.dsfa_bench_ai_note()}</small>
				</div>
			{:else if answer}
				<p class="answer busy">{m.dsfa_bench_ai_busy()}</p>
			{/if}
		</div>
	</section>
</div>

<style>
	.bench {
		display: grid;
		gap: 0.35rem;
		align-content: start;
	}

	header {
		display: flex;
		gap: 0.75rem;
		align-items: flex-start;
		margin-bottom: 0.5rem;

		& h3 {
			margin: 0;
			font-size: 17px;
		}
	}

	.number {
		flex: none;
		display: grid;
		place-items: center;
		width: 2rem;
		height: 2rem;
		font-weight: 700;
		border: 2.5px solid var(--ink);
		border-radius: 50%;
	}

	.levels {
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem;
		align-items: center;
		margin: 0.35rem 0 0;
		font-size: 13px;
		color: var(--ink3);

		& small {
			font-size: 12.5px;
		}
	}

	.level {
		padding: 0.1rem 0.5rem;
		font-size: 12.5px;
		font-weight: 600;
		color: var(--level-ink);
		background: var(--level-soft);
		border-radius: var(--radius-badge);
	}

	.stored {
		font-style: italic;
	}

	[data-level='gering'] {
		--level-soft: var(--risk-low-soft);
		--level-ink: var(--risk-low-ink);
	}

	[data-level='risiko'] {
		--level-soft: var(--risk-mid-soft);
		--level-ink: var(--risk-mid-ink);
	}

	[data-level='hoch'] {
		--level-soft: var(--risk-high-soft);
		--level-ink: var(--risk-high-ink);
	}

	.label {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
		justify-content: space-between;
		align-items: baseline;
		margin-top: 1rem;

		& h4 {
			margin: 0;
			font-family: var(--sans);
			font-size: 12px;
			font-weight: 600;
			letter-spacing: 0.06em;
			text-transform: uppercase;
			color: var(--ink3);
		}
	}

	.link {
		display: inline-flex;
		gap: 0.3rem;
		align-items: center;
		padding: 0;
		font: inherit;
		font-size: 13px;
		color: var(--ink2);
		text-decoration: underline;
		text-underline-offset: 3px;
		background: none;
		border: 0;
		cursor: pointer;
	}

	.note,
	.principle,
	.hint {
		margin: 0.25rem 0 0;
		font-size: 13px;
		color: var(--ink3);
	}

	.note {
		padding: 0.5rem 0.75rem;
		color: var(--ink2);
		background: var(--neutral-soft);
		border-radius: 10px;
	}

	.measures {
		display: grid;
		gap: 2px;
		margin: 0.25rem 0 0;
		padding: 0;
		list-style: none;

		& label {
			display: grid;
			grid-template-columns: 1.1rem minmax(0, 1fr) auto;
			gap: 0.6rem;
			align-items: start;
			padding: 0.45rem 0.6rem;
			font-size: 14px;
			border-radius: 10px;
			cursor: pointer;

			&:hover {
				background: var(--neutral-soft);
			}

			/* the effect moves below the name on a phone */
			@media (width <= 40rem) {
				grid-template-columns: 1.1rem minmax(0, 1fr);
				row-gap: 0.15rem;

				& .effect {
					grid-column: 2;
					justify-self: start;
				}
			}
		}

		& input {
			width: 1rem;
			height: 1rem;
			margin: 0.15rem 0 0;
			accent-color: var(--ink);
		}

		& small {
			display: block;
			font-size: 12.5px;
			color: var(--ink3);
		}
	}

	.in-place {
		color: var(--risk-low-ink);
	}

	.reach {
		display: flex;
		flex-wrap: wrap;
		gap: 0.3rem 0.5rem;
		align-items: center;
		font-size: 13px;
		color: var(--ink2);
	}

	.effect {
		margin-top: 0.1rem;
		padding: 0.05rem 0.45rem;
		font-size: 12px;
		white-space: nowrap;
		color: var(--ink2);
		background: var(--neutral-soft);
		border-radius: var(--radius-badge);

		&.severity {
			color: var(--area-datenschutz);
			background: var(--area-datenschutz-soft);
		}
	}

	.outcome {
		margin: 0.75rem 0 0;
		padding: 0.65rem 0.85rem;
		font-size: 14px;
		color: var(--ink);
		background: var(--level-soft);
		border-radius: 12px;
	}

	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
		margin-top: 0.75rem;
	}

	.message {
		margin: 0.5rem 0 0;
		font-size: 13px;
		color: var(--risk-low-ink);

		&.alert {
			color: var(--risk-high-ink);
		}
	}

	.ai {
		margin-top: 1rem;
		padding-top: 0.85rem;
		border-top: 1px solid var(--rule2);

		& h4 {
			display: flex;
			gap: 0.5rem;
			align-items: center;
			margin: 0;
			font-family: var(--sans);
			font-size: 14px;
		}
	}

	.ai-icon {
		display: inline-grid;
		place-items: center;
		width: 1.5rem;
		height: 1.5rem;
		color: var(--area-ki);
		background: var(--area-ki-soft);
		border-radius: 7px;
	}

	.asks {
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem;
		margin-top: 0.6rem;
	}

	.ask {
		padding: 0.25rem 0.7rem;
		font: inherit;
		font-size: 13px;
		color: var(--area-ki);
		background: var(--sheet);
		border: 1px solid color-mix(in srgb, var(--area-ki) 30%, transparent);
		border-radius: 999px;
		cursor: pointer;

		&:hover:not(:disabled) {
			background: var(--area-ki-soft);
		}

		&:disabled {
			opacity: 0.5;
			cursor: default;
		}
	}

	.own {
		display: flex;
		gap: 0.4rem;
		margin-top: 0.6rem;

		& input {
			flex: 1;
			min-width: 0;
		}
	}

	.answer {
		margin: 0.6rem 0 0;
		padding: 0.65rem 0.85rem;
		font-size: 14px;
		color: var(--ink2);
		background: color-mix(in srgb, var(--area-ki-soft) 55%, var(--sheet));
		border-radius: 12px;

		&.busy {
			color: var(--ink3);
		}

		&.alert {
			color: var(--risk-high-ink);
			background: var(--risk-high-soft);
		}

		& .reply {
			margin: 0 0 0.4rem;
			white-space: pre-line;
		}

		& small {
			display: block;
			margin-top: 0.4rem;
			font-size: 12px;
			color: var(--ink3);
		}
	}
</style>
