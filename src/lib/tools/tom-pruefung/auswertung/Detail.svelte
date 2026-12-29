<!--
	@component
	The panel beside the chart: what the selected section, sub-area or answer
	stands for, with its rate against the target, the answer mix and the
	findings behind it, notes and deadlines first. For a section or sub-area
	with gaps the AI recommends which to settle first; ticking one counts its
	question as met in every view until it is unticked.
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import type { ShownRecord } from '../../../records/save-fields.js';
	import Advice from '../../_shared/Advice.svelte';
	import AdviceSave from '../../_shared/AdviceSave.svelte';
	import { text } from '../../i18n.js';
	import { recommendSteps } from '../advice.js';
	import { ANSWERS, percent, toTarget, type Entry, type Tally } from '../model.js';
	import type { Board } from './board.svelte.js';
	import { day, LABEL, short } from './text.js';

	let { board, record, ai }: { board: Board; record: ShownRecord; ai: boolean } = $props();

	const ORDER = { nein: 0, teilweise: 1, offen: 2, ja: 3, entfaellt: 4 } as const;
	const SHOWN = 10;

	const picked = $derived.by(() => {
		const selection = board.selection;
		if (selection.kind === 'section') {
			const stats = board.sections.find((s) => s.section.id === selection.id);
			return stats && { kind: 'section' as const, stats };
		}
		if (selection.kind === 'area') {
			const area = board.areas.find((a) => a.ref === selection.id);
			const stats = area && board.sections.find((s) => s.section === area.section);
			return area && stats && { kind: 'area' as const, area, stats };
		}
		return {
			kind: 'answer' as const,
			answer: selection.id,
			entries: board.entries.filter((entry) => entry.answer === selection.id)
		};
	});

	/** gaps first, then notes; met questions without a note are only counted */
	function findings(entries: Entry[]) {
		const shown = entries
			.filter(
				(entry) =>
					(entry.answer !== 'ja' && entry.answer !== 'entfaellt') ||
					entry.note ||
					board.isPlanned(entry)
			)
			.toSorted((a, b) => ORDER[a.answer] - ORDER[b.answer] || Number(!a.due) - Number(!b.due));
		return { shown, quiet: entries.length - shown.length };
	}
</script>

{#snippet rate(count: Tally, before: number | null)}
	{@const need = toTarget(count, board.goal)}
	<p class="rate">
		<span class="big" class:under={board.under(count.rate)}>{percent(count.rate)}</span>
		{#if before !== null}<span class="before"
				>{m.tomp_preview_before({ rate: percent(before) })}</span
			>{/if}
		{m.tomp_met_of({ target: board.goal })}
	</p>
	<div class="track">
		<span class:under={board.under(count.rate)} style:width="{(count.rate ?? 0) * 100}%"></span>
		<i style:left="{board.goal}%"></i>
	</div>
	{#if need}
		<p class="need">
			{m.tomp_tip_need({ count: need })}{#if count.teilweise}, {m.tomp_partly_hint({
					count: count.teilweise
				})}{/if}
		</p>
	{/if}
	{@render mix(count)}
{/snippet}

{#snippet mix(count: Tally)}
	<div class="mix" aria-hidden="true">
		{#each ANSWERS.filter((answer) => count[answer] > 0) as answer (answer)}
			<span data-answer={answer} style:flex={count[answer]}></span>
		{/each}
	</div>
	<p class="counts">
		{ANSWERS.map((answer) => `${count[answer]} ${LABEL[answer]()}`).join(' · ')}
	</p>
{/snippet}

{#snippet list(entries: Entry[])}
	{@const { shown, quiet } = findings(entries)}
	<ul class="findings">
		{#each shown.slice(0, SHOWN) as entry (entry.id)}
			<li class:hot={board.hot === entry.ref}>
				<span class="chip" data-answer={entry.answer}>{board.answerOf(entry)}</span>
				<span class="ref">{entry.ref}</span>
				<span class="question">{text(entry.text)}</span>
				{#if entry.note}<span class="note">„{entry.note}“</span>{/if}
				{#if entry.due}<span class="due">{m.tomp_due({ date: day(entry.due) })}</span>{/if}
			</li>
		{/each}
	</ul>
	{#if shown.length > SHOWN}<p class="counts">
			{m.tomp_more({ count: shown.length - SHOWN })}
		</p>{/if}
	{#if quiet}<p class="counts">{m.tomp_quiet({ count: quiet })}</p>{/if}
{/snippet}

{#snippet recommend(topic: string, section: string)}
	{#key topic}
		<div class="recommend">
			<Advice
				tool="tom-pruefung"
				{topic}
				data={record.data}
				{ai}
				auto={board.touched}
				bind:selected={board.ticked}
				intro={m.tomp_advice_intro()}
				question={m.advice_gaps_ask()}
			>
				{#snippet tag(step)}<span class="ref">{step.key} · {step.status}</span>{/snippet}
				{#snippet actions({ ticked })}
					<AdviceSave
						{record}
						steps={ticked}
						target={m.tomp_advice()}
						changeFor={(chosen) =>
							recommendSteps(record.data, section, chosen, getLocale() === 'en' ? 'en' : 'de')}
					/>
				{/snippet}
			</Advice>
		</div>
	{/key}
{/snippet}

<aside class="detail" aria-live="polite">
	{#if picked?.kind === 'section'}
		{@const { stats } = picked}
		<p class="kicker">{m.tomp_section()} {stats.section.id}</p>
		<h3>{text(stats.section.title)}</h3>
		{@render rate(stats.tally, board.before(stats))}
		{@render recommend(stats.section.id, stats.section.id)}
		<ul class="areas">
			{#each stats.areas as area (area.ref)}
				<li>
					<button type="button" onclick={() => board.select({ kind: 'area', id: area.ref })}>
						<span class="ref">{area.ref}</span>
						<span class="title"
							>{text(area.title)}<span class="bar"
								><span
									class:under={board.under(area.tally.rate)}
									style:width="{(area.tally.rate ?? 0) * 100}%"
								></span></span
							></span
						>
						<span class="pct" class:under={board.under(area.tally.rate)}
							>{percent(area.tally.rate)}</span
						>
					</button>
				</li>
			{/each}
		</ul>
		{#if stats.advice}<p class="advice"><b>{m.tomp_advice()}</b>{stats.advice}</p>{/if}
	{:else if picked?.kind === 'area'}
		{@const { area, stats } = picked}
		<p class="kicker">
			<button type="button" onclick={() => board.select({ kind: 'section', id: stats.section.id })}
				>{stats.section.id} {short(text(stats.section.title))}</button
			>
		</p>
		<h3><span class="ref">{area.ref}</span> {text(area.title)}</h3>
		{@render rate(area.tally, board.before(area))}
		{@render recommend(area.ref, stats.section.id)}
		{@render list(area.entries)}
		{#if stats.advice}<p class="advice"><b>{m.tomp_advice()}</b>{stats.advice}</p>{/if}
	{:else if picked?.kind === 'answer'}
		<p class="kicker">{m.tomp_all_answers()}</p>
		<h3>
			<span class="chip" data-answer={picked.answer}>{LABEL[picked.answer]()}</span>
			{m.tomp_answer_count({ count: picked.entries.length })}
		</h3>
		<p class="counts">
			{board.sections
				.map((s) => [s, picked.entries.filter((e) => e.section === s.section).length] as const)
				.filter(([, count]) => count > 0)
				.map(([s, count]) => `${short(text(s.section.title))} ${count}`)
				.join(' · ')}
		</p>
		{@render list(picked.entries)}
	{/if}
</aside>

<style>
	.detail {
		align-self: start;
		position: sticky;
		top: 1rem;
		padding-left: 1.5rem;
		font-size: 14px;
		border-left: 1px solid var(--rule2);

		@container (max-width: 52rem) {
			position: static;
			padding: 1.25rem 0 0;
			border-top: 1px solid var(--rule2);
			border-left: 0;
		}

		& h3 {
			margin: 0.1rem 0 0.5rem;
			font-family: var(--serif);
			font-size: 19px;
			line-height: 1.3;
		}
	}

	button {
		font: inherit;
		color: inherit;
		text-align: left;
		cursor: pointer;
		background: none;
		border: 0;
		padding: 0;
	}

	.kicker {
		font-size: 12.5px;
		color: var(--ink3);

		& button:hover {
			text-decoration: underline;
		}
	}

	.rate {
		display: flex;
		gap: 0.6rem;
		align-items: baseline;
		color: var(--ink2);
	}

	.big {
		font-family: var(--serif);
		font-size: 30px;
		font-weight: 600;
		color: var(--ink);

		&.under {
			color: var(--wax);
		}
	}

	.before {
		color: var(--area-ki);
	}

	.track {
		position: relative;
		height: 6px;
		margin: 0.35rem 0 0.4rem;
		background: var(--rule2);
		border-radius: 3px;

		& span {
			position: absolute;
			inset: 0 auto 0 0;
			background: var(--answer-yes);
			border-radius: 3px;
			transition: width 0.4s;

			&.under {
				background: var(--answer-no);
			}
		}

		& i {
			position: absolute;
			top: -4px;
			width: 2px;
			height: 14px;
			background: var(--ink);
		}
	}

	.need {
		font-size: 13px;
		color: var(--wax);
	}

	.mix {
		display: flex;
		gap: 2px;
		height: 6px;
		margin: 0.7rem 0 0.25rem;

		& span {
			background: var(--fill);
			border-radius: 2px;
		}
	}

	.counts {
		margin-top: 0.3rem;
		font-size: 12.5px;
		color: var(--ink3);
	}

	.areas {
		margin-top: 0.9rem;
		list-style: none;
		padding: 0;
		border-top: 1px solid var(--rule2);

		& button {
			display: grid;
			grid-template-columns: 2.6rem minmax(0, 1fr) 3rem;
			gap: 0.5rem;
			width: 100%;
			padding: 0.45rem 0;
			border-bottom: 1px solid var(--rule2);

			&:hover .title {
				color: var(--ink);
				text-decoration: underline;
			}
		}

		& .title {
			color: var(--ink2);
		}

		& .bar {
			display: block;
			height: 3px;
			margin-top: 0.3rem;
			background: var(--rule2);
			border-radius: 2px;

			& span {
				display: block;
				height: 100%;
				background: var(--answer-yes);
				border-radius: 2px;

				&.under {
					background: var(--answer-no);
				}
			}
		}

		& .pct {
			text-align: right;
			font-variant-numeric: tabular-nums;

			&.under {
				color: var(--wax);
			}
		}
	}

	.ref {
		font-family: var(--mono);
		font-size: 12px;
		color: var(--ink3);
	}

	.findings {
		margin-top: 0.7rem;
		list-style: none;
		padding: 0;

		& li {
			display: flex;
			flex-wrap: wrap;
			gap: 0.15rem 0.45rem;
			align-items: baseline;
			padding: 0.5rem 0.4rem;
			margin: 0 -0.4rem;
			border-bottom: 1px solid var(--rule2);
			border-radius: 4px;

			&.hot {
				background: color-mix(in oklab, var(--answer-partly) 14%, transparent);
			}
		}

		& .question {
			flex-basis: 100%;
			display: -webkit-box;
			overflow: hidden;
			-webkit-line-clamp: 2;
			-webkit-box-orient: vertical;
			line-clamp: 2;
		}

		& .note {
			flex-basis: 100%;
			font-size: 13px;
			font-style: italic;
			color: var(--ink2);
		}

		& .due {
			font-size: 12.5px;
			color: var(--wax);
		}
	}

	.chip {
		display: inline-block;
		padding: 0 0.4rem;
		font-size: 12px;
		line-height: 1.6;
		color: var(--ink);
		background: color-mix(in oklab, var(--fill) 22%, transparent);
		border-radius: 4px;
	}

	.recommend:not(:empty) {
		margin-top: 1rem;
	}

	.advice {
		margin-top: 1.1rem;
		white-space: pre-line;
		padding-top: 0.8rem;
		color: var(--ink2);
		border-top: 1px solid var(--rule2);

		& b {
			display: block;
			margin-bottom: 0.2rem;
			font-family: var(--serif);
			color: var(--ink);
		}
	}

	[data-answer='ja'] {
		--fill: var(--answer-yes);
	}

	[data-answer='teilweise'] {
		--fill: var(--answer-partly);
	}

	[data-answer='nein'] {
		--fill: var(--answer-no);
	}

	[data-answer='entfaellt'] {
		--fill: var(--answer-na);
	}

	[data-answer='offen'] {
		--fill: var(--answer-open-edge);
	}
</style>
