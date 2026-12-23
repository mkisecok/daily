<!--
	@component
	The folded steps that set up the AI on the user's own computer: install
	Ollama, download the model and, on an online address, allow the page. Bind
	`open` to show them when Ollama does not answer.
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { isLocalOrigin, LOCAL_MODEL } from './ollama.js';

	let { open = $bindable(false) }: { open?: boolean } = $props();

	const origin = typeof location === 'undefined' ? '' : location.origin;
</script>

<details bind:open>
	<summary>{m.local_ai_setup()}</summary>
	<ol>
		<li>
			{m.local_ai_setup_install()}
			<a href="https://ollama.com/download" target="_blank" rel="noreferrer external"
				>ollama.com/download</a
			>
		</li>
		<li>{m.local_ai_setup_model()} <code>ollama pull {LOCAL_MODEL}</code></li>
		{#if !isLocalOrigin(origin)}
			<li>
				{m.local_ai_setup_origin()}
				<code>launchctl setenv OLLAMA_ORIGINS "{origin}"</code>
				({m.local_ai_setup_mac()})
				<code>setx OLLAMA_ORIGINS "{origin}"</code> (Windows)
			</li>
		{/if}
	</ol>
</details>

<style>
	summary {
		width: fit-content;
		font-size: 14px;
		font-weight: 500;
		color: var(--navy);
		cursor: pointer;
	}

	ol {
		display: grid;
		gap: 0.4rem;
		margin: 0.5rem 0 0;
		padding-left: 1.25rem;
		font-size: 14px;
	}

	code {
		font-family: var(--mono);
		font-size: 13px;
		overflow-wrap: anywhere;
	}
</style>
