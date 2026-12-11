<script lang="ts">
	import { afterNavigate } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { localized } from '#lib/i18n/links.js';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import { lawById } from '#lib/normen/laws.js';
	import AskCard from '#lib/normen/ui/AskCard.svelte';
	import { search, type SearchHit } from '#lib/normen/search.js';
	import { DOCUMENTS, STATUTE_SOURCES, type SourceGroup } from '#lib/normen/sources.js';
	import type { SearchEntry } from '#lib/server/normen.js';
	import { text } from '#lib/tools/i18n.js';
	import Icon from '#lib/ui/Icon.svelte';
	import PageHero from '#lib/ui/PageHero.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	/** public sources the tools cite, linked at their publisher */
	const SOURCE_GROUPS: { group: SourceGroup; title: () => string }[] = [
		{ group: 'statute', title: m.normen_sources_statute },
		{ group: 'authority', title: m.normen_sources_authority },
		{ group: 'bsi', title: m.normen_sources_bsi },
		{ group: 'eu', title: m.normen_sources_eu },
		{ group: 'court', title: m.normen_sources_court }
	];
	const SOURCES = [...STATUTE_SOURCES, ...DOCUMENTS];

	const LIMIT = 50;
	const lang = getLocale() === 'en' ? 'en' : 'de';
	let query = $state('');
	let index = $state<SearchEntry[] | null>(null);
	let loading = $state(false);

	const hits = $derived<SearchHit[]>(index && query.trim().length >= 2 ? search(index, query) : []);

	// a search handed over in the address (e.g. from the command palette) fills the field
	afterNavigate(({ to }) => {
		const handed = to?.url.searchParams.get('q');
		if (handed) {
			query = handed;
			void ensureIndex();
		}
	});

	/** loads the index once, when the user starts typing */
	async function ensureIndex() {
		if (index || loading) return;
		loading = true;
		const response = await fetch(resolve('/normen/suche/[lang].json', { lang }));
		index = (await response.json()) as SearchEntry[];
		loading = false;
	}
</script>

<svelte:head>
	<title>{m.nav_norms()} — Daily</title>
	<meta name="description" content={m.normen_intro()} />
</svelte:head>

<PageHero
	area="normen"
	icon="scale"
	eyebrow={m.normen_eyebrow()}
	title={m.nav_norms()}
	intro={m.normen_intro()}
/>

<section class="search">
	<div class="field">
		<label for="normen-search">{m.normen_search()}</label>
		<input
			id="normen-search"
			type="search"
			bind:value={query}
			onfocus={ensureIndex}
			oninput={ensureIndex}
			placeholder={m.normen_search_placeholder()}
			autocomplete="off"
		/>
		{#if loading}
			<p class="status">{m.normen_loading()}</p>
		{:else if index && query.trim().length >= 2}
			<p class="status" aria-live="polite">
				{hits.length === 0 ? m.normen_no_results() : m.normen_results({ count: hits.length })}
			</p>
		{/if}
	</div>
	{#if !loading && index && query.trim().length >= 2}
		{#if hits.length > 0}
			<ol class="hits">
				{#each hits.slice(0, LIMIT) as hit (hit.entry.law + hit.entry.id)}
					<li>
						<a href={resolve(localized(`/normen/${hit.entry.law}/${hit.entry.id}`))}>
							<span class="ref">{hit.entry.label} {lawById(hit.entry.law)?.law}</span>
							{hit.entry.title}
						</a>
						<p class="snippet">{hit.snippet}</p>
					</li>
				{/each}
			</ol>
		{/if}
		{#if hits.length > LIMIT}<p class="status more">{m.normen_more({ count: LIMIT })}</p>{/if}
	{/if}
	{#if data.aiAsk}<AskCard />{/if}
</section>

<ol class="laws">
	{#each data.laws as law (law.id)}
		<li style="--law: var(--law-{law.id}, var(--page-normen))">
			<a class="name" href={resolve(localized(`/normen/${law.id}`))}>{law.law}</a>
			<span class="full">{text(law.name)}</span>
			<span class="count">{m.normen_provisions({ count: law.count })}</span>
		</li>
	{/each}
</ol>

<section class="sources" aria-labelledby="sources-title">
	<h2 id="sources-title">{m.normen_sources_title()}</h2>
	<p class="intro">{m.normen_sources_intro()}</p>
	{#each SOURCE_GROUPS as { group, title } (group)}
		<h3>{title()}</h3>
		<ul>
			{#each SOURCES.filter((source) => source.group === group) as source (source.url)}
				<li>
					<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- the publisher's own site -->
					<a href={source.url} target="_blank" rel="noopener noreferrer"
						><span class="abbr">{source.law}</span>
						<span class="title">{text(source.title)}</span><Icon
							name="external-link"
							size={13}
						/></a
					>
				</li>
			{/each}
		</ul>
	{/each}
</section>

<style>
	/* plain rows, like a bibliography: the abbreviation, then the title */
	.sources {
		max-width: calc(var(--measure) + 12rem);
		margin-top: 3rem;

		& h2 {
			font-size: 19px;
		}

		& .intro {
			max-width: var(--measure);
			margin-top: 0.4rem;
			font-size: 14px;
			color: var(--ink2);
		}

		& h3 {
			margin-top: 1.5rem;
			font-size: 13px;
			font-family: var(--sans);
			font-weight: 600;
			letter-spacing: 0.04em;
			text-transform: uppercase;
			color: var(--ink3);
		}

		& ul {
			list-style: none;
			margin-top: 0.35rem;
		}

		& li + li {
			border-top: 1px solid var(--rule2);
		}

		& a {
			display: grid;
			grid-template-columns: 7.5rem minmax(0, 1fr) auto;
			align-items: baseline;
			gap: 0 1rem;
			padding: 0.5rem 0;
			font-size: 14px;
			color: var(--ink);
			text-decoration: none;

			@media (max-width: 40rem) {
				grid-template-columns: minmax(0, 1fr) auto;

				& .abbr {
					grid-column: 1 / -1;
				}
			}

			& .abbr {
				font-family: var(--mono);
				font-size: 12px;
				color: var(--ink3);
			}

			& :global(svg) {
				color: var(--ink3);
			}

			&:hover .title {
				color: var(--navy);
				text-decoration: underline;
			}
		}
	}

	.status {
		font-size: 13px;
		color: var(--ink3);
	}

	.search {
		max-width: calc(var(--measure) + 3rem);

		& .field {
			& label {
				display: block;
				font-family: var(--serif);
				font-size: 19px;
				font-weight: 600;
			}

			/* a soft rounded field in the page colour, white once focused */
			& input {
				width: 100%;
				min-height: 3.1rem;
				margin-top: 0.6rem;
				padding-inline: 1.1rem;
				font-size: 16px;
				background: color-mix(in srgb, var(--page-normen-tint) 7%, var(--sheet));
				border-color: transparent;
				border-radius: 999px;

				&:focus {
					background: var(--sheet);
					border-color: var(--page-normen);
					box-shadow: 0 0 0 4px color-mix(in srgb, var(--page-normen-tint) 18%, transparent);
				}
			}

			& .status {
				margin-top: 0.6rem;
			}
		}

		& .more {
			margin-top: 0.75rem;
		}

		/* the hits as rows in one raised list, like the records */
		& .hits {
			list-style: none;
			margin-top: 1rem;
			overflow: hidden;
			background: var(--sheet);
			border: 1px solid var(--rule2);
			border-radius: var(--radius-card);
			box-shadow: var(--shadow-raised);

			& li {
				position: relative;
				padding: 0.85rem 1.25rem;
				transition: background-color 0.12s ease;

				& + li {
					border-top: 1px solid var(--rule2);
				}

				&:hover {
					background: var(--navy-soft);
				}
			}

			& a {
				font-family: var(--serif);
				font-size: 16px;
				font-weight: 600;
				color: var(--ink);

				/* the whole row opens the provision */
				&::after {
					content: '';
					position: absolute;
					inset: 0;
				}

				& .ref {
					display: block;
					font-family: var(--mono);
					font-size: 12px;
					font-weight: 500;
					color: var(--navy);
				}
			}

			& .snippet {
				margin-top: 0.25rem;
				font-size: 14px;
				color: var(--ink2);
				overflow-wrap: anywhere;
			}
		}
	}

	/* the laws as rows without a box: the short name in its own colour, tinting on hover */
	.laws {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 0.25rem;
		list-style: none;
		margin-top: 1.5rem;

		& li {
			position: relative;
			display: grid;
			grid-template-columns: 7.5rem minmax(0, 1fr) auto;
			align-items: center;
			gap: 0.25rem 1.25rem;
			padding: 0.8rem 1rem;
			border-radius: 16px;
			transition: background-color 0.15s ease;

			@media (max-width: 40rem) {
				grid-template-columns: minmax(0, 1fr);
				justify-items: start;
			}

			&:hover {
				background: var(--sheet);
			}

			&:has(.name:focus-visible) {
				outline: 2px solid var(--navy);
				outline-offset: 2px;
			}

			& .name {
				justify-self: start;
				padding: 0.2rem 0.75rem;
				font-size: 15px;
				font-weight: 700;
				color: var(--law);
				white-space: nowrap;
				background: color-mix(in srgb, var(--law) 12%, transparent);
				border-radius: 999px;

				&:hover {
					text-decoration: none;
				}

				&:focus-visible {
					outline: none;
				}

				/* the whole row opens the law */
				&::after {
					content: '';
					position: absolute;
					inset: 0;
					border-radius: 16px;
				}
			}

			& .full {
				font-family: var(--serif);
				font-size: 17px;
				line-height: 1.35;
				color: var(--ink);
			}

			& .count {
				font-size: 12.5px;
				color: var(--ink3);
				white-space: nowrap;
			}
		}
	}
</style>
