<!--
	@component
	"Rückfragen": every question answered partly, no or not yet, by section,
	to tick and send to the contractor. Beside the list the letter as it would
	go out, with the reviewer's notes and deadlines; one click copies it. It reads
	the saved answers: what is only planned still has to be asked.
-->
<script lang="ts">
	import { SvelteSet } from 'svelte/reactivity';
	import { m } from '#lib/paraglide/messages.js';
	import type { RecordData } from '../../../records/types.js';
	import { text } from '../../i18n.js';
	import type { Entry } from '../model.js';
	import type { Board } from './board.svelte.js';
	import { day, LABEL, short } from './text.js';

	let { board, data }: { board: Board; data: RecordData } = $props();

	const open = $derived(
		board.storedEntries.filter(
			(e) => e.answer === 'teilweise' || e.answer === 'nein' || e.answer === 'offen'
		)
	);
	/** what is not ticked; everything is asked unless the user takes it out */
	const left = new SvelteSet<string>();
	const picked = $derived(open.filter((entry) => !left.has(entry.id)));
	const bySection = $derived(
		board.stored
			.map((stats) => ({ stats, entries: open.filter((e) => e.section === stats.section) }))
			.filter(({ entries }) => entries.length > 0)
	);

	const field = (id: string) => (typeof data[id] === 'string' ? (data[id] as string).trim() : '');
	const letter = $derived.by(() => {
		const date = field('datum');
		const blocks = board.stored
			.map((stats) => {
				const list = picked.filter((e) => e.section === stats.section);
				if (!list.length) return '';
				const lines = list.map((entry: Entry) =>
					[
						`  ${entry.ref}  ${text(entry.text)}`,
						entry.note ? `        ${m.tomp_letter_state({ note: entry.note })}` : '',
						entry.due ? `        ${m.tomp_letter_due({ date: day(entry.due) })}` : ''
					]
						.filter(Boolean)
						.join('\n')
				);
				return `${stats.section.id} ${text(stats.section.title)}\n${lines.join('\n')}`;
			})
			.filter(Boolean);
		return [
			m.tomp_letter_open(),
			date ? m.tomp_letter_intro_dated({ date: day(date) }) : m.tomp_letter_intro(),
			blocks.join('\n\n'),
			`${m.tomp_letter_close()}\n${field('pruefer')}`.trim()
		].join('\n\n');
	});

	let copied = $state<'' | 'ok' | 'failed'>('');
	async function copy() {
		try {
			await navigator.clipboard.writeText(letter);
			copied = 'ok';
		} catch {
			copied = 'failed';
		}
	}
	function toggle(entry: Entry, on: boolean) {
		copied = '';
		if (on) left.delete(entry.id);
		else left.add(entry.id);
	}
</script>

{#if open.length === 0}
	<p class="empty">{m.tomp_asks_empty()}</p>
{:else}
	<div class="bar toolbar">
		<span>{m.tomp_asks_count({ count: picked.length, total: open.length })}</span>
		<span class="actions">
			<button type="button" class="quiet" onclick={() => left.clear()}>{m.tomp_asks_all()}</button>
			<button
				type="button"
				class="quiet"
				onclick={() => open.forEach((entry) => left.add(entry.id))}>{m.tomp_asks_none()}</button
			>
			<button type="button" disabled={!picked.length} onclick={copy}>{m.tomp_asks_copy()}</button>
			{#if copied}<span class="copied" class:failed={copied === 'failed'} role="status"
					>{copied === 'ok' ? m.tomp_asks_copied() : m.tomp_asks_copy_failed()}</span
				>{/if}
		</span>
	</div>
	<div class="split">
		<div class="list">
			{#each bySection as { stats, entries } (stats.section.id)}
				<h4>
					{stats.section.id}
					{short(text(stats.section.title))}<span>{entries.length}</span>
				</h4>
				{#each entries as entry (entry.id)}
					<label
						class="ask"
						onpointerenter={() => board.select({ kind: 'area', id: entry.area }, entry.ref)}
					>
						<input
							type="checkbox"
							checked={!left.has(entry.id)}
							onchange={(event) => toggle(entry, event.currentTarget.checked)}
						/>
						<span>
							<span class="chip" data-answer={entry.answer}>{LABEL[entry.answer]()}</span>
							<span class="ref">{entry.ref}</span>
							<span class="question">{text(entry.text)}</span>
							{#if entry.note}<span class="note">„{entry.note}“</span>{/if}
						</span>
					</label>
				{/each}
			{/each}
		</div>
		<div class="letter-wrap">
			<p class="kicker">{m.tomp_asks_preview()}</p>
			<pre class="letter">{letter}</pre>
		</div>
	</div>
{/if}

<style>
	.empty {
		font-size: 14px;
		color: var(--ink3);
	}

	.bar {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem 1rem;
		align-items: center;
		justify-content: space-between;
		margin-bottom: 0.75rem;
		font-size: 14px;
		color: var(--ink2);
	}

	.actions {
		display: inline-flex;
		flex-wrap: wrap;
		gap: 0.4rem;
		align-items: center;
	}

	.copied {
		font-size: 13px;
		color: var(--answer-yes);

		&.failed {
			color: var(--wax);
		}
	}

	.split {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		gap: 1.4rem;
		align-items: start;

		@container (max-width: 40rem) {
			grid-template-columns: minmax(0, 1fr);
		}
	}

	.list {
		max-height: 40rem;
		padding-right: 0.5rem;
		overflow: auto;
	}

	h4 {
		display: flex;
		justify-content: space-between;
		padding-bottom: 0.25rem;
		margin: 0.9rem 0 0;
		font-family: var(--serif);
		font-size: 15px;
		border-bottom: 1px solid var(--rule2);

		&:first-child {
			margin-top: 0;
		}

		& span {
			font-family: var(--sans);
			font-size: 13px;
			font-weight: 400;
			color: var(--ink3);
		}
	}

	.ask {
		display: grid;
		grid-template-columns: 1.4rem minmax(0, 1fr);
		gap: 0.4rem;
		padding: 0.45rem 0;
		font-size: 14px;
		cursor: pointer;
		border-bottom: 1px solid var(--rule2);

		& input {
			margin-top: 0.2rem;
			accent-color: var(--navy);
		}
	}

	.question {
		display: -webkit-box;
		overflow: hidden;
		-webkit-line-clamp: 2;
		-webkit-box-orient: vertical;
		line-clamp: 2;
	}

	.note {
		display: block;
		font-size: 13px;
		font-style: italic;
		color: var(--ink2);
	}

	.ref {
		font-family: var(--mono);
		font-size: 12px;
		color: var(--ink3);
	}

	.chip {
		padding: 0 0.4rem;
		margin-right: 0.3rem;
		font-size: 12px;
		line-height: 1.6;
		background: color-mix(in oklab, var(--fill) 22%, transparent);
		border-radius: 4px;
	}

	.letter-wrap {
		position: sticky;
		top: 1rem;
	}

	.kicker {
		margin-bottom: 0.3rem;
		font-size: 12.5px;
		color: var(--ink3);
	}

	.letter {
		max-height: 37rem;
		padding: 0.8rem;
		margin: 0;
		overflow: auto;
		font-family: var(--sans);
		font-size: 13px;
		line-height: 1.55;
		white-space: pre-wrap;
		background: var(--canvas);
		border: 1px solid var(--rule2);
		border-radius: 8px;
	}

	[data-answer='teilweise'] {
		--fill: var(--answer-partly);
	}

	[data-answer='nein'] {
		--fill: var(--answer-no);
	}

	[data-answer='offen'] {
		--fill: var(--answer-open-edge);
	}
</style>
