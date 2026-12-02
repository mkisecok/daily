<!--
	@component
	The fulfilment rate of an audit beside the audits of the same area
	before it, oldest first, and the change from the previous one. The
	history follows each audit's link to its previous audit; the rate comes
	from the checklists that refer to each audit.
-->
<script lang="ts">
	import { resolve } from '$app/paths';
	import { formatShortDate } from '#lib/i18n/date.js';
	import { localized } from '#lib/i18n/links.js';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import { getStore } from '#lib/records/store/index.js';
	import type { StoredRecord } from '#lib/records/types.js';
	import { change, history, signed, type AuditPoint } from './trend.js';

	let { record }: { record: StoredRecord } = $props();

	const locale = getLocale();
	const store = getStore();

	let points = $state<AuditPoint[]>([]);
	const delta = $derived(change(points));

	$effect(() => {
		const current = record;
		void Promise.all([store.list('auditprogramm'), store.list('pruefkatalog')]).then(
			([audits, checklists]) => {
				points = history(current, audits, checklists);
			}
		);
	});

	const href = (id: string) =>
		resolve(localized(`/werkzeuge/auditprogramm/eintraege?eintrag=${id}`));
</script>

{#if points.some((p) => p.rate !== null)}
	<section class="trend no-print" aria-labelledby="trend-title">
		<h2 id="trend-title" class="eyebrow">{m.audit_trend_title()}</h2>
		<ol>
			{#each points as point (point.id)}
				<li class:now={point.id === record.id}>
					<span class="day">{point.date ? formatShortDate(point.date, locale) : ''}</span>
					{#if point.id === record.id}
						<span class="what">{point.title}</span>
					{:else}
						<a class="what" href={href(point.id)}>{point.title}</a>
					{/if}
					<span class="rate">{point.rate === null ? m.audit_trend_open() : `${point.rate} %`}</span>
				</li>
			{/each}
		</ol>
		{#if delta !== null}
			<p class="change">{m.audit_trend_change({ points: signed(delta) })}</p>
		{:else if points.length === 1}
			<p class="hint">{m.audit_trend_link()}</p>
		{/if}
	</section>
{/if}

<style>
	.trend {
		margin-top: 1.5rem;
		padding: 1rem 1.25rem;
		background: var(--sheet);
		border: 1px solid var(--rule2);
		border-radius: var(--radius-card);
	}

	ol {
		margin: 0.5rem 0 0;
		padding: 0;
		list-style: none;

		& li {
			display: flex;
			gap: 0.75rem;
			align-items: baseline;
			padding: 0.4rem 0;
			font-size: 14px;
			border-bottom: 1px solid var(--rule2);

			&.now .what,
			&.now .rate {
				color: var(--ink);
				font-weight: 600;
			}
		}

		& .day,
		& .rate {
			font-family: var(--mono);
			font-size: 12px;
			font-variant-numeric: tabular-nums;
			color: var(--ink3);
		}

		& .day {
			flex: 0 0 5.5rem;
		}

		& .rate {
			flex: 0 0 auto;
			white-space: nowrap;
		}

		& .what {
			flex: 1 1 auto;
			min-width: 0;
		}
	}

	.change,
	.hint {
		margin-top: 0.75rem;
		font-size: 14px;
	}

	.hint {
		color: var(--ink3);
	}
</style>
