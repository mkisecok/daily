<!--
	@component
	The public report page behind a Meldelink: a client's staff report a
	breach, a data subject's request or a question in their own words,
	without an account. It shows nothing of the organisation but its name,
	and after sending only that the report arrived and what to do now.
-->
<script lang="ts">
	import { enhance } from '$app/forms';
	import { page } from '$app/state';
	import { formatShortDate, formatTime, toBerlinInput } from '#lib/i18n/date.js';
	import { CHANNELS, RIGHTS, type IntakeKind } from '#lib/intake/report.js';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const locale = getLocale();
	const errors = $derived(form && 'errors' in form ? form.errors : {});
	const previous = $derived(form && 'report' in form ? form.report : null);

	let kind = $state<IntakeKind>('panne');
	let busy = $state(false);
	$effect(() => {
		if (previous) kind = previous.kind;
	});

	const now = toBerlinInput(new Date().toISOString());
	const kinds: { value: IntakeKind; label: () => string; hint: () => string }[] = [
		{ value: 'panne', label: m.intake_kind_panne, hint: m.intake_kind_panne_hint },
		{ value: 'anfrage', label: m.intake_kind_anfrage, hint: m.intake_kind_anfrage_hint },
		{ value: 'frage', label: m.intake_kind_frage, hint: m.intake_kind_frage_hint }
	];
	const was = {
		panne: m.intake_was_panne,
		anfrage: m.intake_was_anfrage,
		frage: m.intake_was_frage
	};
	const done = {
		panne: m.intake_done_panne,
		anfrage: m.intake_done_anfrage,
		frage: m.intake_done_frage
	};
	const rights: Record<(typeof RIGHTS)[number], () => string> = {
		auskunft: m.intake_right_auskunft,
		loeschung: m.intake_right_loeschung,
		berichtigung: m.intake_right_berichtigung,
		widerspruch: m.intake_right_widerspruch,
		uebertragbarkeit: m.intake_right_uebertragbarkeit,
		einschraenkung: m.intake_right_einschraenkung
	};
	const channels: Record<(typeof CHANNELS)[number], () => string> = {
		email: m.intake_channel_email,
		post: m.intake_channel_post,
		telefon: m.intake_channel_telefon,
		persoenlich: m.intake_channel_persoenlich,
		formular: m.intake_channel_formular,
		sonstiges: m.intake_channel_sonstiges
	};

	function problem(field: string): string | null {
		const error = (errors as Record<string, string>)[field];
		if (!error) return null;
		return error === 'required'
			? m.intake_required()
			: error === 'long'
				? m.intake_long()
				: m.intake_invalid();
	}
</script>

<svelte:head>
	<title>{m.intake_title()} — {data.organisation}</title>
	<meta name="robots" content="noindex, nofollow" />
	<meta name="referrer" content="no-referrer" />
</svelte:head>

{#snippet error(field: string)}
	{#if problem(field)}<p class="error" id="intake-{field}-error">{problem(field)}</p>{/if}
{/snippet}

<article class="intake">
	<header>
		<p class="eyebrow">{data.organisation}</p>
		<h1>{m.intake_title()}</h1>
	</header>

	{#if form && 'done' in form && form.done}
		<section class="done" role="status">
			<h2>{m.intake_done_title()}</h2>
			{#if form.kind && form.at}
				<p>{done[form.kind]()}</p>
				<p class="at">
					{m.intake_done_at({
						date: formatShortDate(form.at, locale),
						time: formatTime(form.at, locale)
					})}
				</p>
			{/if}
			<p>
				<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- this very page again, as the browser addressed it -->
				<a class="button quiet" href={page.url.pathname}>{m.intake_again()}</a>
			</p>
		</section>
	{:else}
		<p class="lead">{m.intake_intro({ organisation: data.organisation })}</p>
		{#if form && 'limited' in form}
			<p class="error" role="alert">{m.intake_limited()}</p>
		{/if}

		<form
			method="post"
			use:enhance={() => {
				busy = true;
				return async ({ update }) => {
					await update({ reset: false });
					busy = false;
				};
			}}
		>
			<fieldset class="kinds">
				<legend>{m.intake_kind()}</legend>
				{#each kinds as option (option.value)}
					<label class="kind" class:chosen={kind === option.value}>
						<input type="radio" name="kind" value={option.value} bind:group={kind} />
						<span class="label">{option.label()}</span>
						<span class="hint">{option.hint()}</span>
					</label>
				{/each}
			</fieldset>

			<div class="field">
				<label for="intake-was">{was[kind]()}</label>
				<textarea
					id="intake-was"
					name="was"
					rows="5"
					maxlength="5000"
					required
					aria-invalid={!!problem('was')}
					aria-describedby={problem('was') ? 'intake-was-error' : undefined}
					>{previous?.was ?? ''}</textarea
				>
				{@render error('was')}
			</div>

			{#if kind === 'anfrage'}
				<div class="field">
					<label for="intake-person">{m.intake_person()}</label>
					<input
						id="intake-person"
						name="person"
						maxlength="200"
						value={previous?.person ?? ''}
						required
						aria-invalid={!!problem('person')}
					/>
					{@render error('person')}
				</div>
				<fieldset class="field">
					<legend>{m.intake_rechte()}</legend>
					{#each RIGHTS as right (right)}
						<label class="check"
							><input
								type="checkbox"
								name="rechte"
								value={right}
								checked={previous?.rechte.includes(right)}
							/>{rights[right]()}</label
						>
					{/each}
				</fieldset>
				<div class="field">
					<label for="intake-kanal">{m.intake_kanal()}</label>
					<select id="intake-kanal" name="kanal" value={previous?.kanal ?? 'email'}>
						{#each CHANNELS as channel (channel)}
							<option value={channel}>{channels[channel]()}</option>
						{/each}
					</select>
				</div>
			{/if}

			{#if kind !== 'frage'}
				<div class="field">
					<label for="intake-wann"
						>{kind === 'panne' ? m.intake_wann_panne() : m.intake_wann_anfrage()}</label
					>
					<input
						id="intake-wann"
						name="wann"
						type="datetime-local"
						value={previous?.wann || now}
						max={now}
						required
						aria-invalid={!!problem('wann')}
					/>
					{@render error('wann')}
				</div>
			{/if}

			{#if kind === 'panne'}
				<div class="field">
					<label for="intake-daten">{m.intake_daten()}</label>
					<textarea
						id="intake-daten"
						name="daten"
						rows="3"
						maxlength="2000"
						aria-describedby="intake-daten-hint">{previous?.daten ?? ''}</textarea
					>
					<p class="hint" id="intake-daten-hint">{m.intake_daten_hint()}</p>
				</div>
			{/if}

			<fieldset class="you">
				<legend>{m.intake_you()}</legend>
				<div class="field">
					<label for="intake-name">{m.intake_name()}</label>
					<input
						id="intake-name"
						name="name"
						autocomplete="name"
						maxlength="120"
						value={previous?.name ?? ''}
						required
						aria-invalid={!!problem('name')}
					/>
					{@render error('name')}
				</div>
				<div class="field">
					<label for="intake-abteilung">{m.intake_abteilung()}</label>
					<input
						id="intake-abteilung"
						name="abteilung"
						autocomplete="organization-title"
						maxlength="120"
						value={previous?.abteilung ?? ''}
					/>
				</div>
				<div class="field">
					<label for="intake-kontakt">{m.intake_kontakt()}</label>
					<input
						id="intake-kontakt"
						name="kontakt"
						autocomplete="email"
						maxlength="200"
						value={previous?.kontakt ?? ''}
						required
						aria-invalid={!!problem('kontakt')}
					/>
					{@render error('kontakt')}
				</div>
			</fieldset>

			<!-- never shown to people; a script that fills every field fills this one too -->
			<div class="trap" aria-hidden="true">
				<label>Website <input name="website" tabindex="-1" autocomplete="off" /></label>
			</div>

			<p class="send">
				<button type="submit" class="button" disabled={busy}
					>{busy ? m.intake_sending() : m.intake_send()}</button
				>
			</p>
			<p class="privacy">{m.intake_privacy({ organisation: data.organisation })}</p>
		</form>
	{/if}
</article>

<style>
	.intake {
		max-width: 40rem;
		margin: 0 auto;
		padding: 2.5rem 0 3rem;

		& h1 {
			margin: 0.25rem 0 0;
			font-size: 30px;
		}

		& .lead {
			margin-top: 0.75rem;
			color: var(--ink2);
		}
	}

	form {
		display: grid;
		gap: 1.25rem;
		margin-top: 1.5rem;
	}

	fieldset {
		margin: 0;
		padding: 0;
		border: 0;

		& legend {
			margin-bottom: 0.5rem;
			font-family: var(--serif);
			font-size: 17px;
		}
	}

	.kinds {
		display: grid;
		gap: 0.5rem;
	}

	.kind {
		display: grid;
		grid-template-columns: auto 1fr;
		gap: 0.15rem 0.6rem;
		padding: 0.75rem 1rem;
		cursor: pointer;
		background: var(--sheet);
		border: 1px solid var(--rule2);
		border-radius: var(--radius-card);

		&.chosen {
			background: var(--navy-soft);
			border-color: var(--navy);
		}

		& input {
			grid-row: 1 / 3;
			margin-top: 0.3rem;
		}

		& .label {
			font-weight: 500;
		}

		& .hint {
			font-size: 13.5px;
			color: var(--ink3);
		}
	}

	.field {
		display: grid;
		gap: 0.35rem;

		& > label:not(.check),
		& > legend {
			font-family: var(--serif);
			font-size: 16px;
		}

		& textarea,
		& input:not([type='checkbox']),
		& select {
			width: 100%;
		}

		& .hint {
			font-size: 13px;
			color: var(--ink3);
		}
	}

	.check {
		display: flex;
		gap: 0.5rem;
		align-items: center;
		padding: 0.15rem 0;
		font-size: 15px;
	}

	.you {
		display: grid;
		gap: 0.9rem;
		margin-top: 0.5rem;
	}

	.trap {
		position: absolute;
		left: -10000px;
		width: 1px;
		height: 1px;
		overflow: hidden;
	}

	.error {
		font-size: 14px;
		color: var(--wax);
	}

	.privacy {
		font-size: 13px;
		color: var(--ink3);
	}

	.done {
		margin-top: 1.5rem;
		padding: 1.25rem;
		background: var(--sheet);
		border: 1px solid var(--rule2);
		border-radius: var(--radius-card);

		& h2 {
			margin: 0 0 0.5rem;
			font-size: 20px;
		}

		& p + p {
			margin-top: 0.6rem;
		}

		& .at {
			font-family: var(--mono);
			font-size: 13px;
			color: var(--ink3);
		}
	}
</style>
