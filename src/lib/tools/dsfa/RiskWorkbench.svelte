<!--
	@component
	One risk of a DPIA beside the measures that lower it: the TOM catalogue's
	measures for its SDM goal, those the linked TOM entry has ticked from the
	start, each with the axis it moves the risk on. Ticking a measure moves
	the point `onsimulate` reports, which the matrix beside it draws. The
	shortest way one band down ticks the fewest measures that get there. Taking it over writes the
	measures and the rating after measures into the stored entry. With `ai`,
	the AI answers questions about this one risk and may suggest measures,
	which are only marked, never ticked on their own.
-->
<script lang="ts">
	import { untrack } from 'svelte';
	import { invalidate } from '$app/navigation';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import Icon from '#lib/ui/Icon.svelte';
	import { getStore } from '../../records/store/index.js';
	import type { RecordView, StoredRecord } from '../../records/types.js';
	import { text } from '../i18n.js';
	import {
		riskLevel,
		SCALE,
		type AssessedRisk,
		type Rating,
		type RiskLevel
	} from './definition.js';
	import { applyTreatment, shortestPath, simulate, treatmentsFor } from './treatment.js';

	let {
		record,
		risk,
		tom,
		ai = false,
		onsimulate
	}: {
		record: RecordView & Partial<Pick<StoredRecord, 'id' | 'version' | 'archivedAt' | 'draft'>>;
		/** a rated risk with its number in the matrix */
		risk: AssessedRisk & { n: number; initial: Rating };
		/** the linked TOM entry, null while none is linked or found */
		tom: RecordView | null;
		/** the organisation switched AI on */
		ai?: boolean;
		/** where the risk lands with the measures ticked, on every change */
		onsimulate?: (rating: Rating) => void;
	} = $props();

	const uid = $props.id();
	const locale = $derived(getLocale() === 'en' ? 'en' : 'de');
	const treatments = $derived(treatmentsFor(risk.goal, tom));
	const inPlace = $derived(new Set(treatments.filter((t) => t.inPlace).map((t) => t.key)));

	/** changes only with the risk or what the TOM entry has, not on every reload */
	const startKey = $derived(`${risk.id}|${[...inPlace].join(',')}`);

	let chosen = $state<Set<string>>(new Set());
	let suggested = $state<Set<string>>(new Set());
	let pathNone = $state(false);
	$effect.pre(() => {
		void startKey;
		chosen = new Set(untrack(() => inPlace));
		suggested = new Set();
		pathNone = false;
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

	function shortest() {
		const path = shortestPath(risk.initial, treatments);
		pathNone = path === null;
		if (path) chosen = path;
		message = null;
	}

	function reset() {
		chosen = new Set(inPlace);
		suggested = new Set();
		pathNone = false;
		message = null;
	}

	let saving = $state(false);
	let message = $state<{ text: string; tone: 'status' | 'alert' } | null>(null);
	const canSave = $derived(!!record.id && !!record.version && !record.archivedAt);

	async function take() {
		if (!record.id || !record.version) return;
		saving = true;
		message = null;
		try {
			const patch = applyTreatment(record, risk.id, treatments, chosen, result, locale);
			const outcome = await getStore().update(
				record.id,
				{ ...record.data, ...patch },
				record.version,
				{ draft: record.draft === true }
			);
			if (!outcome.ok) {
				message = {
					text: outcome.error === 'conflict' ? m.dsfa_bench_conflict() : m.dsfa_bench_failed(),
					tone: 'alert'
				};
				return;
			}
			message = { text: m.dsfa_bench_applied(), tone: 'status' };
			await invalidate('records:data');
		} catch {
			message = { text: m.dsfa_bench_failed(), tone: 'alert' };
		} finally {
			saving = false;
		}
	}

	type Answer =
		{ kind: 'busy' } | { kind: 'error' } | { kind: 'done'; text: string; keys: string[] };
	let answer = $state<Answer | null>(null);
	let own = $state('');

	async function ask(question: 'warum' | 'massnahmen' | 'frei') {
		if (question === 'frei' && !own.trim()) return;
		answer = { kind: 'busy' };
		try {
			const response = await fetch('/api/ai/risiko', {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({
					data: record.data,
					risk: risk.id,
					question,
					inPlace: [...inPlace],
					text: own,
					locale
				})
			});
			const body = await response.json().catch(() => null);
			if (!body?.ok) {
				answer = { kind: 'error' };
				return;
			}
			const keys: string[] = Array.isArray(body.keys) ? body.keys : [];
			answer = { kind: 'done', text: String(body.text), keys };
			suggested = new Set(keys);
		} catch {
			answer = { kind: 'error' };
		}
	}

	function takeSuggestions() {
		chosen = new Set([...chosen, ...suggested]);
		message = null;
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
			<li class:suggested={suggested.has(t.key)}>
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
							{#if suggested.has(t.key)}· <span class="ai-tag">{m.dsfa_bench_ai_suggested()}</span
								>{/if}
						</small>
					</span>
					<span class="effect" class:severity={t.effect.axis === 's'}>
						{t.effect.axis === 's'
							? t.effect.weight === 1
								? m.dsfa_bench_s()
								: m.dsfa_bench_s_part()
							: t.effect.weight === 1
								? m.dsfa_bench_w()
								: m.dsfa_bench_w_part()}
					</span>
				</label>
			</li>
		{/each}
	</ul>
	<p class="rule">{m.dsfa_bench_rule()} <small>({m.dsfa_bench_rule_cite()})</small></p>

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

	{#if ai}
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
				<button
					type="button"
					class="ask"
					onclick={() => ask('massnahmen')}
					disabled={answer?.kind === 'busy'}
				>
					{m.dsfa_bench_ai_best()}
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
				<button
					type="submit"
					class="button quiet"
					disabled={answer?.kind === 'busy' || !own.trim()}
				>
					{m.dsfa_bench_ai_ask()}
				</button>
			</form>
			<div aria-live="polite">
				{#if answer?.kind === 'busy'}
					<p class="answer busy">{m.dsfa_bench_ai_busy()}</p>
				{:else if answer?.kind === 'error'}
					<p class="answer alert" role="alert">{m.dsfa_bench_ai_failed()}</p>
				{:else if answer?.kind === 'done'}
					<div class="answer">
						<p class="reply">{answer.text}</p>
						{#if answer.keys.some((key) => !chosen.has(key))}
							<button type="button" class="link" onclick={takeSuggestions}>
								{m.dsfa_bench_ai_take()}
							</button>
						{/if}
						<small>{m.dsfa_bench_ai_note()}</small>
					</div>
				{/if}
			</div>
		</section>
	{/if}
</div>

<style>
	.bench {
		display: grid;
		gap: 0.25rem;
		align-content: start;
	}

	header {
		display: flex;
		gap: 0.75rem;
		align-items: flex-start;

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
	.rule,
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
		}

		& input {
			width: 1rem;
			height: 1rem;
			margin: 0.15rem 0 0;
			accent-color: var(--ink);
		}

		& .suggested label {
			background: var(--area-ki-soft);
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

	.ai-tag {
		color: var(--area-ki);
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
