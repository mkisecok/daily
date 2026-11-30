<!--
	@component
	The time spent on one matter: a short line to record a block of work
	(day, duration as typed, what was done, billable or not), the entries
	so far and their total. Entries are records of their own, so they keep
	a history and travel with the backup; removing one archives it.
-->
<script lang="ts">
	import { resolve } from '$app/paths';
	import { dayKey, formatShortDate } from '#lib/i18n/date.js';
	import { localized } from '#lib/i18n/links.js';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import { getStore } from '#lib/records/store/index.js';
	import type { StoredRecord } from '#lib/records/types.js';
	import DatePicker from '#lib/ui/form/DatePicker.svelte';
	import Icon from '#lib/ui/Icon.svelte';
	import { decimalHours, entriesOf, formatDuration, parseDuration, totals } from './time.js';
	import { TIME } from './tool.js';

	let { record }: { record: StoredRecord } = $props();

	const locale = getLocale();
	const store = getStore();

	let entries = $state<StoredRecord[]>([]);
	let datum = $state(dayKey(new Date().toISOString()));
	let dauer = $state('');
	let taetigkeit = $state('');
	let abrechenbar = $state(true);
	let busy = $state(false);
	let invalid = $state(false);

	const sum = $derived(totals(entries));

	async function load() {
		entries = entriesOf(await store.list(TIME), record.id);
	}

	$effect(() => {
		void record.id;
		void load();
	});

	async function add(event: SubmitEvent) {
		event.preventDefault();
		const minuten = parseDuration(dauer);
		invalid = !minuten || !datum || taetigkeit.trim() === '';
		if (invalid) return;
		busy = true;
		const result = await store.create(TIME, {
			vorgang: record.id,
			datum,
			minuten,
			taetigkeit,
			abrechenbar
		});
		busy = false;
		if (!result.ok) {
			invalid = true;
			return;
		}
		dauer = '';
		taetigkeit = '';
		await load();
	}

	async function remove(entry: StoredRecord) {
		await store.archive(entry.id);
		await load();
	}
</script>

<section class="time no-print" aria-labelledby="time-title">
	<div class="head">
		<h2 id="time-title" class="eyebrow">{m.time_title()}</h2>
		<a href={resolve(localized('/zeiten'))}>{m.time_month_link()}</a>
	</div>

	<form class="add" onsubmit={add} novalidate>
		<div class="field">
			<DatePicker bind:value={datum} label={m.time_date()} granularity="day" required />
		</div>
		<div class="field">
			<label for="time-duration">{m.time_duration()}</label>
			<input
				id="time-duration"
				type="text"
				inputmode="decimal"
				bind:value={dauer}
				placeholder={m.time_duration_hint()}
				aria-invalid={invalid && !parseDuration(dauer)}
			/>
		</div>
		<div class="field grow">
			<label for="time-activity">{m.time_activity()}</label>
			<input
				id="time-activity"
				type="text"
				bind:value={taetigkeit}
				aria-invalid={invalid && taetigkeit.trim() === ''}
			/>
		</div>
		<label class="billable"
			><input type="checkbox" bind:checked={abrechenbar} />{m.time_billable()}</label
		>
		<button type="submit" class="button" disabled={busy}>{m.time_add()}</button>
	</form>
	{#if invalid}
		<p class="error" role="alert">{m.time_invalid()}</p>
	{/if}

	{#if entries.length === 0}
		<p class="none">{m.time_none()}</p>
	{:else}
		<ul class="entries">
			{#each entries as entry (entry.id)}
				<li>
					<span class="day">{formatShortDate(String(entry.data.datum), locale)}</span>
					<span class="what">{entry.title}</span>
					{#if entry.data.abrechenbar !== true}
						<span class="badge">{m.time_not_billable()}</span>
					{/if}
					<span class="dur">{formatDuration(Number(entry.data.minuten))}</span>
					<button
						type="button"
						class="quiet icon"
						aria-label={m.time_remove({ activity: entry.title })}
						onclick={() => remove(entry)}><Icon name="x" size={16} /></button
					>
				</li>
			{/each}
		</ul>
		<p class="sum">
			{m.time_total({
				total: decimalHours(sum.minutes, locale),
				billable: decimalHours(sum.billable, locale)
			})}
		</p>
	{/if}
</section>

<style>
	.time {
		margin-top: 1.5rem;
		padding: 1rem 1.25rem;
		background: var(--sheet);
		border: 1px solid var(--rule2);
		border-radius: var(--radius-card);

		& .head {
			display: flex;
			gap: 1rem;
			align-items: baseline;
			justify-content: space-between;
			font-size: 14px;
		}
	}

	.add {
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem;
		align-items: flex-end;
		margin-top: 0.75rem;

		& .field {
			display: grid;
			gap: 0.3rem;
			font-size: 14px;

			& > label {
				font-family: var(--serif);
				font-size: 16px;
				color: var(--ink);
			}

			& input {
				width: 12rem;
			}

			&.grow {
				flex: 1 1 14rem;

				& input {
					width: 100%;
				}
			}
		}

		& .billable {
			display: inline-flex;
			gap: 0.4rem;
			align-items: center;
			min-height: 2.5rem;
			font-size: 14px;
		}
	}

	.error {
		margin-top: 0.5rem;
		font-size: 14px;
		color: var(--wax);
	}

	.none {
		margin-top: 0.75rem;
		font-size: 14px;
		color: var(--ink3);
	}

	.entries {
		margin: 1rem 0 0;
		padding: 0;
		list-style: none;

		& li {
			display: flex;
			flex-wrap: wrap;
			gap: 0.25rem 0.75rem;
			align-items: center;
			padding: 0.4rem 0;
			font-size: 14px;
			border-bottom: 1px solid var(--rule2);
		}

		& .day,
		& .dur {
			font-family: var(--mono);
			font-size: 12px;
			font-variant-numeric: tabular-nums;
			color: var(--ink3);
		}

		& .what {
			flex: 1 1 10rem;
			min-width: 0;
		}

		& .dur {
			color: var(--ink);
		}
	}

	.sum {
		margin-top: 0.75rem;
		font-size: 14px;
		font-weight: 500;
	}
</style>
