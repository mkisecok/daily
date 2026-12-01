<!--
	@component
	PROTOTYPE (variant B, "Puls"): "Heute" as a coloured banner with the key
	figures, a strip of the coming seven days with each deadline as a dot in
	its area's colour, then deadlines and open cases as cards with a coloured
	edge, and the quick start as coloured chips.
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import { formatShortDate } from '#lib/i18n/date.js';
	import { localized } from '#lib/i18n/links.js';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import { distance } from '#lib/records/distance.js';
	import { text } from '#lib/tools/i18n.js';
	import { toolIcon } from '#lib/tools/icons.js';
	import { getTool } from '#lib/tools/registry.js';
	import Icon from '#lib/ui/Icon.svelte';
	import { dueNow, QUICK_START } from '../today.js';
	import { areaStyle, loadToday, type TodayData } from './load.js';

	const locale = getLocale();
	const now = new Date();
	let data = $state<TodayData | null>(null);
	onMount(() => void loadToday().then((d) => (data = d)));

	const due = $derived(data ? dueNow(data.deadlines, now) : null);
	const path = (slug: string, id: string) =>
		resolve(localized(`/werkzeuge/${slug}/eintraege?eintrag=${id}`));
	const name = (slug: string) => text(getTool(slug)?.name ?? { de: slug, en: slug });
	const hour = now.getHours();
	const greeting = hour < 11 ? 'Guten Morgen' : hour < 18 ? 'Guten Tag' : 'Guten Abend';

	/** today and the six days after it, each with its deadlines; overdue ones sit on today */
	const days = $derived(
		Array.from({ length: 7 }, (_, i) => {
			const day = new Date(now);
			day.setHours(0, 0, 0, 0);
			day.setDate(day.getDate() + i);
			const end = new Date(day);
			end.setDate(end.getDate() + 1);
			const items = (data?.deadlines ?? []).filter((d) => {
				const at = Date.parse(d.dueAt);
				return (i === 0 ? true : at >= day.getTime()) && at < end.getTime();
			});
			return {
				key: day.toISOString(),
				weekday: day.toLocaleDateString('de-DE', { weekday: 'short' }),
				date: day.getDate(),
				today: i === 0,
				items,
				late: i === 0 && items.some((d) => Date.parse(d.dueAt) < now.getTime())
			};
		})
	);
</script>

<section class="pulse" aria-label="Heute">
	<div class="banner">
		<div class="hello">
			<span class="label">Heute</span>
			<strong>{greeting}.</strong>
			<span class="sub"
				>{due && due.overdue.length + due.soon.length > 0
					? `${due.overdue.length + due.soon.length} Fristen brauchen diese Woche Ihre Aufmerksamkeit.`
					: 'Diese Woche ist nichts fällig.'}</span
			>
		</div>
		<dl class="kpis">
			<div data-tone="high">
				<dt>Überfällig</dt>
				<dd>{due?.overdue.length ?? '–'}</dd>
			</div>
			<div>
				<dt>Diese Woche</dt>
				<dd>{due?.soon.length ?? '–'}</dd>
			</div>
			<div>
				<dt>Offene Vorgänge</dt>
				<dd>{data?.cases.length ?? '–'}</dd>
			</div>
			<div>
				<dt>Lücken</dt>
				<dd>{data?.gaps.length ?? '–'}</dd>
			</div>
		</dl>
	</div>

	<ol class="week" aria-label="Die nächsten sieben Tage">
		{#each days as day (day.key)}
			<li class:today={day.today} class:late={day.late}>
				<span class="wd">{day.weekday}</span>
				<span class="dn">{day.date}</span>
				<span class="dots">
					{#each day.items.slice(0, 4) as d (d.recordId + d.kind)}
						<span class="dot" style={areaStyle(d.toolSlug)} title={text(d.label)}></span>
					{/each}
				</span>
			</li>
		{/each}
	</ol>

	<div class="cols">
		<section>
			<h2><Icon name="clock" size={18} />Fällig</h2>
			{#if due}
				<ul class="cards">
					{#each [...due.overdue, ...due.soon].slice(0, 5) as d (d.recordId + d.kind)}
						<li>
							<a class="card-row" style={areaStyle(d.toolSlug)} href={path(d.toolSlug, d.recordId)}>
								<span class="ic"><Icon name={toolIcon(d.toolSlug)} size={17} /></span>
								<span class="t">
									<strong>{text(d.label)}</strong>
									<span class="m">{d.recordTitle} · {name(d.toolSlug)}</span>
								</span>
								<span class="when" class:late={Date.parse(d.dueAt) < now.getTime()}>
									{formatShortDate(d.dueAt, locale)}<small>{distance(d.dueAt, now, locale)}</small>
								</span>
							</a>
						</li>
					{/each}
				</ul>
			{/if}
		</section>
		<section>
			<h2><Icon name="list-details" size={18} />Offene Vorgänge</h2>
			{#if data}
				<ul class="cards">
					{#each data.cases.slice(0, 5) as item (item.record.id)}
						<li>
							<a
								class="card-row"
								style={areaStyle(item.record.toolSlug)}
								href={path(item.record.toolSlug, item.record.id)}
							>
								<span class="ic"><Icon name={toolIcon(item.record.toolSlug)} size={17} /></span>
								<span class="t">
									<strong>{item.record.title}</strong>
									<span class="m">{name(item.record.toolSlug)}</span>
								</span>
								{#if item.due}<span class="when">{distance(item.due, now, locale)}</span>{/if}
							</a>
						</li>
					{/each}
				</ul>
			{/if}
		</section>
	</div>

	<ul class="chips" aria-label="Neu anlegen">
		{#each QUICK_START as slug (slug)}
			<li>
				<a style={areaStyle(slug)} href={resolve(localized(`/werkzeuge/${slug}/eintraege?neu=1`))}>
					<Icon name={toolIcon(slug)} size={16} />{name(slug)}
				</a>
			</li>
		{/each}
	</ul>
</section>

<style>
	.pulse {
		margin: 0.5rem 0 2.5rem;

		& ul,
		& ol {
			padding: 0;
			list-style: none;
		}

		& h2 {
			display: flex;
			gap: 0.5rem;
			align-items: center;
			margin-bottom: 0.75rem;
			font-size: 18px;
		}
	}

	.banner {
		display: flex;
		flex-wrap: wrap;
		gap: 1.5rem 2rem;
		align-items: center;
		justify-content: space-between;
		padding: 1.6rem 1.75rem;
		color: #fff;
		background:
			radial-gradient(circle at 85% -20%, rgba(124, 58, 237, 0.55), transparent 55%),
			linear-gradient(120deg, #16294a, #1e40af 60%, #3b6ae0);
		border-radius: 16px;
		box-shadow: var(--shadow-raised);

		& .hello {
			display: grid;
			gap: 0.3rem;
		}

		& .label {
			font-family: var(--mono);
			font-size: 11.5px;
			letter-spacing: 0.08em;
			text-transform: uppercase;
			color: rgba(255, 255, 255, 0.7);
		}

		& strong {
			font-family: var(--serif);
			font-size: clamp(24px, 3vw, 32px);
			font-weight: 600;
		}

		& .sub {
			font-size: 15px;
			color: rgba(255, 255, 255, 0.85);
		}
	}

	.kpis {
		display: flex;
		flex-wrap: wrap;
		gap: 0.6rem;
		margin: 0;

		& div {
			min-width: 6.5rem;
			padding: 0.7rem 0.9rem;
			background: rgba(255, 255, 255, 0.12);
			border: 1px solid rgba(255, 255, 255, 0.18);
			border-radius: 12px;

			&[data-tone='high'] dd {
				color: #ffb4a8;
			}
		}

		& dt {
			font-size: 12px;
			color: rgba(255, 255, 255, 0.75);
		}

		& dd {
			margin: 0.1rem 0 0;
			font-family: var(--serif);
			font-size: 28px;
			font-weight: 600;
			line-height: 1.1;
		}
	}

	.week {
		display: grid;
		grid-template-columns: repeat(7, minmax(0, 1fr));
		gap: 0.5rem;
		margin: 1rem 0 1.75rem;

		& li {
			display: grid;
			justify-items: center;
			gap: 0.15rem;
			padding: 0.65rem 0.25rem 0.75rem;
			background: var(--sheet);
			border: 1px solid var(--rule2);
			border-radius: 12px;

			&.today {
				border-color: var(--primary);
				box-shadow: 0 0 0 3px var(--primary-soft);
			}

			&.late .dn {
				color: var(--risk-high);
			}
		}

		& .wd {
			font-size: 11.5px;
			text-transform: uppercase;
			color: var(--ink3);
		}

		& .dn {
			font-family: var(--serif);
			font-size: 20px;
			font-weight: 600;
		}

		& .dots {
			display: flex;
			gap: 4px;
			min-height: 9px;
		}

		& .dot {
			width: 9px;
			height: 9px;
			background: var(--area);
			border-radius: 50%;
		}
	}

	.cols {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 1.25rem;

		@media (max-width: 56rem) {
			grid-template-columns: minmax(0, 1fr);
		}
	}

	.cards {
		display: grid;
		gap: 0.6rem;
	}

	.card-row {
		display: flex;
		gap: 0.75rem;
		align-items: center;
		padding: 0.75rem 0.9rem;
		color: var(--ink);
		text-decoration: none;
		background: linear-gradient(90deg, var(--area-soft), var(--sheet) 45%);
		border: 1px solid var(--rule2);
		border-left: 4px solid var(--area);
		border-radius: 12px;
		transition: transform 0.15s ease;

		&:hover {
			transform: translateX(3px);
		}

		& .ic {
			display: inline-flex;
			flex: none;
			color: var(--area);
		}

		& .t {
			display: grid;
			flex: 1;
			min-width: 0;

			& strong {
				font-size: 14.5px;
				font-weight: 600;
			}
		}

		& .m {
			overflow: hidden;
			font-size: 12.5px;
			color: var(--ink3);
			white-space: nowrap;
			text-overflow: ellipsis;
		}

		& .when {
			display: grid;
			flex: none;
			justify-items: end;
			font-family: var(--mono);
			font-size: 12.5px;

			& small {
				font-family: var(--sans);
				color: var(--ink3);
			}

			&.late {
				color: var(--risk-high);
			}
		}
	}

	.chips {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
		margin-top: 1.75rem;

		& a {
			display: inline-flex;
			gap: 0.45rem;
			align-items: center;
			padding: 0.5rem 0.95rem;
			font-size: 14px;
			font-weight: 600;
			color: var(--area);
			text-decoration: none;
			background: var(--area-soft);
			border: 1px solid transparent;
			border-radius: 999px;
			transition: border-color 0.15s ease;

			&:hover {
				border-color: var(--area);
			}
		}
	}
</style>
