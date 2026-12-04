<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { formatLongDate, formatShortDate } from '#lib/i18n/date.js';
	import { localized } from '#lib/i18n/links.js';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import type { ReportKind } from '#lib/reports/compose.js';
	import type { TestRun } from '#lib/reports/ki-tests.js';
	import DeadlineList from '#lib/records/ui/DeadlineList.svelte';
	import PrintDeadlines from '#lib/records/ui/PrintDeadlines.svelte';
	import { decimalHours } from '#lib/time/time.js';
	import { text } from '#lib/tools/i18n.js';
	import Icon from '#lib/ui/Icon.svelte';
	import type { IconName } from '#lib/ui/icons.js';
	import PageHero from '#lib/ui/PageHero.svelte';
	import DatePicker from '#lib/ui/form/DatePicker.svelte';
	import PrintDocument from '#lib/ui/PrintDocument.svelte';
	import Gaps from '#lib/workspace/Gaps.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const locale = getLocale();
	const KIND_LABEL: Record<ReportKind, () => string> = {
		gesamt: m.reports_kind_gesamt,
		datenschutz: m.reports_kind_datenschutz,
		ki: m.reports_kind_ki,
		audit: m.reports_kind_audit
	};
	const KIND_ICON: Record<ReportKind, IconName> = {
		gesamt: 'layout-grid',
		datenschutz: 'shield-lock',
		ki: 'brain',
		audit: 'clipboard-check'
	};

	const CHANGE_LABEL = {
		fest: m.reports_ki_change_fest,
		updates: m.reports_ki_change_updates,
		lernt: m.reports_ki_change_lernt
	};
	const RESULT_LABEL = {
		erfuellt: m.reports_ki_result_erfuellt,
		teilweise: m.reports_ki_result_teilweise,
		nicht_erfuellt: m.reports_ki_result_nicht_erfuellt
	};

	let preface = $state('');
	let summary = $state<
		{ kind: 'busy' } | { kind: 'error' } | { kind: 'done'; leftover: string[] } | null
	>(null);

	/**
	 * the preface as a management summary drafted by AI from the report's
	 * figures. Record titles and deadline dates stay in the browser.
	 */
	async function summarise() {
		if (!data.report) return;
		summary = { kind: 'busy' };
		const { sections, deadlines, runs } = data.report;
		const brief = (list: typeof deadlines.overdue) =>
			list.map(({ toolSlug, label }) => ({ toolSlug, label }));
		try {
			const response = await fetch(resolve('/api/ai/bericht'), {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({
					report: {
						sections: sections.map((section) => ({ ...section, items: [] })),
						deadlines: { overdue: brief(deadlines.overdue), upcoming: brief(deadlines.upcoming) },
						runs
					},
					kind: KIND_LABEL[data.kind](),
					from: data.period.from,
					to: data.period.to,
					locale: locale === 'en' ? 'en' : 'de'
				})
			});
			const body = await response.json().catch(() => null);
			if (!body?.ok) {
				summary = { kind: 'error' };
				return;
			}
			preface = body.text;
			summary = { kind: 'done', leftover: body.leftover ?? [] };
		} catch {
			summary = { kind: 'error' };
		}
	}
	let outlook = $state('');

	const day = (iso: string) => formatShortDate(`${iso}T12:00:00.000Z`, locale);
	const recordPath = (slug: string, id: string) =>
		localized(`/werkzeuge/${slug}/eintraege?eintrag=${id}`);

	/** settings live in the URL, so a report can be reloaded and shared */
	function update(change: { art?: string; von?: string; bis?: string }) {
		const next = { art: data.kind, von: data.period.from, bis: data.period.to, ...change };
		goto(resolve(localized(`/berichte?art=${next.art}&von=${next.von}&bis=${next.bis}`)), {
			replace: true,
			reset: false
		});
	}
</script>

<svelte:head>
	<title>{m.nav_reports()} — Daily</title>
</svelte:head>

<PageHero
	area="berichte"
	icon="report"
	eyebrow={m.reports_eyebrow()}
	title={m.nav_reports()}
	intro={m.reports_intro()}
/>

<!-- the report types as a soft pill switch; plain radios, so arrow keys move between them -->
<fieldset class="kinds no-print">
	<legend class="visually-hidden">{m.reports_kind()}</legend>
	{#each Object.entries(KIND_LABEL) as [value, label] (value)}
		<label>
			<input
				class="visually-hidden"
				type="radio"
				name="report-kind"
				{value}
				checked={data.kind === value}
				onchange={() => update({ art: value })}
			/>
			<Icon name={KIND_ICON[value as ReportKind]} size={16} />
			<span>{label()}</span>
		</label>
	{/each}
</fieldset>

<form class="settings no-print" onsubmit={(e) => e.preventDefault()}>
	<div>
		<!-- a date typed only in part is no period yet -->
		<DatePicker
			bind:value={() => data.period.from, (von) => von && update({ von })}
			label={m.reports_from()}
			granularity="day"
		/>
	</div>
	<div>
		<DatePicker
			bind:value={() => data.period.to, (bis) => bis && update({ bis })}
			label={m.reports_to()}
			granularity="day"
		/>
	</div>
	<label class="wide">
		<span class="daily-label">{m.reports_preface()}</span>
		<textarea rows={summary?.kind === 'done' ? 8 : 3} bind:value={preface}></textarea>
	</label>
	{#if data.aiSummary && data.report}
		<div class="wide ai">
			<button
				type="button"
				class="button quiet"
				onclick={summarise}
				disabled={summary?.kind === 'busy'}
			>
				<Icon name="sparkles" size={16} />
				{m.reports_ai_summary()}
			</button>
			{#if summary?.kind === 'busy'}
				<span class="note" role="status" aria-live="polite">{m.reports_ai_busy()}</span>
			{:else if summary?.kind === 'error'}
				<span class="note error" role="alert">{m.draft_ai_failed()}</span>
			{:else if summary?.kind === 'done'}
				<span class="note" role="status">
					{summary.leftover.length > 0
						? m.draft_ai_leftover({ tokens: summary.leftover.join(', ') })
						: m.reports_ai_done()}
				</span>
			{:else if preface.trim()}
				<span class="note">{m.reports_ai_replaces()}</span>
			{/if}
		</div>
	{/if}
	<label class="wide">
		<span class="daily-label">{m.reports_outlook()}</span>
		<textarea rows="3" bind:value={outlook}></textarea>
	</label>
	<p class="toolbar wide">
		<button type="button" onclick={() => window.print()}>{m.reports_print()}</button>
	</p>
</form>

{#snippet testRun(run: TestRun, named: boolean)}
	<p class="run">
		<span class="date">{day(run.day)}</span>
		<span>
			{run.kind === 'fairness' ? m.reports_ki_fairness() : m.reports_ki_guardrail()}{named
				? `: ${run.system}`
				: ''}
		</span>
		{#if run.result}<span class="result" data-result={run.result}>{RESULT_LABEL[run.result]()}</span
			>{/if}
	</p>
{/snippet}

<article class="report">
	<PrintDocument
		kind={m.print_kind_report_period()}
		title={KIND_LABEL[data.kind]()}
		rows={[
			...(data.organisation
				? [{ label: m.print_organisation(), value: data.organisation.name }]
				: []),
			{
				label: m.print_period(),
				value: `${day(data.period.from)} – ${day(data.period.to)}`
			},
			{ label: m.print_created(), value: formatShortDate(new Date().toISOString(), locale) }
		]}
	/>
	<!-- on paper the document head above takes the place of the cover -->
	<header class="cover no-print">
		<p class="eyebrow">Daily</p>
		<h2>{KIND_LABEL[data.kind]()}</h2>
		<p>{m.reports_period({ from: day(data.period.from), to: day(data.period.to) })}</p>
		{#if data.organisation}<p>{m.reports_organisation({ name: data.organisation.name })}</p>{/if}
		<p class="generated">
			{m.reports_generated({ date: formatLongDate(new Date().toISOString(), locale) })}
		</p>
	</header>

	{#if preface.trim()}
		<section class="free">
			<h3>{m.reports_preface()}</h3>
			<p>{preface}</p>
		</section>
	{/if}

	{#if data.report}
		{@const report = data.report}
		<section>
			<h3>{m.reports_registers()}</h3>
			{#if report.sections.length === 0}
				<p class="quiet-text">{m.reports_empty()}</p>
			{/if}
			{#each report.sections as section (section.slug)}
				<div class="tool card">
					<h4>{text(section.name)}</h4>
					<p class="summary">
						{m.reports_summary({
							total: section.total,
							created: section.created,
							updated: section.updated
						})}
					</p>
					{#if section.states.length > 0}
						<p class="row">
							<span class="eyebrow">{m.reports_status()}</span>
							{#each section.states as state (state.label)}
								<span class:terminal={state.terminal}>{state.label}: {state.count}</span>
							{/each}
						</p>
					{/if}
					{#if section.outcomes.length > 0}
						<ul class="outcomes">
							{#each section.outcomes as outcome (outcome.verdict + outcome.headline.de)}
								<li data-level={outcome.verdict}>
									{text(outcome.headline)} <strong>{outcome.count}</strong>
								</li>
							{/each}
						</ul>
					{/if}
					{#if section.items.length > 0}
						<details open>
							<summary>{m.reports_entries()} ({section.items.length})</summary>
							<ul class="items">
								{#each section.items as item (item.id)}
									<li>
										<a href={resolve(recordPath(section.slug, item.id))}>{item.title}</a>
										{#if item.state}<span class="state">{item.state}</span>{/if}
										<span class="date">{formatShortDate(item.updatedAt, locale)}</span>
									</li>
								{/each}
							</ul>
						</details>
					{/if}
				</div>
			{/each}
		</section>

		{#if data.kiTests}
			{@const tests = data.kiTests}
			<section>
				<h3>{m.reports_ki_tests()}</h3>
				{#if tests.systems.length === 0 && tests.unmatched.length === 0}
					<p class="quiet-text">{m.reports_ki_none()}</p>
				{:else}
					<p class="quiet-text">{m.reports_ki_totals(tests.totals)}</p>
				{/if}
				{#each tests.systems as system (system.id)}
					<div class="tool card">
						<h4>
							<a href={resolve(recordPath('ki-register', system.id))}>{system.name}</a>
							<span class="count">{m.reports_ki_criteria({ count: system.criteria })}</span>
						</h4>
						<p class="row">
							{#if system.change}<span>{CHANGE_LABEL[system.change]()}</span>{/if}
							{#if system.nextTest}
								<span class:late={system.overdue}>
									{m.reports_ki_next_test({ date: day(system.nextTest) })}{system.overdue
										? `, ${m.reports_ki_overdue()}`
										: ''}
								</span>
							{:else}
								<span>{m.reports_ki_no_next()}</span>
							{/if}
						</p>
						{#if system.noRetest}<p class="warn">{m.reports_ki_no_retest()}</p>{/if}
						{#each system.tests as run (run.id)}
							{@render testRun(run, false)}
						{:else}
							<p class="summary">{m.reports_ki_no_tests()}</p>
						{/each}
					</div>
				{/each}
				{#if tests.unmatched.length > 0}
					<div class="tool card">
						<h4>{m.reports_ki_unmatched()}</h4>
						{#each tests.unmatched as run (run.id)}
							{@render testRun(run, true)}
						{/each}
					</div>
				{/if}
			</section>
		{/if}

		{#if data.time}
			<section>
				<h3>{m.reports_time()}</h3>
				<p class="quiet-text">{m.reports_time_intro()}</p>
				<div class="tool card">
					<table class="daily-table time">
						<thead>
							<tr>
								<th scope="col">{m.reports_time_matter()}</th>
								<th scope="col" class="num">{m.reports_time_hours()}</th>
								<th scope="col" class="num">{m.reports_time_billable()}</th>
							</tr>
						</thead>
						<tbody>
							{#each data.time.matters as matter (matter.id)}
								<tr>
									<th scope="row">
										<a href={resolve(recordPath('vorgang', matter.id))}
											>{matter.number ? `${matter.number} ` : ''}{matter.title}</a
										>
									</th>
									<td class="num">{decimalHours(matter.minutes, locale)}</td>
									<td class="num">{decimalHours(matter.billable, locale)}</td>
								</tr>
							{/each}
						</tbody>
						<tfoot>
							<tr>
								<th scope="row">{m.reports_time_total()}</th>
								<td class="num">{decimalHours(data.time.total.minutes, locale)}</td>
								<td class="num">{decimalHours(data.time.total.billable, locale)}</td>
							</tr>
						</tfoot>
					</table>
				</div>
			</section>
		{/if}

		<section>
			<h3>{m.reports_runs()}</h3>
			{#if data.preview}
				<p class="quiet-text no-print">{m.reports_runs_preview()}</p>
			{:else if report.runs.length === 0}
				<p class="quiet-text">{m.reports_empty()}</p>
			{:else}
				{#each report.runs as run (run.slug)}
					<div class="tool card">
						<h4>
							{text(run.name)}
							<span class="count">{m.reports_runs_count({ count: run.count })}</span>
						</h4>
						<ul class="outcomes">
							{#each run.outcomes as outcome (outcome.verdict + outcome.headline.de)}
								<li data-level={outcome.verdict}>
									{text(outcome.headline)} <strong>{outcome.count}</strong>
								</li>
							{/each}
						</ul>
					</div>
				{/each}
			{/if}
		</section>

		{#if data.gaps.length > 0}
			<section>
				<h3>{m.gaps_title()}</h3>
				<div class="tool card"><Gaps gaps={data.gaps} /></div>
			</section>
		{/if}

		{#if report.deadlines.overdue.length > 0}
			<section>
				<h3>{m.reports_deadlines_overdue()}</h3>
				<div class="no-print">
					<DeadlineList
						deadlines={report.deadlines.overdue}
						hrefFor={(d) => recordPath(d.toolSlug, d.recordId)}
					/>
				</div>
				<PrintDeadlines deadlines={report.deadlines.overdue} />
			</section>
		{/if}
		{#if report.deadlines.upcoming.length > 0}
			<section>
				<h3>{m.reports_deadlines_upcoming()}</h3>
				<div class="no-print">
					<DeadlineList
						deadlines={report.deadlines.upcoming}
						hrefFor={(d) => recordPath(d.toolSlug, d.recordId)}
					/>
				</div>
				<PrintDeadlines deadlines={report.deadlines.upcoming} />
			</section>
		{/if}
	{/if}

	{#if outlook.trim()}
		<section class="free">
			<h3>{m.reports_outlook()}</h3>
			<p>{outlook}</p>
		</section>
	{/if}
</article>

<style>
	.time {
		width: 100%;

		& .num {
			text-align: right;
			font-variant-numeric: tabular-nums;
		}

		& tfoot th,
		& tfoot td {
			font-weight: 600;
			border-top: 1px solid var(--rule2);
		}
	}

	.kinds {
		display: inline-flex;
		flex-wrap: wrap;
		gap: 0.25rem;
		max-width: 100%;
		margin: 0 0 1.5rem;
		padding: 0.3rem;
		background: color-mix(in srgb, var(--page-berichte-tint) 9%, var(--paper));
		border: 0;
		border-radius: 1.6rem;

		/* on a phone the types stack, each as wide as the switch */
		@media (max-width: 40rem) {
			display: flex;
			flex-direction: column;
			width: 100%;
			border-radius: 22px;
		}

		& label {
			position: relative;
			display: inline-flex;
			align-items: center;
			gap: 0.45rem;
			min-height: 2.5rem;
			padding: 0 1rem;
			font-size: 14px;
			color: var(--ink2);
			border-radius: 999px;
			cursor: pointer;

			&:hover {
				color: var(--ink);
			}

			&:has(:checked) {
				font-weight: 650;
				color: var(--ink);
				background: var(--sheet);
				box-shadow: 0 1px 4px rgba(28, 27, 25, 0.12);
			}

			&:has(:focus-visible) {
				outline: 2px solid var(--navy);
				outline-offset: 2px;
			}
		}
	}

	.settings {
		display: flex;
		flex-wrap: wrap;
		gap: 1rem 1.25rem;
		max-width: calc(var(--measure) + 3rem);

		& > * {
			min-width: 0;
		}

		& .wide {
			flex: 1 1 100%;

			& textarea {
				width: 100%;
			}
		}

		/* print in the page's graphite, not the blue of the main actions */
		& .toolbar {
			padding-top: 0.25rem;

			& button {
				color: var(--on-page);
				background: var(--page-berichte);
				border-color: var(--page-berichte);
				border-radius: 999px;

				&:hover {
					background: color-mix(in srgb, var(--page-berichte) 85%, var(--ink));
				}
			}
		}

		& .ai {
			display: flex;
			flex-wrap: wrap;
			align-items: center;
			gap: 0.35rem 0.75rem;
			margin-top: -0.5rem;

			& button {
				display: inline-flex;
				align-items: center;
				gap: 0.45rem;
			}
		}

		& .note {
			font-size: 13px;
			color: var(--ink3);

			&.error {
				color: var(--wax);
			}
		}
	}

	/* the report as a sheet of paper; printing drops the frame */
	.report {
		max-width: 56rem;
		margin-top: 2rem;
		padding: var(--card-pad-sheet);
		background: var(--sheet);
		border: 1px solid var(--rule2);
		border-radius: var(--radius-card);
		box-shadow: var(--shadow-raised);

		@media print {
			max-width: none;
			margin-top: 0;
			padding: 0;
			background: none;
			border: 0;
			box-shadow: none;
		}

		& .cover {
			padding-bottom: 1.5rem;
			border-bottom: 2px solid var(--ink);

			& h2 {
				margin: 0.3rem 0 0.6rem;
				font-size: clamp(26px, 3.5vw, 34px);
			}

			& p {
				font-size: 15px;
			}

			& .generated {
				margin-top: 0.4rem;
				font-size: 13px;
				color: var(--ink3);
			}
		}

		& section {
			padding-top: 2rem;

			& h3 {
				padding-bottom: 0.45rem;
				font-size: 20px;
				border-bottom: 1px solid var(--rule);
			}

			&.free p {
				max-width: var(--measure);
				margin-top: 0.75rem;
				font-family: var(--serif);
				font-size: 16px;
				white-space: pre-line;
			}

			/* inside the sheet the registers sit flat, framed by a hairline */
			& .tool {
				margin-top: 0.85rem;
				padding: var(--card-pad-compact);
				background: none;
				border-color: var(--rule2);
				box-shadow: none;
				break-inside: avoid;

				& h4 {
					font-size: 17px;
				}

				& .summary,
				& .count {
					font-size: 13px;
					color: var(--ink2);
				}

				& .count {
					margin-left: 0.4rem;
					font-family: var(--sans);
					font-weight: 400;
				}

				& .row {
					display: flex;
					flex-wrap: wrap;
					gap: 0.3rem 1rem;
					align-items: baseline;
					margin-top: 0.5rem;
					font-size: 14px;

					& .terminal {
						color: var(--primary);
					}
				}

				& .warn {
					margin-top: 0.4rem;
					font-size: 14px;
					color: var(--wax);
				}

				& .late {
					color: var(--wax);
				}
				& .run {
					display: flex;
					flex-wrap: wrap;
					gap: 0.2rem 1rem;
					margin-top: 0.4rem;
					font-size: 14px;
					& .date {
						color: var(--ink3);
					}
					/* a met requirement stays quiet; gaps carry the wax of a finding */
					& .result[data-result='erfuellt'] {
						color: var(--ink2);
					}

					& .result[data-result='teilweise'] {
						color: var(--navy);
					}

					& .result[data-result='nicht_erfuellt'] {
						color: var(--wax);
					}
				}
				& .outcomes {
					list-style: none;
					margin-top: 0.5rem;
					font-family: var(--serif);
					font-size: 15px;

					& li[data-level='positive'] {
						color: var(--wax);
					}

					& li[data-level='conditional'] {
						color: var(--navy);
					}

					& li[data-level='negative'] {
						color: var(--primary);
					}

					& strong {
						margin-left: 0.4rem;
						font-family: var(--mono);
						font-size: 13px;
					}
				}

				& details {
					margin-top: 0.6rem;
					font-size: 14px;

					& summary {
						cursor: pointer;
						color: var(--ink2);
					}

					& .items {
						list-style: none;
						margin-top: 0.4rem;

						& li {
							display: flex;
							flex-wrap: wrap;
							gap: 0.2rem 1rem;
							padding: 0.35rem 0;
							overflow-wrap: anywhere;

							& + li {
								border-top: 1px solid var(--rule2);
							}

							& .state {
								font-family: var(--mono);
								font-size: 11px;
								letter-spacing: 0.08em;
								text-transform: uppercase;
								color: var(--navy);
							}

							& .date {
								color: var(--ink3);
							}
						}
					}
				}
			}

			& .quiet-text {
				margin-top: 0.75rem;
				font-size: 14px;
				color: var(--ink3);
			}
		}
	}
</style>
