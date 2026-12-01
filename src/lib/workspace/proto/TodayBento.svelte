<!--
	@component
	PROTOTYPE (variant A, "Bento"): "Heute" in the language of the tools page.
	A large blue tile with what is due next, four figure tiles beside it, open
	cases as coloured cards and the quick start as situation cards.
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import { formatShortDate } from '#lib/i18n/date.js';
	import { localized } from '#lib/i18n/links.js';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import { distance } from '#lib/records/distance.js';
	import { stateLabel } from '#lib/records/format.js';
	import { text } from '#lib/tools/i18n.js';
	import { toolIcon } from '#lib/tools/icons.js';
	import { getRecordTool, getTool } from '#lib/tools/registry.js';
	import Icon from '#lib/ui/Icon.svelte';
	import type { IconName } from '#lib/ui/icons.js';
	import { dueNow, QUICK_START } from '../today.js';
	import { areaStyle, loadToday, type TodayData } from './load.js';

	const locale = getLocale();
	const now = new Date();
	let data = $state<TodayData | null>(null);
	onMount(() => void loadToday().then((d) => (data = d)));

	const due = $derived(data ? dueNow(data.deadlines, now) : null);
	const next = $derived(due ? ([...due.overdue, ...due.soon][0] ?? null) : null);
	const path = (slug: string, id: string) =>
		resolve(localized(`/werkzeuge/${slug}/eintraege?eintrag=${id}`));
	const name = (slug: string) => text(getTool(slug)?.name ?? { de: slug, en: slug });

	type Figure = { label: string; value: number; icon: IconName; tone: string; href: string };
	const figures = $derived<Figure[]>(
		data && due
			? [
					{
						label: 'Überfällig',
						value: due.overdue.length,
						icon: 'alert-triangle',
						tone: 'high',
						href: resolve(localized('/fristen'))
					},
					{
						label: 'Diese Woche',
						value: due.soon.length,
						icon: 'clock',
						tone: 'mid',
						href: resolve(localized('/fristen'))
					},
					{
						label: 'Offene Vorgänge',
						value: data.cases.length,
						icon: 'list-details',
						tone: 'blue',
						href: resolve(localized('/werkzeuge'))
					},
					{
						label: 'Lücken',
						value: data.gaps.length,
						icon: 'target',
						tone: 'orange',
						href: resolve(localized('/berichte'))
					}
				]
			: []
	);
</script>

<section class="bento-today" aria-label="Heute">
	<div class="top">
		<a
			class="next"
			href={next ? path(next.toolSlug, next.recordId) : resolve(localized('/fristen'))}
		>
			<span class="label">Als Nächstes</span>
			{#if next}
				<span class="icon"><Icon name={toolIcon(next.toolSlug)} size={26} /></span>
				<span class="text">
					<strong>{text(next.label)}</strong>
					<span class="meta">{next.recordTitle} · {name(next.toolSlug)}</span>
				</span>
				<span class="when">
					<span class="date">{formatShortDate(next.dueAt, locale)}</span>
					<span class="pill">{distance(next.dueAt, now, locale)}</span>
				</span>
			{:else}
				<span class="text"><strong>Nichts fällig diese Woche.</strong></span>
			{/if}
		</a>
		<ul class="figures">
			{#each figures as figure (figure.label)}
				<li>
					<a class="figure" data-tone={figure.tone} href={figure.href}>
						<span class="ficon"><Icon name={figure.icon} size={18} /></span>
						<span class="value">{figure.value}</span>
						<span class="flabel">{figure.label}</span>
					</a>
				</li>
			{/each}
		</ul>
	</div>

	{#if data && data.cases.length > 0}
		<h2>Offene Vorgänge</h2>
		<ul class="cases">
			{#each data.cases.slice(0, 6) as item (item.record.id)}
				{@const tool = getRecordTool(item.record.toolSlug)}
				<li>
					<a
						class="case"
						style={areaStyle(item.record.toolSlug)}
						href={path(item.record.toolSlug, item.record.id)}
					>
						<span class="cicon"><Icon name={toolIcon(item.record.toolSlug)} size={18} /></span>
						<span class="ctext">
							<strong>{item.record.title}</strong>
							<span class="meta"
								>{name(item.record.toolSlug)}{#if tool}
									· {stateLabel(tool.definition, item.record.state, locale)}{/if}</span
							>
						</span>
						{#if item.due}<span class="due">{distance(item.due, now, locale)}</span>{/if}
					</a>
				</li>
			{/each}
		</ul>
	{/if}

	<h2>Neu anlegen</h2>
	<ul class="quick">
		{#each QUICK_START as slug (slug)}
			<li>
				<a
					class="q"
					style={areaStyle(slug)}
					href={resolve(localized(`/werkzeuge/${slug}/eintraege?neu=1`))}
				>
					<span class="cicon"><Icon name={toolIcon(slug)} size={18} /></span>
					<strong>{name(slug)}</strong>
				</a>
			</li>
		{/each}
	</ul>
</section>

<style>
	.bento-today {
		margin: 0.5rem 0 2.5rem;

		& h2 {
			margin: 1.75rem 0 0.85rem;
			font-size: 20px;
		}

		& ul {
			padding: 0;
			list-style: none;
		}
	}

	.top {
		display: grid;
		grid-template-columns: minmax(0, 1.35fr) minmax(0, 1fr);
		gap: 0.875rem;

		@media (max-width: 56rem) {
			grid-template-columns: minmax(0, 1fr);
		}
	}

	.next {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr);
		grid-template-rows: auto 1fr auto;
		gap: 0.9rem 1rem;
		min-height: 13rem;
		padding: 1.4rem 1.5rem;
		color: #fff;
		text-decoration: none;
		background: linear-gradient(135deg, #1e40af, #3b6ae0);
		border-radius: var(--radius-card);
		box-shadow: var(--shadow-raised);
		transition: transform 0.15s ease;

		&:hover {
			transform: translateY(-2px);
		}

		& .label {
			grid-column: 1 / -1;
			font-family: var(--mono);
			font-size: 11.5px;
			letter-spacing: 0.08em;
			text-transform: uppercase;
			color: rgba(255, 255, 255, 0.75);
		}

		& .icon {
			display: inline-flex;
			align-items: center;
			justify-content: center;
			width: 3.25rem;
			height: 3.25rem;
			background: rgba(255, 255, 255, 0.16);
			border-radius: 14px;
		}

		& .text {
			display: grid;
			gap: 0.35rem;
			align-content: center;

			& strong {
				font-size: clamp(19px, 2vw, 24px);
				line-height: 1.25;
			}

			& .meta {
				font-size: 14px;
				color: rgba(255, 255, 255, 0.85);
			}
		}

		& .when {
			grid-column: 1 / -1;
			display: flex;
			gap: 0.75rem;
			align-items: center;
			font-family: var(--mono);
			font-size: 13px;

			& .pill {
				padding: 0.2rem 0.6rem;
				font-family: var(--sans);
				font-weight: 600;
				color: #1e3a8a;
				background: #fff;
				border-radius: 999px;
			}
		}
	}

	.figures {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 0.875rem;
	}

	.figure {
		--tone: var(--primary);
		--tone-soft: var(--primary-soft);

		display: grid;
		grid-template-columns: auto 1fr;
		align-items: center;
		gap: 0.2rem 0.75rem;
		height: 100%;
		padding: 1rem 1.1rem;
		color: var(--ink);
		text-decoration: none;
		background: var(--sheet);
		border: 1px solid var(--rule2);
		border-radius: var(--radius-card);
		box-shadow: var(--shadow-raised);
		transition:
			transform 0.15s ease,
			border-color 0.15s ease;

		&[data-tone='high'] {
			--tone: var(--risk-high);
			--tone-soft: var(--risk-high-soft);
		}

		&[data-tone='mid'] {
			--tone: var(--risk-mid-ink);
			--tone-soft: var(--risk-mid-soft);
		}

		&[data-tone='orange'] {
			--tone: var(--area-audit);
			--tone-soft: var(--area-audit-soft);
		}

		&:hover {
			border-color: var(--tone);
			transform: translateY(-2px);
		}

		& .ficon {
			grid-row: span 2;
			display: inline-flex;
			align-items: center;
			justify-content: center;
			width: 2.5rem;
			height: 2.5rem;
			color: var(--tone);
			background: var(--tone-soft);
			border-radius: 10px;
		}

		& .value {
			font-family: var(--serif);
			font-size: 30px;
			font-weight: 600;
			line-height: 1;
			color: var(--tone);
		}

		& .flabel {
			font-size: 13px;
			color: var(--ink2);
		}
	}

	.cases,
	.quick {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 17rem), 1fr));
		gap: 0.75rem;
	}

	.case,
	.q {
		display: flex;
		gap: 0.8rem;
		align-items: center;
		height: 100%;
		padding: 0.85rem 1rem;
		color: var(--ink);
		text-decoration: none;
		background: var(--sheet);
		border: 1px solid var(--rule2);
		border-left: 4px solid var(--area);
		border-radius: var(--radius-card);
		transition:
			transform 0.15s ease,
			box-shadow 0.15s ease;

		&:hover {
			box-shadow: var(--shadow-float);
			transform: translateY(-2px);
		}

		& .cicon {
			display: inline-flex;
			flex: none;
			align-items: center;
			justify-content: center;
			width: 2.25rem;
			height: 2.25rem;
			color: var(--area);
			background: var(--area-soft);
			border-radius: 9px;
		}

		& strong {
			font-size: 14.5px;
			font-weight: 600;
			line-height: 1.3;
		}
	}

	.q {
		border-left-width: 1px;
	}

	.ctext {
		display: grid;
		flex: 1;
		gap: 0.15rem;
		min-width: 0;

		& .meta {
			font-size: 12.5px;
			color: var(--ink3);
		}
	}

	.due {
		flex: none;
		padding: 0.15rem 0.55rem;
		font-size: 12px;
		font-weight: 600;
		color: var(--area);
		background: var(--area-soft);
		border-radius: 999px;
	}
</style>
