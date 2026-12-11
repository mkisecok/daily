<!--
	@component
	A label or heading that may open with a reference number, e.g. `101.1`:
	with `numbered`, the number is set bold so the eye finds it in a long list.

	@prop value - the text as written, number included
	@prop numbered - whether a leading number is set apart
-->
<script lang="ts">
	let { value, numbered = false }: { value: string; numbered?: boolean } = $props();

	const parts = $derived(numbered ? /^(\d+(?:\.\d+)*)\s+(.*)$/s.exec(value) : null);
</script>

{#if parts}<b class="number">{parts[1]}</b> <span class="words">{parts[2]}</span>{:else}{value}{/if}

<style>
	.number {
		font-weight: 650;
		font-variant-numeric: tabular-nums;
	}
</style>
