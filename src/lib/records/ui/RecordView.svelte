<!--
	@component
	A record read-only, section by section. Assessment fields show the frozen
	result with its answers and link to their questionnaire.
-->
<script lang="ts">
	import type { RoutePath } from '#lib/i18n/links.js';
	import { resolve } from '$app/paths';
	import { formatShortDate } from '#lib/i18n/date.js';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import { m } from '#lib/paraglide/messages.js';
	import Citation from '#lib/tools/_shared/Citation.svelte';
	import { text } from '#lib/tools/i18n.js';
	import { checkDetails, checkStatus, shownLabel } from '../checks.js';
	import AssessmentAnswers from './AssessmentAnswers.svelte';
	import NumberedText from './NumberedText.svelte';
	import { formatValue, type Titles } from '../format.js';
	import { allFields } from '../validate.js';
	import type { FieldDef, RecordToolDefinition, StoredRecord } from '../types.js';

	let {
		definition,
		record,
		assessHref = undefined,
		titles = {},
		referenceHref = undefined
	}: {
		definition: RecordToolDefinition;
		record: StoredRecord;
		/** route path to the questionnaire for an assessment field; resolved here. Omit for read-only views. */
		assessHref?: (field: FieldDef & { type: 'assessment' }) => RoutePath;
		/** titles of referenced records by id */
		titles?: Titles;
		/** route path to a referenced record; resolved here */
		referenceHref?: (tool: string, id: string) => RoutePath;
	} = $props();

	const locale = getLocale();
	const fields = $derived(allFields(definition));
	/** text fields an own question is written in: the check shows them as its question */
	const ownTexts = $derived(
		new Set(fields.flatMap((f) => (f.type === 'check' && f.labelFrom ? [f.labelFrom] : [])))
	);

	const filled = (id: string) => {
		const own = record.data[id];
		return typeof own === 'string' && own.trim() !== '';
	};

	/** a row, unless it only repeats an own question or is an own-question slot left empty */
	function shown(field: FieldDef): boolean {
		if (ownTexts.has(field.id)) return false;
		if (field.type === 'check' && field.labelFrom) {
			return filled(field.labelFrom) || !!record.data[field.id];
		}
		return true;
	}

	/** an own-question text keeps its heading once a question is written in it */
	const headed = (field: FieldDef) => !ownTexts.has(field.id) || filled(field.id);
</script>

<div class="record-view card">
	{#each definition.sections.filter((s) => !s.when || s.when(record.data)) as section (section.id)}
		<section class="section">
			<h2>{text(section.title)}</h2>
			<dl>
				{#each section.fields.filter((f) => !f.partOf && (!f.when || f.when(record.data))) as field (field.id)}
					{@const value = record.data[field.id]}
					{#if field.heading && headed(field)}<div class="subhead">
							<NumberedText value={text(field.heading)} numbered={field.numbered} />
						</div>{/if}
					{@const details =
						field.type === 'check' ? checkDetails(field, record.data, locale, fields) : []}
					{#if shown(field)}
						<div class="row" data-kind={field.type === 'check' ? 'check' : undefined}>
							<dt class:numbered={field.numbered}>
								<NumberedText
									value={text(shownLabel(field, record.data))}
									numbered={field.numbered}
								/>
								{#if field.cite}<Citation basis={field.cite} />{/if}
							</dt>
							<dd>
								{#if field.type === 'assessment'}
									{#if value && typeof value === 'object' && !Array.isArray(value)}
										<span class="assessment" data-level={value.verdict}>{text(value.headline)}</span
										>
										<span class="assessed">{formatShortDate(value.at, locale)}</span>
										<AssessmentAnswers snapshot={value} />
									{:else}
										<span class="none">{m.records_assessment_none()}</span>
									{/if}
									{#if !record.archivedAt && assessHref}
										<a class="assess no-print" href={resolve(assessHref(field))}>
											{value ? m.records_assessment_rerun() : m.records_assessment_run()} →
										</a>
									{/if}
								{:else if field.type === 'reference' && typeof value === 'string' && referenceHref}
									<a href={resolve(referenceHref(field.tool, value))}
										>{formatValue(field, value, locale, titles)}</a
									>
								{:else if field.type === 'check'}
									<span class="status" data-status={checkStatus(value) ?? 'offen'}
										>{formatValue(field, value, locale) || '—'}</span
									>
								{:else}
									{formatValue(field, value, locale, titles) || '—'}
								{/if}
							</dd>
							{#if details.length}<dd class="details">{details.join(' · ')}</dd>{/if}
						</div>
					{/if}
				{/each}
			</dl>
		</section>
	{/each}
</div>

<style>
	/* one raised card; each section a titled block of label/value rows */
	.record-view {
		margin-top: 1.5rem;
		padding: 0;

		/* a record reads in the frame its form is filled in */
		& .section {
			padding: var(--card-pad);
			padding-bottom: 0.5rem;

			& + .section {
				border-top: 1px solid var(--rule2);
			}

			& h2 {
				font-size: 18px;
				padding-bottom: 0.35rem;
			}
		}

		/* a numbered sub-area inside a section */
		& .subhead {
			padding: 1rem 0 0.35rem;
			font-family: var(--serif);
			font-size: 15px;
			font-weight: 600;
			color: var(--ink2);
		}

		& .row {
			display: grid;
			grid-template-columns: minmax(10rem, 1fr) 2fr;
			gap: 0.25rem 2rem;
			padding: 0.65rem 0;
			border-top: 1px solid var(--rule2);

			@media (max-width: 40rem) {
				grid-template-columns: minmax(0, 1fr);
			}

			& dt {
				display: flex;
				flex-direction: column;
				align-items: flex-start;
				gap: 0.15rem;
				font-size: 13px;
				color: var(--ink3);
			}

			& dd {
				min-width: 0;
				font-size: 15px;
				white-space: pre-line;
				overflow-wrap: anywhere;

				& .assessment {
					display: block;
					font-weight: 600;

					&[data-level='positive'] {
						color: var(--wax);
					}

					&[data-level='conditional'] {
						color: var(--navy);
					}

					&[data-level='negative'] {
						color: var(--primary);
					}
				}

				& .assessed,
				& .none {
					display: block;
					font-size: 13px;
					color: var(--ink3);
				}

				& .assess {
					display: inline-block;
					margin-top: 0.35rem;
					font-size: 13px;
					font-weight: 500;
				}
			}
		}

		/*
			a check reads as one line: number, the question across the width,
			the answer at the right edge; note and due date sit under the question
		*/
		& .row[data-kind='check'] {
			grid-template-columns: minmax(0, 1fr) 8.5rem;
			align-items: baseline;

			& dt {
				font-size: 14px;
				color: var(--ink);
			}

			& dt.numbered {
				display: grid;
				grid-template-columns: 4.25rem minmax(0, 1fr);
				align-items: baseline;
				gap: 0 0.75rem;

				& :global(.number) {
					color: var(--ink2);
				}

				& > :global(.anchor),
				& > :global(.citation) {
					grid-column: 2;
				}
			}

			& .details {
				grid-column: 1 / -1;
				font-size: 13px;
				color: var(--ink2);
			}

			/* under a numbered question, the answer lines up with its words */
			&:has(dt.numbered) .details {
				padding-left: 5rem;
			}

			@media (max-width: 40rem) {
				grid-template-columns: minmax(0, 1fr);

				& dt.numbered {
					grid-template-columns: 3.5rem minmax(0, 1fr);
				}

				&:has(dt.numbered) dd,
				&:has(dt.numbered) .details {
					padding-left: 4.25rem;
				}
			}
		}

		/* the answer: a small mark in the colour the form uses, the word in ink */
		& .status {
			display: inline-flex;
			align-items: baseline;
			gap: 0.45rem;
			font-size: 14px;
			font-weight: 500;

			&::before {
				content: '';
				flex: none;
				width: 0.5rem;
				height: 0.5rem;
				border-radius: 50%;
				border: 1px solid var(--ink3);
				transform: translateY(-0.05rem);
			}

			&[data-status='ja']::before {
				background: var(--risk-low);
				border-color: var(--risk-low);
			}

			&[data-status='teilweise']::before {
				background: var(--risk-mid);
				border-color: var(--risk-mid);
			}

			&[data-status='nein']::before {
				background: var(--risk-high);
				border-color: var(--risk-high);
			}

			&[data-status='offen'] {
				color: var(--ink3);
				font-weight: 400;
			}
		}

		@media print {
			box-shadow: none;
		}
	}
</style>
