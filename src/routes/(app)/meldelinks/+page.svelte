<!--
	@component
	Meldelinks of the active organisation: links its staff report through
	without an account. Owners create one per place it is published and
	switch it off when it is no longer wanted; everyone sees the address to
	copy. What came in through a link stays after it is switched off.
-->
<script lang="ts">
	import { enhance } from '$app/forms';
	import { formatShortDate } from '#lib/i18n/date.js';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import ConfirmDialog from '#lib/ui/ConfirmDialog.svelte';
	import Icon from '#lib/ui/Icon.svelte';
	import PageHeader from '#lib/ui/PageHeader.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const locale = getLocale();
	const isOwner = $derived(data.organisation.role === 'owner');
	let copied = $state<string | null>(null);
	let pending = $state<{ id: string; label: string } | null>(null);
	let confirmOpen = $state(false);
	let revokeForm = $state<HTMLFormElement>();

	async function copy(id: string, address: string) {
		try {
			await navigator.clipboard.writeText(address);
			copied = id;
			setTimeout(() => (copied = null), 2000);
		} catch {
			// without clipboard access the address stays selectable on the page
		}
	}
</script>

<svelte:head>
	<title>{m.links_title()} — Daily</title>
</svelte:head>

<PageHeader
	title={m.links_title()}
	description={m.links_intro({ organisation: data.organisation.name })}
/>

<p class="mail">{data.mailAvailable ? m.links_mail_on() : m.links_mail_off()}</p>

{#if data.links.length === 0}
	<p class="none">{m.links_none({ organisation: data.organisation.name })}</p>
{:else}
	<ul class="links">
		{#each data.links as link (link.id)}
			{@const address = data.base + link.token}
			<li class:off={link.revokedAt}>
				<div class="head">
					<span class="label">{link.label}</span>
					<span class="meta">
						{link.revokedAt
							? m.links_revoked({ date: formatShortDate(link.revokedAt, locale) })
							: m.links_created_on({ date: formatShortDate(link.createdAt, locale) })}
					</span>
				</div>
				{#if !link.revokedAt}
					<code class="address">{address}</code>
					<p class="toolbar">
						<button type="button" class="button quiet" onclick={() => copy(link.id, address)}>
							<Icon name={copied === link.id ? 'check' : 'notes'} size={16} />
							{copied === link.id ? m.links_copied() : m.links_copy()}
						</button>
						<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- the full public address, built from this origin -->
						<a class="button quiet" href={address} target="_blank" rel="noopener noreferrer">
							<Icon name="external-link" size={16} />{m.links_open()}
						</a>
						{#if isOwner}
							<button
								type="button"
								class="button quiet revoke"
								onclick={() => {
									pending = { id: link.id, label: link.label };
									confirmOpen = true;
								}}>{m.links_revoke()}</button
							>
						{/if}
					</p>
				{/if}
			</li>
		{/each}
	</ul>
{/if}

<form method="post" action="?/revoke" bind:this={revokeForm} use:enhance>
	<input type="hidden" name="id" value={pending?.id ?? ''} />
</form>
<ConfirmDialog
	bind:open={confirmOpen}
	title={m.links_revoke_title()}
	body={m.links_revoke_body({ label: pending?.label ?? '' })}
	confirmLabel={m.links_revoke()}
	tone="danger"
	icon="x"
	onconfirm={() => revokeForm?.requestSubmit()}
/>

{#if isOwner}
	<section class="card new" aria-labelledby="links-new">
		<h2 id="links-new">{m.links_new()}</h2>
		<form method="post" action="?/create" use:enhance>
			<label for="links-label">{m.links_label()}</label>
			<input
				id="links-label"
				name="label"
				maxlength="80"
				required
				value={form && 'label' in form ? form.label : ''}
				aria-describedby="links-label-hint"
				aria-invalid={!!(form && 'invalid' in form)}
			/>
			<p class="hint" id="links-label-hint">{m.links_label_hint()}</p>
			{#if form && 'invalid' in form}<p class="error" role="alert">{m.links_invalid()}</p>{/if}
			<p class="toolbar"><button type="submit" class="button">{m.links_create()}</button></p>
		</form>
	</section>
{:else}
	<p class="none">{m.links_owner_only()}</p>
{/if}

<style>
	.mail,
	.none {
		max-width: var(--measure);
		margin-top: 1rem;
		font-size: 14px;
		color: var(--ink3);
	}

	.links {
		display: grid;
		gap: 0.75rem;
		max-width: 46rem;
		margin: 1.25rem 0 0;
		padding: 0;
		list-style: none;

		& li {
			padding: 1rem 1.25rem;
			background: var(--sheet);
			border: 1px solid var(--rule2);
			border-radius: var(--radius-card);

			&.off {
				opacity: 0.7;
			}
		}

		& .head {
			display: flex;
			flex-wrap: wrap;
			gap: 0.25rem 0.75rem;
			align-items: baseline;
			justify-content: space-between;
		}

		& .label {
			font-weight: 500;
		}

		& .meta {
			font-family: var(--mono);
			font-size: 12px;
			color: var(--ink3);
		}

		& .address {
			display: block;
			margin-top: 0.6rem;
			padding: 0.5rem 0.7rem;
			overflow-wrap: anywhere;
			font-size: 13px;
			background: var(--paper);
			border: 1px solid var(--rule2);
			border-radius: var(--radius);
			user-select: all;
		}

		& .toolbar {
			margin-top: 0.75rem;
		}

		& .revoke {
			color: var(--wax);
		}
	}

	.new {
		max-width: 46rem;
		margin-top: 1.5rem;

		& h2 {
			margin-bottom: 0.75rem;
			font-size: 18px;
		}

		& form {
			display: grid;
			gap: 0.4rem;
		}

		& label {
			font-family: var(--serif);
			font-size: 16px;
		}

		& .hint {
			font-size: 13px;
			color: var(--ink3);
		}

		& .error {
			font-size: 14px;
			color: var(--wax);
		}
	}
</style>
