<script lang="ts">
	import { goto, invalidate } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { localized } from '#lib/i18n/links.js';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import { getStore } from '#lib/records/store/index.js';
	import { heldEntry, LESSON_REGISTER } from '#lib/tools/lesson-entry.js';
	import { isPlanned } from '#lib/tools/schulungsnachweis/definition.js';
	import { sessionDeck } from '#lib/tools/session-deck.js';
	import Presenter from '#lib/tools/_shared/Presenter.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const session = $derived(data.session);
	const deck = $derived(
		session
			? sessionDeck(session.record.title, session.modules, session.bereich, session.department)
			: null
	);
	const overviewHref = resolve(localized('/schulungen'));
	const entryHref = (id: string, field = '') =>
		resolve(
			localized(
				`/werkzeuge/${LESSON_REGISTER}/eintraege?eintrag=${id}${field ? `&bearbeiten=${field}` : ''}`
			)
		);

	let busy = $state(false);
	let failed = $state(false);

	/** marks the session as held today with what its slides showed, then opens it to add who took part */
	async function markHeld() {
		if (!session || !deck) return;
		busy = true;
		failed = false;
		const { record } = session;
		const result = await getStore().update(
			record.id,
			heldEntry(record.data, deck.shown, getLocale()),
			record.version
		);
		busy = false;
		if (!result.ok) {
			failed = true;
			return;
		}
		await invalidate('records:data');
		await goto(entryHref(record.id, 'teilnehmende'));
	}
</script>

<svelte:head>
	<title>{session?.record.title ?? m.session_present()} — Daily</title>
</svelte:head>

{#if session && deck}
	<Presenter
		steps={deck.steps}
		details={session.details}
		label={session.record.title}
		exitHref={localized('/schulungen')}
		stepHref={(n) => localized(`/schulungen/vortrag?schulung=${session.record.id}&folie=${n}`)}
	>
		{#snippet end()}
			{#if isPlanned(session.record.data)}
				<button type="button" class="button" onclick={markHeld} disabled={busy}>
					{m.session_mark_held()} →
				</button>
			{:else}
				<a class="button" href={entryHref(session.record.id)}>{m.records_open()} →</a>
			{/if}
			<a class="button quiet" href={overviewHref}>{m.nav_trainings()}</a>
			{#if failed}<p role="alert">{m.plan_failed()}</p>{/if}
		{/snippet}
	</Presenter>
{:else if data.session === null}
	<p class="missing">{m.session_not_found()} <a href={overviewHref}>{m.nav_trainings()}</a></p>
{/if}

<style>
	.missing {
		padding: 2rem 0;
		color: var(--ink2);
	}
</style>
