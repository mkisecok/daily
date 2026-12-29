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
	import { onDestroy } from 'svelte';
	import { fromBerlinInput } from '#lib/i18n/date.js';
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
	import LocalAiSetup from './LocalAiSetup.svelte';
	import { LOCAL_MODEL, LocalAiError } from './ollama.js';
	import type { Suggestion } from './reading.js';

	let { definition, apply, data, local }: AssistProps = $props();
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
		},
		'tom-katalog': {
			title: m.tomk_ai_title,
			intro: m.tomk_ai_intro,
			introLocal: m.tomk_ai_intro_local,
			choose: m.ki_ai_choose,
			asking: m.tomk_ai_asking,
			short: m.tomp_ai_err_short,
			long: m.tomk_ai_err_long,
			unbacked: m.tomp_ai_unbacked
		},
		betroffenenanfrage: {
			title: m.bta_ai_title,
			intro: m.bta_ai_intro,
			introLocal: m.bta_ai_intro_local,
			choose: m.ki_ai_choose,
			asking: m.bta_ai_asking,
			short: m.bta_ai_err_short,
			long: m.bta_ai_err_long,
			unbacked: m.ki_ai_unbacked
		},
		aufsichtsanfrage: {
			title: m.auf_ai_title,
			intro: m.auf_ai_intro,
			introLocal: m.auf_ai_intro_local,
			choose: m.ki_ai_choose,
			asking: m.auf_ai_asking,
			short: m.auf_ai_err_short,
			long: m.auf_ai_err_long,
			unbacked: m.ki_ai_unbacked
		},
		'ki-einfuehrung': {
			title: m.anb_ai_title,
			intro: m.anb_ai_intro,
			introLocal: m.anb_ai_intro_local,
			choose: m.ki_ai_choose,
			asking: m.anb_ai_asking,
			short: m.ki_ai_err_short,
			long: m.anb_ai_err_long,
			unbacked: m.ki_ai_unbacked
		},
		'software-einfuehrung': {
			title: m.anb_ai_title,
			intro: m.anb_ai_intro,
			introLocal: m.anb_ai_intro_local,
			choose: m.ki_ai_choose,
			asking: m.anb_ai_asking,
			short: m.ki_ai_err_short,
			long: m.anb_ai_err_long,
			unbacked: m.ki_ai_unbacked
		},
		datenpanne: {
			title: m.dp_ai_title,
			intro: m.dp_ai_intro,
			introLocal: m.dp_ai_intro_local,
			choose: m.ki_ai_choose,
			asking: m.dp_ai_asking,
			short: m.dp_ai_err_short,
			long: m.dp_ai_err_long,
			unbacked: m.ki_ai_unbacked
		},
		vvt: {
			title: m.vvt_ai_title,
			intro: m.vvt_ai_intro,
			introLocal: m.vvt_ai_intro_local,
			choose: m.ki_ai_choose,
			asking: m.vvt_ai_asking,
			short: m.vvt_ai_err_short,
			long: m.vvt_ai_err_long,
			unbacked: m.ki_ai_unbacked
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
	const intro = $derived(local && 'introLocal' in T ? T.introLocal() : T.intro());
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
	/** chosen suggestions by their key */
	let chosen = $state<Record<string, boolean>>({});
	let setupOpen = $state(false);
	/** the running reading on this computer, which can take a minute and be stopped */
	let controller: AbortController | null = null;

	onDestroy(() => controller?.abort());

	/** starts a reading that `cancel` or leaving the form stops, also while its file is opened */
	function begin(): AbortSignal {
		controller?.abort();
		controller = new AbortController();
		return controller.signal;
	}

	function errorText(code: unknown) {
		switch (code) {
			case 'empty':
				return T.short();
			case 'too-long':
				return T.long();
			case 'offline':
				return m.local_ai_offline();
			case 'model':
				return m.local_ai_model({ model: LOCAL_MODEL });
			case 'browser':
				return m.local_ai_browser();
			default:
				return m.doc_ai_err_failed();
		}
	}

	async function readFile(event: Event & { currentTarget: HTMLInputElement }) {
		const input = event.currentTarget;
		const file = input.files?.[0];
		input.value = '';
		if (!file) return;
		const name = file.name;
		const signal = begin();
		phase = { kind: 'busy', text: m.doc_ai_reading({ name }) };
		let document: string;
		try {
			// pdf.js is large; it loads only when a document is read
			const { extract } = await import('#lib/tools/pseudonymisierer/ingest/index.js');
			const result = await extract(file);
			if (signal.aborted) return;
			if (result.needsOcr) {
				phase = { kind: 'error', text: m.doc_ai_err_scan({ name }) };
				return;
			}
			document = result.text;
		} catch {
			if (signal.aborted) return;
			phase = { kind: 'error', text: m.doc_ai_err_file({ name }) };
			return;
		}
		await ask(document, name, signal, true);
	}

	/** parts of a long checklist asked at once; the rest wait their turn */
	const AT_ONCE = 3;

	type Answer =
		{ ok: true; suggestions: Suggestion[]; pseudonymised: number } | { ok: false; error?: string };

	/** a part of the document read by the model on this computer; the text does not leave it */
	async function askPartLocally(part: string, signal: AbortSignal): Promise<Answer> {
		try {
			const suggestions = await reading.local!.read(part, { signal });
			return suggestions ? { ok: true, suggestions, pseudonymised: 0 } : { ok: false };
		} catch (cause) {
			return { ok: false, error: cause instanceof LocalAiError ? cause.reason : undefined };
		}
	}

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
	async function ask(document: string, name: string, signal: AbortSignal, file = false) {
		const { length } = document.trim();
		if (local && (length < reading.minChars || length > reading.maxChars)) {
			phase = { kind: 'error', text: errorText(length < reading.minChars ? 'empty' : 'too-long') };
			return;
		}
		/** the server reads the whole document once per variant, the local model part by part */
		const asks = local
			? (reading.local?.partsOf?.(document) ?? [document.trim()]).map(
					(part) => () => askPartLocally(part, signal)
				)
			: (reading.variantsOf?.(data) ?? [undefined]).map(
					(variant) => () => askPart(document, variant)
				);
		const total = asks.length;
		let done = 0;
		const progress = () =>
			total > 1 ? `${T.asking()} ${m.doc_ai_progress({ done, total })}` : T.asking();
		phase = { kind: 'busy', text: progress() };
		const answers: Answer[] = [];
		let next = 0;
		async function worker() {
			while (next < total) {
				const index = next++;
				const answer = await asks[index]();
				if (signal.aborted) return;
				answers[index] = answer;
				// without Ollama the other parts would fail the same way
				if (!answer.ok && answer.error) next = total;
				done++;
				phase = { kind: 'busy', text: progress() };
			}
		}
		await Promise.all(Array.from({ length: Math.min(local ? 1 : AT_ONCE, total) }, worker));
		if (signal.aborted) return;
		const read = answers.filter((a): a is Extract<Answer, { ok: true }> => a.ok);
		if (read.length === 0) {
			const failed = answers.find((a) => !a.ok);
			const code = failed && !failed.ok ? failed.error : undefined;
			phase = { kind: 'error', text: errorText(code) };
			if (code === 'offline' || code === 'model') setupOpen = true;
			return;
		}
		const found = onlyNew(read.flatMap((a) => a.suggestions));
		const suggestions = reading.onlyShown ? found.filter(({ field }) => isShown(field)) : found;
		// a field already filled is not overwritten unless the user ticks it; the local model names
		// a real sentence even for a wrong answer, so there the user ticks everything
		chosen = Object.fromEntries(
			suggestions.map((s) => [keyOf(s), !local && s.backed && (s.adds || isEmpty(data[s.field]))])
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

	function cancel() {
		controller?.abort();
		phase = { kind: 'idle' };
	}

	/** several suggestions may add to the same field */
	const keyOf = (s: Suggestion) => (s.adds ? `${s.field}:${s.value}` : s.field);

	/** whether the form shows the field with what is entered so far */
	function isShown(field: string): boolean {
		return definition.sections.some(
			({ when, fields }) =>
				(!when || when(data)) &&
				fields.some((def) => def.id === field && (!def.when || def.when(data)))
		);
	}

	/**
	 * what two parts of a document both say appears once, and nothing the field already holds.
	 * Where one part says no to a checklist point another says yes to, the no is shown.
	 */
	function onlyNew(suggestions: Suggestion[]): Suggestion[] {
		const objections = suggestions.filter(
			({ field, value }) => value === 'nein' && fieldById(definition, field)?.type === 'check'
		);
		const ordered = [...objections, ...suggestions.filter((s) => !objections.includes(s))];
		const first = new Set(new Map(ordered.toReversed().map((s) => [keyOf(s), s])).values());
		return suggestions.filter(
			(s) => first.has(s) && !(s.adds && [data[s.field]].flat().includes(String(s.value)))
		);
	}

	function label({ field, adds }: Suggestion) {
		const def = fieldById(definition, field);
		if (!def) return field;

		// the lists of measures share one label, so there the section says which it is
		const sections = definition.sections.filter(({ fields }) =>
			fields.some(({ label }) => label.de === def.label.de)
		);
		const own = sections.find(({ fields }) => fields.some(({ id }) => id === field));
		return text(adds && own && sections.length > 1 ? own.title : def.label);
	}

	/** the suggested value as the record would show it */
	function shown(s: Suggestion) {
		const def = fieldById(definition, s.field);
		if (!def) return String(s.value);
		if (def.type === 'datetime') {
			return formatValue(def, fromBerlinInput(String(s.value)), getLocale());
		}
		const stored = s.value === 'true' ? true : s.value === 'false' ? false : s.value;
		return formatValue(def, stored as FieldValue, getLocale());
	}

	const count = $derived(
		phase.kind === 'review'
			? phase.suggestions.filter((s) => s.backed && chosen[keyOf(s)]).length
			: 0
	);

	function take() {
		if (phase.kind !== 'review') return;
		const patch: FormValues = {};
		for (const s of phase.suggestions) {
			if (!s.backed || !chosen[keyOf(s)]) continue;
			patch[s.field] = s.adds
				? ([patch[s.field] ?? data[s.field] ?? [], s.value].flat() as string[])
				: s.value;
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
		const taken = count;
		apply(patch);
		phase = { kind: 'applied', count: taken };
	}
</script>

{#if !reading.when || reading.when(data)}
	<section class="assist card" aria-labelledby="{uid}-title">
		<h2 id="{uid}-title"><Icon name="sparkles" size={18} /> {T.title()}</h2>
		<p class="measure">{intro}</p>

		{#if phase.kind === 'review'}
			<p class="status" role="status">
				{local
					? m.local_ai_found({ count: phase.suggestions.length, name: phase.name })
					: m.doc_ai_found({ count: phase.suggestions.length, name: phase.name })}
				{#if phase.replaced > 0}{m.doc_ai_pseudonymised({ count: phase.replaced })}{/if}
				{#if phase.missed > 0}{m.doc_ai_missed({ count: phase.missed })}{/if}
			</p>
			<ul class="suggestions">
				{#each phase.suggestions as s (keyOf(s))}
					<li data-backed={s.backed}>
						<label>
							<input type="checkbox" bind:checked={chosen[keyOf(s)]} disabled={!s.backed} />
							<span class="what">
								<span class="field">{label(s)}</span>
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
				{#if local && phase.kind === 'busy'}
					<button type="button" class="quiet" onclick={cancel}>{m.local_ai_cancel()}</button>
				{/if}
			</div>
			{#if reading.paste}
				<label class="daily-label" for="{uid}-paste">{m.ki_ai_paste()}</label>
				<textarea id="{uid}-paste" rows="4" bind:value={pasted}></textarea>
				<div class="toolbar">
					<button
						type="button"
						class="button quiet"
						onclick={() => ask(pasted, m.ki_ai_pasted_name(), begin())}
						disabled={phase.kind === 'busy' || pasted.trim() === ''}
					>
						{m.ki_ai_read_paste()}
					</button>
				</div>
			{/if}
			{#if local}
				<LocalAiSetup bind:open={setupOpen} />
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
