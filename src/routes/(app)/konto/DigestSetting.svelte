<!--
	@component
	The weekly email of what is due: on or off for the signed-in user, with
	when it last went out. Offered only where the deployment can send email.
-->
<script lang="ts">
	import { enhance } from '$app/forms';
	import { formatShortDate } from '#lib/i18n/date.js';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import Switch from '#lib/ui/form/Switch.svelte';

	let {
		email,
		on,
		sentAt,
		available,
		saved = false
	}: {
		email: string;
		on: boolean;
		sentAt: Date | string | null;
		available: boolean;
		saved?: boolean;
	} = $props();

	// the switch starts from the stored choice and follows it after each save
	let checked = $derived(on);
</script>

<section class="card">
	<h2>{m.digest_title()}</h2>
	<p class="measure">{m.digest_body()}</p>
	{#if available}
		<form method="post" action="?/wochenbericht" use:enhance>
			<Switch id="digest" bind:checked>{m.digest_switch({ email })}</Switch>
			<input type="hidden" name="an" value={checked ? 'on' : 'off'} />
			<p class="toolbar">
				<button type="submit" class="button">{m.digest_save()}</button>
				{#if saved}<span role="status">{m.digest_saved()}</span>{/if}
			</p>
		</form>
		{#if sentAt}
			<p class="note">
				{m.digest_last({ date: formatShortDate(new Date(sentAt).toISOString(), getLocale()) })}
			</p>
		{/if}
	{:else}
		<p class="note">{m.digest_unavailable()}</p>
	{/if}
</section>

<style>
	h2 {
		margin-bottom: 0.75rem;
		font-size: 18px;
	}

	form {
		margin-top: 1rem;

		& .toolbar {
			align-items: center;
			margin-top: 1rem;
		}
	}

	.note {
		margin-top: 0.75rem;
		font-size: 14px;
		color: var(--ink3);
	}
</style>
