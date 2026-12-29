<!--
	@component
	The way back: the AI's answer goes in, and comes out with the real values
	in place of the placeholders. Placeholders the mapping does not know are
	listed, since the model invented or changed them.
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { restoreFrom } from '../restore.js';
	import type { Mapping } from '../types.js';

	let {
		mapping,
		stale,
		oncopy
	}: {
		/** the mapping of the text that was copied */
		mapping: Mapping;
		/** the text changed after it was copied */
		stale: boolean;
		oncopy: (text: string) => Promise<boolean>;
	} = $props();

	let reply = $state('');
	let copied = $state<boolean | null>(null);
	const restored = $derived(reply.trim() ? restoreFrom(reply, mapping) : null);
</script>

<div class="reply">
	<div>
		<label class="daily-label" for="anon-reply">{m.anon_reply()}</label>
		<p class="hint">{m.anon_reply_hint()}</p>
		<textarea id="anon-reply" rows="6" bind:value={reply} oninput={() => (copied = null)}
		></textarea>
	</div>

	{#if restored}
		{#if stale}<p class="notice">{m.anon_stale()}</p>{/if}
		<div>
			<label class="daily-label" for="anon-restored">{m.anon_restored()}</label>
			<textarea id="anon-restored" rows="8" readonly value={restored.text}></textarea>
			<p class="hint" aria-live="polite">
				{m.anon_restored_count({ count: restored.count, total: restored.total })}
			</p>
		</div>
		{#if restored.leftover.length > 0}
			<div class="leftover" role="status">
				<p>{m.anon_leftover()}</p>
				<ul>
					{#each restored.leftover as token (token)}<li><code>{token}</code></li>{/each}
				</ul>
			</div>
		{/if}
		<div class="toolbar">
			<button
				type="button"
				class="quiet"
				onclick={async () => (copied = await oncopy(restored.text))}>{m.anon_copy()}</button
			>
			<span class="status" aria-live="polite"
				>{copied === null ? '' : copied ? m.anon_copied() : m.anon_copy_failed()}</span
			>
		</div>
	{/if}
</div>

<style>
	.reply {
		display: grid;
		gap: 1rem;

		& textarea {
			width: 100%;
			font-size: 15px;

			&[readonly] {
				background: color-mix(in srgb, var(--risk-low) 12%, var(--sheet));
			}
		}

		& .hint,
		& .status {
			margin: 0 0 0.5rem;
			font-size: 13px;
			color: var(--ink3);
		}

		& .notice,
		& .leftover {
			margin: 0;
			padding: 0.7rem 1rem;
			font-size: 14px;
			border-radius: var(--radius-card);
		}

		& .notice {
			color: var(--navy);
			background: var(--navy-soft);
		}

		& .leftover {
			color: var(--wax);
			background: var(--wax-soft);

			& p {
				margin: 0 0 0.3rem;
			}

			& ul {
				display: flex;
				flex-wrap: wrap;
				gap: 0.25rem 1rem;
				margin: 0;
				padding: 0;
				list-style: none;
			}

			& code {
				font-family: var(--mono);
			}
		}
	}
</style>
