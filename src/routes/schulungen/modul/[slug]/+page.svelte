<script lang="ts">
	import { onMount } from 'svelte';
	import { localized } from '#lib/i18n/links.js';
	import { loadDetails } from '#lib/organisation/load.js';
	import type { Details } from '#lib/organisation/slots.js';
	import { m } from '#lib/paraglide/messages.js';
	import { text } from '#lib/tools/i18n.js';
	import LessonHandout from '#lib/tools/_shared/LessonHandout.svelte';
	import LessonOverview from '#lib/tools/_shared/LessonOverview.svelte';
	import ToolMeta from '#lib/tools/_shared/ToolMeta.svelte';
	import PageHeader from '#lib/ui/PageHeader.svelte';
	import PrintDocument from '#lib/ui/PrintDocument.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const trail = [{ label: m.nav_trainings(), path: localized('/schulungen') }];

	/** the organisation's details the module shows; they live in the store, so only the browser has them */
	let details = $state<Details>({});
	onMount(() => {
		(async () => {
			details = (await loadDetails()).details;
		})();
	});
</script>

<svelte:head>
	<title>{text(data.tool.name)} — Daily</title>
	<meta name="description" content={text(data.tool.summary)} />
</svelte:head>

<PageHeader title={text(data.tool.name)} {trail}>
	{#snippet meta()}
		<ToolMeta tool={data.tool} />
	{/snippet}
</PageHeader>

<PrintDocument
	letter
	kind={m.print_kind_handout()}
	title={text(data.tool.name)}
	rows={[
		{ label: m.lesson_audience(), value: text(data.lesson.audience) },
		{ label: m.lesson_length(), value: m.lesson_minutes({ minutes: String(data.lesson.minutes) }) },
		{ label: m.lesson_version(), value: String(data.lesson.version) }
	]}
/>
<LessonOverview tool={data.tool} lesson={data.lesson} {details} />
<LessonHandout lesson={data.lesson} {details} />
