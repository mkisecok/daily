<!--
	@component
	PROTOTYPE: the head of a register in the tools page's colours: a band in
	the tool's area colour with its icon, the actions, and figures from the
	entries. With no entries yet, three ways to start instead of a bare line.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { resolve } from '$app/paths';
	import { localized } from '#lib/i18n/links.js';
	import { importable } from '#lib/records/import.js';
	import type { RecordToolDefinition, StoredRecord } from '#lib/records/types.js';
	import { text } from '#lib/tools/i18n.js';
	import { toolIcon } from '#lib/tools/icons.js';
	import type { ToolManifest } from '#lib/tools/types.js';
	import Icon from '#lib/ui/Icon.svelte';

	let {
		tool,
		definition,
		records,
		actions,
		meta
	}: {
		tool: ToolManifest;
		definition: RecordToolDefinition;
		records: StoredRecord[];
		actions: Snippet;
		meta: Snippet;
	} = $props();

	const area = $derived(
		`--area: var(--area-${tool.category}); --area-soft: var(--area-${tool.category}-soft);`
	);
	const month = Date.now() - 30 * 24 * 60 * 60 * 1000;
	const figures = $derived([
		{ label: 'Einträge', value: records.length },
		...(definition.workflow?.states ?? [])
			.map((state) => ({
				label: text(state.label),
				value: records.filter((r) => r.state === state.id).length
			}))
			.filter((f) => f.value > 0)
			.slice(0, 2),
		{
			label: 'In 30 Tagen bearbeitet',
			value: records.filter((r) => Date.parse(r.updatedAt) > month).length
		}
	]);
	const to = (path: string) => resolve(localized(`/werkzeuge/${tool.slug}/${path}`));
</script>

<header class="hero" style={area}>
	<p class="trail"><a href={resolve(localized('/werkzeuge'))}>Werkzeuge</a> /</p>
	<div class="head">
		<span class="icon"><Icon name={toolIcon(tool.slug)} size={28} /></span>
		<div class="titles">
			<h1>{text(tool.name)}</h1>
			<p class="intro">{text(definition.intro)}</p>
			<div class="meta">{@render meta()}</div>
		</div>
		<div class="actions toolbar">{@render actions()}</div>
	</div>
	{#if records.length > 0}
		<ul class="figures">
			{#each figures as figure (figure.label)}
				<li><strong>{figure.value}</strong><span>{figure.label}</span></li>
			{/each}
		</ul>
	{/if}
</header>

{#if records.length === 0}
	<ul class="start" style={area}>
		{#if definition.example}
			<li>
				<a href={to('eintraege?neu=1&beispiel=1')}>
					<span class="sicon"><Icon name="eye" size={20} /></span>
					<strong>Beispiel ansehen</strong>
					<span>Ein ausgefüllter Eintrag zum Ausprobieren, nichts wird gespeichert.</span>
				</a>
			</li>
		{/if}
		<li>
			<a href={to('eintraege?neu=1')}>
				<span class="sicon"><Icon name="plus" size={20} /></span>
				<strong>Ersten Eintrag anlegen</strong>
				<span>Das Formular führt Abschnitt für Abschnitt durch die Pflichtangaben.</span>
			</a>
		</li>
		{#if importable(definition)}
			<li>
				<a href={to('importieren')}>
					<span class="sicon"><Icon name="upload" size={20} /></span>
					<strong>Aus Excel übernehmen</strong>
					<span>Eine vorhandene Liste einlesen; Daily ordnet die Spalten zu.</span>
				</a>
			</li>
		{/if}
	</ul>
{/if}

<style>
	.hero {
		margin: 0 0 1.5rem;
		padding: 1.4rem 1.6rem 1.5rem;
		background:
			radial-gradient(circle at 100% 0%, var(--area-soft), transparent 60%),
			linear-gradient(180deg, var(--area-soft), var(--sheet));
		border: 1px solid var(--rule2);
		border-top: 4px solid var(--area);
		border-radius: 16px;

		& .trail {
			margin-bottom: 0.75rem;
			font-size: 13px;
			color: var(--ink3);

			& a {
				color: var(--ink2);
			}
		}
	}

	.head {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr) auto;
		gap: 1rem 1.25rem;
		align-items: start;

		@media (max-width: 56rem) {
			grid-template-columns: auto minmax(0, 1fr);

			& .actions {
				grid-column: 1 / -1;
			}
		}

		& .icon {
			display: inline-flex;
			align-items: center;
			justify-content: center;
			width: 3.5rem;
			height: 3.5rem;
			color: #fff;
			background: var(--area);
			border-radius: 14px;
			box-shadow: 0 6px 16px color-mix(in srgb, var(--area) 35%, transparent);
		}

		& h1 {
			font-size: clamp(24px, 3vw, 32px);
			line-height: 1.15;
		}

		& .intro {
			display: -webkit-box;
			max-width: 70ch;
			margin-top: 0.4rem;
			overflow: hidden;
			font-size: 14.5px;
			color: var(--ink2);
			-webkit-line-clamp: 2;
			line-clamp: 2;
			-webkit-box-orient: vertical;
		}

		& .meta {
			margin-top: 0.6rem;
		}

		& .actions {
			display: flex;
			flex-wrap: wrap;
			gap: 0.5rem;
			justify-content: flex-end;
		}
	}

	.figures {
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem;
		margin: 1.25rem 0 0;
		padding: 0;
		list-style: none;

		& li {
			display: grid;
			min-width: 8rem;
			padding: 0.7rem 1rem;
			background: var(--sheet);
			border: 1px solid var(--rule2);
			border-radius: 12px;
		}

		& strong {
			font-family: var(--serif);
			font-size: 26px;
			line-height: 1.1;
			color: var(--area);
		}

		& span {
			font-size: 12.5px;
			color: var(--ink3);
		}
	}

	.start {
		margin: 0 0 1.25rem;
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 16rem), 1fr));
		gap: 0.875rem;
		padding: 0;
		list-style: none;

		& a {
			display: grid;
			gap: 0.4rem;
			height: 100%;
			padding: 1.1rem 1.2rem;
			color: var(--ink);
			text-decoration: none;
			background: var(--sheet);
			border: 1px dashed var(--rule);
			border-radius: var(--radius-card);
			transition:
				transform 0.15s ease,
				border-color 0.15s ease;

			&:hover {
				border-style: solid;
				border-color: var(--area);
				transform: translateY(-2px);
			}

			& span:last-child {
				font-size: 13.5px;
				color: var(--ink2);
			}
		}

		& .sicon {
			display: inline-flex;
			align-items: center;
			justify-content: center;
			width: 2.5rem;
			height: 2.5rem;
			color: var(--area);
			background: var(--area-soft);
			border-radius: 10px;
		}

		& strong {
			font-size: 16px;
		}
	}
</style>
