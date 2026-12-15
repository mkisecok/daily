<script lang="ts">
	import { goto, invalidate } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { localized } from '#lib/i18n/links.js';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import { getStore } from '#lib/records/store/index.js';
	import { fieldById } from '#lib/records/validate.js';
	import { text } from '#lib/tools/i18n.js';
	import { departments, departmentSlides } from '#lib/tools/lesson-department.js';
	import { LESSON_REGISTER, plannedEntry } from '#lib/tools/lesson-entry.js';
	import { lessonTools } from '#lib/tools/lesson-tools.js';
	import { definition } from '#lib/tools/schulungsnachweis/definition.js';
	import { sessionDeck } from '#lib/tools/session-deck.js';
	import PageHeader from '#lib/ui/PageHeader.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const locale = getLocale();
	const trail = [{ label: m.nav_trainings(), path: localized('/schulungen') }];
	const formField = fieldById(definition, 'form');
	const formOptions = formField?.type === 'select' ? formField.options : [];

	let titel = $state('');
	let datum = $state('');
	let uhrzeit = $state('09:00');
	let form = $state('praesenz');
	let bereich = $state('');
	let chosen = $state<string[]>([lessonTools[0].manifest.slug]);
	let busy = $state(false);
	let problem = $state('');

	const known = $derived(departments(data.vvt, data.ki));
	const modules = $derived(lessonTools.filter((tool) => chosen.includes(tool.manifest.slug)));
	const department = $derived(
		bereich ? departmentSlides(bereich, data.vvt, data.ki, locale) : { processing: [], ai: [] }
	);
	/** what the presentation will show, so the outline matches it */
	const deck = $derived(sessionDeck(titel, modules, bereich, department));
	const outline = $derived.by(() => {
		const items: { label: string; detail: string; own: boolean }[] = [];
		for (const step of deck.steps) {
			if (step.kind === 'module') {
				const tool = modules[step.n - 1];
				items.push({
					label: text(step.title),
					detail: `${m.plan_minutes({ minutes: String(tool.lesson.minutes) })} · ${m.plan_outline_questions({ count: String(tool.lesson.quiz.length) })}`,
					own: false
				});
			}
			if (step.kind === 'processing') {
				items.push({
					label: m.plan_outline_processing(),
					detail: String(step.rows.length),
					own: true
				});
			}
			if (step.kind === 'ai') {
				items.push({ label: m.plan_outline_ai(), detail: String(step.rows.length), own: true });
			}
		}
		return items;
	});
	const minutes = $derived(modules.reduce((sum, tool) => sum + tool.lesson.minutes, 0));
	const nothingOwn = $derived(
		bereich !== '' && department.processing.length === 0 && department.ai.length === 0
	);

	async function save(event: SubmitEvent) {
		event.preventDefault();
		problem = '';
		if (chosen.length === 0) {
			problem = m.plan_need_module();
			return;
		}
		if (!datum) {
			problem = m.plan_need_date();
			return;
		}
		const entry = plannedEntry({ modules: chosen, bereich, titel, datum, uhrzeit, form }, locale);
		if (!entry) return;
		busy = true;
		const result = await getStore().create(LESSON_REGISTER, entry);
		busy = false;
		if (!result.ok) {
			problem = m.plan_failed();
			return;
		}
		await invalidate('records:data');
		await goto(resolve(localized('/schulungen')));
	}
</script>

<svelte:head>
	<title>{m.plan_title()} — Daily</title>
</svelte:head>

<PageHeader title={m.plan_title()} description={m.plan_intro()} {trail} />

<form class="plan" onsubmit={save} novalidate>
	<div class="field">
		<label for="plan-titel">{m.plan_name()}</label>
		<div>
			<input id="plan-titel" name="titel" type="text" bind:value={titel} autocomplete="off" />
			<p class="hint">{m.plan_name_hint()}</p>
		</div>
	</div>

	<div class="field">
		<span class="label" id="plan-when">{m.plan_when()}</span>
		<div class="row" role="group" aria-labelledby="plan-when">
			<input name="datum" type="date" bind:value={datum} required aria-label={m.plan_date()} />
			<input name="uhrzeit" type="time" bind:value={uhrzeit} aria-label={m.plan_time()} />
			<select name="form" bind:value={form} aria-label={m.plan_form()}>
				{#each formOptions as option (option.value)}
					<option value={option.value}>{text(option.label)}</option>
				{/each}
			</select>
		</div>
	</div>

	<fieldset class="field">
		<legend class="label">{m.plan_for()}</legend>
		<div>
			<div class="chips">
				<label class="chip">
					<input type="radio" name="bereich" value="" bind:group={bereich} />
					{m.plan_all()}
				</label>
				{#each known as item (item.name)}
					<label class="chip">
						<input type="radio" name="bereich" value={item.name} bind:group={bereich} />
						{item.name}
						<small>{m.plan_counts({ vvt: String(item.vvt), ki: String(item.ki) })}</small>
					</label>
				{/each}
			</div>
			{#if nothingOwn}<p class="hint">{m.plan_no_entries()}</p>{/if}
		</div>
	</fieldset>

	<fieldset class="field">
		<legend class="label">{m.plan_modules()}</legend>
		<ul class="modules">
			{#each lessonTools as { manifest, lesson } (manifest.slug)}
				<li>
					<label>
						<input type="checkbox" name="module" value={manifest.slug} bind:group={chosen} />
						{text(manifest.name)}
					</label>
					<span class="minutes">{m.plan_minutes({ minutes: String(lesson.minutes) })}</span>
				</li>
			{/each}
		</ul>
	</fieldset>

	{#if outline.length > 0}
		<section class="outline" aria-labelledby="plan-outline">
			<h2 id="plan-outline">{m.plan_outline()}</h2>
			<ol>
				{#each outline as item, index (index)}
					<li data-own={item.own}>
						<span>{item.label}</span>
						<span class="detail">{item.detail}</span>
					</li>
				{/each}
			</ol>
			<p class="total">{m.plan_total({ minutes: String(minutes) })}</p>
		</section>
	{/if}

	{#if problem}<p class="problem" role="alert">{problem}</p>{/if}

	<div class="toolbar">
		<button type="submit" disabled={busy}>{m.plan_save()}</button>
		<a class="button quiet" href={resolve(localized('/schulungen'))}>{m.records_cancel()}</a>
	</div>
</form>

<style>
	.plan {
		max-width: 48rem;
		margin-top: 1.5rem;
	}

	.field {
		display: grid;
		grid-template-columns: 10rem minmax(0, 1fr);
		gap: 1rem;
		align-items: start;
		margin: 0;
		padding: 0.9rem 0;
		border: 0;
		border-bottom: 1px solid var(--rule2);

		&:first-child {
			border-top: 1px solid var(--rule2);
		}

		& > label,
		& .label {
			float: left;
			padding-top: 0.4rem;
			font-size: 14px;
			color: var(--ink3);
		}

		@media (max-width: 40rem) {
			grid-template-columns: minmax(0, 1fr);
			gap: 0.4rem;
		}
	}

	.row {
		display: flex;
		flex-wrap: wrap;
		gap: 0.6rem;
	}

	.hint {
		margin-top: 0.4rem;
		font-size: 13px;
		color: var(--ink3);
	}

	.chips {
		display: flex;
		flex-wrap: wrap;
		gap: 0.45rem;
	}

	/* a department to pick; the radio stays for the keyboard, the chip shows the choice */
	.chip {
		display: inline-flex;
		align-items: center;
		gap: 0.35rem;
		padding: 0.35rem 0.8rem;
		font-size: 14px;
		background: var(--sheet);
		border: 1px solid var(--rule);
		border-radius: 999px;
		cursor: pointer;

		& input {
			position: absolute;
			opacity: 0;
			pointer-events: none;
		}

		& small {
			color: var(--ink3);
		}

		&:has(input:checked) {
			font-weight: 600;
			color: var(--page-schulungen);
			background: var(--area-schulung-soft);
			border-color: var(--page-schulungen-tint);
		}

		&:has(input:focus-visible) {
			outline: 2px solid var(--page-schulungen-tint);
			outline-offset: 2px;
		}
	}

	.modules {
		margin: 0;
		padding: 0;
		list-style: none;

		& li {
			display: flex;
			justify-content: space-between;
			gap: 1rem;
			padding: 0.3rem 0;
		}

		& label {
			display: flex;
			align-items: center;
			gap: 0.5rem;
		}

		& .minutes {
			font-size: 13px;
			font-variant-numeric: tabular-nums;
			color: var(--ink3);
		}
	}

	.outline {
		margin-top: 1.5rem;
		padding: 1rem 1.25rem;
		background: var(--area-schulung-soft);
		border-radius: var(--radius);

		& h2 {
			font-size: 16px;
		}

		& ol {
			margin: 0.5rem 0 0;
			padding-left: 1.3rem;
		}

		& li {
			padding: 0.2rem 0;

			&[data-own='true'] {
				color: var(--page-schulungen);
			}
		}

		& .detail {
			margin-left: 0.5rem;
			font-size: 13px;
			color: var(--ink3);
		}

		& .total {
			margin-top: 0.5rem;
			font-size: 14px;
			font-weight: 600;
		}
	}

	.problem {
		margin-top: 1rem;
		color: var(--wax);
	}

	.toolbar {
		margin-top: 1.5rem;
	}
</style>
