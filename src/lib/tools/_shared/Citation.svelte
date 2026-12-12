<!--
	@component
	A legal citation set in mono: "Art. 35 Abs. 3 lit. a DSGVO". Citations of
	laws in the Normen-Navigator link to the provision, in a new tab so a
	half-filled form is not lost. Hover or keyboard focus opens a card with the
	cited paragraph or point; the pointer can move into it, Esc closes it.
	Other public sources (statutes, papers of the authorities, rulings) link to
	their publisher in a new tab; sold standards stay plain text.
-->
<script lang="ts">
	import { resolve } from '$app/paths';
	import { on } from 'svelte/events';
	import { localized } from '#lib/i18n/links.js';
	import { m } from '#lib/paraglide/messages.js';
	import { citationPath, provisionsOf } from '#lib/normen/cite.js';
	import { pinpoint } from '#lib/normen/excerpt.js';
	import { sourceUrl } from '#lib/normen/sources.js';
	import ProvisionPreview from '#lib/normen/ui/ProvisionPreview.svelte';
	import Icon from '#lib/ui/Icon.svelte';
	import { cite } from '../i18n.js';
	import type { LegalBasis } from '../types.js';

	let {
		basis,
		wrap = false
	}: {
		basis: LegalBasis;
		/** break at spaces, for citations set in a narrow margin */
		wrap?: boolean;
	} = $props();

	/** wait before opening on hover, and before closing so the pointer can reach the card */
	const OPEN_DELAY = 350;
	const CLOSE_DELAY = 250;
	const GAP = 6;
	const MARGIN = 8;

	const id = $props.id();
	const path = $derived(citationPath(basis));
	const refs = $derived(provisionsOf(basis));
	const point = $derived(pinpoint(basis.ref));
	const external = $derived(path ? null : sourceUrl(basis));

	// the card mounts its content on first open only, so pages with many citations fetch nothing up front
	let opened = $state(false);
	let anchor: HTMLElement | undefined;
	let card: HTMLElement | undefined;
	let timer: ReturnType<typeof setTimeout> | undefined;

	/** below the citation when there is room, above otherwise, kept inside the viewport */
	function place() {
		if (!anchor || !card?.matches(':popover-open')) return;
		const a = anchor.getBoundingClientRect();
		const below = window.innerHeight - a.bottom - GAP - MARGIN;
		const above = a.top - GAP - MARGIN;
		const down = below >= 240 || below >= above;
		card.style.maxHeight = `${Math.min(down ? below : above, 448)}px`;
		const b = card.getBoundingClientRect();
		card.style.top = `${down ? a.bottom + GAP : a.top - GAP - b.height}px`;
		card.style.left = `${Math.min(Math.max(MARGIN, a.right - b.width), window.innerWidth - b.width - MARGIN)}px`;
	}

	function open() {
		clearTimeout(timer);
		if (!card || card.matches(':popover-open')) return;
		opened = true;
		card.showPopover();
		place();
	}

	function close() {
		clearTimeout(timer);
		if (card?.matches(':popover-open')) card.hidePopover();
	}

	const later = (action: () => void, delay: number) => {
		clearTimeout(timer);
		timer = setTimeout(action, delay);
	};

	/** mouse and pen only: a tap follows the link */
	const hover = (event: PointerEvent) => event.pointerType !== 'touch';

	/** whether focus or the pointer moves to the citation or its card */
	const within = (target: EventTarget | null) =>
		target instanceof Node && (!!anchor?.contains(target) || !!card?.contains(target));

	function trigger(node: HTMLElement) {
		anchor = node;
		const offs = [
			on(node, 'pointerenter', (e) => hover(e) && later(open, OPEN_DELAY)),
			on(node, 'pointerleave', (e) => hover(e) && later(close, CLOSE_DELAY)),
			on(node, 'focusin', open),
			on(node, 'focusout', (e) => within(e.relatedTarget) || close())
		];
		return () => offs.forEach((off) => off());
	}

	function preview(node: HTMLElement) {
		card = node;
		// the content changes height once loaded; the card follows its citation while open
		const observer = new ResizeObserver(place);
		observer.observe(node);
		const offs = [
			on(node, 'pointerenter', () => clearTimeout(timer)),
			on(node, 'pointerleave', (e) => hover(e) && later(close, CLOSE_DELAY)),
			on(node, 'focusout', (e) => within(e.relatedTarget) || close()),
			on(window, 'scroll', (e) => within(e.target) || close(), { capture: true, passive: true }),
			on(window, 'resize', close)
		];
		return () => {
			observer.disconnect();
			clearTimeout(timer);
			offs.forEach((off) => off());
		};
	}

	function escape(event: KeyboardEvent) {
		if (event.key === 'Escape') close();
	}
</script>

<svelte:document onkeydown={escape} />

{#if path}
	<span {@attach trigger} class="anchor">
		<a
			class="citation-link"
			href={resolve(localized(path))}
			target="_blank"
			rel="noopener"
			aria-describedby="{id}-hint"
			><cite class="citation" data-wrap={wrap}>{cite(basis)}</cite><span class="new-tab"
				><Icon name="external-link" size={12} /></span
			></a
		>
		<span id="{id}-hint" hidden>{m.normen_open()}</span>
	</span>
	<div
		{@attach preview}
		class="norm-card"
		popover="manual"
		role="region"
		aria-label={m.normen_preview_label({ cite: cite(basis) })}
	>
		{#if opened}
			<div class="body"><ProvisionPreview {refs} {point} /></div>
			<footer>
				<a href={resolve(localized(path))} target="_blank" rel="noopener"
					>{m.normen_preview_open()} <Icon name="external-link" size={14} /></a
				>
				<span>{m.normen_preview_esc()}</span>
			</footer>
		{/if}
	</div>
{:else if external}
	<span class="anchor">
		<!-- eslint-disable svelte/no-navigation-without-resolve -- the publisher's own site -->
		<a
			href={external}
			class="citation-link"
			target="_blank"
			rel="noopener noreferrer"
			title={m.normen_source_open()}
			aria-describedby="{id}-hint"
			><cite class="citation" data-wrap={wrap}>{cite(basis)}</cite><span class="new-tab"
				><Icon name="external-link" size={12} /></span
			></a
		>
		<!-- eslint-enable svelte/no-navigation-without-resolve -->
		<span id="{id}-hint" hidden>{m.normen_source_open()}</span>
	</span>
{:else}
	<cite class="citation" data-wrap={wrap}>{cite(basis)}</cite>
{/if}

<style>
	.citation {
		font-family: var(--mono);
		font-style: normal;
		font-size: 12px;
		letter-spacing: 0.02em;
		color: var(--ink3);
		white-space: nowrap;

		&[data-wrap='true'] {
			white-space: normal;
		}

		/* long references such as implementing decisions wrap on phones */
		@media (max-width: 40rem) {
			white-space: normal;
			overflow-wrap: anywhere;
		}
	}

	/* inline-flex keeps the trigger a flex item, so its own max-width still applies */
	.anchor {
		display: inline-flex;
		align-items: center;
		max-width: 100%;
	}

	/* at least 24px tall, so the link is easy to hit on a phone */
	.citation-link {
		display: inline-flex;
		align-items: center;
		min-height: 24px;
		text-decoration: none;

		&:hover .citation {
			color: var(--navy);
			text-decoration: underline;
		}

		/* always there, quiet until hover: marks the citation as a link and keeps its width fixed */
		& .new-tab {
			display: inline-flex;
			margin-left: 3px;
			color: var(--ink3);
		}

		&:hover .new-tab,
		&:focus-visible .new-tab {
			color: var(--navy);
		}
	}

	/* in the top layer, so no container clips it; framed like the other floating panels */
	.norm-card {
		position: fixed;
		inset: auto;
		display: none;
		flex-direction: column;
		width: min(28rem, calc(100vw - 16px));
		margin: 0;
		padding: 0;
		font-family: var(--sans);
		letter-spacing: normal;
		text-transform: none;
		white-space: normal;
		color: var(--ink);
		background: var(--sheet);
		border: 1px solid var(--rule2);
		border-radius: var(--radius-card);
		box-shadow: var(--shadow-float);

		&:popover-open {
			display: flex;
		}
	}

	.body {
		overflow-y: auto;
		padding: 0.85rem 1rem 0.6rem;
		overscroll-behavior: contain;
	}

	footer {
		display: flex;
		gap: 1rem;
		align-items: center;
		justify-content: space-between;
		padding: 0.55rem 1rem;
		font-size: 13px;
		border-top: 1px solid var(--rule2);

		& a {
			display: inline-flex;
			gap: 0.3rem;
			align-items: center;
			color: var(--navy);
			text-decoration: none;

			&:hover {
				text-decoration: underline;
			}
		}

		& span {
			font-size: 12px;
			color: var(--ink3);
		}
	}
</style>
