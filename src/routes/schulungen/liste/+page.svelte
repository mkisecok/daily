<script lang="ts">
	import { resolve } from '$app/paths';
	import { formatShortDate } from '#lib/i18n/date.js';
	import { localized } from '#lib/i18n/links.js';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import { text } from '#lib/tools/i18n.js';
	import { sessionFacts } from '#lib/tools/schulungen-overview.js';
	import Icon from '#lib/ui/Icon.svelte';
	import PageHeader from '#lib/ui/PageHeader.svelte';
	import PrintDocument from '#lib/ui/PrintDocument.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	/** empty rows to sign; a longer session prints a second sheet */
	const ROWS = 20;

	const locale = getLocale();
	const session = $derived(data.session);
	const trail = [{ label: m.nav_trainings(), path: localized('/schulungen') }];
	const overviewHref = resolve(localized('/schulungen'));

	const when = $derived.by(() => {
		if (!session) return '';
		const { datum, uhrzeit } = session.record.data;
		const day = typeof datum === 'string' && datum ? formatShortDate(datum, locale) : '—';
		return typeof uhrzeit === 'string' && uhrzeit ? `${day}, ${uhrzeit}` : day;
	});
	const modules = $derived(
		session?.modules
			.map(
				({ manifest, lesson }) =>
					`${text(manifest.name)} (${m.trainings_version({ version: String(lesson.version) })})`
			)
			.join('; ') ?? ''
	);
	const rows = $derived(
		session
			? [
					...(data.organisation
						? [{ label: m.print_organisation(), value: data.organisation.name }]
						: []),
					{ label: m.list_date(), value: when },
					...(sessionFacts(session.record, locale).form
						? [{ label: m.plan_form(), value: sessionFacts(session.record, locale).form ?? '' }]
						: []),
					{ label: m.list_modules(), value: modules },
					{ label: m.list_department(), value: session.bereich || m.plan_all() }
				]
			: []
	);
</script>

<svelte:head>
	<title>{m.list_title()} — Daily</title>
</svelte:head>

{#if session}
	<PageHeader title={session.record.title} {trail}>
		{#snippet actions()}
			<button type="button" class="no-print" onclick={() => window.print()}>
				<Icon name="printer" size={16} />{m.list_print()}
			</button>
		{/snippet}
	</PageHeader>

	<PrintDocument kind={m.list_kind()} title={session.record.title} {rows} />

	<section class="sheet">
		<dl class="facts no-print">
			{#each rows as row (row.label)}
				<div>
					<dt>{row.label}</dt>
					<dd>{row.value}</dd>
				</div>
			{/each}
		</dl>
		<p class="intro">{m.list_intro()}</p>
		<table>
			<thead>
				<tr>
					<th scope="col" class="n">#</th>
					<th scope="col">{m.list_name()}</th>
					<th scope="col">{m.list_department()}</th>
					<th scope="col">{m.list_signature()}</th>
				</tr>
			</thead>
			<tbody>
				{#each Array.from({ length: ROWS }, (_, i) => i + 1) as n (n)}
					<tr>
						<td class="n">{n}</td>
						<td></td>
						<td>{session.bereich}</td>
						<td></td>
					</tr>
				{/each}
			</tbody>
		</table>
	</section>
{:else if data.session === null}
	<p class="missing">{m.session_not_found()} <a href={overviewHref}>{m.nav_trainings()}</a></p>
{/if}

<style>
	.facts {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem 2rem;
		margin: 1rem 0 0;

		& dt {
			font-size: 13px;
			font-weight: 600;
			color: var(--ink3);
		}
	}

	.intro {
		margin: 1.25rem 0 0.75rem;
		font-size: 14px;
		color: var(--ink2);
	}

	table {
		width: 100%;
		border-collapse: collapse;

		& th {
			padding: 0.4rem 0.5rem;
			font-size: 13px;
			text-align: left;
			color: var(--ink3);
			border-bottom: 1px solid var(--ink3);
		}

		& td {
			height: 2.4rem;
			padding: 0 0.5rem;
			border-bottom: 1px solid var(--rule);
		}

		& .n {
			width: 2.5rem;
			font-variant-numeric: tabular-nums;
			color: var(--ink3);
		}

		/* name, department, signature: room to write by hand */
		& th:nth-child(2) {
			width: 35%;
		}

		& th:nth-child(3) {
			width: 22%;
		}
	}

	.missing {
		padding: 2rem 0;
		color: var(--ink2);
	}
</style>
