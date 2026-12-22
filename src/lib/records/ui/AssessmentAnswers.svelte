<!--
	@component
	The answers behind an attached questionnaire result, folded under it.
	Shows nothing for a result attached before answers were kept.
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { answeredQuestions } from '#lib/tools/answers.js';
	import { text } from '#lib/tools/i18n.js';
	import { getQuestionnaire } from '#lib/tools/registry.js';
	import type { YesNoAnswer } from '#lib/tools/types.js';
	import type { AssessmentSnapshot } from '../types.js';

	let { snapshot }: { snapshot: AssessmentSnapshot } = $props();

	const ANSWER: Record<YesNoAnswer, () => string> = {
		yes: m.answer_yes,
		no: m.answer_no,
		unknown: m.answer_unknown,
		na: m.answer_na
	};

	const catalog = $derived(getQuestionnaire(snapshot.tool)?.catalog);
	const rows = $derived(
		catalog && snapshot.answers ? answeredQuestions(catalog, snapshot.answers) : []
	);
	const outdated = $derived(catalog !== undefined && catalog.version !== snapshot.catalogVersion);
</script>

{#if rows.length > 0}
	<details class="answers no-print">
		<summary>{m.run_answers()} ({rows.length})</summary>
		{#if outdated}
			<p>{m.records_assessment_answers_old({ version: snapshot.catalogVersion })}</p>
		{/if}
		<ol>
			{#each rows as { question, answer } (question.id)}
				<li>
					<span>{text(question.text)}</span>
					<span class="answer" data-answer={answer}>{ANSWER[answer]()}</span>
				</li>
			{/each}
		</ol>
	</details>
{/if}

<style>
	.answers {
		margin-top: 0.35rem;
		font-size: 13px;
		white-space: normal;

		& summary {
			width: fit-content;
			font-weight: 500;
			color: var(--ink2);
			cursor: pointer;
		}

		& p {
			margin-top: 0.35rem;
			color: var(--ink3);
		}

		& ol {
			margin-top: 0.35rem;
			list-style: none;
		}

		& li {
			display: grid;
			grid-template-columns: minmax(0, 1fr) auto;
			gap: 1rem;
			padding: 0.4rem 0;
			border-top: 1px solid var(--rule2);
		}

		& .answer {
			font-weight: 600;
		}
	}
</style>
