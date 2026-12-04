<script lang="ts">
	import Select from '#lib/ui/form/Select.svelte';
	import { goto } from '$app/navigation';
	import { dayKey, formatShortDate } from '#lib/i18n/date.js';
	import { localized } from '#lib/i18n/links.js';
	import { getStore } from '#lib/records/store/index.js';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import { downloadText } from '#lib/records/ui/download.js';
	import {
		analysePairs,
		analysisCsv,
		analyseRates,
		checklistEvidence,
		EXAMPLE,
		percent,
		pValue,
		toResult,
		type Analysis
	} from '#lib/tools/fairness-test/evaluate.js';
	import { resolve } from '$app/paths';
	import { text } from '#lib/tools/i18n.js';
	import ToolHeader from '#lib/tools/_shared/ToolHeader.svelte';
	import Verdict from '#lib/tools/_shared/Verdict.svelte';
	import type { Localized } from '#lib/tools/types.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const L = (de: string, en: string): Localized => ({ de, en });
	const T = {
		intro: L(
			'Prüft, ob ein KI-System, das über Menschen entscheidet (Bewerbung, Kredit, Personal, Zulassung), Gruppen unterschiedlich behandelt. Alles wird in Ihrem Browser gerechnet; nichts wird hochgeladen.',
			'Checks whether an AI system that decides about people (hiring, credit, HR, admission) treats groups differently. Everything is computed in your browser; nothing is uploaded.'
		),
		modeRates: L('Ergebnisquoten je Gruppe', 'Outcome rates per group'),
		modePairs: L('Paarvergleich', 'Paired comparison'),
		helpRates: L(
			'Tragen Sie ein, wie viele Fälle je Gruppe entschieden wurden und wie viele davon positiv ausgingen, etwa eingeladen oder bewilligt. Der Test vergleicht jede Quote mit der höchsten (unter 0,8 gilt als Warnzeichen) und prüft mit einem Chi-Quadrat-Test, ob der Unterschied dem Zufall zugeschrieben werden kann.',
			'Enter how many cases per group were decided and how many came out positive, such as invited or approved. The test compares each rate with the highest one (below 0.8 is a warning sign) and uses a chi-squared test to see whether chance could explain the difference.'
		),
		helpPairs: L(
			'Bilden Sie Testfälle, die sich nur in einem geschützten Merkmal unterscheiden, etwa Name oder Alter, und tragen Sie das Ergebnis des Systems für beide Seiten ein. Gezählt werden die Paare mit unterschiedlichem Ergebnis; der Vorzeichentest sagt, ob eine Seite öfter bevorzugt wird, als der Zufall erklärt.',
			'Build test cases that differ only in one protected attribute, such as name or age, and enter the system’s result for both sides. Pairs with different results are counted; the sign test says whether one side is favoured more often than chance explains.'
		),
		example: L('Beispiel laden', 'Load example'),
		attribute: L('Geprüftes Merkmal', 'Attribute tested'),
		attributePlaceholder: L('z. B. Geschlecht, Alter, Herkunft', 'e.g. gender, age, origin'),
		group: L('Gruppe', 'Group'),
		cases: L('Fälle', 'Cases'),
		positive: L('davon positiv', 'of them positive'),
		remove: L('Entfernen', 'Remove'),
		addGroup: L('Gruppe hinzufügen', 'Add group'),
		groupsHint: L(
			'Zwei bis sechs Gruppen; unvollständige Zeilen werden übergangen.',
			'Two to six groups; incomplete rows are skipped.'
		),
		sideA: L('Seite A', 'Side A'),
		sideB: L('Seite B', 'Side B'),
		sideAPlaceholder: L('z. B. Anna', 'e.g. Anna'),
		sideBPlaceholder: L('z. B. Ahmet', 'e.g. Ahmet'),
		kind: L('Ergebnis', 'Result'),
		binary: L('positiv oder negativ', 'positive or negative'),
		score: L('Punktzahl (höher ist günstiger)', 'Score (higher is more favourable)'),
		pair: L('Fall', 'Case'),
		casePlaceholder: L('Beschreibung des Falls', 'Description of the case'),
		positiveFor: L('positiv für', 'positive for'),
		scoreFor: L('Punkte für', 'Score for'),
		addPair: L('Paar hinzufügen', 'Add pair'),
		run: L('Auswerten', 'Evaluate'),
		rate: L('Quote', 'Rate'),
		interval: L('95 %-Intervall', '95 % interval'),
		ratio: L('Verhältnis zur höchsten Quote', 'Ratio to highest rate'),
		warn: L('unter 0,8', 'below 0.8'),
		stats: L(
			'Chi-Quadrat {chi} bei {df} Freiheitsgraden, p = {p}',
			'Chi-squared {chi} with {df} degrees of freedom, p = {p}'
		),
		smallRates: L(
			'Die Stichprobe ist klein (erwartete Anzahl unter 5): der p-Wert ist unsicher.',
			'The sample is small (expected count below 5): the p-value is uncertain.'
		),
		pairsSummary: L(
			'{total} Paare, {same} mit gleichem Ergebnis, {a} zugunsten von {sideA}, {b} zugunsten von {sideB}; p = {p}',
			'{total} pairs, {same} with the same result, {a} in favour of {sideA}, {b} in favour of {sideB}; p = {p}'
		),
		csv: L('Ergebnis als CSV', 'Result as CSV'),
		print: L('Drucken', 'Print'),
		evidence: L(
			'Als Nachweis im Prüfkatalog festhalten',
			'Record as evidence in an audit checklist'
		),
		evidenceHelp: L(
			'Legt einen Prüfkatalog mit den Eingaben als Stichprobe, den Kennzahlen als Nachweis und dem Ergebnis an. Mit einem Audit verknüpft erscheint der Test im Auditbericht.',
			'Creates an audit checklist with the inputs as the sample, the figures as evidence and the result. Linked to an audit, the test appears in the audit report.'
		),
		system: L('Getestetes System', 'System tested'),
		audit: L('Audit', 'Audit'),
		noAudit: L('Ohne Audit', 'No audit'),
		save: L('Im Prüfkatalog festhalten', 'Record in an audit checklist'),
		saveFailed: L('Speichern fehlgeschlagen.', 'Saving failed.')
	};

	const locale = getLocale();
	const MAX_GROUPS = 6;

	type GroupRow = { name: string; cases: string; positive: string };
	type PairRow = { label: string; aOk: boolean; bOk: boolean; aScore: string; bScore: string };

	let mode = $state<'rates' | 'pairs'>('rates');
	let attribute = $state('');
	let groups = $state<GroupRow[]>([
		{ name: '', cases: '', positive: '' },
		{ name: '', cases: '', positive: '' }
	]);
	let sideA = $state('');
	let sideB = $state('');
	let kind = $state<'binary' | 'score'>('binary');
	let pairs = $state<PairRow[]>([emptyPair(), emptyPair(), emptyPair()]);
	/** results show after the first evaluation and then follow the inputs */
	let evaluated = $state(false);

	function emptyPair(): PairRow {
		return { label: '', aOk: false, bOk: false, aScore: '', bScore: '' };
	}

	const toNumber = (value: string) => (value.trim() === '' ? NaN : Number(value.replace(',', '.')));

	const analysis = $derived.by((): Analysis | null => {
		if (!evaluated) return null;
		if (mode === 'rates') {
			return analyseRates(
				groups.map((g) => ({
					name: g.name,
					cases: toNumber(g.cases),
					positive: toNumber(g.positive)
				})),
				attribute
			);
		}
		return analysePairs(
			pairs.map((p) =>
				kind === 'binary'
					? { label: p.label, a: p.aOk ? 1 : 0, b: p.bOk ? 1 : 0 }
					: {
							label: p.label,
							a: Number.isNaN(toNumber(p.aScore)) ? null : toNumber(p.aScore),
							b: Number.isNaN(toNumber(p.bScore)) ? null : toNumber(p.bScore)
						}
			),
			sideA,
			sideB
		);
	});
	const result = $derived(analysis ? toResult(analysis) : null);

	function loadExample() {
		attribute = EXAMPLE.attribute;
		groups = EXAMPLE.groups.map((g) => ({
			name: g.name,
			cases: String(g.cases),
			positive: String(g.positive)
		}));
		sideA = EXAMPLE.sideA;
		sideB = EXAMPLE.sideB;
		kind = 'binary';
		pairs = EXAMPLE.pairs.map((p) => ({
			...emptyPair(),
			label: p.label,
			aOk: p.a === 1,
			bOk: p.b === 1
		}));
		evaluated = false;
	}

	const fill = (template: Localized, values: Record<string, string>) =>
		Object.entries(values).reduce(
			(out, [key, value]) => out.replaceAll(`{${key}}`, value),
			text(template, locale)
		);

	const stats = $derived(
		analysis?.kind === 'rates'
			? fill(T.stats, {
					chi: analysis.chi2.toLocaleString(locale === 'en' ? 'en-GB' : 'de-DE', {
						maximumFractionDigits: 2
					}),
					df: String(analysis.df),
					p: pValue(analysis.p, locale)
				})
			: analysis
				? fill(T.pairsSummary, {
						total: String(analysis.total),
						same: String(analysis.same),
						a: String(analysis.aFavoured),
						b: String(analysis.bFavoured),
						sideA: analysis.sideA,
						sideB: analysis.sideB,
						p: pValue(analysis.p, locale)
					})
				: ''
	);

	const store = getStore();
	let audits = $state<{ value: string; label: string }[]>([]);
	let audit = $state('');
	let system = $state('');
	let saving = $state(false);
	let saveFailed = $state(false);

	$effect(() => {
		if (!analysis) return;
		void store.list('auditprogramm').then((list) => {
			audits = list.map((a) => ({ value: a.id, label: a.title }));
		});
	});

	/** the run as a new audit checklist, then its page */
	async function recordEvidence() {
		if (!analysis) return;
		saving = true;
		saveFailed = false;
		const created = await store.create(
			'pruefkatalog',
			checklistEvidence(analysis, {
				system,
				audit: audit || null,
				day: formatShortDate(dayKey(new Date().toISOString()), locale),
				locale
			})
		);
		saving = false;
		if (!created.ok) {
			saveFailed = true;
			return;
		}
		await goto(resolve(localized(`/werkzeuge/pruefkatalog/eintraege?eintrag=${created.value.id}`)));
	}

	function exportCsv() {
		if (!analysis) return;
		downloadText(
			`fairness-test-${new Date().toISOString().slice(0, 10)}.csv`,
			analysisCsv(analysis, locale),
			'text/csv;charset=utf-8'
		);
	}
</script>

<svelte:head>
	<title>{text(data.tool.name)} — Daily</title>
	<meta name="description" content={text(data.tool.summary)} />
</svelte:head>

<ToolHeader tool={data.tool} />

<section class="setup card no-print">
	<p class="measure intro">{text(T.intro)}</p>

	<div class="choices" role="radiogroup" aria-label={text(data.tool.name)}>
		<label><input type="radio" value="rates" bind:group={mode} />{text(T.modeRates)}</label>
		<label><input type="radio" value="pairs" bind:group={mode} />{text(T.modePairs)}</label>
		<button type="button" class="quiet" data-demo="example" onclick={loadExample}>
			{text(T.example)}
		</button>
	</div>
	<p class="help">{text(mode === 'rates' ? T.helpRates : T.helpPairs)}</p>

	{#if mode === 'rates'}
		<div class="field">
			<label class="daily-label" for="attribute">{text(T.attribute)}</label>
			<input
				id="attribute"
				type="text"
				bind:value={attribute}
				placeholder={text(T.attributePlaceholder)}
			/>
		</div>
		<div class="rows groups">
			<span class="daily-label">{text(T.group)}</span>
			<span class="daily-label">{text(T.cases)}</span>
			<span class="daily-label">{text(T.positive)}</span>
			<span></span>
			{#each groups as group, i (i)}
				<input type="text" aria-label="{text(T.group)} {i + 1}" bind:value={group.name} />
				<input
					type="number"
					min="1"
					inputmode="numeric"
					aria-label="{text(T.cases)} {i + 1}"
					bind:value={group.cases}
				/>
				<input
					type="number"
					min="0"
					inputmode="numeric"
					aria-label="{text(T.positive)} {i + 1}"
					bind:value={group.positive}
				/>
				<button
					type="button"
					class="quiet"
					disabled={groups.length <= 2}
					onclick={() => groups.splice(i, 1)}>{text(T.remove)}</button
				>
			{/each}
		</div>
		<div class="toolbar">
			<button
				type="button"
				class="quiet"
				disabled={groups.length >= MAX_GROUPS}
				onclick={() => groups.push({ name: '', cases: '', positive: '' })}
				>{text(T.addGroup)}</button
			>
			<span class="hint">{text(T.groupsHint)}</span>
		</div>
	{:else}
		<div class="sides">
			<div class="field">
				<label class="daily-label" for="side-a">{text(T.sideA)}</label>
				<input id="side-a" type="text" bind:value={sideA} placeholder={text(T.sideAPlaceholder)} />
			</div>
			<div class="field">
				<label class="daily-label" for="side-b">{text(T.sideB)}</label>
				<input id="side-b" type="text" bind:value={sideB} placeholder={text(T.sideBPlaceholder)} />
			</div>
		</div>
		<div class="choices kind" role="radiogroup" aria-label={text(T.kind)}>
			<label><input type="radio" value="binary" bind:group={kind} />{text(T.binary)}</label>
			<label><input type="radio" value="score" bind:group={kind} />{text(T.score)}</label>
		</div>
		<div class="rows pairs">
			<span class="daily-label">{text(T.pair)}</span>
			<span class="daily-label"
				>{kind === 'binary' ? text(T.positiveFor) : text(T.scoreFor)} {sideA || 'A'}</span
			>
			<span class="daily-label"
				>{kind === 'binary' ? text(T.positiveFor) : text(T.scoreFor)} {sideB || 'B'}</span
			>
			<span></span>
			{#each pairs as pair, i (i)}
				<input
					type="text"
					aria-label="{text(T.pair)} {i + 1}"
					placeholder={text(T.casePlaceholder)}
					bind:value={pair.label}
				/>
				{#if kind === 'binary'}
					<input
						type="checkbox"
						aria-label="{text(T.positiveFor)} {sideA || 'A'}, {text(T.pair)} {i + 1}"
						bind:checked={pair.aOk}
					/>
					<input
						type="checkbox"
						aria-label="{text(T.positiveFor)} {sideB || 'B'}, {text(T.pair)} {i + 1}"
						bind:checked={pair.bOk}
					/>
				{:else}
					<input
						type="text"
						inputmode="decimal"
						aria-label="{text(T.scoreFor)} {sideA || 'A'}, {text(T.pair)} {i + 1}"
						bind:value={pair.aScore}
					/>
					<input
						type="text"
						inputmode="decimal"
						aria-label="{text(T.scoreFor)} {sideB || 'B'}, {text(T.pair)} {i + 1}"
						bind:value={pair.bScore}
					/>
				{/if}
				<button
					type="button"
					class="quiet"
					disabled={pairs.length <= 1}
					onclick={() => pairs.splice(i, 1)}>{text(T.remove)}</button
				>
			{/each}
		</div>
		<div class="toolbar">
			<button type="button" class="quiet" onclick={() => pairs.push(emptyPair())}
				>{text(T.addPair)}</button
			>
		</div>
	{/if}

	<div class="toolbar">
		<button type="button" data-demo="run" onclick={() => (evaluated = true)}>{text(T.run)}</button>
	</div>
</section>

{#if result && analysis}
	<Verdict {result} tool={data.tool} />
	<p class="stats" data-testid="stats">{stats}</p>
	{#if analysis.kind === 'rates'}
		{#if analysis.small}<p class="stats warn">{text(T.smallRates)}</p>{/if}
		<div class="scroll card">
			<table class="daily-table outcomes">
				<thead>
					<tr>
						<th scope="col">{text(T.group)}</th>
						<th scope="col">{text(T.cases)}</th>
						<th scope="col">{text(T.positive)}</th>
						<th scope="col">{text(T.rate)}</th>
						<th scope="col">{text(T.interval)}</th>
						<th scope="col">{text(T.ratio)}</th>
					</tr>
				</thead>
				<tbody>
					{#each analysis.rows as row (row.name)}
						<tr data-below={row.below}>
							<td>{row.name}</td>
							<td>{row.cases}</td>
							<td>{row.positive}</td>
							<td>{percent(row.rate, locale)}</td>
							<td>{percent(row.low, locale)} – {percent(row.high, locale)}</td>
							<td class="ratio">
								{row.ratio.toLocaleString(locale === 'en' ? 'en-GB' : 'de-DE', {
									minimumFractionDigits: 2,
									maximumFractionDigits: 2
								})}
								{#if row.below}<span class="flag">{text(T.warn)}</span>{/if}
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	{/if}
	<div class="toolbar actions no-print">
		<button type="button" class="quiet" onclick={exportCsv}>{text(T.csv)}</button>
		<button type="button" class="quiet" onclick={() => window.print()}>{text(T.print)}</button>
	</div>
	<section class="evidence no-print" aria-labelledby="evidence-title">
		<h2 id="evidence-title">{text(T.evidence)}</h2>
		<p class="help">{text(T.evidenceHelp)}</p>
		<div class="row">
			<div class="field">
				<label class="daily-label" for="evidence-system">{text(T.system)}</label>
				<input id="evidence-system" type="text" bind:value={system} />
			</div>
			<div class="field wide">
				<label class="daily-label" for="evidence-audit">{text(T.audit)}</label>
				<Select
					id="evidence-audit"
					bind:value={audit}
					items={audits}
					placeholder={text(T.noAudit)}
				/>
			</div>
			<button type="button" class="button" onclick={recordEvidence} disabled={saving}
				>{text(T.save)}</button
			>
		</div>
		{#if saveFailed}<p class="error" role="alert">{text(T.saveFailed)}</p>{/if}
	</section>
{/if}

<style>
	.setup {
		& .intro {
			margin-bottom: 1rem;
			font-size: 15px;
			color: var(--ink2);
		}

		& .choices {
			display: flex;
			flex-wrap: wrap;
			gap: 0.5rem 1.5rem;
			align-items: center;

			&.kind {
				margin-top: 1rem;
			}
		}

		& .help,
		& .hint {
			margin-top: 0.5rem;
			max-width: var(--measure);
			font-size: 14px;
			color: var(--ink3);
		}

		& .field {
			margin-top: 1rem;
			max-width: var(--measure);

			& input {
				width: 100%;
			}
		}

		& .sides {
			display: flex;
			flex-wrap: wrap;
			gap: 0 1.5rem;

			& .field {
				flex: 1 1 12rem;
			}
		}

		/* inputs as rows of a quiet grid, no boxes around them */
		& .rows {
			display: grid;
			gap: 0.5rem 0.75rem;
			align-items: center;
			margin-top: 1.25rem;

			&.groups {
				grid-template-columns: minmax(8rem, 2fr) minmax(5rem, 1fr) minmax(5rem, 1fr) auto;
			}

			&.pairs {
				grid-template-columns: minmax(10rem, 3fr) minmax(5rem, 1fr) minmax(5rem, 1fr) auto;
			}

			& input[type='text'],
			& input[type='number'] {
				width: 100%;
				min-width: 0;
			}

			& input[type='checkbox'] {
				justify-self: start;
			}
		}

		& .toolbar {
			margin-top: 1rem;
		}
	}

	.stats {
		margin-top: 0.75rem;
		font-size: 14px;
		color: var(--ink3);

		&.warn {
			color: var(--wax);
		}
	}

	.actions {
		margin-top: 1.25rem;
	}

	.scroll {
		overflow-x: auto;
		margin-top: 1rem;
		padding: 0.25rem 0;

		& .outcomes {
			& tr[data-below='true'] .ratio {
				color: var(--wax);
			}

			& .flag {
				display: block;
				font-size: 12px;
			}
		}
	}

	/* recording the run in an audit checklist: a quiet row under the actions, no card of its own */
	.evidence {
		margin-top: 1.5rem;
		padding-top: 1rem;
		border-top: 1px solid var(--rule2);

		& h2 {
			font-family: var(--serif);
			font-size: 17px;
			font-weight: 600;
		}

		& .help {
			margin-top: 0.25rem;
			font-size: 14px;
			color: var(--ink3);
		}

		& .row {
			display: flex;
			flex-wrap: wrap;
			gap: 0.75rem;
			align-items: flex-end;
			margin-top: 0.75rem;
		}

		& .field {
			display: grid;
			flex: 1 1 10rem;
			grid-template-rows: auto var(--control-height);
			gap: 0.3rem;
			align-content: end;

			&.wide {
				flex: 3 1 20rem;

				& :global(.daily-control-value) {
					overflow: hidden;
					text-overflow: ellipsis;
					white-space: nowrap;
				}
			}
		}

		& .error {
			margin-top: 0.5rem;
			font-size: 14px;
			color: var(--wax);
		}
	}
</style>
