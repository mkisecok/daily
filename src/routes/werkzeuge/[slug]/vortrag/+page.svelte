<script lang="ts">
	import { resolve } from '$app/paths';
	import { localized } from '#lib/i18n/links.js';
	import { m } from '#lib/paraglide/messages.js';
	import { text } from '#lib/tools/i18n.js';
	import { LESSON_REGISTER } from '#lib/tools/lesson-entry.js';
	import { lessonDeck } from '#lib/tools/session-deck.js';
	import Presenter from '#lib/tools/_shared/Presenter.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const steps = $derived(lessonDeck({ manifest: data.tool, lesson: data.lesson }));
	const lessonHref = $derived(resolve(localized(`/schulungen/modul/${data.tool.slug}`)));
	const recordHref = $derived(
		resolve(localized(`/werkzeuge/${LESSON_REGISTER}/eintraege?neu=1&schulung=${data.tool.slug}`))
	);
</script>

<svelte:head>
	<title>{text(data.tool.name)} — Daily</title>
</svelte:head>

<Presenter
	{steps}
	details={data.details}
	label={text(data.tool.name)}
	exitHref={localized(`/schulungen/modul/${data.tool.slug}`)}
	stepHref={(n) => localized(`/werkzeuge/${data.tool.slug}/vortrag?folie=${n}`)}
>
	{#snippet end()}
		<a class="button" href={recordHref}>{m.lesson_record()} →</a>
		<a class="button quiet" href={lessonHref}>{m.lesson_handout()}</a>
	{/snippet}
</Presenter>
