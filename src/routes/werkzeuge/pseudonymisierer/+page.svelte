<script lang="ts">
	import { onDestroy, onMount, tick } from 'svelte';
	import { SvelteMap, SvelteSet } from 'svelte/reactivity';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import { demo } from '#lib/tools/_shared/demo/demo.svelte.js';
	import LocalAiSetup from '#lib/tools/_shared/LocalAiSetup.svelte';
	import { LOCAL_MODEL } from '#lib/tools/_shared/ollama.js';
	import ToolHeader from '#lib/tools/_shared/ToolHeader.svelte';
	import { text } from '#lib/tools/i18n.js';
	import { buildRun, detect, suggest } from '#lib/tools/pseudonymisierer/detect.js';
	import {
		groupOf,
		withChoices,
		withDates,
		type FindingGroup
	} from '#lib/tools/pseudonymisierer/groups.js';
	import { extract, ExtractError } from '#lib/tools/pseudonymisierer/ingest/index.js';
	import { PAGE_BREAK, pagesOf } from '#lib/tools/pseudonymisierer/pages.js';
	import { DEFAULT_OFF, RULE_KEYS } from '#lib/tools/pseudonymisierer/rules.js';
	import { SAMPLE } from '#lib/tools/pseudonymisierer/sample.js';
	import {
		AI_NOTE,
		readTerms,
		termList,
		withoutNever,
		writeTerms,
		type Terms
	} from '#lib/tools/pseudonymisierer/terms.js';
	import type { Mapping, RuleKey, TokenType } from '#lib/tools/pseudonymisierer/types.js';
	import DetectionSettings from '#lib/tools/pseudonymisierer/ui/DetectionSettings.svelte';
	import FindingList from '#lib/tools/pseudonymisierer/ui/FindingList.svelte';
	import FindingReview from '#lib/tools/pseudonymisierer/ui/FindingReview.svelte';
	import GroupFilter from '#lib/tools/pseudonymisierer/ui/GroupFilter.svelte';
	import { TYPE_LABEL, typeItems } from '#lib/tools/pseudonymisierer/ui/labels.js';
	import { LocalSearch } from '#lib/tools/pseudonymisierer/ui/local-search.svelte.js';
	import ModeNav from '#lib/tools/pseudonymisierer/ui/ModeNav.svelte';
	import PageView from '#lib/tools/pseudonymisierer/ui/PageView.svelte';
	import ReplyRestore from '#lib/tools/pseudonymisierer/ui/ReplyRestore.svelte';
	import Select from '#lib/ui/form/Select.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const ACCEPT = '.pdf,.docx,.txt,.md,.markdown,.csv,.tsv,.log,.json,.xml';
	/** long enough that the AI does not start in the middle of a sentence being typed */
	const TYPING_PAUSE_MS = 1500;

	let source = $state('');
	/** the text field is open; else the text shows with its findings */
	let editing = $state(true);
	let fileName = $state('');
	let heading = $state<HTMLElement | null>(null);

	/** the browser's own term lists and settings, kept across visits */
	let terms = $state(readTerms());
	const isRuleKey = (key: string): key is RuleKey => (RULE_KEYS as string[]).includes(key);
	/** the user's saved standard, when there is one */
	const mine = $derived(terms.mine?.filter(isRuleKey) ?? null);
	const active = new SvelteSet<RuleKey>(
		readTerms().mine?.filter(isRuleKey) ?? RULE_KEYS.filter((key) => !DEFAULT_OFF.has(key))
	);
	const saved = $derived(
		mine !== null && active.size === mine.length && mine.every((key) => active.has(key))
	);

	const search = new LocalSearch();
	const manualMarks = new SvelteMap<string, TokenType>();
	/** a value the user ruled on: true replaces it, false leaves it readable */
	const choices = new SvelteMap<string, boolean>();
	const groupsOff = new SvelteSet<FindingGroup>();

	let manualValue = $state('');
	let manualType = $state<TokenType>('NAME');
	let status = $state<{ text: string; error: boolean } | null>(null);
	let reading = $state(false);
	let dropping = $state(false);
	/** what was copied out last; a reply is restored against this mapping */
	let sent = $state.raw<{ text: string; mapping: Mapping } | null>(null);
	let copyFailed = $state(false);

	const always = $derived(termList(terms.always));
	const never = $derived(termList(terms.never));
	/** own terms count as marks; a hand mark on the same value wins */
	const marks = $derived(
		new Map<string, TokenType>([
			...always.map((term): [string, TokenType] => [term, 'CUSTOM']),
			...manualMarks
		])
	);
	const readable = $derived(
		new Set([...choices].filter(([, replace]) => !replace).map(([value]) => value))
	);
	const found = $derived(detect(source, active, marks, readable, [], search.marks));
	const spans = $derived(
		withChoices(
			withoutNever(withDates(source, found), never),
			// dates are switched by their rule, so the saved standard keeps them
			new Set<FindingGroup>([...groupsOff, ...(active.has('anydate') ? [] : ['date' as const])]),
			choices
		)
	);
	const run = $derived(buildRun(source, spans));
	const rows = $derived([...run.findings, ...run.muted]);
	const suggestions = $derived(suggest(source, spans));

	const note = getLocale() === 'de' ? AI_NOTE.de : AI_NOTE.en;
	/** the text for the AI: page breaks of an imported PDF become blank lines */
	const sendable = $derived(run.text.replaceAll(PAGE_BREAK, ''));
	/** exactly what goes into the AI chat: the note, if wanted, then the text */
	const outgoing = $derived(sendable.trim() && terms.note ? `${note}\n\n${sendable}` : sendable);
	const isStale = $derived(sent !== null && sent.text !== outgoing);
	const isCopied = $derived(sent !== null && !isStale && !copyFailed);

	const isSensitive = (row: (typeof rows)[number]) => groupOf(row) === 'sensitive';
	const sensitiveMasked = $derived(run.findings.filter(isSensitive).length);
	const sensitiveReadable = $derived(run.muted.filter(isSensitive).length);
	const aiCount = $derived(rows.filter((row) => row.ai).length);

	const pages = $derived(pagesOf(source));
	let page = $state(0);
	let finding = $state(0);
	let view = $state<'masked' | 'real' | 'review'>('masked');
	const views = [
		{ id: 'masked', label: m.anon_view_masked },
		{ id: 'real', label: m.anon_view_real },
		{ id: 'review', label: m.anon_view_review }
	] as const;
	let marked = $state<HTMLElement | null>(null);

	const aiState = $derived.by((): { tone: 'ok' | 'busy' | 'alert' | 'off'; label: string } => {
		const { phase } = search;
		if (!terms.ai) return { tone: 'off', label: m.anon_ai_off() };
		if (phase.kind === 'waiting') return { tone: 'busy', label: m.anon_ai_reading() };
		if (phase.kind === 'busy') {
			const progress = { n: String(phase.done + 1), total: String(phase.total) };
			return { tone: 'busy', label: m.anon_ai_reading_part(progress) };
		}
		if (phase.kind === 'error') return { tone: 'alert', label: m.anon_ai_unreachable() };
		if (phase.kind === 'done' && source.trim()) {
			return phase.unread > 0
				? { tone: 'alert', label: m.anon_ai_partly() }
				: { tone: 'ok', label: m.anon_ai_read({ count: String(aiCount) }) };
		}
		return { tone: 'ok', label: m.anon_ai_ready() };
	});

	/** what the user has to know before copying when the AI did not read everything */
	const aiProblem = $derived.by(() => {
		const { phase } = search;
		if (!terms.ai) return null;
		if (phase.kind === 'done' && phase.unread > 0) {
			return m.anon_ai_unread({ count: String(phase.unread) });
		}
		if (phase.kind !== 'error') return null;
		if (phase.reason === 'browser') return m.local_ai_browser();
		if (phase.reason === 'failed') return m.anon_ai_failed();
		const cause =
			phase.reason === 'model' ? m.anon_ai_model({ model: LOCAL_MODEL }) : m.anon_ai_offline();
		return `${cause} ${m.anon_ai_missing()}`;
	});
	const needsSetup = $derived(
		search.phase.kind === 'error' &&
			(search.phase.reason === 'offline' || search.phase.reason === 'model')
	);

	/** the demo shows the rules alone: a search would keep the viewer waiting */
	function readAlong(delay: number) {
		if (terms.ai && !demo.active) search.schedule(source, delay);
	}

	/** closes the text field and puts the keyboard where the result starts */
	async function show() {
		editing = false;
		page = 0;
		finding = 0;
		await tick();
		heading?.focus({ preventScroll: true });
	}

	function typed(event: Event & { currentTarget: HTMLTextAreaElement }) {
		const wasEmpty = !source.trim();
		source = event.currentTarget.value;
		const isPaste = event instanceof InputEvent && event.inputType === 'insertFromPaste';
		readAlong(isPaste ? 0 : TYPING_PAUSE_MS);
		if (wasEmpty && isPaste && source.trim()) void show();
	}

	function saveTerms(change: Partial<Terms>) {
		terms = { ...terms, ...change };
		writeTerms(terms);
		if (change.ai) readAlong(0);
		else if (change.ai === false) search.cancel();
	}

	function toggle(value: string) {
		choices.set(value, !run.findings.some((row) => row.original === value));
	}

	function toggleGroup(group: FindingGroup, replace: boolean) {
		for (const row of rows) if (groupOf(row) === group) choices.delete(row.original);
		if (group === 'date') {
			if (replace) active.add('anydate');
			else active.delete('anydate');
		} else if (replace) {
			groupsOff.delete(group);
		} else {
			groupsOff.add(group);
		}
	}

	/** a mark by hand wins over every detector and every group */
	function markAs(value: string, type: TokenType) {
		manualMarks.set(value, type);
		choices.set(value, true);
	}

	function unmark(value: string) {
		manualMarks.delete(value);
		choices.delete(value);
	}

	/** a selection inside the text becomes the value to mark, unless it holds a placeholder */
	function takeSelection() {
		const selection = document.getSelection();
		if (!marked || !selection?.anchorNode || !marked.contains(selection.anchorNode)) return;
		const selected = selection.toString().trim();
		if (selected && selected.length <= 120 && source.includes(selected)) manualValue = selected;
	}

	async function importFile(file: File | undefined) {
		if (!file || reading) return;
		reading = true;
		status = { text: m.anon_reading(), error: false };
		const { name } = file;
		try {
			const result = await extract(file);
			if (result.needsOcr) {
				status = { text: m.anon_err_no_text({ name }), error: true };
				return;
			}
			source = source.trim() ? `${source.trimEnd()}\n\n${result.text}` : result.text;
			fileName = name;
			status = null;
			readAlong(0);
			await show();
		} catch (failure) {
			const reason = failure instanceof ExtractError ? failure.reason : null;
			status = {
				text:
					reason === 'unsupported'
						? m.anon_err_unsupported({ name })
						: reason === 'too-large'
							? m.anon_err_too_large({ name })
							: m.anon_err_failed({ name }),
				error: true
			};
		} finally {
			reading = false;
		}
	}

	function loadSample() {
		source = SAMPLE;
		readAlong(0);
		void show();
	}

	async function copy(value: string): Promise<boolean> {
		try {
			await navigator.clipboard.writeText(value);
			return true;
		} catch {
			return false;
		}
	}

	async function copyOutgoing() {
		const snapshot = { text: outgoing, mapping: { ...run.mapping } };
		// the demo leaves the viewer's clipboard alone
		copyFailed = !demo.active && !(await copy(snapshot.text));
		sent = snapshot;
	}

	function clear() {
		source = '';
		fileName = '';
		editing = true;
		sent = null;
		status = null;
		copyFailed = false;
		manualValue = '';
		manualMarks.clear();
		choices.clear();
		groupsOff.clear();
		search.reset();
	}

	// an earlier version could load a name model; whatever it left in the cache goes
	onMount(() => {
		if ('caches' in window) void caches.delete('daily-gliner-v1').catch(() => {});
	});
	onDestroy(() => search.cancel());
</script>

<svelte:document onselectionchange={takeSelection} />

<svelte:head>
	<title>{text(data.tool.name)} — Daily</title>
	<meta name="description" content={text(data.tool.summary)} />
</svelte:head>

<ToolHeader tool={data.tool} />

<div class="workbench">
	<header class="band">
		<ModeNav current="text" />
		<p>{m.anon_band()}</p>
		<span class="ai-state" data-tone={aiState.tone} role="status">{aiState.label}</span>
	</header>

	{#if editing}
		<section
			class="surface entry"
			class:dropping
			aria-labelledby="anon-entry"
			ondragover={(event) => {
				event.preventDefault();
				dropping = true;
			}}
			ondragleave={() => (dropping = false)}
			ondrop={(event) => {
				event.preventDefault();
				dropping = false;
				void importFile(event.dataTransfer?.files[0]);
			}}
		>
			<h2 id="anon-entry">{m.anon_entry()}</h2>
			<p class="hint">{terms.ai ? m.anon_entry_hint() : m.anon_entry_hint_rules()}</p>
			<label class="visually-hidden" for="anon-source">{m.anon_source()}</label>
			<textarea id="anon-source" rows={source ? 14 : 7} value={source} oninput={typed}></textarea>
			<div class="toolbar">
				{#if source.trim()}
					<button type="button" onclick={show}>{m.anon_entry_done()}</button>
				{/if}
				<label class="button quiet file" aria-disabled={reading || undefined}>
					{m.anon_import()}
					<input
						type="file"
						accept={ACCEPT}
						disabled={reading}
						onchange={(event) => {
							const [file] = event.currentTarget.files ?? [];
							event.currentTarget.value = '';
							void importFile(file);
						}}
					/>
				</label>
				{#if source.trim()}
					<button type="button" class="quiet" onclick={clear}>{m.anon_clear()}</button>
				{:else}
					<button type="button" class="quiet" data-demo="sample" onclick={loadSample}
						>{m.anon_sample()}</button
					>
				{/if}
				<span class="status" class:error={status?.error} aria-live="polite"
					>{status?.text ?? ''}</span
				>
			</div>
		</section>
	{:else}
		{#if aiProblem}
			<div class="problem" role="alert">
				<p>{aiProblem}</p>
				<button type="button" class="button quiet" onclick={() => search.search(source)}
					>{m.anon_ai_retry()}</button
				>
				{#if needsSetup}<LocalAiSetup />{/if}
			</div>
		{/if}

		<section class="surface result" aria-labelledby="anon-result">
			<div class="head">
				<h2 id="anon-result" tabindex="-1" bind:this={heading}>{fileName || m.anon_pasted()}</h2>
				<button type="button" class="button ghost" onclick={() => (editing = true)}
					>{m.anon_edit()}</button
				>
				<button type="button" class="button ghost" onclick={clear}>{m.anon_new()}</button>
			</div>

			<GroupFilter {rows} ontoggle={toggleGroup} />

			<div class="views" role="group" aria-label={m.anon_views()}>
				{#each views as { id, label } (id)}
					<button type="button" aria-pressed={view === id} onclick={() => (view = id)}
						>{label()}</button
					>
				{/each}
			</div>

			<div class="text">
				{#if view === 'review'}
					<FindingReview
						text={source}
						{spans}
						{pages}
						bind:index={finding}
						onpage={(at) => (page = at)}
						typeLabel={(type) => TYPE_LABEL[type]()}
						ontoggle={toggle}
					/>
				{:else}
					{#if view === 'masked' && terms.note}<p class="note">{note}</p>{/if}
					<PageView
						text={source}
						{spans}
						{pages}
						masked={view === 'masked'}
						bind:page
						bind:element={marked}
						ontoggle={toggle}
					/>
				{/if}
			</div>

			{#if manualValue}
				<form
					class="manual"
					onsubmit={(event) => {
						event.preventDefault();
						markAs(manualValue.trim(), manualType);
						manualValue = '';
					}}
				>
					<label>
						<span class="daily-label">{m.anon_manual_value()}</span>
						<input type="text" bind:value={manualValue} />
					</label>
					<span>
						<label class="daily-label" for="anon-manual-type">{m.anon_manual_type()}</label>
						<Select
							id="anon-manual-type"
							required
							items={typeItems()}
							placeholder={m.anon_manual_type()}
							bind:value={() => manualType, (type) => (manualType = type as TokenType)}
						/>
					</span>
					<button type="submit" class="button">{m.anon_manual_add()}</button>
					<button type="button" class="button quiet" onclick={() => (manualValue = '')}
						>{m.anon_doc_discard()}</button
					>
				</form>
			{:else}
				<p class="hint">{m.anon_marked_hint()}</p>
			{/if}

			{#if suggestions.length > 0}
				<div class="suggestions" role="group" aria-labelledby="anon-suggestions">
					<p id="anon-suggestions">{m.anon_suggestions_ask()}</p>
					{#each suggestions as suggestion (suggestion.value)}
						<button
							type="button"
							class="button quiet"
							title={suggestion.reason === 'email'
								? m.anon_suggestion_email()
								: m.anon_suggestion_first_name()}
							onclick={() => markAs(suggestion.value, 'NAME')}
							>{m.anon_suggestion_replace({ value: suggestion.value })}</button
						>
					{/each}
				</div>
			{/if}

			<details class="all">
				<summary>{m.anon_all_findings({ count: String(rows.length) })}</summary>
				{#if rows.length === 0}
					<p class="hint">{m.anon_findings_empty()}</p>
				{:else}
					<FindingList
						{rows}
						isByHand={(value) => manualMarks.has(value)}
						ontoggle={toggle}
						onretype={markAs}
						onunmark={unmark}
					/>
				{/if}
			</details>
		</section>

		<div class="copy-bar" role="group" aria-label={m.anon_output()}>
			<p class="figures">
				<span
					>{run.findings.length === 1
						? m.anon_bar_count_one()
						: m.anon_bar_count({ count: String(run.findings.length) })}{sensitiveMasked > 0
						? `, ${m.anon_bar_sensitive({ count: String(sensitiveMasked) })}`
						: ''}</span
				>
				{#if sensitiveReadable > 0}
					<strong>{m.anon_bar_readable({ count: String(sensitiveReadable) })}</strong>
				{/if}
				<span class="visually-hidden" aria-live="polite">{isCopied ? m.anon_copied() : ''}</span>
			</p>
			{#if search.isReading}
				<button type="button" class="button ghost" onclick={copyOutgoing}
					>{m.anon_copy_without()}</button
				>
				<button type="button" class="button" disabled>{m.anon_copy_wait()}</button>
			{:else}
				<button type="button" class="button" data-demo="copy" onclick={copyOutgoing}
					>{isCopied ? m.anon_copy_done() : m.anon_copy_ai()}</button
				>
			{/if}
		</div>

		{#if sent}
			<div class="surface">
				{#if copyFailed}
					<div class="by-hand">
						<label class="daily-label" for="anon-output">{m.anon_output()}</label>
						<p class="hint" role="alert">{m.anon_copy_failed()}</p>
						<textarea
							id="anon-output"
							rows="8"
							readonly
							value={sent.text}
							onfocus={(event) => event.currentTarget.select()}></textarea>
					</div>
				{/if}
				<ReplyRestore mapping={sent.mapping} stale={isStale} oncopy={copy} />
			</div>
		{/if}
	{/if}

	<details class="settings">
		<summary>{m.anon_settings()}</summary>
		<DetectionSettings {terms} {active} {saved} onterms={saveTerms} />
		<p class="hint about">{m.anon_intro()}</p>
	</details>
</div>

<style>
	.workbench {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 1.25rem;
		max-width: 54rem;
		margin: 1.25rem auto 0;
	}

	.band {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.75rem 1.25rem;
		padding: 1rem 1.5rem;
		background: var(--anon-band);
		border-radius: 22px;

		& p {
			flex: 1 1 16rem;
			margin: 0;
			font-size: 14.5px;
			color: var(--ink2);
		}
	}

	.ai-state {
		--dot: var(--risk-low-ink);

		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
		font-size: 14px;
		font-variant-numeric: tabular-nums;

		&::before {
			content: '';
			width: 0.55rem;
			height: 0.55rem;
			background: var(--dot);
			border-radius: 50%;
		}

		&[data-tone='busy'] {
			--dot: var(--anon-firm);

			&::before {
				animation: breathe 1.1s ease-in-out infinite alternate;
			}
		}

		&[data-tone='alert'] {
			--dot: var(--wax);
		}

		&[data-tone='off'] {
			--dot: var(--ink3);
		}

		@media (prefers-reduced-motion: reduce) {
			&::before {
				animation: none !important;
			}
		}
	}

	@keyframes breathe {
		to {
			opacity: 0.25;
		}
	}

	.surface {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 1.25rem;
		padding: 1.5rem 1.75rem;
		background: color-mix(in srgb, var(--anon-band) 26%, var(--sheet));
		border-radius: 22px;

		@media (max-width: 40rem) {
			padding: 1.1rem;
		}
	}

	h2 {
		margin: 0;
		font-size: 21px;

		&:focus {
			outline: none;
		}
	}

	.hint,
	.status {
		margin: 0;
		font-size: 13px;
		color: var(--ink3);
	}

	.entry {
		gap: 0.75rem;

		& textarea {
			width: 100%;
			font-size: 16px;
			line-height: 1.6;
		}

		&.dropping textarea {
			border-color: var(--navy);
			background: var(--navy-soft);
		}

		& .status.error {
			color: var(--wax);
		}

		/* the file input covers its label, so the label works as the button */
		& .file {
			position: relative;
			cursor: pointer;

			& input {
				position: absolute;
				inset: 0;
				opacity: 0;
				cursor: pointer;
			}

			&:focus-within {
				outline: 2px solid var(--navy);
				outline-offset: 2px;
			}
		}
	}

	.problem {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.75rem 1.25rem;
		padding: 1rem 1.5rem;
		background: var(--wax-soft);
		border-radius: 22px;

		& p {
			flex: 1 1 20rem;
			margin: 0;
			font-size: 14.5px;
			color: var(--wax);
		}
	}

	.head {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0.25rem 1rem;

		& h2 {
			flex: 1 1 12rem;
			overflow-wrap: anywhere;
		}

		& .button {
			padding-inline: 0;
		}
	}

	.views {
		display: inline-flex;
		flex-wrap: wrap;
		justify-self: start;
		padding: 4px;
		background: var(--neutral-soft);
		border-radius: 99px;

		& button {
			min-height: 2.25rem;
			padding: 0.25rem 1rem;
			font-size: 14px;
			color: var(--ink2);
			background: none;
			border: 0;
			border-radius: 99px;
			cursor: pointer;

			&[aria-pressed='true'] {
				font-weight: 600;
				color: var(--ink);
				background: var(--sheet);
			}

			&:focus-visible {
				outline: 2px solid var(--navy);
				outline-offset: 1px;
			}
		}

		@media (max-width: 30rem) {
			border-radius: 22px;
		}
	}

	.text {
		--reading-size: 16px;

		max-width: 72ch;

		& .note {
			margin: 0 0 1rem;
			font-size: 13.5px;
			color: var(--ink3);
		}
	}

	.manual {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(10rem, 14rem) auto auto;
		gap: 0.75rem;
		align-items: end;

		@media (max-width: 40rem) {
			grid-template-columns: minmax(0, 1fr);
		}

		& input {
			width: 100%;
		}
	}

	.suggestions {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem;

		& p {
			margin: 0 0.5rem 0 0;
			font-size: 14px;
			color: var(--ink2);
		}
	}

	summary {
		width: fit-content;
		font-size: 14px;
		font-weight: 500;
		color: var(--navy);
		cursor: pointer;
	}

	/* stays in reach while a long text scrolls behind it */
	.copy-bar {
		position: sticky;
		bottom: max(0.9rem, env(safe-area-inset-bottom));
		z-index: 3;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: flex-end;
		gap: 0.5rem 1rem;
		padding: 0.65rem 0.75rem 0.65rem 1.5rem;
		background: var(--sheet);
		border: 1px solid var(--rule);
		border-radius: 2rem;
		box-shadow: var(--shadow-float);

		& .figures {
			flex: 1 1 12rem;
			margin: 0;
			font-size: 14px;
			font-variant-numeric: tabular-nums;
			color: var(--ink2);

			& strong {
				display: block;
				font-weight: 500;
				color: var(--wax);
			}
		}

		& .button:not(.ghost) {
			color: var(--on-navy);
			background: var(--navy);
			border-color: var(--navy);
			border-radius: 99px;
		}

		@media (max-width: 30rem) {
			padding: 0.75rem 1rem;

			& .button {
				flex: 1 1 100%;
			}
		}
	}

	.by-hand textarea {
		width: 100%;
		font-family: var(--mono);
		font-size: 13px;
	}

	.settings {
		padding-inline: 0.5rem;

		& .about {
			max-width: var(--measure);
			margin-top: 1.5rem;
		}
	}
</style>
