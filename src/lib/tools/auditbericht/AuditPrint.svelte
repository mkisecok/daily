<!--
	@component
	The audit report on paper in the order of ISO 19011, 6.5.1: objective,
	scope and criteria, team, conclusion, findings (the most serious first),
	checklists, strengths and recommendations, then lines to sign. The audit
	and its findings and checklists come composed from the report's audit;
	the audit before it, for the comparison of the fulfilment rate, is read
	from the store.
-->
<script lang="ts">
	import { getLocale } from '#lib/paraglide/runtime.js';
	import PrintParts from '#lib/print/PrintParts.svelte';
	import { getStore } from '#lib/records/store/index.js';
	import type { EntryPrintProps } from '#lib/tools/prints.js';
	import { history, type AuditPoint } from '../auditprogramm/trend.js';
	import { auditParts } from './print.js';

	let { record, composed = [] }: EntryPrintProps = $props();

	const store = getStore();
	let previous = $state<AuditPoint | null>(null);

	$effect(() => {
		const audit = composed.find((part) => part.tool.manifest.slug === 'auditprogramm')?.record;
		if (!audit?.data.vorheriges_audit) {
			previous = null;
			return;
		}
		void Promise.all([store.list('auditprogramm'), store.list('pruefkatalog')]).then(
			([audits, checklists]) => {
				const points = history(audit, audits, checklists);
				previous = points.length >= 2 ? points[points.length - 2]! : null;
			}
		);
	});
</script>

<PrintParts parts={auditParts(record, composed, getLocale(), previous)} />
