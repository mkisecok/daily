<!--
	@component
	Evidence filed on an entry: pick or drop files, see each with its size,
	day and who filed it, download it, remove it after confirming. The type
	and content are checked before anything is stored; an archived entry
	shows its files but takes no new ones. In the preview the files stay in
	this browser.
-->
<script lang="ts">
	import { invalidate } from '$app/navigation';
	import { formatShortDate } from '#lib/i18n/date.js';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import ConfirmDialog from '#lib/ui/ConfirmDialog.svelte';
	import Icon from '#lib/ui/Icon.svelte';
	import { getFileStore } from './index.js';
	import { ACCEPT, formatSize } from './rules.js';
	import type { FileError, FileMeta } from './types.js';

	let {
		recordId,
		archived = false,
		preview = false
	}: { recordId: string; archived?: boolean; preview?: boolean } = $props();

	const locale = getLocale();
	const store = getFileStore();

	let files = $state<FileMeta[]>([]);
	let busy = $state(false);
	let dragging = $state(false);
	let messages = $state<{ text: string; tone: 'status' | 'alert' }[]>([]);
	let input = $state<HTMLInputElement>();
	let pending = $state<FileMeta | null>(null);
	let confirmOpen = $state(false);

	async function load() {
		files = await store.list(recordId);
	}

	$effect(() => {
		void recordId;
		void load();
	});

	const problem: Record<FileError, (name: string) => string> = {
		empty: (name) => m.files_error_empty({ name }),
		'too-large': (name) => m.files_error_too_large({ name }),
		type: (name) => m.files_error_type({ name }),
		content: (name) => m.files_error_content({ name }),
		full: () => m.files_error_full(),
		archived: () => m.files_error_archived(),
		'not-found': (name) => m.files_error_failed({ name }),
		storage: (name) => m.files_error_storage({ name })
	};

	async function add(list: FileList | File[]) {
		if (archived || list.length === 0) return;
		busy = true;
		const filed: string[] = [];
		const refused: string[] = [];
		for (const file of list) {
			try {
				const result = await store.add(recordId, file);
				if (result.ok) filed.push(result.value.name);
				else refused.push(problem[result.error](file.name));
			} catch {
				refused.push(m.files_error_failed({ name: file.name }));
			}
		}
		// one line for what was filed, one per file that was not
		messages = [
			...(filed.length > 0
				? [{ text: m.files_added({ name: filed.join(', ') }), tone: 'status' as const }]
				: []),
			...refused.map((text) => ({ text, tone: 'alert' as const }))
		];
		busy = false;
		await load();
		// the entry's history names each filed document
		await invalidate('records:data');
	}

	function picked(event: Event & { currentTarget: HTMLInputElement }) {
		const list = [...(event.currentTarget.files ?? [])];
		event.currentTarget.value = '';
		void add(list);
	}

	function dropped(event: DragEvent) {
		event.preventDefault();
		dragging = false;
		void add([...(event.dataTransfer?.files ?? [])]);
	}

	async function download(file: FileMeta) {
		const blob = await store.content(file);
		if (!blob) return;
		const url = URL.createObjectURL(blob);
		const link = document.createElement('a');
		link.href = url;
		link.download = file.name;
		document.body.append(link);
		link.click();
		link.remove();
		setTimeout(() => URL.revokeObjectURL(url), 0);
	}

	function askRemove(file: FileMeta) {
		pending = file;
		confirmOpen = true;
	}

	async function remove() {
		if (!pending) return;
		await store.remove(pending);
		pending = null;
		messages = [];
		await load();
		await invalidate('records:data');
	}
</script>

<section class="files card no-print" aria-labelledby="files-title">
	<h2 id="files-title" class="eyebrow">{m.files_title()}</h2>
	{#if !archived}
		<p class="intro measure">{m.files_intro()}</p>
		<div
			class="drop"
			class:dragging
			role="group"
			ondragover={(event) => {
				event.preventDefault();
				dragging = true;
			}}
			ondragleave={() => (dragging = false)}
			ondrop={dropped}
		>
			<button type="button" class="button quiet" disabled={busy} onclick={() => input?.click()}>
				<Icon name="upload" size={16} />{busy ? m.files_busy() : m.files_add()}
			</button>
			<span class="hint">{m.files_drop()}</span>
			<input
				bind:this={input}
				class="file"
				type="file"
				multiple
				accept={ACCEPT}
				aria-label={m.files_add()}
				onchange={picked}
			/>
		</div>
	{/if}

	{#each messages as message, i (i)}
		<p class="message" role={message.tone}>{message.text}</p>
	{/each}

	{#if files.length === 0}
		<p class="none">{m.files_none()}</p>
	{:else}
		<ul class="list">
			{#each files as file (file.id)}
				<li>
					<span class="icon"><Icon name="file-text" size={18} /></span>
					<span class="what">
						<button
							type="button"
							class="name"
							aria-label={m.files_download({ name: file.name })}
							onclick={() => download(file)}>{file.name}</button
						>
						<span class="meta" title={m.files_fingerprint({ hash: file.sha256 })}>
							{formatSize(file.size, locale)} · {formatShortDate(
								file.createdAt,
								locale
							)}{#if file.author}
								· {file.author}{/if}
						</span>
					</span>
					{#if !archived}
						<button
							type="button"
							class="quiet remove"
							aria-label={m.files_remove({ name: file.name })}
							onclick={() => askRemove(file)}><Icon name="x" size={16} /></button
						>
					{/if}
				</li>
			{/each}
		</ul>
	{/if}

	{#if preview}
		<p class="note">{m.files_local()}</p>
	{/if}

	<ConfirmDialog
		bind:open={confirmOpen}
		title={m.files_remove_title()}
		body={m.files_remove_body({ name: pending?.name ?? '' })}
		confirmLabel={m.files_remove({ name: pending?.name ?? '' })}
		tone="danger"
		icon="trash"
		onconfirm={remove}
	/>
</section>

<style>
	.files {
		margin-top: 1.5rem;

		& .intro {
			margin-top: 0.5rem;
			font-size: 14px;
			color: var(--ink2);
		}
	}

	.drop {
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem;
		align-items: center;
		margin-top: 0.75rem;
		padding: 0.75rem 1rem;
		border: 1px dashed var(--rule2);
		border-radius: var(--radius);
		transition: background-color 0.12s ease;

		&.dragging {
			background: var(--navy-soft);
			border-color: var(--navy);
		}

		& .file {
			display: none;
		}

		& .hint {
			font-size: 14px;
			color: var(--ink3);
		}
	}

	.message {
		margin-top: 0.5rem;
		font-size: 14px;

		&[role='alert'] {
			color: var(--wax);
		}
	}

	.none,
	.note {
		margin-top: 0.75rem;
		font-size: 14px;
		color: var(--ink3);
	}

	.list {
		margin: 0.75rem 0 0;
		padding: 0;
		list-style: none;

		& li {
			display: flex;
			gap: 0.75rem;
			align-items: center;
			padding: 0.5rem 0;
			border-bottom: 1px solid var(--rule2);

			&:last-child {
				border-bottom: 0;
			}
		}

		& .icon {
			display: inline-flex;
			color: var(--ink3);
		}

		& .what {
			display: grid;
			flex: 1;
			min-width: 0;
		}

		& .name {
			overflow: hidden;
			padding: 0;
			font-size: 14.5px;
			color: var(--navy);
			text-align: left;
			text-overflow: ellipsis;
			white-space: nowrap;

			&:hover {
				text-decoration: underline;
			}
		}

		& .meta {
			font-family: var(--mono);
			font-size: 12px;
			color: var(--ink3);
		}
	}
</style>
