<!--
	@component
	Records of other tools that point to this one, e.g. the findings of an
	audit, grouped by tool and linked; below them, the tools whose new entry
	can start from this one, already pointing to it.
-->
<script lang="ts">
	import { resolve } from '$app/paths';
	import type { RoutePath } from '#lib/i18n/links.js';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import { m } from '#lib/paraglide/messages.js';
	import { text } from '#lib/tools/i18n.js';
	import { stateLabel } from '../format.js';
	import type { Localized } from '#lib/tools/types.js';
	import type { Backlinks } from '../links.js';

	let {
		backlinks,
		hrefFor,
		follows = []
	}: {
		backlinks: Backlinks;
		/** route path to a record of a tool; resolved here */
		hrefFor: (tool: string, id: string) => RoutePath;
		/** new entries that can start from this one: tool name and route path */
		follows?: { name: Localized; href: RoutePath }[];
	} = $props();

	const locale = getLocale();
</script>

<section class="links card">
	<h2 class="eyebrow">{m.records_links()}</h2>
	{#each backlinks as group (group.tool.manifest.slug)}
		<h3>{text(group.tool.manifest.name)}</h3>
		<ul>
			{#each group.records as record (record.id)}
				<li>
					<a href={resolve(hrefFor(group.tool.manifest.slug, record.id))}>{record.title}</a>
					{#if group.tool.definition.workflow}
						<span class="state badge navy"
							>{stateLabel(group.tool.definition, record.state, locale)}</span
						>
					{/if}
				</li>
			{/each}
		</ul>
	{/each}
	{#if follows.length > 0}
		<div class="follows">
			<span id="follows-label">{m.records_follows()}</span>
			<ul aria-labelledby="follows-label">
				{#each follows as follow (follow.href)}
					<li><a href={resolve(follow.href)}>{text(follow.name)}</a></li>
				{/each}
			</ul>
		</div>
	{/if}
</section>

<style>
	.links {
		margin-top: 1.5rem;

		& h3 {
			margin-top: 0.9rem;
			font-size: 16px;
		}

		& ul {
			list-style: none;
			margin-top: 0.4rem;
		}

		& li {
			display: flex;
			flex-wrap: wrap;
			gap: 0.25rem 1rem;
			align-items: center;
			justify-content: space-between;
			min-height: 44px;
			padding: 0.45rem 0;
			font-size: 15px;
			font-weight: 500;
			overflow-wrap: anywhere;
			border-bottom: 1px solid var(--rule2);

			&:last-child {
				border-bottom: 0;
			}
		}

		& .follows {
			margin-top: 1rem;
			color: var(--ink2);
			font-size: 15px;

			& ul {
				display: flex;
				flex-wrap: wrap;
				gap: 0 1.25rem;
				margin-top: 0.25rem;
			}

			& li {
				min-height: 44px;
				padding: 0;
				border-bottom: 0;
			}
		}

		@media print {
			box-shadow: none;
		}
	}
</style>
