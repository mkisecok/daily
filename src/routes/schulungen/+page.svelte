<script lang="ts">
	import { resolve } from '$app/paths';
	import { formatShortDate } from '#lib/i18n/date.js';
	import { localized } from '#lib/i18n/links.js';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import type { StoredRecord } from '#lib/records/types.js';
	import { cite, text } from '#lib/tools/i18n.js';
	import { lessonTools } from '#lib/tools/lesson-tools.js';
	import { HELD_SHOWN, lacksEvidence, sessionFacts } from '#lib/tools/schulungen-overview.js';
	import Icon from '#lib/ui/Icon.svelte';
	import PageHero from '#lib/ui/PageHero.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const locale = getLocale();
	const REGISTER = '/werkzeuge/schulungsnachweis/eintraege';

	const entryHref = (record: StoredRecord) =>
		resolve(localized(`${REGISTER}?eintrag=${record.id}`));
	const newHref = resolve(localized(`${REGISTER}?neu=1`));
	const planHref = resolve(localized('/schulungen/planen'));
	const sessionHref = (page: 'vortrag' | 'liste', record: StoredRecord) =>
		resolve(localized(`/schulungen/${page}?schulung=${record.id}`));
	const allHref = resolve(localized(REGISTER));
	const moduleHref = (slug: string) => resolve(localized(`/schulungen/modul/${slug}`));
	const presentHref = (slug: string) => resolve(localized(`/werkzeuge/${slug}/vortrag`));

	const due = $derived(data.overview?.due ?? []);
	const planned = $derived(data.overview?.planned ?? []);
	const held = $derived(data.overview?.held.slice(0, HELD_SHOWN) ?? []);
	/** held sessions only; planned ones have their own section */
	const heldCount = $derived(data.overview?.held.length ?? 0);
	/** held sessions whose repetition is due, marked in their row */
	const repeat = $derived(
		new Set(due.flatMap((item) => (item.kind === 'wiederholung' ? [item.record.id] : [])))
	);

	/** a session's department when it has one, else its title */
	const sessionName = (record: StoredRecord) =>
		typeof record.data.bereich === 'string' && record.data.bereich.trim()
			? record.data.bereich.trim()
			: record.title;
	const day = (record: StoredRecord) =>
		typeof record.data.datum === 'string' && record.data.datum
			? formatShortDate(record.data.datum, locale)
			: '—';
</script>

<svelte:head>
	<title>{m.nav_trainings()} — Daily</title>
</svelte:head>

{#snippet actions()}
	{#if data.withRecords}
		<a class="button" href={planHref}><Icon name="plus" size={16} />{m.plan_title()}</a>
		<a class="button quiet" href={newHref}>{m.trainings_add()}</a>
	{/if}
{/snippet}

<PageHero
	area="schulungen"
	icon="school"
	eyebrow={m.trainings_eyebrow()}
	title={m.nav_trainings()}
	intro={m.trainings_intro()}
	{actions}
/>

{#snippet row(record: StoredRecord, kind: 'planned' | 'held')}
	{@const facts = sessionFacts(record, locale)}
	<li>
		<span class="date">
			{day(record)}
			{#if kind === 'planned' && typeof record.data.uhrzeit === 'string' && record.data.uhrzeit}
				<small>{record.data.uhrzeit}</small>
			{/if}
		</span>
		<div class="what">
			<a class="title" href={entryHref(record)}>{record.title}</a>
			<p class="facts">
				{[facts.form, facts.people ? m.trainings_people({ count: String(facts.people) }) : null]
					.filter(Boolean)
					.join(' · ')}
				{#each facts.topics as topic (topic)}
					<span class="pill">{topic}</span>
				{/each}
			</p>
		</div>
		{#if kind === 'planned'}
			<span class="state actions">
				<a class="button quiet" href={sessionHref('vortrag', record)}
					><Icon name="player-play" size={14} />{m.session_present()}</a
				>
				<a class="button quiet" href={sessionHref('liste', record)}>{m.session_list()}</a>
			</span>
		{:else}
			<span class="state">
				{#if repeat.has(record.id)}
					<span class="pill late">{m.trainings_repeat_due()}</span>
				{:else if lacksEvidence(record)}
					<span class="missing">{m.trainings_no_evidence()}</span>
				{/if}
			</span>
		{/if}
	</li>
{/snippet}

{#if due.length > 0}
	<section class="due" aria-labelledby="trainings-due">
		<h2 id="trainings-due" class="visually-hidden">{m.trainings_due()}</h2>
		{#each due as item (item.kind === 'wiederholung' ? item.record.id : item.department)}
			{#if item.kind === 'wiederholung'}
				{@const params = {
					name: sessionName(item.record),
					date: formatShortDate(item.dueAt, locale)
				}}
				<p>
					{Date.parse(item.dueAt) < Date.now()
						? m.trainings_due_overdue(params)
						: m.trainings_due_soon(params)}
					<a href={entryHref(item.record)}>{m.records_open()}</a>
				</p>
			{:else}
				<p>
					{item.systems === 1
						? m.trainings_due_ai_one({ department: item.department })
						: m.trainings_due_ai({ department: item.department, count: String(item.systems) })}
					<a href={moduleHref('schulung-ki')}>{m.trainings_ai_module()}</a>
				</p>
			{/if}
		{/each}
	</section>
{/if}

{#if data.withRecords}
	{#if planned.length > 0}
		<section aria-labelledby="trainings-planned">
			<h2 id="trainings-planned">{m.trainings_planned()}</h2>
			<p class="sub">{m.trainings_planned_sub()}</p>
			<ul class="rows">
				{#each planned as record (record.id)}
					{@render row(record, 'planned')}
				{/each}
			</ul>
		</section>
	{/if}

	<section aria-labelledby="trainings-held">
		<h2 id="trainings-held">{m.trainings_held()}</h2>
		<p class="sub">{m.trainings_held_sub()}</p>
		{#if held.length > 0}
			<ul class="rows">
				{#each held as record (record.id)}
					{@render row(record, 'held')}
				{/each}
			</ul>
		{:else}
			<p class="empty">{m.trainings_held_none()}</p>
		{/if}
		{#if heldCount > 0}
			<a class="more" href={allHref}>{m.trainings_all({ count: String(heldCount) })}</a>
		{/if}
	</section>
{:else}
	<p class="sub">{m.trainings_records_login()}</p>
{/if}

<section aria-labelledby="trainings-modules">
	<h2 id="trainings-modules">{m.trainings_modules()}</h2>
	<p class="sub">{m.trainings_modules_sub()}</p>
	<ul class="rows modules">
		{#each lessonTools as { manifest, lesson } (manifest.slug)}
			<li>
				<div class="what">
					<a class="title name" href={moduleHref(manifest.slug)}>{text(manifest.name)}</a>
					<p class="facts">
						{text(lesson.audience)} · {m.lesson_minutes({ minutes: String(lesson.minutes) })} ·
						{m.trainings_version({ version: String(lesson.version) })}
					</p>
					<p class="law">{manifest.legalBasis.map(cite).join(' · ')}</p>
				</div>
				<a class="button quiet" href={presentHref(manifest.slug)}>
					<Icon name="player-play" size={16} />{m.lesson_present()}
				</a>
			</li>
		{/each}
	</ul>
</section>

<style>
	section {
		margin-top: 2.25rem;

		& > h2 {
			font-size: 20px;
		}
	}

	.sub {
		margin: 0.15rem 0 0.75rem;
		font-size: 14px;
		color: var(--ink3);
	}

	/* what needs doing: plain sentences on a soft tint, no counts */
	.due {
		margin-top: 1.5rem;
		padding: 0.9rem 1.1rem;
		max-width: var(--measure);
		background: var(--risk-mid-soft);
		border-radius: var(--radius);
		font-size: 14.5px;
		color: var(--ink2);

		& p + p {
			margin-top: 0.4rem;
		}

		& a {
			margin-left: 0.25rem;
			color: var(--ink);
			text-decoration: underline dotted;
		}
	}

	.rows {
		margin: 0;
		padding: 0;
		list-style: none;
		border-top: 1px solid var(--rule2);

		& li {
			display: grid;
			grid-template-columns: 7rem minmax(0, 1fr) auto;
			gap: 0.25rem 1.4rem;
			align-items: center;
			padding: 0.85rem 0.5rem;
			border-bottom: 1px solid var(--rule2);
		}

		&.modules li {
			grid-template-columns: minmax(0, 1fr) auto;
		}

		& .date {
			font-family: var(--mono);
			font-size: 13.5px;
			font-variant-numeric: tabular-nums;
			color: var(--ink2);

			& small {
				display: block;
				font-size: 12px;
				color: var(--ink3);
			}
		}

		& .what {
			min-width: 0;
		}

		& .title {
			font-weight: 600;
			color: var(--ink);
			text-decoration: none;

			&:hover {
				text-decoration: underline;
			}
		}

		& .name {
			font-family: var(--serif);
			font-size: 18px;
		}

		& .facts {
			display: flex;
			flex-wrap: wrap;
			align-items: center;
			gap: 0.3rem;
			margin-top: 0.15rem;
			font-size: 13.5px;
			color: var(--ink3);
		}

		& .law {
			margin-top: 0.2rem;
			font-family: var(--mono);
			font-size: 12px;
			color: var(--ink3);
		}

		& .state {
			justify-self: end;
		}

		& .actions {
			display: flex;
			gap: 0.4rem;
		}
	}

	.pill {
		padding: 0.25rem 0.5rem;
		font-size: 12px;
		line-height: 1;
		color: var(--page-schulungen);
		background: var(--area-schulung-soft);
		border-radius: 999px;

		&.late {
			font-weight: 600;
			color: var(--wax);
			background: var(--wax-soft);
		}
	}

	.missing {
		font-size: 13px;
		color: var(--risk-mid-ink);
	}

	.empty {
		padding: 0.85rem 0.5rem;
		font-size: 14px;
		color: var(--ink3);
		border-top: 1px solid var(--rule2);
	}

	.more {
		display: inline-block;
		margin-top: 0.6rem;
		font-size: 14px;
		color: var(--ink2);
	}

	/* a phone stacks date, session and state */
	@media (max-width: 40rem) {
		.rows li {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
