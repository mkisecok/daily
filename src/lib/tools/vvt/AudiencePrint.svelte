<!--
	@component
	The privacy notice for one group of data subjects on paper: every
	processing of the record that names the group, with the controller, the
	DPO and the rights once. Lines to fill in where the record holds nothing,
	no lines to sign. Shown only on paper.
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import PrintParts from '#lib/print/PrintParts.svelte';
	import type { AudiencePrintProps } from '#lib/tools/prints.js';
	import PrintDocument from '#lib/ui/PrintDocument.svelte';
	import { audienceHead, audienceLabel, audienceParts, audienceRecords } from './audience.js';

	let { records, group, organisation = null, details = {} }: AudiencePrintProps = $props();

	const locale = getLocale();
	const count = $derived(audienceRecords(records, group).length);
</script>

<div class="print-only">
	<PrintDocument
		kind={m.print_kind_audience()}
		title={m.print_audience_title({ group: audienceLabel(group, locale) })}
		rows={audienceHead(group, count, organisation, locale)}
		letter
	/>
	<PrintParts
		parts={audienceParts(records, group, locale, organisation, details)}
		signature={false}
	/>
</div>
