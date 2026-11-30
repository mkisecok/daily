<!--
	@component
	Import into a register from Excel or CSV: the person picks a file, checks
	which column goes into which field, sees for every row whether it is
	created and what is left out, and only then creates the entries. Nothing
	is overwritten: a row whose title is already in the register is skipped.
-->
<script lang="ts">
	import { invalidate } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { localized } from '#lib/i18n/links.js';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import { toCsv } from '#lib/records/csv.js';
	import {
		guessMapping,
		importFields,
		planImport,
		readTables,
		splitTable,
		type Cell,
		type Mapping,
		type PlannedRow,
		type Table
	} from '#lib/records/import.js';
	import { getStore } from '#lib/records/store/index.js';
	import type { StoredRecord } from '#lib/records/types.js';
	import { downloadText } from '#lib/records/ui/download.js';
	import { fieldById } from '#lib/records/validate.js';
	import { text } from '#lib/tools/i18n.js';
	import Icon from '#lib/ui/Icon.svelte';
	import PageHeader from '#lib/ui/PageHeader.svelte';
	import Select from '#lib/ui/form/Select.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const locale = getLocale();
	const definition = $derived(data.definition);
	const slug = $derived(data.tool.slug);
	const listPath = $derived(localized(`/werkzeuge/${slug}/eintraege`));

	let input = $state<HTMLInputElement>();
	let fileName = $state('');
	let tables = $state<Table[]>([]);
	let sheet = $state('0');
	let mapping = $state<Mapping>([]);
	let existing = $state<StoredRecord[]>([]);
	let targets = $state<Record<string, StoredRecord[]>>({});
	let busy = $state(false);
	let message = $state<{ text: string; tone: 'status' | 'alert' } | null>(null);

	const table = $derived(tables[Number(sheet)]);
	const split = $derived(table ? splitTable(table) : null);
	const plan = $derived<PlannedRow[]>(
		table ? planImport(definition, table, mapping, existing, targets) : []
	);
	const added = $derived(plan.filter((row) => !row.skip));
	const fieldItems = $derived(
		importFields(definition).map((field) => ({
			value: field.id,
			label: `${text(field.label)}${field.required ? ' *' : ''}`
		}))
	);
	const unmappedRequired = $derived(
		importFields(definition)
			.filter((field) => field.required && !mapping.includes(field.id))
			.map((field) => text(field.label))
	);

	const label = (id: string) => {
		const field = fieldById(definition, id);
		return field ? text(field.label) : id;
	};

	function sample(column: number): string {
		const cell = split?.rows.map((row) => row[column]).find((c) => c !== null && c !== '');
		return show(cell ?? null);
	}

	function show(cell: Cell): string {
		if (cell === null) return '';
		if (cell instanceof Date) return cell.toISOString().slice(0, 10);
		return String(cell);
	}

	function pickSheet(value: string) {
		sheet = value;
		const next = tables[Number(value)];
		mapping = next ? guessMapping(definition, splitTable(next).header) : [];
	}

	async function read(event: Event & { currentTarget: HTMLInputElement }) {
		const file = event.currentTarget.files?.[0];
		event.currentTarget.value = '';
		message = null;
		if (!file) return;
		busy = true;
		try {
			const store = getStore();
			const references = [
				...new Set(
					importFields(definition).flatMap((f) => (f.type === 'reference' ? [f.tool] : []))
				)
			];
			const [read, live, archived, ...lists] = await Promise.all([
				readTables(file),
				store.list(slug),
				store.list(slug, { archived: true }),
				...references.map((tool) => store.list(tool))
			]);
			const filled = read.filter((t) => splitTable(t).rows.length > 0);
			if (filled.length === 0) {
				tables = [];
				message = { text: m.import_empty(), tone: 'alert' };
				return;
			}
			existing = [...live, ...archived];
			targets = Object.fromEntries(references.map((tool, i) => [tool, lists[i]!]));
			fileName = file.name;
			tables = filled;
			pickSheet('0');
		} catch {
			tables = [];
			message = { text: m.import_unreadable(), tone: 'alert' };
		} finally {
			busy = false;
		}
	}

	async function create() {
		busy = true;
		message = null;
		const store = getStore();
		let done = 0;
		let failed = 0;
		for (const row of added) {
			const result = await store.create(slug, row.input);
			if (result.ok) done++;
			else failed++;
		}
		tables = [];
		mapping = [];
		busy = false;
		await invalidate('records:data');
		message = {
			text: [
				m.import_done({ count: String(done) }),
				failed ? m.import_failed({ count: String(failed) }) : ''
			]
				.filter(Boolean)
				.join(' '),
			tone: failed ? 'alert' : 'status'
		};
	}

	function template() {
		downloadText(`${slug}-vorlage.csv`, toCsv(definition, [], locale), 'text/csv;charset=utf-8');
	}

	function skipText(row: PlannedRow): string {
		switch (row.skip?.kind) {
			case 'required':
				return m.import_skip_required({ fields: row.skip.fields.map(label).join(', ') });
			case 'duplicate':
				return m.import_skip_duplicate();
			case 'empty':
				return m.import_skip_empty();
			default:
				return m.import_ok();
		}
	}
</script>

<svelte:head>
	<title>{m.import_title()} · {text(data.tool.name)} — Daily</title>
</svelte:head>

<PageHeader
	title={m.import_title()}
	trail={[
		{ label: m.nav_tools(), path: localized('/werkzeuge') },
		{ label: text(data.tool.name), path: listPath }
	]}
	description={m.import_intro()}
/>

<div class="pick">
	<div class="toolbar">
		<button type="button" disabled={busy} onclick={() => input?.click()}>
			<Icon name="upload" size={16} />{m.import_file()}
		</button>
		<button type="button" class="quiet" onclick={template}>{m.import_template()}</button>
		<input
			bind:this={input}
			class="file"
			type="file"
			accept=".xlsx,.csv,.txt,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
			aria-label={m.import_file()}
			onchange={read}
		/>
	</div>
	<p class="hint">{fileName || m.import_file_hint()}</p>
</div>

{#if message}
	<p class="message" role={message.tone}>
		{message.text}
		{#if message.tone === 'status'}
			<a href={resolve(listPath)}>{text(data.tool.name)}</a>
		{/if}
	</p>
{/if}

{#if split}
	{#if tables.length > 1}
		<div class="sheet">
			<label for="import-sheet">{m.import_sheet()}</label>
			<Select
				id="import-sheet"
				value={sheet}
				required
				items={tables.map((t, i) => ({ value: String(i), label: t.name }))}
				placeholder={m.import_sheet()}
				onchange={pickSheet}
			/>
		</div>
	{/if}

	<section class="step" aria-labelledby="import-columns">
		<h2 id="import-columns">{m.import_columns()}</h2>
		<p class="measure">{m.import_columns_hint()}</p>
		<div class="frame">
			<table class="daily-table">
				<thead>
					<tr>
						<th scope="col">{m.import_column()}</th>
						<th scope="col">{m.import_sample()}</th>
						<th scope="col">{m.import_field()}</th>
					</tr>
				</thead>
				<tbody>
					{#each split.header as title, column (column)}
						<tr>
							<th scope="row" id="import-col-{column}">{title || '—'}</th>
							<td class="sample">{sample(column)}</td>
							<td>
								<Select
									id="import-map-{column}"
									value={mapping[column] ?? ''}
									items={fieldItems}
									placeholder={m.import_ignore()}
									describedBy="import-col-{column}"
									onchange={(value) => (mapping[column] = value || null)}
								/>
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
		{#if unmappedRequired.length > 0}
			<p class="warn" role="note">
				{m.import_required_unmapped({ fields: unmappedRequired.join(', ') })}
			</p>
		{/if}
	</section>

	<section class="step" aria-labelledby="import-preview">
		<h2 id="import-preview">{m.import_preview()}</h2>
		<p>
			{m.import_counts({
				total: String(plan.length),
				added: String(added.length),
				skipped: String(plan.length - added.length)
			})}
		</p>
		<ol class="rows">
			{#each plan as row (row.line)}
				<li class:skipped={row.skip}>
					<span class="line">{m.import_line({ line: String(row.line) })}</span>
					<span class="title">{row.title || '—'}</span>
					<span class="badge" class:navy={!row.skip}>{skipText(row)}</span>
					{#if !row.skip && row.notes.length > 0}
						<ul class="notes">
							{#each row.notes as note (note.field + note.value)}
								<li>
									{(note.kind === 'unknown' ? m.import_note_unknown : m.import_note_invalid)({
										field: label(note.field),
										value: note.value
									})}
								</li>
							{/each}
						</ul>
					{/if}
				</li>
			{/each}
		</ol>
		<div class="toolbar">
			{#if added.length > 0}
				<button type="button" disabled={busy} onclick={create}>
					{busy ? m.import_busy() : m.import_confirm({ count: String(added.length) })}
				</button>
			{:else}
				<p class="warn">{m.import_none()}</p>
			{/if}
			<a class="button quiet" href={resolve(listPath)}>{m.records_cancel()}</a>
		</div>
	</section>
{/if}

<style>
	.pick {
		margin-top: 1.5rem;

		& .file {
			display: none;
		}

		& .hint {
			margin-top: 0.5rem;
			font-size: 14px;
			color: var(--ink3);
		}
	}

	.message {
		margin-top: 1rem;
		font-weight: 500;

		& a {
			margin-left: 0.35rem;
		}
	}

	.sheet {
		display: grid;
		gap: 0.35rem;
		max-width: 20rem;
		margin-top: 1.5rem;
		font-size: 14px;
	}

	.step {
		margin-top: 2rem;

		& h2 {
			margin: 0 0 0.5rem;
			font-size: 18px;
		}

		& .toolbar {
			margin-top: 1rem;
		}
	}

	.frame {
		margin-top: 1rem;
		overflow-x: auto;
		background: var(--sheet);
		border: 1px solid var(--rule2);
		border-radius: var(--radius-card);

		& td {
			min-width: 14rem;
		}

		& .sample {
			max-width: 18rem;
			overflow: hidden;
			text-overflow: ellipsis;
			white-space: nowrap;
			color: var(--ink3);
		}

		/* on phones each column stacks: its title, the first value, then the field */
		@media (max-width: 40rem) {
			& thead {
				position: absolute;
				width: 1px;
				height: 1px;
				overflow: hidden;
				clip-path: inset(50%);
			}

			& tr {
				display: grid;
				gap: 0.35rem;
				padding: 0.85rem 1rem;
				border-bottom: 1px solid var(--rule2);

				&:last-child {
					border-bottom: 0;
				}
			}

			& th,
			& td {
				display: block;
				min-width: 0;
				max-width: none;
				padding: 0;
				border-bottom: 0;
			}
		}
	}

	.warn {
		margin-top: 0.75rem;
		font-size: 14px;
		color: var(--wax);
	}

	.rows {
		display: grid;
		margin: 1rem 0 0;
		padding: 0;
		list-style: none;
		background: var(--sheet);
		border: 1px solid var(--rule2);
		border-radius: var(--radius-card);

		& > li {
			display: grid;
			grid-template-columns: 5.5rem minmax(0, 1fr) auto;
			gap: 0.25rem 0.75rem;
			align-items: baseline;
			padding: 0.6rem 1rem;
			border-bottom: 1px solid var(--rule2);

			&:last-child {
				border-bottom: 0;
			}

			&.skipped .title {
				color: var(--ink3);
			}
		}

		& .line {
			font-family: var(--mono);
			font-size: 12px;
			color: var(--ink3);
		}

		/* on phones the verdict moves under the title */
		@media (max-width: 40rem) {
			& > li {
				grid-template-columns: 4.5rem minmax(0, 1fr);
			}

			& .badge {
				grid-column: 2;
				justify-self: start;
				white-space: normal;
			}
		}

		& .notes {
			grid-column: 2 / -1;
			margin: 0;
			padding-left: 1rem;
			font-size: 13px;
			color: var(--wax);
		}
	}
</style>
