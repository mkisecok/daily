<!--
	@component
	Where the sign-in lands when Keycloak confirmed it without the one-time
	code: no session was started. Says why and offers to sign in again; if it
	keeps happening, the realm lacks the two-factor flow.
-->
<script lang="ts">
	import { resolve } from '$app/paths';
	import { localized } from '#lib/i18n/links.js';
	import { m } from '#lib/paraglide/messages.js';
	import PageHeader from '#lib/ui/PageHeader.svelte';
</script>

<svelte:head>
	<title>{m.auth_two_factor_title()} — Daily</title>
</svelte:head>

<PageHeader title={m.auth_two_factor_title()} />

<section class="card measure">
	<p>{m.auth_two_factor_body()}</p>
	<p class="note">{m.auth_two_factor_admin()}</p>
	<p class="toolbar">
		<a class="button" href={resolve(localized('/auth/login'))} data-sveltekit-reload
			>{m.auth_two_factor_again()}</a
		>
	</p>
</section>

<style>
	.note {
		margin-top: 0.75rem;
		font-size: 14px;
		color: var(--ink3);
	}

	.toolbar {
		margin-top: 1.25rem;
	}
</style>
