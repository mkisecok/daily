<!--
	@component
	Zeiten: a month's recorded time per matter, the matter with the most
	time first and every entry under it, with the total and the billable
	part. Exports the month as CSV for the invoice and prints as a time
	sheet. Time itself is recorded on the matter.
-->
<script lang="ts">
	import { resolve } from '$app/paths';
	import { formatShortDate } from '#lib/i18n/date.js';
	import { localized } from '#lib/i18n/links.js';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import { csvText } from '#lib/records/csv.js';
	import { downloadText } from '#lib/records/ui/download.js';
	import {
		decimalHours,
		formatDuration,
		monthSheet,
		sheetRows,
		shiftMonth,
		totals
	} from '#lib/time/time.js';
	import PageHeader from '#lib/ui/PageHeader.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const locale = getLocale();
	const sheet = $derived(monthSheet(data.entries, data.month));
	const sum = $derived(totals(sheet.flatMap((row) => row.entries)));
	const matters = $derived(new Map(data.matters.map((matter) => [matter.id, matter])));
	const monthName = $derived(
		new Intl.DateTimeFormat(locale === 'en' ? 'en-GB' : 'de-DE', {
			month: 'long',
			year: 'numeric',
			timeZone: 'UTC'
		}).format(new Date(`${data.month}-01T00:00:00Z`))
	);
	const monthPath = (month: string) => localized(`/zeiten?monat=${month}`);
	const hours = (minutes: number) => decimalHours(minutes, locale);

	function exportCsv() {
		downloadText(
			`zeiten-${data.month}.csv`,
			csvText(sheetRows(sheet, data.matters, locale)),
			'text/csv;charset=utf-8'
		);
	}
</script>

<svelte:head>
	<title>{m.time_page_title()} — Daily</title>
</svelte:head>

{#snippet actions()}
	{#if sheet.length > 0}
		<button type="button" class="quiet" onclick={exportCsv}>{m.time_csv()}</button>
		<button type="button" class="quiet" onclick={() => window.print()}>{m.records_print()}</button>
	{/if}
{/snippet}

<PageHeader title={m.time_page_title()} description={m.time_page_intro()} {actions} />

<nav class="months no-print" aria-label={m.time_page_title()}>
	<a class="button quiet" href={resolve(monthPath(shiftMonth(data.month, -1)))}>← {m.time_prev()}</a
	>
	<h2>{monthName}</h2>
	<a class="button quiet" href={resolve(monthPath(shiftMonth(data.month, 1)))}>{m.time_next()} →</a>
</nav>
<h2 class="print-only">{m.time_page_title()} {monthName}</h2>

{#if sheet.length === 0}
	<p class="none">{m.time_month_none()}</p>
{:else}
	<p class="total">
		{m.time_month_total({
			month: monthName,
			total: hours(sum.minutes),
			billable: hours(sum.billable)
		})}
	</p>
	<div class="frame">
		<table class="daily-table">
			<thead>
				<tr>
					<th scope="col">{m.time_matter()}</th>
					<th scope="col">{m.time_for()}</th>
					<th scope="col" class="num">{m.time_hours()}</th>
					<th scope="col" class="num">{m.time_billable_hours()}</th>
				</tr>
			</thead>
			{#each sheet as row (row.matter)}
				{@const matter = matters.get(row.matter)}
				<tbody>
					<tr class="matter">
						<th scope="row">
							{#if matter}
								<a href={resolve(localized(`/werkzeuge/vorgang/eintraege?eintrag=${matter.id}`))}
									>{matter.data.nummer ? `${matter.data.nummer} · ` : ''}{matter.title}</a
								>
							{:else}
								{m.time_unknown_matter()}
							{/if}
						</th>
						<td data-label={m.time_for()}>{matter?.data.fuer_wen ?? ''}</td>
						<td class="num" data-label={m.time_hours()}>{hours(row.minutes)}</td>
						<td class="num" data-label={m.time_billable_hours()}>{hours(row.billable)}</td>
					</tr>
					{#each row.entries as entry (entry.id)}
						<tr class="entry">
							<td colspan="2">
								<span class="day">{formatShortDate(String(entry.data.datum), locale)}</span>
								{entry.title}
							</td>
							<td class="num">{formatDuration(Number(entry.data.minuten))}</td>
							<td class="num">{entry.data.abrechenbar === true ? '✓' : '–'}</td>
						</tr>
					{/each}
				</tbody>
			{/each}
		</table>
	</div>
{/if}

<style>
	.months {
		display: flex;
		gap: 1rem;
		align-items: center;
		justify-content: space-between;
		margin-top: 1.5rem;

		& h2 {
			margin: 0;
			font-size: 18px;
		}
	}

	.none,
	.total {
		margin-top: 1rem;
	}

	.total {
		font-weight: 500;
	}

	.frame {
		margin-top: 1rem;
		overflow-x: auto;
		background: var(--sheet);
		border: 1px solid var(--rule2);
		border-radius: var(--radius-card);

		& .num {
			font-family: var(--mono);
			font-variant-numeric: tabular-nums;
			text-align: right;
			white-space: nowrap;
		}

		& .matter th a {
			color: var(--ink);
		}

		& .entry td {
			padding-top: 0.3rem;
			padding-bottom: 0.3rem;
			font-size: 13px;
			color: var(--ink2);
		}

		& .day {
			margin-right: 0.5rem;
			font-family: var(--mono);
			font-size: 12px;
			color: var(--ink3);
		}
	}
</style>
