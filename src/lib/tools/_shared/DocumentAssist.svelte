<!--
	@component
	Reads a document into a record form with AI: a processor contract into the
	AVV check, a vendor's product description into the AI register, a piece of
	evidence against the questions of a checklist's template. A file is
	read in the browser; text can also be pasted where the tool allows it. The
	server pseudonymises the text before the model sees it. Each suggestion
	shows its section and the quote it rests on; only suggestions whose quote
	was found in the document can be taken over, and nothing is saved until
	the form is.
-->
<script lang="ts">
	import { getLocale } from '#lib/paraglide/runtime.js';
	import { m } from '#lib/paraglide/messages.js';
	import type { FormValues } from '#lib/records/ui/inputs.js';
	import { formatValue } from '#lib/records/format.js';
	import type { FieldValue } from '#lib/records/types.js';
	import { fieldById, isEmpty } from '#lib/records/validate.js';
	import { text } from '#lib/tools/i18n.js';
	import Icon from '#lib/ui/Icon.svelte';
	import { noteId } from '../../records/checks.js';
	import type { AssistProps } from '../assists.js';
	import { documentReadings } from '../readings.js';
	import type { Suggestion } from './reading.js';

	let { definition, apply, data }: AssistProps = $props();
	/** ids of its own, since a form may carry more than one helper */
	const uid = $props.id();

	const reading = $derived(documentReadings[definition.slug]!);
	/** the wording that differs by document */
	const WORDING = {
		'ki-register': {
			title: m.ki_ai_title,
			intro: m.ki_ai_intro,
			choose: m.ki_ai_choose,
			asking: m.ki_ai_asking,
			short: m.ki_ai_err_short,
			long: m.ki_ai_err_long,
			unbacked: m.ki_ai_unbacked
		},
		'tom-pruefung': {
			title: m.tomp_ai_title,
			intro: m.tomp_ai_intro,
			choose: m.tomp_ai_choose,
			asking: m.tomp_ai_asking,
			short: m.tomp_ai_err_short,
			long: m.tomp_ai_err_long,
			unbacked: m.tomp_ai_unbacked
		},
		dsfa: {
			title: m.dsfa_ai_title,
			intro: m.dsfa_ai_intro,
			choose: m.dsfa_ai_choose,
			asking: m.dsfa_ai_asking,
			short: m.dsfa_ai_err_short,
			long: m.dsfa_ai_err_long,
			unbacked: m.dsfa_ai_unbacked
		},
		pruefkatalog: {
			title: m.pk_ai_title,
			intro: m.pk_ai_intro,
			choose: m.pk_ai_choose,
			asking: m.pk_ai_asking,
			short: m.pk_ai_err_short,
			long: m.pk_ai_err_long,
			unbacked: m.pk_ai_unbacked
		}
	};
	const T = $derived(
		WORDING[definition.slug as keyof typeof WORDING] ?? {
			title: m.avv_ai_title,
			intro: m.avv_ai_intro,
			choose: m.avv_ai_choose,
			asking: m.avv_ai_asking,
			short: m.avv_ai_err_short,
			long: m.avv_ai_err_long,
			unbacked: m.avv_ai_unbacked
		}
	);
	let pasted = $state('');

	type Phase =
		| { kind: 'idle' }
		| { kind: 'busy'; text: string }
		| { kind: 'error'; text: string }
		| {
				kind: 'review';
				name: string;
				/** a file was read, not pasted text: its name is listed as evidence */
				file: boolean;
				suggestions: Suggestion[];
				replaced: number;
				/** parts of the checklist that could not be read */
				missed: number;
		  }
		| { kind: 'applied'; count: number };

	let phase = $state<Phase>({ kind: 'idle' });
	/** chosen suggestions by field id */
	let chosen = $state<Record<string, boolean>>({});

	const errorText = (code: unknown) =>
		code === 'empty' ? T.short() : code === 'too-long' ? T.long() : m.doc_ai_err_failed();

	async function readFile(event: Event & { currentTarget: HTMLInputElement }) {
		const input = event.currentTarget;
		const file = input.files?.[0];
		input.value = '';
		if (!file) return;
		const name = file.name;
		phase = { kind: 'busy', text: m.doc_ai_reading({ name }) };
		let document: string;
		try {
			// pdf.js is large; it loads only when a document is read
			const { extract } = await import('#lib/tools/pseudonymisierer/ingest/index.js');
			const result = await extract(file);
			if (result.needsOcr) {
				phase = { kind: 'error', text: m.doc_ai_err_scan({ name }) };
				return;
			}
			document = result.text;
		} catch {
			phase = { kind: 'error', text: m.doc_ai_err_file({ name }) };
			return;
		}
		await ask(document, name, true);
	}

	/** parts of a long checklist asked at once; the rest wait their turn */
	const AT_ONCE = 3;

	type Answer =
		{ ok: true; suggestions: Suggestion[]; pseudonymised: number } | { ok: false; error?: string };

	async function askPart(document: string, variant: string | undefined): Promise<Answer> {
		try {
			const response = await fetch('/api/ai/lesen', {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ tool: definition.slug, text: document, variant })
			});
			const body = await response.json().catch(() => null);
			return body?.ok ? body : { ok: false, error: body?.error };
		} catch {
			return { ok: false };
		}
	}

	/** reads the document against every part of the checklist and joins the suggestions */
	async function ask(document: string, name: string, file = false) {
		const parts = reading.variantsOf ? reading.variantsOf(data) : [undefined];
		const total = parts.length;
		let done = 0;
		const progress = () =>
			total > 1 ? `${T.asking()} ${m.doc_ai_progress({ done, total })}` : T.asking();
		phase = { kind: 'busy', text: progress() };
		const answers: Answer[] = [];
		let next = 0;
		async function worker() {
			while (next < total) {
				const index = next++;
				answers[index] = await askPart(document, parts[index]);
				done++;
				phase = { kind: 'busy', text: progress() };
			}
		}
		await Promise.all(Array.from({ length: Math.min(AT_ONCE, total) }, worker));
		const read = answers.filter((a): a is Extract<Answer, { ok: true }> => a.ok);
		if (read.length === 0) {
			const failed = answers.find((a) => !a.ok);
			phase = { kind: 'error', text: errorText(failed && !failed.ok ? failed.error : undefined) };
			return;
		}
		const suggestions = read.flatMap((a) => a.suggestions);
		// a field already filled is not overwritten unless the user ticks it
		chosen = Object.fromEntries(
			suggestions.map((s) => [s.field, s.backed && isEmpty(data[s.field])])
		);
		phase = {
			kind: 'review',
			name,
			file,
			suggestions,
			// every part sends the same text, so its count of placeholders is the same
			replaced: Math.max(...read.map((a) => a.pseudonymised)),
			missed: total - read.length
		};
	}

	function label(field: string) {
		const def = fieldById(definition, field);
		return def ? text(def.label) : field;
	}

	/** the suggested value as the record would show it */
	function shown(s: Suggestion) {
		const def = fieldById(definition, s.field);
		if (!def) return String(s.value);
		const stored = s.value === 'true' ? true : s.value === 'false' ? false : s.value;
		return formatValue(def, stored as FieldValue, getLocale());
	}

	const count = $derived(
		phase.kind === 'review'
			? phase.suggestions.filter((s) => s.backed && chosen[s.field]).length
			: 0
	);

	function take() {
		if (phase.kind !== 'review') return;
		const patch: FormValues = {};
		for (const s of phase.suggestions) {
			if (!s.backed || !chosen[s.field]) continue;
			patch[s.field] = s.value;
			// the quote goes into the point's note, so the record and its history show the source
			if (reading.noteFor && fieldById(definition, s.field)?.type === 'check') {
				// a note written before stays; the source follows it, on the one line a note has
				const before = data[noteId(s.field)];
				const note = reading.noteFor(s, getLocale(), phase.name);
				patch[noteId(s.field)] =
					typeof before === 'string' && before.trim() && !before.includes(note)
						? `${before.trim()} · ${note}`
						: note;
			}
		}
		// a document read from a file joins the evidence of the entry, once
		const listed = reading.evidenceField ? data[reading.evidenceField] : null;
		if (reading.evidenceField && phase.file && Object.keys(patch).length > 0) {
			const lines = typeof listed === 'string' && listed.trim() ? listed.split('\n') : [];
			if (!lines.includes(phase.name)) {
				patch[reading.evidenceField] = [...lines, phase.name].join('\n');
			}
		}
		apply(patch);
		phase = {
			kind: 'applied',
			count: Object.keys(patch).filter(
				(id) => !id.endsWith('_notiz') && id !== reading.evidenceField
			).length
		};
	}
</script>

{#if !reading.when || reading.when(data)}
	<section class="assist card" aria-labelledby="{uid}-title">
		<h2 id="{uid}-title"><Icon name="sparkles" size={18} /> {T.title()}</h2>
		<p class="measure">{T.intro()}</p>

		{#if phase.kind === 'review'}
			<p class="status" role="status">
				{m.doc_ai_found({ count: phase.suggestions.length, name: phase.name })}
				{#if phase.replaced > 0}{m.doc_ai_pseudonymised({ count: phase.replaced })}{/if}
				{#if phase.missed > 0}{m.doc_ai_missed({ count: phase.missed })}{/if}
			</p>
			<ul class="suggestions">
				{#each phase.suggestions as s (s.field)}
					<li data-backed={s.backed}>
						<label>
							<input type="checkbox" bind:checked={chosen[s.field]} disabled={!s.backed} />
							<span class="what">
								<span class="field">{label(s.field)}</span>
								<span class="value">{shown(s)}</span>
							</span>
						</label>
						{#if s.quote}
							<blockquote>
								{#if s.where}<span class="where">{s.where}</span>{/if}
								„{s.quote}“
							</blockquote>
						{/if}
						{#if !s.backed}
							<p class="unbacked"><Icon name="alert-triangle" size={14} /> {T.unbacked()}</p>
						{/if}
					</li>
				{/each}
			</ul>
			<div class="toolbar">
				<button type="button" onclick={take} disabled={count === 0}>
					{m.doc_ai_apply({ count })}
				</button>
				<button type="button" class="quiet" onclick={() => (phase = { kind: 'idle' })}>
					{m.doc_ai_discard()}
				</button>
			</div>
		{:else}
			{#if phase.kind === 'busy'}
				<p class="status" role="status" aria-live="polite">{phase.text}</p>
			{:else if phase.kind === 'error'}
				<p class="status error" role="alert">{phase.text}</p>
			{:else if phase.kind === 'applied'}
				<p class="status" role="status">{m.doc_ai_applied({ count: phase.count })}</p>
			{/if}
			<div class="toolbar">
				<label class="button quiet file" aria-disabled={phase.kind === 'busy'}>
					<Icon name="file-text" size={16} />
					{T.choose()}
					<input
						type="file"
						accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
						onchange={readFile}
						disabled={phase.kind === 'busy'}
					/>
				</label>
			</div>
			{#if reading.paste}
				<label class="daily-label" for="{uid}-paste">{m.ki_ai_paste()}</label>
				<textarea id="{uid}-paste" rows="4" bind:value={pasted}></textarea>
				<div class="toolbar">
					<button
						type="button"
						class="button quiet"
						onclick={() => ask(pasted, m.ki_ai_pasted_name())}
						disabled={phase.kind === 'busy' || pasted.trim() === ''}
					>
						{m.ki_ai_read_paste()}
					</button>
				</div>
			{/if}
		{/if}
	</section>
{/if}

<style>
	.assist {
		display: grid;
		gap: 0.75rem;
		margin-bottom: 1.5rem;

		& h2 {
			display: flex;
			align-items: center;
			gap: 0.4rem;
			font-size: 17px;
		}

		& > p {
			font-size: 14px;
			color: var(--ink2);
		}
	}

	.status {
		font-size: 14px;

		&.error {
			color: var(--wax);
		}
	}

	/* the file input stays usable by keyboard but is drawn as the button around it */
	.file {
		position: relative;
		cursor: pointer;

		& input {
			position: absolute;
			inset: 0;
			opacity: 0;
			cursor: pointer;
		}

		&:focus-within {
			outline: 2px solid var(--primary);
			outline-offset: 2px;
		}
	}

	.suggestions {
		display: grid;
		list-style: none;
		border-top: 1px solid var(--rule2);

		& li {
			display: grid;
			gap: 0.35rem;
			padding: 0.65rem 0;
			border-bottom: 1px solid var(--rule2);
		}

		& label {
			display: flex;
			align-items: flex-start;
			gap: 0.6rem;
			cursor: pointer;
		}

		& input {
			flex: none;
			margin-top: 0.2rem;
		}

		& .what {
			display: flex;
			flex-wrap: wrap;
			gap: 0.15rem 0.75rem;
			min-width: 0;
		}

		& .field {
			font-size: 14px;
			overflow-wrap: anywhere;
		}

		& .value {
			font-size: 14px;
			font-weight: 600;
			overflow-wrap: anywhere;
			white-space: pre-line;
		}

		& blockquote {
			margin: 0 0 0 1.6rem;
			padding-left: 0.75rem;
			font-size: 13px;
			color: var(--ink2);
			border-left: 2px solid var(--rule2);
			overflow-wrap: anywhere;
		}

		& .where {
			margin-right: 0.35rem;
			font-weight: 600;
		}

		& .unbacked {
			display: flex;
			align-items: center;
			gap: 0.3rem;
			margin-left: 1.6rem;
			font-size: 13px;
			color: var(--wax);
		}

		& li[data-backed='false'] label {
			color: var(--ink3);
			cursor: default;
		}
	}
</style>
