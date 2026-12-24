<script lang="ts">
	import { tick } from 'svelte';
	import { afterNavigate, goto, invalidate } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { localized } from '#lib/i18n/links.js';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import { toCsv } from '#lib/records/csv.js';
	import { importable } from '#lib/records/import.js';
	import { clearDraft, draftKey, loadDraft } from '#lib/records/drafts.js';
	import { stateLabel } from '#lib/records/format.js';
	import { applyListQuery, readListQuery, writeListQuery } from '#lib/records/listing.js';
	import { getStore } from '#lib/records/store/index.js';
	import type { StoreError } from '#lib/records/store/types.js';
	import type { RecordData, StoredRecord } from '#lib/records/types.js';
	import DeadlineList from '#lib/records/ui/DeadlineList.svelte';
	import { downloadText } from '#lib/records/ui/download.js';
	import PrintRegister from '#lib/records/ui/PrintRegister.svelte';
	import { printMeta } from '#lib/print/meta.js';
	import PrintDocument from '#lib/ui/PrintDocument.svelte';
	import PrintEntry from '#lib/records/ui/PrintEntry.svelte';
	import RecordFiles from '#lib/files/RecordFiles.svelte';
	import { getFileStore } from '#lib/files/index.js';
	import RecordForm from '#lib/records/ui/RecordForm.svelte';
	import RecordHistory from '#lib/records/ui/RecordHistory.svelte';
	import RecordLinks from '#lib/records/ui/RecordLinks.svelte';
	import RecordTable from '#lib/records/ui/RecordTable.svelte';
	import RecordView from '#lib/records/ui/RecordView.svelte';
	import StateBar from '#lib/records/ui/StateBar.svelte';
	import type { FormValues } from '#lib/records/ui/inputs.js';
	import { fieldById, validateRecord, type ValidationErrors } from '#lib/records/validate.js';
	import { formatShortDate, formatTime } from '#lib/i18n/date.js';
	import { text } from '#lib/tools/i18n.js';
	import { getRecordTool } from '#lib/tools/registry.js';
	import ToolMeta from '#lib/tools/_shared/ToolMeta.svelte';
	import Verdict from '#lib/tools/_shared/Verdict.svelte';
	import { localAssists, recordAssists } from '#lib/tools/assists.js';
	import { recordDashboards, recordPanels } from '#lib/tools/dashboards.js';
	import { alsoPrints, audiencePrints, entryPrints, registerPrints } from '#lib/tools/prints.js';
	import ConfirmDialog from '#lib/ui/ConfirmDialog.svelte';
	import Icon from '#lib/ui/Icon.svelte';
	import Select from '#lib/ui/form/Select.svelte';
	import PageHeader from '#lib/ui/PageHeader.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const store = getStore();
	const locale = getLocale();
	const slug = $derived(data.tool.slug);
	const engine = $derived(getRecordTool(slug)?.engine);
	const detail = $derived(data.view === 'detail' ? data.detail : undefined);
	const records = $derived(data.view === 'list' ? data.records : []);
	const archived = $derived(data.view === 'list' && data.archived);
	// search, status and order live in the URL; load does not read them, so typing does not reload
	const query = $derived(readListQuery(page.url.searchParams));
	const shown = $derived(applyListQuery(data.definition, records, query, locale, data.titles));
	const stateItems = $derived(
		(data.definition.workflow?.states ?? []).map((state) => ({
			value: state.id,
			label: text(state.label)
		}))
	);
	const Dashboard = $derived(recordDashboards[data.definition.slug]);
	const Panel = $derived(recordPanels[data.definition.slug]);
	const Assists = $derived(
		data.aiDrafts ? (recordAssists[data.definition.slug] ?? []) : localAssists(data.definition.slug)
	);
	// a register with a document of its own prints that instead of the Registerauszug
	const RegisterPrint = $derived(registerPrints[data.definition.slug] ?? PrintRegister);
	// an entry with a document of its own prints that instead of the Vorgangsblatt
	const EntryPrint = $derived.by(() => {
		const print = entryPrints[data.definition.slug];
		if (!print || !detail) return undefined;
		return !print.when || print.when(detail.record) ? print : undefined;
	});
	// a second document of the entry, such as a VVT entry's privacy notice, on its own button
	const AlsoPrint = $derived.by(() => {
		const print = alsoPrints[data.definition.slug];
		if (!print || !detail) return undefined;
		return !print.when || print.when(detail.record) ? print : undefined;
	});
	let printingAlso = $state(false);
	// an entry with a dashboard prints with it as an annex, or only the entry
	let withDashboard = $state(true);
	let printMenuOpen = $state(false);

	async function printEntry(dashboard: boolean) {
		printMenuOpen = false;
		withDashboard = dashboard;
		await tick();
		window.print();
	}
	// a register's document for one group of its entries, such as the VVT's notice for employees
	const Audience = $derived(audiencePrints[data.definition.slug]);
	const audienceChoices = $derived(
		Audience && data.view === 'list' && !data.archived ? Audience.choices(records, locale) : []
	);
	let audience = $state<string | null>(null);
	/** `?gruppe=<group>` opens the list with that group's document on paper */
	const printedGroup = $derived(
		audience ??
			audienceChoices.find((c) => c.value === page.url.searchParams.get('gruppe'))?.value ??
			null
	);
	let audienceOpen = $state(false);

	async function printAudience(group: string) {
		audienceOpen = false;
		audience = group;
		await tick();
		window.print();
	}
	const Print = $derived(
		AlsoPrint && (printingAlso || page.url.searchParams.get('druck') === AlsoPrint.id)
			? AlsoPrint
			: EntryPrint
	);

	async function printAlso() {
		printingAlso = true;
		await tick();
		window.print();
	}
	const assessment = $derived(detail ? (engine?.assess?.(detail.record) ?? null) : null);

	const listPath = $derived(localized(`/werkzeuge/${slug}/eintraege`));
	const archivePath = $derived(localized(`/werkzeuge/${slug}/eintraege?archiviert=1`));
	const recordPath = (id: string) => localized(`/werkzeuge/${slug}/eintraege?eintrag=${id}`);
	const copyPath = (id: string) => localized(`/werkzeuge/${slug}/eintraege?neu=1&vorlage=${id}`);
	const examplePath = $derived(localized(`/werkzeuge/${slug}/eintraege?neu=1&beispiel=1`));
	/** a copy and the example keep their own draft, apart from an empty new entry */
	const newDraftKey = $derived.by(() => {
		if (data.view !== 'new' || data.start.kind === 'empty') return draftKey.newRecord(slug);
		const source = page.url.searchParams.get('vorlage');
		const lesson = page.url.searchParams.get('schulung');
		if (data.start.kind === 'lesson' && lesson) return draftKey.newFrom(slug, `lesson:${lesson}`);
		return draftKey.newFrom(slug, source ? `copy:${source}` : 'example');
	});
	const referenceHref = (tool: string, id: string) =>
		localized(`/werkzeuge/${tool}/eintraege?eintrag=${id}`);

	let editing = $state(false);
	let confirmArchive = $state(false);
	let confirmClear = $state(false);
	let busy = $state(false);
	let errors = $state<ValidationErrors>({});
	/** the user's input after a version conflict, kept until saved or discarded */
	let draft = $state<FormValues | null>(null);
	/** feedback above the page: `alert` for failures, `status` for success */
	let message = $state<{ text: string; tone: 'status' | 'alert' } | null>(null);

	// a different list, record or form starts clean
	afterNavigate(({ from, to }) => {
		if (from?.url?.search === to?.url?.search) return;
		editing = false;
		confirmArchive = false;
		errors = {};
		draft = null;
		message = null;
		// `?bearbeiten=<field>` opens the entry in the form at that field, e.g. from the SDM cube
		const field = to?.url.searchParams.get('bearbeiten');
		if (field && data.view === 'detail') {
			editing = true;
			void tick().then(() =>
				(
					document.getElementById(`field-${field}-label`) ??
					document.getElementById(`field-${field}`)
				)
					?.closest('.field')
					?.scrollIntoView({ block: 'center' })
			);
		}
	});

	function setQuery(change: Partial<typeof query>) {
		const params = writeListQuery(page.url.searchParams, { ...query, ...change });
		const search = params.toString();
		void goto(resolve(localized(`/werkzeuge/${slug}/eintraege${search ? `?${search}` : ''}`)), {
			replace: true,
			reset: false
		});
	}

	/** a header click sorts by that column, a second click reverses the order */
	function sortBy(key: string) {
		setQuery(
			query.sort === key
				? { descending: !query.descending }
				: { sort: key, descending: key === 'updated' }
		);
	}

	/** the message for a store error other than invalid input */
	function describe(result: Exclude<StoreError, { error: 'invalid' }>): string {
		switch (result.error) {
			case 'conflict':
				return m.records_conflict();
			case 'missing':
				return m.records_missing({
					fields: result.missing
						.map((id) => {
							const field = fieldById(data.definition, id);
							return field ? text(field.label) : id;
						})
						.join(', ')
				});
			case 'blocked':
				return text(result.reason);
			default:
				return m.records_not_allowed();
		}
	}

	/** shows a store error: invalid input next to its fields, anything else as an alert */
	function fail(result: StoreError) {
		if (result.error === 'invalid') {
			errors = result.errors;
			message = null;
		} else {
			message = { text: describe(result), tone: 'alert' };
		}
	}

	/** runs a store call; failures (network, full storage) become a message */
	async function run<T>(action: () => Promise<T>): Promise<T | undefined> {
		busy = true;
		message = null;
		try {
			return await action();
		} catch {
			message = { text: m.records_failed(), tone: 'alert' };
			return undefined;
		} finally {
			busy = false;
		}
	}

	/** how many required fields a draft still leaves empty */
	const openRequired = (record: StoredRecord) =>
		Object.values(validateRecord(data.definition, record.data).errors).filter(
			(error) => error === 'required'
		).length;

	/** a new entry; as a `draft` its required fields may stay open */
	async function create(input: Record<string, unknown>, asDraft = false) {
		const result = await run(() => store.create(slug, input, { draft: asDraft }));
		if (!result) return;
		if (!result.ok) {
			fail(result);
			return;
		}
		clearDraft(newDraftKey);
		// a draft says so on the entry itself
		await goto(resolve(recordPath(result.value.id)));
	}

	async function save(
		record: StoredRecord,
		input: Record<string, unknown>,
		values: FormValues,
		asDraft = false
	) {
		const result = await run(() =>
			store.update(record.id, input, record.version, { draft: asDraft })
		);
		if (!result) return;
		if (result.ok) {
			clearDraft(draftKey.record(slug, record.id));
			errors = {};
			draft = null;
			editing = false;
			// a draft says so on the entry itself
			message = asDraft ? null : { text: m.records_saved(), tone: 'status' };
		} else {
			fail(result);
			// keep the input; the form reopens on the newer version with it
			if (result.error === 'conflict') draft = values;
		}
		await invalidate('records:data');
	}

	/**
	 * unsaved changes to the open entry kept from earlier in this tab; read
	 * again whenever the entry or the editing mode changes
	 */
	const pending = $derived.by(() => {
		if (!detail || editing) return null;
		const kept = loadDraft(draftKey.record(slug, detail.record.id));
		return kept
			? `${formatShortDate(kept.savedAt, locale)}, ${formatTime(kept.savedAt, locale)}`
			: null;
	});
	let pendingDropped = $state<string | null>(null);

	function dropPending(record: StoredRecord) {
		clearDraft(draftKey.record(slug, record.id));
		pendingDropped = record.id;
	}

	function loadNewest() {
		draft = null;
		message = null;
	}

	async function restore(record: StoredRecord) {
		const result = await run(() => store.unarchive(record.id));
		if (result?.ok) message = { text: m.records_restored(), tone: 'status' };
		else if (result) fail(result);
		await invalidate('records:data');
	}

	async function transition(record: StoredRecord, to: string) {
		const result = await run(() => store.transition(record.id, to, record.version));
		if (result && !result.ok) fail(result);
		await invalidate('records:data');
	}

	async function archive(record: StoredRecord) {
		const result = await run(() => store.archive(record.id));
		if (result?.ok) await goto(resolve(listPath));
		else if (result) fail(result);
	}

	function exportCsv() {
		const day = new Date().toISOString().slice(0, 10);
		downloadText(
			`${slug}-${day}.csv`,
			toCsv(data.definition, shown, locale, data.titles),
			'text/csv;charset=utf-8'
		);
	}

	async function clearLocal() {
		store.clear?.();
		await getFileStore().clear?.();
		await invalidate('records:data');
	}
</script>

{#snippet assist(apply: (patch: FormValues) => void, current: RecordData)}
	{#each Assists as Assist, index (index)}
		<Assist
			definition={data.definition}
			{apply}
			data={current}
			details={data.details}
			local={!data.aiDrafts}
		/>
	{/each}
{/snippet}

<svelte:window
	onafterprint={() => {
		printingAlso = false;
		audience = null;
		withDashboard = true;
	}}
/>

<svelte:head>
	<title>{text(data.tool.name)} — Daily</title>
	<meta name="description" content={text(data.tool.summary)} />
</svelte:head>

{#snippet toolMeta()}
	<ToolMeta tool={data.tool} />
{/snippet}

{#snippet listActions()}
	<a class="button" href={resolve(localized(`/werkzeuge/${slug}/eintraege?neu=1`))}>
		{m.records_new()}
	</a>
	{#if importable(data.definition) && !archived}
		<a class="button quiet" href={resolve(localized(`/werkzeuge/${slug}/importieren`))}>
			{m.records_import()}
		</a>
	{/if}
	{#if shown.length > 0}
		<button type="button" class="quiet" onclick={exportCsv}>{m.records_csv()}</button>
		<button type="button" class="quiet" onclick={() => window.print()}>{m.records_print()}</button>
	{/if}
	{#if Audience && audienceChoices.length > 0}
		<details class="menu-button audience" bind:open={audienceOpen}>
			<summary class="button quiet">{Audience.label()}</summary>
			<div class="menu">
				<p class="hint">{m.records_print_audience_hint()}</p>
				{#each audienceChoices as choice (choice.value)}
					<button type="button" class="quiet" onclick={() => printAudience(choice.value)}
						>{choice.label}</button
					>
				{/each}
			</div>
		</details>
	{/if}
	<a class="button quiet" href={resolve(archived ? listPath : archivePath)}>
		{archived ? m.records_show_current() : m.records_show_archived()}
	</a>
{/snippet}

<div class="no-print">
	<PageHeader
		title={text(data.tool.name)}
		trail={[{ label: m.nav_tools(), path: localized('/werkzeuge') }]}
		description={data.view === 'list' ? text(data.definition.intro) : undefined}
		meta={toolMeta}
		actions={data.view === 'list' ? listActions : undefined}
	/>
</div>

{#if data.preview}
	<aside class="local no-print">
		<span class="icon"><Icon name="lock" /></span>
		<p>{m.records_local()}</p>
		<button type="button" class="clear" onclick={() => (confirmClear = true)}>
			{m.records_local_clear()}
		</button>
		<ConfirmDialog
			bind:open={confirmClear}
			title={m.records_local_clear_title()}
			body={m.records_local_clear_confirm()}
			confirmLabel={m.records_local_clear()}
			tone="danger"
			icon="trash"
			typeToConfirm={m.records_local_clear_word()}
			onconfirm={clearLocal}
		/>
	</aside>
{/if}

{#if message}
	<p class="message no-print" role={message.tone}>
		{message.text}
		{#if draft}
			<button type="button" class="quiet" onclick={loadNewest}>{m.records_load_newest()}</button>
		{/if}
	</p>
{/if}

{#if data.view === 'new'}
	{@const start = data.start}
	<div class="mode-head">
		<h2 class="mode-title">
			{start.kind === 'copy'
				? m.records_copy_title({ title: start.of })
				: start.kind === 'lesson'
					? m.records_lesson_title({ title: start.of })
					: start.kind === 'example'
						? m.records_example_title()
						: m.records_new()}
		</h2>
		{#if start.kind === 'empty' && data.definition.example}
			<a class="button quiet no-print" href={resolve(examplePath)}>{m.records_example_load()}</a>
		{/if}
	</div>
	{#if start.kind !== 'empty'}
		<p class="start-note measure">
			{start.kind === 'copy'
				? m.records_copy_note()
				: start.kind === 'lesson'
					? m.records_lesson_note()
					: m.records_example_note()}
		</p>
	{/if}
	{#key page.url.search}
		<RecordForm
			definition={data.definition}
			data={data.prefill}
			{errors}
			{busy}
			choices={data.choices}
			draftKey={newDraftKey}
			onsave={(input) => create(input)}
			ondraft={(input) => create(input, true)}
			oncancel={() => goto(resolve(listPath))}
			assist={Assists.length > 0 ? assist : undefined}
		/>
	{/key}
{:else if data.view === 'detail'}
	{#if !detail}
		<p class="quiet-text">{m.records_not_found()}</p>
		<p class="toolbar"><a class="button quiet" href={resolve(listPath)}>{m.records_back()}</a></p>
	{:else}
		{@const record = detail.record}
		{#if Print?.letter}
			<PrintDocument
				letter
				kind={Print.kind(record)}
				title={Print.kind(record)}
				rows={Print.letter(record, data.organisation?.name)}
			/>
		{:else}
			<PrintDocument
				kind={Print ? Print.kind(record) : m.print_kind_entry()}
				title={record.title}
				rows={printMeta(data.tool, {
					version: data.definition.version,
					at: record.updatedAt,
					organisation: data.organisation?.name,
					entry: {
						id: record.id.slice(0, 8),
						state: data.definition.workflow
							? stateLabel(data.definition, record.state, locale)
							: undefined
					}
				})}
			/>
		{/if}
		<!-- on paper the document head above carries title and state -->
		<header class="record-head no-print">
			<div class="heading">
				<h2>{record.title}</h2>
				{#if data.definition.workflow}
					<span class="badge navy">{stateLabel(data.definition, record.state, locale)}</span>
				{/if}
				{#if record.draft}
					<span class="badge">{m.records_draft()}</span>
				{/if}
				{#if record.archivedAt}
					<span class="archived badge wax">
						{m.records_archived({ date: formatShortDate(record.archivedAt, locale) })}
					</span>
				{/if}
			</div>
			{#if record.draft && !editing && !record.archivedAt}
				<p class="pending no-print" role="status">
					<span>{m.records_draft_open({ count: openRequired(record) })}</span>
				</p>
			{/if}
			{#if pending && pendingDropped !== record.id && !record.archivedAt}
				<p class="pending no-print" role="status">
					<span>{m.draft_pending({ time: pending })}</span>
					<button type="button" onclick={() => (editing = true)}>{m.draft_continue()}</button>
					<button type="button" class="quiet" onclick={() => dropPending(record)}
						>{m.draft_discard()}</button
					>
				</p>
			{/if}
			{#if !editing}
				<div class="toolbar actions no-print">
					{#if !record.archivedAt}
						<button type="button" onclick={() => (editing = true)}>{m.records_edit()}</button>
					{:else}
						<button type="button" disabled={busy} onclick={() => restore(record)}
							>{m.records_restore()}</button
						>
					{/if}
					{#if Dashboard}
						<details class="menu-button print-menu" bind:open={printMenuOpen}>
							<summary class="button quiet">{m.records_print()}</summary>
							<div class="menu">
								<button type="button" class="quiet" onclick={() => printEntry(true)}>
									<span class="strong">{m.records_print_with_dashboard()}</span>
									<span class="hint">{m.records_print_with_dashboard_hint()}</span>
								</button>
								<button type="button" class="quiet" onclick={() => printEntry(false)}>
									<span class="strong">{m.records_print_without_dashboard()}</span>
									<span class="hint">{m.records_print_without_dashboard_hint()}</span>
								</button>
							</div>
						</details>
					{:else}
						<button type="button" class="quiet" onclick={() => window.print()}
							>{m.records_print()}</button
						>
					{/if}
					{#if AlsoPrint}
						<button type="button" class="quiet" onclick={printAlso}>{AlsoPrint.label()}</button>
					{/if}
					<a class="button quiet" href={resolve(listPath)}>{m.records_back()}</a>
					<a class="button quiet" href={resolve(copyPath(record.id))}>{m.records_duplicate()}</a>
					<a
						class="button quiet"
						href={resolve(
							localized(
								`/notizen?neu=1&titel=${encodeURIComponent(record.title)}&quelle=${encodeURIComponent(`/werkzeuge/${slug}/eintraege?eintrag=${record.id}`)}`
							)
						)}>{m.notes_from_record()}</a
					>
					{#if !record.archivedAt}
						<button
							type="button"
							class="quiet"
							disabled={busy}
							onclick={() => (confirmArchive = true)}
						>
							{m.records_archive()}
						</button>
						<ConfirmDialog
							bind:open={confirmArchive}
							title={m.records_archive_title()}
							body={m.records_archive_confirm()}
							confirmLabel={m.records_archive()}
							tone="danger"
							icon="archive"
							typeToConfirm={m.records_archive_word()}
							onconfirm={() => archive(record)}
						/>
					{/if}
				</div>
			{/if}
		</header>

		{#if editing}
			{#key `${record.version}:${draft ? 'draft' : 'stored'}`}
				<RecordForm
					definition={data.definition}
					data={record.data}
					draft={draft ?? undefined}
					{errors}
					{busy}
					choices={data.choices}
					draftKey={draftKey.record(slug, record.id)}
					version={record.version}
					onsave={(input, values) => save(record, input, values)}
					ondraft={record.draft ? (input, values) => save(record, input, values, true) : undefined}
					assist={Assists.length > 0 ? assist : undefined}
					oncancel={() => {
						pendingDropped = record.id;
						editing = false;
						errors = {};
						draft = null;
					}}
				/>
			{/key}
		{:else}
			{#if Print}
				<Print.component
					definition={data.definition}
					{record}
					titles={data.titles}
					composed={data.composed}
					details={data.details}
					organisation={data.organisation?.name}
				/>
			{:else}
				<PrintEntry
					definition={data.definition}
					{record}
					{assessment}
					deadlines={detail.deadlines}
					events={detail.events}
					backlinks={data.backlinks}
					titles={data.titles}
				/>
			{/if}

			<!-- on paper the Vorgangsblatt above takes the place of these screen parts -->
			{#if data.definition.workflow && !record.draft}
				<div class="no-print">
					<StateBar
						events={detail.events}
						definition={data.definition}
						{record}
						{busy}
						ontransition={(to) => transition(record, to)}
					/>
				</div>
			{/if}

			{#if detail.deadlines.length > 0}
				<section class="deadlines no-print">
					<h2 class="eyebrow">{m.deadlines_title()}</h2>
					<DeadlineList
						deadlines={detail.deadlines}
						hrefFor={(d) => recordPath(d.recordId)}
						showTool={false}
					/>
				</section>
			{/if}

			{#if assessment}
				<div class="no-print">
					<Verdict result={assessment} tool={data.tool} at={detail.record.updatedAt} />
				</div>
			{/if}

			{#if Dashboard}
				<!-- a fresh picture per entry, so choices made in one do not carry over -->
				<div class:no-print={!withDashboard}>
					{#key detail.record.id}
						<Dashboard record={detail.record} ai={data.aiDrafts} />
					{/key}
				</div>
			{/if}

			{#if Panel && !detail.record.archivedAt}
				{#key detail.record.id}
					<Panel record={detail.record} ai={data.aiDrafts} />
				{/key}
			{/if}

			<div class="no-print">
				<RecordView
					definition={data.definition}
					{record}
					titles={data.titles}
					{referenceHref}
					assessHref={(field) =>
						localized(`/werkzeuge/${field.tool}/pruefen?fuer=${slug}:${record.id}:${field.id}`)}
				/>
			</div>

			<!-- a document of its own, such as the audit report, already carries the composed parts -->
			{#each data.composed as part (part.record.id)}
				<section class="composed" class:no-print={Print}>
					<h2 class="eyebrow">{m.records_composed()}</h2>
					<h3>
						{text(part.tool.manifest.name)}:
						<a href={resolve(referenceHref(part.tool.manifest.slug, part.record.id))}
							>{part.record.title}</a
						>
					</h3>
					<RecordView definition={part.tool.definition} record={part.record} />
					{#each part.backlinks as group (group.tool.manifest.slug)}
						<h3>{text(group.tool.manifest.name)} ({group.records.length})</h3>
						{#each group.records as item (item.id)}
							<article class="composed-record">
								<h4>
									{item.title}{#if group.tool.definition.workflow}
										<span class="composed-state badge navy"
											>{stateLabel(group.tool.definition, item.state, locale)}</span
										>{/if}
								</h4>
								<RecordView
									definition={group.tool.definition}
									record={item}
									titles={{ [part.record.id]: part.record.title }}
								/>
							</article>
						{/each}
					{/each}
				</section>
			{/each}

			<div class="no-print">
				<RecordFiles
					recordId={detail.record.id}
					archived={detail.record.archivedAt !== null}
					preview={data.preview}
				/>

				{#if data.backlinks.length > 0 || data.follows.length > 0}
					<RecordLinks
						backlinks={data.backlinks}
						hrefFor={referenceHref}
						follows={data.follows.map((f) => ({
							name: f.name,
							href: localized(
								`/werkzeuge/${f.tool}/eintraege?neu=1&bezug=${f.field}:${detail.record.id}`
							)
						}))}
					/>
				{/if}

				<RecordHistory definition={data.definition} events={detail.events} titles={data.titles} />
			</div>
		{/if}
	{/if}
{:else}
	<section class="list no-print">
		{#if archived}<h2 class="mode-title">{m.records_show_archived()}</h2>{/if}
		{#if records.length === 0}
			<p class="empty">{archived ? m.records_archive_empty() : m.records_empty()}</p>
		{:else}
			<div class="filters">
				<label class="search">
					<span class="visually-hidden">{m.records_search()}</span>
					<input
						type="search"
						value={query.search}
						placeholder={m.records_search()}
						oninput={(event) => setQuery({ search: event.currentTarget.value })}
					/>
				</label>
				{#if stateItems.length > 0}
					<div class="state-filter">
						<label for="filter-state">{m.records_state()}</label>
						<Select
							id="filter-state"
							value={query.status}
							items={stateItems}
							placeholder={m.records_state_all()}
							onchange={(value: string) => setQuery({ status: value })}
						/>
					</div>
				{/if}
				{#if shown.length !== records.length}
					<p class="count" role="status">
						{m.records_matches({ shown: shown.length, total: records.length })}
					</p>
				{/if}
			</div>
			{#if shown.length === 0}
				<p class="empty">{m.records_no_matches()}</p>
			{:else}
				<RecordTable
					definition={data.definition}
					records={shown}
					titles={data.titles}
					hrefFor={(r) => recordPath(r.id)}
					caption={text(data.tool.name)}
					sort={query.sort}
					descending={query.descending}
					onsort={sortBy}
				/>
			{/if}
		{/if}
	</section>
	{#if Audience && printedGroup}
		<Audience.component
			definition={data.definition}
			tool={data.tool}
			{records}
			group={printedGroup}
			organisation={data.organisation?.name}
			details={data.details}
		/>
	{:else if shown.length > 0}
		<RegisterPrint
			definition={data.definition}
			tool={data.tool}
			records={shown}
			{engine}
			titles={data.titles}
			organisation={data.organisation?.name}
			details={data.details}
		/>
	{/if}
{/if}

<style>
	/* the groups a register prints a document for, opening below its button */
	/* a button that opens a short menu of choices, such as what to print */
	.menu-button {
		position: relative;

		& summary {
			list-style: none;
			cursor: pointer;

			&::-webkit-details-marker {
				display: none;
			}
		}

		& .menu {
			position: absolute;
			top: calc(100% + 0.4rem);
			right: 0;
			z-index: 5;
			display: grid;
			gap: 2px;
			width: max-content;
			max-width: min(20rem, calc(100vw - 2rem));
			padding: 0.4rem;
			background: var(--sheet);
			border: 1px solid var(--rule2);
			border-radius: var(--radius-card);
			box-shadow: var(--shadow-raised);

			& .hint {
				padding: 0.3rem 0.5rem 0.4rem;
				font-size: 12.5px;
				color: var(--ink3);
			}

			& button {
				justify-content: flex-start;
				margin: 0;
				text-align: left;
				border: 0;
				box-shadow: none;
			}
		}

		&.print-menu .menu {
			right: auto;
			left: 0;

			& button {
				display: grid;
				gap: 0.1rem;
				padding: 0.45rem 0.6rem;
			}

			& .strong {
				font-weight: 600;
				color: var(--ink);
			}

			& .hint {
				padding: 0;
			}
		}
	}

	/* soft navy info cards: the preview notice and status messages */
	.message {
		margin-bottom: 1.5rem;
		padding: 0.75rem 1rem;
		font-size: 14px;
		background: var(--navy-soft);
		border: 1px solid var(--navy-soft);
		border-radius: var(--radius-card);
	}

	/* a quiet line, as on Fristen: it stands above every entry */
	.local {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr);
		gap: 0 0.5rem;
		max-width: var(--measure);
		margin-bottom: 1.5rem;
		font-size: 13px;
		color: var(--ink3);

		& .icon {
			display: inline-flex;
			padding-top: 0.1rem;
		}
	}

	.clear {
		grid-column: 2;
		justify-self: start;
		min-height: 1.75rem;
		padding: 0;
		font: inherit;
		color: var(--ink2);
		text-decoration: underline;
		text-underline-offset: 3px;
		cursor: pointer;
		background: none;
		border: 0;

		&:hover {
			color: var(--ink);
		}
	}

	.mode-title {
		font-size: clamp(22px, 2.6vw, 26px);
	}

	/* the new-entry title with "Beispiel laden" at the far end */
	.mode-head {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 0.5rem 1rem;
	}

	.start-note {
		margin-block-start: 0.5rem;
		color: var(--ink2);
	}

	.message {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem 1rem;
	}

	/* search, state filter and the match count above the table */
	.filters {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-end;
		gap: 0.75rem 1rem;
		margin-top: 1rem;

		& .search {
			flex: 1 1 16rem;
			max-width: 26rem;

			& input {
				width: 100%;
			}
		}

		& .state-filter {
			display: grid;
			gap: 0.25rem;
			min-width: 12rem;

			& label {
				font-size: 13px;
				color: var(--ink2);
			}
		}

		& .count {
			font-size: 13px;
			color: var(--ink3);
		}

		& .visually-hidden {
			position: absolute;
			width: 1px;
			height: 1px;
			overflow: hidden;
			clip-path: inset(50%);
			white-space: nowrap;
		}
	}

	.record-head {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-start;
		justify-content: space-between;
		gap: 1rem 2rem;

		& .heading {
			display: flex;
			flex: 1 1 18rem;
			flex-wrap: wrap;
			align-items: center;
			gap: 0.5rem 0.75rem;
			min-width: 0;

			& h2 {
				font-size: clamp(22px, 2.6vw, 26px);
				overflow-wrap: anywhere;
			}
		}

		& .actions {
			flex: 0 1 auto;
			justify-content: flex-end;

			@media (max-width: 40rem) {
				flex: 1 1 100%;
				justify-content: flex-start;
			}
		}

		/* unsaved changes from earlier in this tab, across the whole header */
		& .pending {
			display: flex;
			flex: 1 1 100%;
			flex-wrap: wrap;
			gap: 0.5rem 1rem;
			align-items: center;
			padding: 0.6rem 1rem;
			font-size: 14px;
			color: var(--navy);
			background: var(--navy-soft);
			border-radius: var(--radius-card);

			& span {
				flex: 1 1 14rem;
			}
		}
	}

	.deadlines {
		margin-top: 2rem;
	}

	.composed {
		margin-top: 2.5rem;

		& h3 {
			margin-top: 1.5rem;
			font-size: 18px;
		}

		& .composed-record {
			margin-top: 1.5rem;
			break-inside: avoid;

			& h4 {
				font-size: 16px;

				& .composed-state {
					margin-left: 0.5rem;
					font-family: var(--sans);
					vertical-align: 0.1em;
				}
			}
		}
	}

	.quiet-text,
	.empty {
		margin-top: 1.5rem;
		font-size: 14px;
		color: var(--ink3);
	}

	.empty {
		padding: 2rem 1.25rem;
		text-align: center;
		background: var(--sheet);
		border: 1px dashed var(--rule);
		border-radius: var(--radius-card);
	}
</style>
