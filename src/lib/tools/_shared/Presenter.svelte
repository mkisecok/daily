<!--
	@component
	Presents a deck of steps full-window: covers, slides with the
	organisation's details filled in, a department's own processing and AI
	slides, questions the room answers together, and an end step with the
	caller's actions. The step is kept in the URL (`?folie=`), so a reload
	stays on it. Arrow keys, Page keys, Space, Home and End move; N shows
	the notes, F full screen, Esc leaves; 1–4 answer a question; a swipe
	moves on touch screens.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import type { RoutePath } from '#lib/i18n/links.js';
	import { page } from '$app/state';
	import { m } from '#lib/paraglide/messages.js';
	import { fill, type Details } from '#lib/organisation/slots.js';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import Blanks from '#lib/ui/Blanks.svelte';
	import Icon from '#lib/ui/Icon.svelte';
	import { cite, text } from '../i18n.js';
	import type { AiUse } from '../lesson-department.js';
	import type { DeckStep } from '../session-deck.js';
	import type { Localized } from '../types.js';

	let {
		steps,
		details,
		label,
		exitHref,
		stepHref,
		end
	}: {
		steps: DeckStep[];
		details: Details;
		/** names the presentation for assistive technology */
		label: string;
		/** where Beenden and Esc lead, a route path (e.g. from `localized()`); resolved here */
		exitHref: RoutePath;
		/** the route path of step n; resolved here */
		stepHref: (n: number) => RoutePath;
		/** the actions on the end step */
		end: Snippet;
	} = $props();

	/** the text with the organisation's details, or marked placeholders */
	const say = (value: Localized) => fill(text(value), details, getLocale());

	const USE_LABEL: Record<AiUse, () => string> = {
		'im-einsatz': m.deck_ai_in_use,
		pruefung: m.deck_ai_review,
		'nicht-verwenden': m.deck_ai_forbidden
	};

	const total = $derived(steps.length - 1);
	const current = $derived.by(() => {
		const n = Number(page.url.searchParams.get('folie') ?? '0');
		return Number.isInteger(n) && n >= 0 && n <= total ? n : 0;
	});
	const step = $derived(steps[current]);
	const question = $derived(step.kind === 'question' ? step.question : null);

	/** the option chosen per question step; the room answers together, so nothing is stored */
	let chosen = $state<Record<number, number>>({});

	let showNotes = $state(false);
	let stage = $state<HTMLElement>();
	let swipeFrom: number | null = null;

	function show(n: number) {
		const next = Math.min(Math.max(n, 0), total);
		if (next === current) return;
		goto(resolve(stepHref(next)), { replace: true, reset: false });
	}

	function fullscreen() {
		if (document.fullscreenElement) document.exitFullscreen();
		else stage?.requestFullscreen();
	}

	function onkeydown(event: KeyboardEvent) {
		if (event.metaKey || event.ctrlKey || event.altKey) return;
		const keys: Record<string, () => void> = {
			ArrowRight: () => show(current + 1),
			ArrowDown: () => show(current + 1),
			PageDown: () => show(current + 1),
			' ': () => show(current + 1),
			ArrowLeft: () => show(current - 1),
			ArrowUp: () => show(current - 1),
			PageUp: () => show(current - 1),
			Home: () => show(0),
			End: () => show(total),
			n: () => (showNotes = !showNotes),
			f: fullscreen,
			...Object.fromEntries(
				(question?.options ?? []).map((_, index) => [
					String(index + 1),
					() => (chosen[current] = index)
				])
			),
			Escape: () => {
				if (!document.fullscreenElement) goto(resolve(exitHref));
			}
		};
		const action = keys[event.key];
		if (!action) return;
		event.preventDefault();
		action();
	}
</script>

<svelte:window {onkeydown} />

<section
	class="presenter"
	data-area="schulung"
	aria-roledescription="presentation"
	aria-label={label}
	bind:this={stage}
	onpointerdown={(event) => (swipeFrom = event.clientX)}
	onpointerup={(event) => {
		if (swipeFrom === null) return;
		const dx = event.clientX - swipeFrom;
		swipeFrom = null;
		if (Math.abs(dx) > 60) show(current + (dx < 0 ? 1 : -1));
	}}
>
	<article class="slide" aria-live="polite">
		{#if step.kind === 'slide'}
			{@const slide = step.slide}
			<h1><Blanks value={say(slide.title)} /></h1>
			<ul class="points">
				{#each slide.points as point, index (index)}
					<li><Blanks value={say(point)} /></li>
				{/each}
			</ul>
			{#if slide.example}
				<p class="example">
					<strong>{m.lesson_example()}</strong>
					{text(slide.example)}
				</p>
			{/if}
			{#if slide.cite}
				<p class="cite">{slide.cite.map((basis) => cite(basis)).join(' · ')}</p>
			{/if}
		{:else if step.kind === 'processing'}
			<p class="eyebrow">{m.deck_department({ name: step.bereich })}</p>
			<h1>{m.deck_processing_title()}</h1>
			<table class="table">
				<thead>
					<tr>
						<th scope="col">{m.deck_processing_name()}</th>
						<th scope="col">{m.deck_processing_data()}</th>
						<th scope="col">{m.deck_processing_recipients()}</th>
						<th scope="col">{m.deck_processing_keep()}</th>
					</tr>
				</thead>
				<tbody>
					{#each step.rows as row, index (index)}
						<tr>
							<td class="name"
								>{row.name}{#if row.special}<span class="tag">Art. 9</span>{/if}</td
							>
							<td>{row.data.join(', ')}</td>
							<td>{row.recipients.join(', ')}</td>
							<td class:gap={!row.keep}>{row.keep ?? m.deck_processing_gap()}</td>
						</tr>
					{/each}
				</tbody>
			</table>
			{#if step.more > 0}
				<p class="more">{m.deck_processing_more({ count: String(step.more) })}</p>
			{/if}
			<p class="cite">Art. 5 Abs. 1 lit. b, c, e DSGVO · Art. 30 DSGVO</p>
		{:else if step.kind === 'ai'}
			<p class="eyebrow">{m.deck_department({ name: step.bereich })}</p>
			<h1>{m.deck_ai_title()}</h1>
			<ul class="uses">
				{#each step.rows as row, index (index)}
					<li>
						<span class="name"
							>{row.name}{#if row.highRisk}<span class="tag">{m.deck_ai_high_risk()}</span
								>{/if}</span
						>
						<span class="use" data-use={row.use}>{USE_LABEL[row.use]()}</span>
						{#if row.purpose}<span class="purpose">{row.purpose}</span>{/if}
					</li>
				{/each}
			</ul>
			<p class="more">{m.deck_ai_rest()}</p>
			<p class="cite">Art. 4 KI-VO · Art. 26 Abs. 2 KI-VO</p>
		{:else if step.kind === 'question'}
			<p class="eyebrow">
				{m.lesson_question({ n: String(step.n), total: String(step.total) })}
			</p>
			<h1>{text(step.question.text)}</h1>
			<ol class="options">
				{#each step.question.options as option, index (index)}
					{@const answered = chosen[current] !== undefined}
					{@const picked = chosen[current] === index}
					<li>
						<button
							type="button"
							class="option"
							aria-pressed={picked}
							data-result={answered ? (option.correct ? 'right' : picked ? 'wrong' : null) : null}
							onclick={() => (chosen[current] = index)}
						>
							<span class="key">{index + 1}</span>
							<span>{text(option.text)}</span>
						</button>
						{#if answered && (picked || option.correct)}
							<p class="why">
								<strong>{option.correct ? m.lesson_right() : m.lesson_wrong()}.</strong>
								{text(option.why)}
							</p>
						{/if}
					</li>
				{/each}
			</ol>
			{#if step.question.cite}
				<p class="cite">{cite(step.question.cite)}</p>
			{/if}
		{:else if step.kind === 'end'}
			<p class="eyebrow">{text(step.title)}</p>
			<h1 class="title">{m.lesson_end_title()}</h1>
			<p class="facts">{m.lesson_end_text()}</p>
			<div class="end-actions">{@render end()}</div>
		{:else if step.kind === 'module'}
			<p class="eyebrow">{m.deck_module({ n: String(step.n), total: String(step.total) })}</p>
			<h1 class="title">{text(step.title)}</h1>
		{:else}
			<p class="eyebrow">{m.category_schulung()}</p>
			<h1 class="title">{text(step.title)}</h1>
			<p class="facts">
				{text(step.audience)} · {m.lesson_minutes({ minutes: String(step.minutes) })}
			</p>
		{/if}
	</article>

	{#if showNotes && step.kind === 'slide' && step.slide.notes}
		<aside class="notes" aria-label={m.lesson_notes()}>{text(step.slide.notes)}</aside>
	{/if}

	<nav class="controls" aria-label={m.lesson_counter({ n: String(current), total: String(total) })}>
		<a class="button quiet" href={resolve(exitHref)} aria-label={m.lesson_exit()}
			><Icon name="x" size={16} /><span class="label">{m.lesson_exit()}</span></a
		>
		<span class="keys">{m.lesson_keys()}</span>
		<span class="counter">{current} / {total}</span>
		<button
			type="button"
			class="button quiet"
			onclick={() => (showNotes = !showNotes)}
			aria-pressed={showNotes}
			aria-label={m.lesson_notes()}
		>
			<Icon name="notes" size={16} /><span class="label">{m.lesson_notes()}</span>
		</button>
		<button
			type="button"
			class="button quiet"
			onclick={fullscreen}
			aria-label={m.lesson_fullscreen()}
		>
			<Icon name="maximize" size={16} /><span class="label">{m.lesson_fullscreen()}</span>
		</button>
		<button
			type="button"
			class="button quiet step"
			onclick={() => show(current - 1)}
			disabled={current === 0}
			aria-label={m.lesson_prev()}
		>
			<Icon name="chevron-left" size={18} />
		</button>
		<button
			type="button"
			class="button step"
			onclick={() => show(current + 1)}
			disabled={current === total}
			aria-label={m.lesson_next()}
		>
			<Icon name="chevron-right" size={18} />
		</button>
	</nav>
</section>

<style>
	/* the presentation covers the whole window, sidebar and header included */
	.presenter {
		position: fixed;
		inset: 0;
		z-index: 50;
		display: grid;
		/* the column may shrink below its content, so the controls never widen the page */
		grid-template-columns: minmax(0, 1fr);
		/* a long slide scrolls inside its row, so the controls stay in view */
		grid-template-rows: minmax(0, 1fr) auto auto;
		background: var(--paper);
		border-left: 6px solid var(--area-schulung);
		touch-action: pan-y;
	}

	.slide {
		align-self: center;
		max-height: 100%;
		overflow-y: auto;
		width: min(100%, 64rem);
		margin: 0 auto;
		padding: 3rem clamp(1.25rem, 5vw, 4rem);

		& h1 {
			font-family: var(--serif);
			font-size: clamp(28px, 4.2vw, 48px);
			line-height: 1.15;
		}

		& .title {
			font-size: clamp(34px, 5.5vw, 64px);
		}

		& .eyebrow {
			margin-bottom: 1rem;
			font-size: 15px;
			font-weight: 600;
			letter-spacing: 0.06em;
			text-transform: uppercase;
			color: var(--area-schulung);
		}

		& .facts {
			margin-top: 1.5rem;
			font-size: clamp(17px, 2vw, 22px);
			color: var(--ink2);
		}

		& .points {
			margin: 2rem 0 0;
			padding-left: 1.4em;
			font-size: clamp(18px, 2.3vw, 26px);
			line-height: 1.4;

			& li + li {
				margin-top: 0.7rem;
			}

			& li::marker {
				color: var(--area-schulung);
			}
		}

		& .example {
			margin-top: 2rem;
			padding: 1rem 1.25rem;
			font-size: clamp(16px, 1.9vw, 21px);
			background: var(--area-schulung-soft);
			border-radius: 8px;

			& strong {
				display: block;
				margin-bottom: 0.25rem;
				font-size: 13px;
				letter-spacing: 0.04em;
				text-transform: uppercase;
				color: var(--area-schulung);
			}
		}

		& .options {
			margin: 2rem 0 0;
			padding: 0;
			list-style: none;

			& li + li {
				margin-top: 0.75rem;
			}
		}

		/* an answer the room picks; once picked, right turns green and a wrong pick red */
		& .option {
			display: flex;
			align-items: center;
			gap: 1rem;
			width: 100%;
			padding: 0.9rem 1.1rem;
			font: inherit;
			font-size: clamp(17px, 2.1vw, 23px);
			text-align: left;
			color: var(--ink);
			background: var(--sheet);
			border: 1px solid var(--rule);
			border-radius: var(--radius-card);
			cursor: pointer;

			&:hover {
				border-color: var(--area-schulung);
			}

			& .key {
				display: grid;
				flex: none;
				place-items: center;
				width: 1.8em;
				height: 1.8em;
				font-size: 0.75em;
				font-weight: 600;
				border: 1px solid var(--rule);
				border-radius: 50%;
			}

			&[data-result='right'] {
				background: var(--area-schulung-soft);
				border-color: var(--area-schulung);
			}

			&[data-result='wrong'] {
				background: var(--wax-soft);
				border-color: var(--wax);
			}
		}

		& .why {
			margin: 0.4rem 0 0 3.2rem;
			font-size: clamp(15px, 1.7vw, 19px);
			color: var(--ink2);
		}

		& .end-actions {
			display: flex;
			flex-wrap: wrap;
			gap: 0.75rem;
			margin-top: 2rem;
		}

		& .cite {
			margin-top: 2rem;
			font-family: var(--mono);
			font-size: 13px;
			color: var(--ink3);
		}
	}

	.notes {
		max-height: 30vh;
		overflow: auto;
		padding: 1rem clamp(1.25rem, 5vw, 4rem);
		font-size: 15px;
		color: var(--ink2);
		background: var(--sheet);
		border-top: 1px solid var(--rule);
	}

	.controls {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		padding: 0.75rem clamp(1rem, 3vw, 2rem);
		border-top: 1px solid var(--rule);

		& .keys {
			flex: 1;
			font-size: 13px;
			color: var(--ink3);

			@media (max-width: 56rem) {
				display: none;
			}
		}

		/* the arrows are icons only, so they need less room than a labelled button */
		& .step {
			padding-inline: 0.7rem;
		}

		/* on phones the labelled buttons keep only their icon, so the row fits */
		& .label {
			@media (max-width: 40rem) {
				display: none;
			}
		}

		/* pushed right also on phones, where the key hint is hidden */
		& .counter {
			min-width: 4rem;
			margin-left: auto;
			font-variant-numeric: tabular-nums;
			text-align: center;
			color: var(--ink2);
		}
	}
	/* a department's own slide: a quiet table, gaps marked rather than hidden */
	.table {
		width: 100%;
		margin-top: 1.75rem;
		font-size: clamp(14px, 1.5vw, 17px);
		border-collapse: collapse;

		& th {
			padding: 0.4rem 0.75rem 0.4rem 0;
			font-size: 13px;
			font-weight: 600;
			text-align: left;
			color: var(--ink3);
			border-bottom: 1px solid var(--rule);
		}

		& td {
			padding: 0.55rem 0.75rem 0.55rem 0;
			vertical-align: top;
			border-bottom: 1px solid var(--rule2);
		}

		& .name {
			font-weight: 600;
		}

		& .gap {
			color: var(--risk-mid-ink);
		}
	}

	.tag {
		display: inline-block;
		margin-left: 0.4rem;
		padding: 0.15rem 0.45rem;
		font-size: 12px;
		font-weight: 600;
		color: var(--wax);
		background: var(--wax-soft);
		border-radius: 999px;
	}

	.uses {
		margin: 1.75rem 0 0;
		padding: 0;
		list-style: none;

		& li {
			display: grid;
			grid-template-columns: minmax(0, 1fr) auto;
			gap: 0.2rem 1rem;
			padding: 0.7rem 0;
			font-size: clamp(16px, 1.9vw, 21px);
			border-bottom: 1px solid var(--rule2);
		}

		& .purpose {
			grid-column: 1;
			font-size: 0.8em;
			color: var(--ink2);
		}

		& .use {
			grid-row: 1;
			grid-column: 2;
			align-self: start;
			padding: 0.2rem 0.6rem;
			font-size: 14px;
			font-weight: 600;
			border-radius: 999px;

			&[data-use='im-einsatz'] {
				color: var(--risk-low-ink);
				background: var(--risk-low-soft);
			}

			&[data-use='pruefung'] {
				color: var(--risk-mid-ink);
				background: var(--risk-mid-soft);
			}

			&[data-use='nicht-verwenden'] {
				color: var(--risk-high-ink);
				background: var(--risk-high-soft);
			}
		}
	}

	.more {
		margin-top: 1rem;
		font-size: 15px;
		color: var(--ink3);
	}
</style>
