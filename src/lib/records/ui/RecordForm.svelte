<!--
	@component
	The form for a new or existing record, grouped into the definition's
	sections. Assessment fields are not edited here: they come from their
	questionnaire. Leaving with unsaved input asks first. With a `draftKey`
	the input is kept as a draft in this tab while one types and offered
	again after a reload. Forms of three or more sections get an index of
	their sections with how far each is filled, beside the form on wide
	screens and in the save bar on narrow ones; the save bar stays at the
	bottom of the window. With `ondraft`, a form whose required fields are
	still open can be saved as a draft. An `assist` snippet, such as reading a contract or
	drafting a letter with AI, sits above the sections, sees the current input
	and may fill fields through `apply`.
-->
<script lang="ts">
	import { beforeNavigate, goto } from '$app/navigation';
	import type { Snippet } from 'svelte';
	import { formatShortDate, formatTime } from '#lib/i18n/date.js';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import { clearDraft, loadDraft, saveDraft } from '../drafts.js';
	import { demo } from '#lib/tools/_shared/demo/demo.svelte.js';
	import { m } from '#lib/paraglide/messages.js';
	import { text } from '#lib/tools/i18n.js';
	import type { FieldDef, Option, RecordData, RecordToolDefinition } from '../types.js';
	import type { ValidationErrors } from '../validate.js';
	import ConfirmDialog from '#lib/ui/ConfirmDialog.svelte';
	import SectionIndex from '#lib/ui/sections/SectionIndex.svelte';
	import {
		SectionTracker,
		sectionAnchor,
		type SectionItem,
		type SectionState
	} from '#lib/ui/sections/tracker.svelte.js';
	import { dueId, noteId } from '../checks.js';
	import NumberedText from './NumberedText.svelte';
	import { validateRecord } from '../validate.js';
	import CheckRow from './CheckRow.svelte';
	import FieldInput from './FieldInput.svelte';
	import { fromInputs, toInputs, type FormValue, type FormValues } from './inputs.js';

	let {
		definition,
		data = {},
		draft,
		errors = {},
		busy = false,
		choices = {},
		draftKey,
		version,
		onsave,
		ondraft,
		oncancel,
		assist
	}: {
		definition: RecordToolDefinition;
		data?: RecordData;
		/** input kept from an earlier attempt, shown instead of `data` */
		draft?: FormValues;
		errors?: ValidationErrors;
		busy?: boolean;
		/** options for reference fields, by field id */
		choices?: Record<string, Option[]>;
		/** where the input is kept as a draft while unsaved; none keeps no draft */
		draftKey?: string;
		/** the stored record's version, to tell a draft from an older one */
		version?: number;
		/** `values` is the raw form state, for keeping the input after a conflict */
		onsave: (input: Record<string, unknown>, values: FormValues) => void | Promise<void>;
		/** saves the input as a draft, without the required fields; offered while some are open */
		ondraft?: (input: Record<string, unknown>, values: FormValues) => void | Promise<void>;
		oncancel: () => void;
		/**
		 * a helper above the sections; `apply` sets fields as if typed, nothing is
		 * saved; `current` is the input as record data
		 */
		assist?: Snippet<[apply: (patch: FormValues) => void, current: RecordData]>;
	} = $props();

	// seeded once from the stored record; the parent remounts the form to reset it.
	// svelte-ignore state_referenced_locally
	const stored = JSON.stringify(toInputs(definition, data));
	// a kept draft wins over the stored data, unless input from a conflict is passed in
	// svelte-ignore state_referenced_locally
	const kept = !draft && draftKey ? loadDraft<FormValues>(draftKey) : null;
	const resumed = kept && JSON.stringify(kept.values) !== stored ? kept : null;
	// svelte-ignore state_referenced_locally
	let values = $state<FormValues>(
		draft ? $state.snapshot(draft) : resumed ? resumed.values : JSON.parse(stored)
	);
	const dirty = $derived(JSON.stringify(values) !== stored);

	let restored = $state(resumed);
	// svelte-ignore state_referenced_locally
	const older = !!(resumed?.version && version && resumed.version !== version);
	const restoredAt = $derived(
		restored
			? `${formatShortDate(restored.savedAt, getLocale())}, ${formatTime(restored.savedAt, getLocale())}`
			: ''
	);

	// keeps the input a moment after the last change; an unchanged form keeps no draft
	$effect(() => {
		if (!draftKey) return;
		const snapshot = $state.snapshot(values);
		const changed = dirty;
		const timer = setTimeout(() => {
			if (changed) saveDraft(draftKey, snapshot, version);
			else clearDraft(draftKey);
		}, 400);
		return () => clearTimeout(timer);
	});

	function discardDraft() {
		values = JSON.parse(stored);
		restored = null;
		if (draftKey) clearDraft(draftKey);
	}

	/** set while saving or after the user chose to discard, so navigation goes ahead */
	let leaving = false;
	let confirmLeave = $state(false);
	/** where to go once the user discards; null means the cancel button */
	let pending: URL | null = null;

	beforeNavigate((navigation) => {
		// a demo fills the form for show; its end undoes the drafts and moves on
		if (!dirty || leaving || demo.active) return;
		// closing the tab or leaving the site: the browser asks itself
		navigation.cancel();
		if (navigation.type === 'leave' || !navigation.to) return;
		pending = navigation.to.url;
		confirmLeave = true;
	});

	function cancel() {
		if (!dirty) {
			if (draftKey) clearDraft(draftKey);
			return oncancel();
		}
		pending = null;
		confirmLeave = true;
	}

	function discard() {
		leaving = true;
		if (draftKey) clearDraft(draftKey);
		// eslint-disable-next-line svelte/no-navigation-without-resolve -- the URL comes from SvelteKit's own navigation and is resolved already
		if (pending) void goto(pending);
		else oncancel();
	}

	const sections = $derived(
		definition.sections
			.map((section) => ({
				...section,
				fields: section.fields.filter((field) => field.type !== 'assessment')
			}))
			.filter((section) => section.fields.length > 0)
	);
	const hasErrors = $derived(Object.keys(errors).length > 0);

	const filled = (value: FormValue | undefined) =>
		Array.isArray(value)
			? value.length > 0
			: value !== null && value !== undefined && `${value}`.trim() !== '';

	/** how far each section is filled; a section with an error shows the error */
	/**
	 * the input as stored data, for sections that apply only to some records;
	 * attached questionnaire results are not form fields, so they come from the record
	 */
	const current = $derived(
		validateRecord(definition, { ...data, ...fromInputs(definition, values) }).data
	);
	/** a section or field applies unless its condition says otherwise */
	const applies = (part: { when?: (data: RecordData) => boolean }) =>
		!part.when || part.when(current);

	const progress = $derived(
		sections.map((section) => {
			if (!applies(section)) return { section, total: 0, count: 0, state: 'skipped' as const };
			// a checklist point counts once; its note and due date are extras
			const own = section.fields.filter((field) => !field.partOf && applies(field));
			const total = own.length;
			const count = own.filter((field) => filled(values[field.id])).length;
			const state: Exclude<SectionState, 'skipped'> = section.fields.some(
				(field) => errors[field.id]
			)
				? 'error'
				: count === total
					? 'done'
					: count > 0
						? 'partial'
						: 'empty';
			return { section, total, count, state };
		})
	);
	const totals = $derived({
		filled: progress.reduce((n, p) => n + p.count, 0),
		total: progress.reduce((n, p) => n + p.total, 0),
		required: sections
			.flatMap((section) => section.fields)
			.filter((field) => field.required && !filled(values[field.id])).length
	});

	const showIndex = $derived(sections.length >= 2);
	const indexItems = $derived<SectionItem[]>(
		progress.map(({ section, total, count, state }) => ({
			id: section.id,
			title: text(section.title),
			count,
			total,
			state
		}))
	);
	/** field types that keep the full width in a two-column section */
	const WIDE = new Set(['textarea', 'multiselect', 'reference', 'assessment']);

	/**
	 * the fields in the last row of a two-column section, which lose their
	 * hairline because the card frames them; a pair can end the section, not
	 * only a single field
	 */
	function lastRow(fields: FieldDef[]): Set<string> {
		const shown = fields.filter((field) => !field.partOf && applies(field));
		const rows: string[][] = [];
		let row: string[] = [];
		for (const field of shown) {
			if (WIDE.has(field.type)) {
				if (row.length > 0) rows.push(row);
				rows.push([field.id]);
				row = [];
			} else {
				row.push(field.id);
				if (row.length === 2) {
					rows.push(row);
					row = [];
				}
			}
		}
		if (row.length > 0) rows.push(row);
		return new Set(rows.at(-1) ?? []);
	}
	const tracker = new SectionTracker();

	function apply(patch: FormValues) {
		for (const [id, value] of Object.entries(patch)) {
			if (id in values) values[id] = value;
		}
	}

	async function send(action: NonNullable<typeof ondraft>) {
		leaving = true;
		try {
			await action(fromInputs(definition, values), $state.snapshot(values));
		} finally {
			leaving = false;
		}
	}

	function submit(event: SubmitEvent) {
		event.preventDefault();
		return send(onsave);
	}
</script>

<div class="form-shell">
	<div class="form-layout" data-index={showIndex}>
		{#if showIndex}
			<SectionIndex items={indexItems} {tracker} placement="side" />
		{/if}

		<form class="record-form" onsubmit={submit} novalidate>
			{#if restored}
				<p class="draft" role="status">
					<span>
						{m.draft_restored({ time: restoredAt })}
						{#if older}{m.draft_older()}{/if}
					</span>
					<button type="button" class="quiet" onclick={discardDraft}>{m.draft_discard()}</button>
				</p>
			{/if}
			{#if hasErrors}
				<p class="errors" role="alert">{m.records_errors()}</p>
			{/if}
			{@render assist?.(apply, current)}

			{#each sections as section (section.id)}
				{@const open = applies(section)}
				<section
					class="section card"
					id={sectionAnchor(section.id)}
					data-applies={open}
					{@attach tracker.watch(section.id)}
				>
					<h2>{text(section.title)}</h2>
					{#if !open}
						<!-- the fields keep their values; they count again once the section applies -->
						<p class="skipped">{m.form_skipped()}</p>
					{:else}
						{#if section.intro}<p class="measure intro">{text(section.intro)}</p>{/if}
						{@const closing = section.columns === 2 ? lastRow(section.fields) : null}
						<div class="fields" data-columns={section.columns ?? 1}>
							{#each section.fields as field (field.id)}
								{#if field.heading && !field.partOf && applies(field)}
									<h3 class="subhead">
										<NumberedText value={text(field.heading)} numbered={field.numbered} />
									</h3>
								{/if}
								{#if field.partOf || !applies(field)}
									<!-- shown inside its checklist point, or outside the chosen scope -->
								{:else if field.type === 'check'}
									{@const own = field.labelFrom ? values[field.labelFrom] : undefined}
									<CheckRow
										{field}
										bind:value={values[field.id]}
										bind:note={values[noteId(field.id)]}
										bind:due={values[dueId(field.id)]}
										error={errors[field.id]}
										label={typeof own === 'string' && own.trim() ? own.trim() : undefined}
									/>
								{:else if section.columns === 2}
									<div
										class="cell"
										data-wide={WIDE.has(field.type)}
										data-last-row={closing?.has(field.id)}
									>
										<FieldInput
											{field}
											bind:value={values[field.id]}
											error={errors[field.id]}
											choices={choices[field.id]}
										/>
									</div>
								{:else}
									<FieldInput
										{field}
										bind:value={values[field.id]}
										error={errors[field.id]}
										choices={choices[field.id]}
									/>
								{/if}
							{/each}
						</div>
					{/if}
				</section>
			{/each}

			<!-- stays at the bottom of the window, so saving never needs a scroll to the end -->
			<div class="toolbar actions save-bar action-dock">
				<p class="progress">
					<span>{m.form_progress(totals)}</span>
					{#if totals.required > 0}
						<span class="required">{m.form_required_open({ count: totals.required })}</span>
					{/if}
				</p>
				{#if showIndex}
					<SectionIndex items={indexItems} {tracker} placement="menu" />
				{/if}
				{#if ondraft && totals.required > 0}
					<button type="button" class="quiet as-draft" disabled={busy} onclick={() => send(ondraft)}
						>{m.records_save_draft()}</button
					>
				{/if}
				<button type="submit" disabled={busy}>{m.records_save()}</button>
				<button type="button" class="quiet" onclick={cancel} disabled={busy}>
					{m.records_cancel()}
				</button>
			</div>
		</form>
	</div>
</div>

<ConfirmDialog
	bind:open={confirmLeave}
	title={m.records_leave_title()}
	body={m.records_leave_body()}
	confirmLabel={m.records_leave_confirm()}
	tone="danger"
	onconfirm={discard}
/>

<style>
	/*
	 * the shell is the size container; from 56rem of width the index stands
	 * beside the form and stays in view, below that it lives in the save bar
	 */
	.form-shell {
		container-type: inline-size;
		margin-top: 1.5rem;
	}

	.form-layout {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 1.5rem;
		align-items: start;
	}

	@container (min-width: 56rem) {
		.form-layout[data-index='true'] {
			grid-template-columns: 13rem minmax(0, 1fr);
		}
	}

	/* one raised card per section, the fields inside */
	.record-form {
		display: grid;
		gap: 1.25rem;
		min-width: 0;

		& .errors {
			padding: 0.75rem 1rem;
			font-size: 14px;
			color: var(--wax);
			background: var(--wax-soft);
			border: 1px solid var(--wax-soft);
			border-radius: var(--radius-card);
		}

		& .draft {
			display: flex;
			flex-wrap: wrap;
			gap: 0.5rem 1rem;
			align-items: center;
			justify-content: space-between;
			padding: 0.6rem 1rem;
			font-size: 14px;
			color: var(--navy);
			background: var(--navy-soft);
			border-radius: var(--radius-card);
		}

		/* a size container, so its fields can stack their citation when it is narrow */
		& .section {
			container-type: inline-size;
			min-width: 0;
			padding-bottom: 0.25rem;
			/* clear of the top bar when jumped to */
			scroll-margin-top: 5rem;

			& h2 {
				font-size: 18px;
				padding-bottom: 0.25rem;
			}

			/* a numbered sub-area inside a section, e.g. "101 Allgemeine Anforderungen" */
			& .subhead {
				margin-top: 1.25rem;
				font-size: 15px;
				color: var(--ink2);
			}

			& .intro {
				margin-top: 0.35rem;
				margin-bottom: 0.25rem;
				font-size: 14px;
				color: var(--ink2);
			}

			& .skipped {
				padding-bottom: 0.75rem;
				font-size: 14px;
				color: var(--ink3);
			}

			&[data-applies='false'] h2 {
				color: var(--ink3);
			}
		}

		/* short fields in two columns, each with its own hairline; wide ones span both */
		& .fields[data-columns='2'] {
			display: grid;
			grid-template-columns: repeat(2, minmax(0, 1fr));
			column-gap: 1.5rem;

			/* the hairline moves from the field to its cell */
			/*
			 * a size container of its own, so a field in a half-width cell puts
			 * its citation under it instead of squeezing the control beside it
			 */
			& .cell {
				container-type: inline-size;
				border-bottom: 1px solid var(--rule2);

				&[data-wide='true'] {
					grid-column: 1 / -1;
				}

				&[data-last-row='true'] {
					border-bottom: 0;
				}
			}

			/* one column: only the very last field goes without a hairline */
			@container (max-width: 30rem) {
				grid-template-columns: minmax(0, 1fr);

				& .cell[data-last-row='true']:not(:last-child) {
					border-bottom: 1px solid var(--rule2);
				}
			}
		}
	}

	/* the save bar, held at the bottom of the window */
	/* position and panel come from the shared action dock */
	.save-bar {
		margin-top: 0.25rem;

		& .progress {
			display: flex;
			flex: 1 1 14rem;
			flex-wrap: wrap;
			gap: 0 0.75rem;
			font-size: 13px;
			font-variant-numeric: tabular-nums;
			color: var(--ink2);

			& .required {
				font-weight: 600;
				color: var(--wax);
			}
		}

		/* phones: sections, save and cancel in one row, saving as a draft below; the counts move into the menu */
		@media (max-width: 40rem) {
			flex-wrap: wrap;
			gap: 0.5rem;

			& > button {
				flex: 0 0 auto;
			}

			& > .as-draft {
				flex: 1 1 100%;
				order: 1;
			}

			& .progress {
				display: none;
			}
		}
	}
</style>
