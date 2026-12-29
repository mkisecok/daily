<!--
	@component
	"Gesamt": the whole review at a glance and what to do next. The ring shows
	every answer and the rate against the target mark; beside it how many
	answers still have to become yes, the partly answers closest to that, the
	deadlines on a timeline from today, the weakest sub-areas and the
	recommendations.
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import { text } from '../../i18n.js';
	import { ANSWERS, percent, toTarget, type Entry } from '../model.js';
	import type { Board } from './board.svelte.js';
	import { day, LABEL, short } from './text.js';

	let { board }: { board: Board } = $props();

	const R = 92;
	const C = 2 * Math.PI * R;
	const total = $derived(board.total);
	const need = $derived(toTarget(total, board.goal));
	const arcs = $derived.by(() => {
		let offset = 0;
		return ANSWERS.filter((answer) => total[answer] > 0).map((answer) => {
			const length = (C * total[answer]) / total.total;
			const arc = { answer, length, offset };
			offset += length;
			return arc;
		});
	});
	const active = $derived(board.selection.kind === 'answer' ? board.selection.id : null);
	const at = (rate: number, radius: number) => {
		const angle = rate * 2 * Math.PI - Math.PI / 2;
		return [120 + Math.cos(angle) * radius, 120 + Math.sin(angle) * radius] as const;
	};

	const inner = $derived(at(board.goal / 100, R - 16));
	const outer = $derived(at(board.goal / 100, R + 22));

	/** partly answers with a note or deadline first: someone already knows what is missing */
	const closest = $derived(
		board.entries
			.filter((entry) => entry.answer === 'teilweise')
			.toSorted((a, b) => Number(!(a.note || a.due)) - Number(!(b.note || b.due)))
			.slice(0, Math.max(need, 3))
	);
	const dues = $derived(
		board.entries.filter((entry) => entry.due).toSorted((a, b) => a.due.localeCompare(b.due))
	);
	const undated = $derived(board.entries.filter((e) => e.answer === 'nein' && !e.due).length);
	const weakest = $derived(
		board.areas
			.filter((area) => area.tally.rated >= 2 && (area.tally.rate ?? 1) < 1)
			.toSorted((a, b) => (a.tally.rate ?? 0) - (b.tally.rate ?? 0))
			.slice(0, 5)
	);
	const advised = $derived(board.sections.filter((s) => s.advice));
	const answered = $derived(total.total - total.offen);

	/* the timeline runs from today to the month after the last deadline */
	const today = new Date(new Date().toDateString());
	const span = $derived.by(() => {
		const last = dues.length ? new Date(`${dues.at(-1)!.due}T00:00:00`) : today;
		const end = new Date(Math.max(last.getTime(), today.getTime()));
		return new Date(end.getFullYear(), end.getMonth() + 1, 1);
	});
	const x = (date: Date) =>
		`${Math.min(100, Math.max(0, ((date.getTime() - today.getTime()) / (span.getTime() - today.getTime())) * 100)).toFixed(2)}%`;
	const months = $derived.by(() => {
		const list: Date[] = [];
		for (
			let d = new Date(today.getFullYear(), today.getMonth() + 1, 1);
			d <= span;
			d = new Date(d.getFullYear(), d.getMonth() + 1, 1)
		)
			list.push(d);
		return list;
	});
	const soon = (entry: Entry) =>
		(new Date(`${entry.due}T00:00:00`).getTime() - today.getTime()) / 864e5 < 90;
	const pickEntry = (entry: Entry) => board.select({ kind: 'area', id: entry.area }, entry.ref);
</script>

<div class="overall">
	<div class="left">
		<svg viewBox="0 0 240 240" role="img" aria-label={m.tomp_chart_label()}>
			{#each arcs as arc (arc.answer)}
				<circle
					role="button"
					tabindex="0"
					aria-label="{LABEL[arc.answer]()}: {total[arc.answer]}"
					class="arc"
					class:dim={active && active !== arc.answer}
					data-answer={arc.answer}
					cx="120"
					cy="120"
					r={R}
					stroke-width={active === arc.answer ? 30 : 24}
					stroke-dasharray="{Math.max(arc.length - 2, 1).toFixed(1)} {C}"
					stroke-dashoffset={(-arc.offset).toFixed(1)}
					transform="rotate(-90 120 120)"
					onclick={() => board.select({ kind: 'answer', id: arc.answer })}
					onkeydown={(event) =>
						(event.key === 'Enter' || event.key === ' ') &&
						board.select({ kind: 'answer', id: arc.answer })}
					onpointermove={(event) =>
						board.show(event, {
							title: m.tomp_tip_answer({
								answer: LABEL[arc.answer](),
								count: total[arc.answer],
								total: total.total
							}),
							lines: []
						})}
					onpointerleave={board.hide}
				/>
			{/each}
			<circle class="outer" cx="120" cy="120" r={R + 18} />
			{#if total.rate !== null}
				{@const [ex, ey] = at(total.rate, R + 18)}
				<path
					class="met"
					d="M120,{120 - (R + 18)} A{R + 18},{R + 18} 0 {total.rate > 0.5 ? 1 : 0},1 {ex},{ey}"
				/>
			{/if}
			<line class="mark" x1={inner[0]} y1={inner[1]} x2={outer[0]} y2={outer[1]} />
			<text class="big" class:under={board.under(total.rate)} x="120" y="118" text-anchor="middle"
				>{percent(total.rate)}</text
			>
			<text class="sub" x="120" y="141" text-anchor="middle"
				>{m.tomp_met_of({ target: board.goal })}</text
			>
		</svg>
		<p class="note">
			{m.tomp_ring_note()} <span class="no-print">{m.tomp_ring_click()}</span>
		</p>
		<p class="progress">
			{m.tomp_answered({ count: answered, total: total.total })}
			<span class="bar"
				><span style:width="{(answered / Math.max(total.total, 1)) * 100}%"></span></span
			>
		</p>
		<ul class="sections">
			{#each board.sections as stats (stats.section.id)}
				<li>
					<button
						type="button"
						onclick={() => board.select({ kind: 'section', id: stats.section.id })}
					>
						<span
							>{stats.section.id}
							{short(text(stats.section.title))}<span class="bar thin"
								><span
									class:under={board.under(stats.tally.rate)}
									style:width="{(stats.tally.rate ?? 0) * 100}%"
								></span></span
							></span
						>
						<span class="pct" class:under={board.under(stats.tally.rate)}
							>{percent(stats.tally.rate)}</span
						>
					</button>
				</li>
			{/each}
		</ul>
	</div>

	<div class="plan">
		<div class="goal">
			<p class="lead">
				{#if need}{m.tomp_goal_need({ count: need, target: board.goal })}{:else}{m.tomp_goal_met({
						target: board.goal
					})}{/if}
			</p>
			{#if need}
				<div class="steps" aria-hidden="true">
					{#each Array.from({ length: Math.min(need, 12) }, (_, i) => i) as step (step)}<span
						></span>{/each}
				</div>
				{#if closest.length}
					<p class="note">{m.tomp_closest()}</p>
					<ul class="rows">
						{#each closest as entry (entry.id)}
							<li>
								<button type="button" onclick={() => pickEntry(entry)}>
									<span class="chip" data-answer={entry.answer}>{board.answerOf(entry)}</span>
									<span class="ref">{entry.ref}</span>
									<span class="what">{entry.note || text(entry.text)}</span>
									<span class="where">{text(entry.areaTitle)}</span>
								</button>
							</li>
						{/each}
					</ul>
				{/if}
			{/if}
		</div>

		<h3>{m.tomp_plan()}</h3>
		{#if dues.length}
			<div class="timeline" aria-hidden="true">
				<span class="axis"></span>
				<span class="today"><span>{m.tomp_today()}</span></span>
				{#each months as month (month.getTime())}
					<span class="tick" style:left={x(month)}></span>
					<span class="month" style:left={x(month)}
						>{month.toLocaleDateString(getLocale(), { month: 'short' })}</span
					>
				{/each}
				{#each dues as entry (entry.id)}
					<button
						type="button"
						tabindex="-1"
						aria-label="{entry.ref} {day(entry.due)}"
						class="dot"
						data-answer={entry.answer}
						style:left={x(new Date(`${entry.due}T00:00:00`))}
						onclick={() => pickEntry(entry)}
						onpointermove={(event) => board.show(event, board.entryTip(entry))}
						onpointerleave={board.hide}
					></button>
				{/each}
			</div>
			<ol class="rows">
				{#each dues as entry (entry.id)}
					<li>
						<button type="button" class="dated" onclick={() => pickEntry(entry)}>
							<span class="date" class:soon={soon(entry)}>{day(entry.due)}</span>
							<span>
								<span class="chip" data-answer={entry.answer}>{board.answerOf(entry)}</span>
								<span class="ref">{entry.ref}</span>
								<span class="what">{entry.note || text(entry.text)}</span>
								<span class="where">{text(entry.areaTitle)} · {text(entry.section.title)}</span>
							</span>
						</button>
					</li>
				{/each}
			</ol>
		{:else}
			<p class="note">{m.tomp_plan_none()}</p>
		{/if}
		{#if undated}
			<p class="note">
				{m.tomp_undated({ count: undated })}
				<button
					type="button"
					class="link no-print"
					onclick={() => board.select({ kind: 'answer', id: 'nein' })}>{m.tomp_show()}</button
				>
			</p>
		{/if}

		<h3>{m.tomp_weakest()}</h3>
		{#if weakest.length}
			<ol class="rows">
				{#each weakest as area (area.ref)}
					<li>
						<button
							type="button"
							class="area"
							onclick={() => board.select({ kind: 'area', id: area.ref })}
						>
							<span class="ref">{area.ref}</span>
							<span
								>{text(area.title)}
								<span class="where inline">{short(text(area.section.title))}</span></span
							>
							<span class="pct" class:under={board.under(area.tally.rate)}
								>{percent(area.tally.rate)}</span
							>
						</button>
					</li>
				{/each}
			</ol>
		{:else}
			<p class="note">{m.tomp_weakest_none()}</p>
		{/if}

		{#if advised.length}
			<h3>{m.tomp_advices()}</h3>
			<ol class="rows">
				{#each advised as stats (stats.section.id)}
					<li>
						<button
							type="button"
							onclick={() => board.select({ kind: 'section', id: stats.section.id })}
						>
							<span class="where">{stats.section.id} {text(stats.section.title)}</span>
							<span class="what">{stats.advice}</span>
						</button>
					</li>
				{/each}
			</ol>
		{/if}
	</div>
</div>

<style>
	.overall {
		display: grid;
		grid-template-columns: minmax(0, 15rem) minmax(0, 1fr);
		gap: 2rem;

		@container (max-width: 34rem) {
			grid-template-columns: minmax(0, 1fr);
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

	svg {
		display: block;
		width: 100%;
		height: auto;

		& text {
			font-family: var(--sans);
		}
	}

	.arc {
		fill: none;
		stroke: var(--fill);
		cursor: pointer;
		outline: none;
		transition:
			opacity 0.15s,
			stroke-dasharray 0.4s,
			stroke-dashoffset 0.4s;

		&.dim {
			opacity: 0.3;
		}
	}

	.arc[data-answer='offen'] {
		stroke: color-mix(in oklab, var(--answer-open-edge) 25%, var(--answer-open));
	}

	.outer {
		fill: none;
		stroke: var(--rule2);
	}

	.met {
		fill: none;
		stroke: var(--ink2);
		stroke-linecap: round;
		stroke-width: 3;
	}

	.mark {
		stroke: var(--ink);
		stroke-width: 2;
	}

	.big {
		font-family: var(--serif) !important;
		font-size: 36px;
		font-weight: 600;
		fill: var(--ink);

		&.under {
			fill: var(--wax);
		}
	}

	.sub {
		font-size: 12.5px;
		fill: var(--ink3);
	}

	.note {
		margin-top: 0.5rem;
		font-size: 13px;
		color: var(--ink3);
	}

	.link {
		color: var(--navy);
		text-decoration: underline;
	}

	.progress {
		margin-top: 1rem;
		font-size: 13px;
		color: var(--ink2);
	}

	.bar {
		position: relative;
		display: block;
		height: 6px;
		margin-top: 0.25rem;
		background: var(--rule2);
		border-radius: 3px;

		& span {
			position: absolute;
			inset: 0 auto 0 0;
			background: var(--ink2);
			border-radius: 3px;
			transition: width 0.4s;

			&.under {
				background: var(--answer-no);
			}
		}

		&.thin {
			height: 3px;

			& span:not(.under) {
				background: var(--answer-yes);
			}
		}
	}

	.sections {
		margin-top: 1rem;
		padding: 0;
		list-style: none;
		font-size: 13px;
		color: var(--ink2);

		& button {
			display: grid;
			grid-template-columns: minmax(0, 1fr) 2.8rem;
			gap: 0.5rem;
			width: 100%;
			padding: 0.2rem 0;

			&:hover {
				color: var(--ink);
			}
		}
	}

	.pct {
		text-align: right;
		font-variant-numeric: tabular-nums;

		&.under {
			font-weight: 600;
			color: var(--wax);
		}
	}

	.goal {
		padding: 0.25rem 0 1rem;
		border-bottom: 1px solid var(--rule2);
	}

	.lead {
		font-family: var(--serif);
		font-size: 18px;
		line-height: 1.35;
		color: var(--ink);
	}

	.steps {
		display: flex;
		gap: 4px;
		margin: 0.6rem 0 0.2rem;

		& span {
			flex: 0 1 2.5rem;
			height: 8px;
			background: repeating-linear-gradient(
				135deg,
				var(--answer-partly) 0 4px,
				color-mix(in oklab, var(--answer-partly) 45%, var(--sheet)) 4px 8px
			);
			border-radius: 3px;
		}
	}

	h3 {
		margin: 1.4rem 0 0.4rem;
		font-family: var(--serif);
		font-size: 16px;
	}

	.rows {
		padding: 0;
		margin: 0;
		list-style: none;
		font-size: 14px;

		& li {
			border-bottom: 1px solid var(--rule2);
		}

		& li > button {
			display: flex;
			flex-wrap: wrap;
			gap: 0.15rem 0.45rem;
			align-items: baseline;
			width: 100%;
			padding: 0.5rem 0;

			&:hover .what {
				text-decoration: underline;
			}
		}

		& .dated {
			display: grid;
			grid-template-columns: 6.5rem minmax(0, 1fr);
		}

		& .area {
			display: grid;
			grid-template-columns: 2.8rem minmax(0, 1fr) 3rem;
		}
	}

	.what {
		color: var(--ink);
	}

	.where {
		flex-basis: 100%;
		display: block;
		font-size: 12.5px;
		color: var(--ink3);

		&.inline {
			display: inline;
		}
	}

	.date {
		font-family: var(--mono);
		font-size: 12.5px;
		color: var(--ink2);

		&.soon {
			color: var(--wax);
		}
	}

	.ref {
		font-family: var(--mono);
		font-size: 12px;
		color: var(--ink3);
	}

	.chip {
		padding: 0 0.4rem;
		font-size: 12px;
		line-height: 1.6;
		background: color-mix(in oklab, var(--fill) 22%, transparent);
		border-radius: 4px;
	}

	.timeline {
		position: relative;
		height: 3.6rem;
		margin: 0.4rem 0.5rem 0.3rem 0;

		& .axis {
			position: absolute;
			top: 1.9rem;
			right: 0;
			left: 0;
			height: 1px;
			background: var(--rule);
		}

		& .today {
			position: absolute;
			top: 0.5rem;
			left: 0;
			width: 2px;
			height: 1.7rem;
			background: var(--ink);

			& span {
				position: absolute;
				top: -0.5rem;
				left: 0.3rem;
				font-size: 11px;
				color: var(--ink);
			}
		}

		& .tick {
			position: absolute;
			top: 1.65rem;
			width: 1px;
			height: 0.55rem;
			background: var(--rule);
		}

		& .month {
			position: absolute;
			top: 2.3rem;
			font-size: 11px;
			color: var(--ink3);
			transform: translateX(-50%);
		}

		& .dot {
			position: absolute;
			top: 1.4rem;
			width: 1rem;
			height: 1rem;
			background: var(--fill);
			border: 2px solid var(--sheet);
			border-radius: 50%;
			transform: translateX(-50%);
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
