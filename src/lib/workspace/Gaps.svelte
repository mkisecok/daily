<!--
	@component
	Gaps between registers, such as a processor named in the record of
	processing without a check of its contract: each with the entry it is
	about, the provision behind it and a link that starts the missing entry,
	already pointing to the one it belongs to. The link is left out on paper.
-->
<script lang="ts">
	import { resolve } from '$app/paths';
	import { localized } from '#lib/i18n/links.js';
	import { m } from '#lib/paraglide/messages.js';
	import Citation from '#lib/tools/_shared/Citation.svelte';
	import { text } from '#lib/tools/i18n.js';
	import { getTool } from '#lib/tools/registry.js';
	import type { Gap } from './gaps.js';

	let { gaps, limit = Infinity }: { gaps: Gap[]; limit?: number } = $props();

	const toolName = (slug: string) => {
		const tool = getTool(slug);
		return tool ? text(tool.name) : slug;
	};
	const fixPath = (gap: Gap) =>
		localized(
			`/werkzeuge/${gap.fix.tool}/eintraege?neu=1${
				gap.fix.field && gap.record ? `&bezug=${gap.fix.field}:${gap.record.id}` : ''
			}`
		);
</script>

<ul class="gaps">
	{#each gaps.slice(0, limit) as gap (gap.id)}
		<li>
			<p class="where">
				{#if gap.record}
					<a
						href={resolve(
							localized(`/werkzeuge/${gap.record.toolSlug}/eintraege?eintrag=${gap.record.id}`)
						)}>{gap.record.title}</a
					>
					<span class="tool">{toolName(gap.record.toolSlug)}</span>
				{:else}
					<strong>{m.gaps_organisation()}</strong>
				{/if}
			</p>
			<p class="what">{text(gap.text)} <Citation basis={gap.cite} /></p>
			<a class="button quiet fix no-print" href={resolve(fixPath(gap))}
				>{m.gaps_fix({ tool: toolName(gap.fix.tool) })}</a
			>
		</li>
	{/each}
</ul>
{#if gaps.length > limit}
	<p class="more">{m.gaps_more({ count: gaps.length - limit })}</p>
{/if}

<style>
	.gaps {
		display: grid;
		list-style: none;

		& li {
			display: grid;
			grid-template-columns: minmax(0, 1fr) auto;
			gap: 0.2rem 1rem;
			align-items: center;
			padding: 0.7rem 0;
			border-top: 1px solid var(--rule2);

			&:first-child {
				padding-top: 0;
				border-top: 0;
			}
		}

		& .where {
			display: flex;
			flex-wrap: wrap;
			gap: 0 0.6rem;
			align-items: baseline;
			grid-column: 1;
			font-size: 15px;
		}

		& .tool {
			font-size: 13px;
			color: var(--ink3);
		}

		& .what {
			grid-column: 1;
			font-size: 14px;
			color: var(--ink2);
		}

		& .fix {
			grid-row: 1 / span 2;
			grid-column: 2;
			white-space: nowrap;
		}

		@media (max-width: 40rem) {
			& li {
				grid-template-columns: minmax(0, 1fr);
			}

			& .fix {
				grid-row: auto;
				grid-column: 1;
				justify-self: start;
				margin-top: 0.3rem;
			}
		}
	}

	.more {
		margin-top: 0.75rem;
		font-size: 14px;
		color: var(--ink2);
	}
</style>
