<!--
	@component
	All of a user's organisations at a glance, for an external DPO with many
	clients: per client what is overdue, due this week, open, missing between
	registers and the time recorded this month, then one list of everything
	pressing with the client it belongs to. Opening an entry of another client switches to it first.
-->
<script lang="ts">
	import { enhance } from '$app/forms';
	import { formatShortDate } from '#lib/i18n/date.js';
	import { localized } from '#lib/i18n/links.js';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import { distance } from '#lib/records/distance.js';
	import { decimalHours } from '#lib/time/time.js';
	import { text } from '#lib/tools/i18n.js';
	import { getTool } from '#lib/tools/registry.js';
	import type { Overview } from './clients.js';

	let { overview, activeId }: { overview: Overview; activeId: string | null } = $props();

	const locale = getLocale();
	const now = new Date();
	const SHOWN = 12;
	const toolName = (slug: string) => {
		const tool = getTool(slug);
		return tool ? text(tool.name) : slug;
	};
	const monthName = $derived(
		new Date(`${overview.month}-15T12:00:00Z`).toLocaleDateString(
			locale === 'en' ? 'en-GB' : 'de-DE',
			{
				month: 'long',
				timeZone: 'Europe/Berlin'
			}
		)
	);
	const entryPath = (slug: string, id: string) =>
		localized(`/werkzeuge/${slug}/eintraege?eintrag=${id}`);
</script>

<section class="overview" aria-labelledby="overview-title">
	<h2 id="overview-title">{m.clients_overview_title()}</h2>

	<div class="scroll card">
		<table class="daily-table">
			<thead>
				<tr>
					<th scope="col">{m.clients_overview_org()}</th>
					<th scope="col" class="num">{m.clients_overview_overdue()}</th>
					<th scope="col" class="num">{m.clients_overview_soon()}</th>
					<th scope="col" class="num">{m.clients_overview_cases()}</th>
					<th scope="col" class="num">{m.clients_overview_gaps()}</th>
					<th scope="col" class="num">{m.clients_overview_time({ month: monthName })}</th>
					<th scope="col"><span class="visually-hidden">{m.org_switch()}</span></th>
				</tr>
			</thead>
			<tbody>
				{#each overview.rows as row (row.id)}
					<tr class:active={row.id === activeId}>
						<th scope="row">{row.name}</th>
						<td class="num" data-alert={row.overdue > 0}>{row.overdue}</td>
						<td class="num">{row.soon}</td>
						<td class="num">{row.cases}</td>
						<td class="num" data-warn={row.gaps > 0}>{row.gaps}</td>
						<td class="num"
							>{row.time.minutes > 0 ? decimalHours(row.time.minutes, locale) : '–'}</td
						>
						<td class="action">
							{#if row.id === activeId}
								<span class="badge primary">{m.org_active()}</span>
							{:else}
								<form method="post" action="?/switch" use:enhance>
									<input type="hidden" name="id" value={row.id} />
									<input type="hidden" name="ziel" value="/" />
									<button type="submit" class="quiet">{m.org_switch()}</button>
								</form>
							{/if}
						</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
	{#if overview.time.minutes > 0}
		<p class="time quiet">
			{m.clients_overview_time_total({
				month: monthName,
				hours: decimalHours(overview.time.minutes, locale),
				billable: decimalHours(overview.time.billable, locale)
			})}
		</p>
	{/if}

	<h3>{m.clients_overview_pressing()}</h3>
	{#if overview.pressing.length === 0}
		<p class="quiet">{m.clients_overview_none()}</p>
	{:else}
		<ol class="pressing card">
			{#each overview.pressing.slice(0, SHOWN) as d (d.organisationId + d.recordId + d.kind)}
				{@const late = d.dueAt < now.toISOString()}
				<li>
					<span class="when" data-late={late}>
						<strong>{formatShortDate(d.dueAt, locale)}</strong>
						<span>{distance(d.dueAt, now, locale)}</span>
					</span>
					<span class="what">
						<span class="label">{text(d.label)}</span>
						<span class="meta">{d.recordTitle} · {toolName(d.toolSlug)}</span>
					</span>
					<span class="client">{d.organisationName}</span>
					<form method="post" action="?/switch">
						<input type="hidden" name="id" value={d.organisationId} />
						<input type="hidden" name="ziel" value={entryPath(d.toolSlug, d.recordId)} />
						<button type="submit" class="quiet">{m.clients_overview_open()}</button>
					</form>
				</li>
			{/each}
		</ol>
		{#if overview.pressing.length > SHOWN}
			<p class="quiet">{m.gaps_more({ count: overview.pressing.length - SHOWN })}</p>
		{/if}
	{/if}
</section>

<style>
	.overview {
		margin-bottom: 2rem;

		& h2 {
			margin-bottom: 0.9rem;
			font-size: 22px;
		}

		& h3 {
			margin: 1.5rem 0 0.75rem;
			font-family: var(--sans);
			font-size: 15px;
			font-weight: 600;
		}
	}

	.time {
		margin-top: 0.6rem;
		font-size: 14px;
	}

	.scroll {
		padding: 0;
		overflow-x: auto;
	}

	table {
		width: 100%;

		& .num {
			text-align: right;
			font-variant-numeric: tabular-nums;
		}

		& td[data-alert='true'] {
			font-weight: 700;
			color: var(--wax);
		}

		& td[data-warn='true'] {
			font-weight: 600;
			color: var(--risk-mid-ink);
		}

		& .action {
			text-align: right;
			white-space: nowrap;
		}

		& tr.active th {
			box-shadow: inset 3px 0 0 var(--primary);
		}
	}

	.pressing {
		display: grid;
		padding: 0.25rem 1rem;
		list-style: none;

		& li {
			display: grid;
			grid-template-columns: 7.5rem minmax(0, 1fr) auto auto;
			gap: 0.3rem 1rem;
			align-items: center;
			padding: 0.65rem 0;
			border-bottom: 1px solid var(--rule2);

			&:last-child {
				border-bottom: 0;
			}

			@media (max-width: 40rem) {
				grid-template-columns: minmax(0, 1fr) auto;

				& .what {
					grid-column: 1 / -1;
				}
			}
		}

		& .when {
			display: grid;
			font-size: 13px;
			color: var(--ink2);

			& strong {
				font-family: var(--mono);
				font-size: 13px;
				color: var(--ink);
			}

			&[data-late='true'] span {
				font-weight: 600;
				color: var(--wax);
			}
		}

		& .what {
			display: grid;
			min-width: 0;

			& .label {
				font-size: 15px;
			}

			& .meta {
				font-size: 13px;
				color: var(--ink3);
			}
		}

		& .client {
			font-size: 13px;
			font-weight: 600;
			padding: 0.15rem 0.55rem;
			background: var(--paper);
			border: 1px solid var(--rule2);
			border-radius: var(--radius);
		}
	}

	.quiet {
		font-size: 14px;
		color: var(--ink2);
	}
</style>
