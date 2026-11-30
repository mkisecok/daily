import type { Attachment } from 'svelte/attachments';

/** how far a section is answered or filled; `skipped` when it does not apply */
export type SectionState = 'done' | 'partial' | 'empty' | 'error' | 'skipped';

/** one entry of the section index */
export type SectionItem = {
	id: string;
	title: string;
	count: number;
	total: number;
	state: SectionState;
};

/** the element id a section card carries, so the index can jump to it */
export const sectionAnchor = (id: string) => `sec-${id}`;

/**
 * which section is current while scrolling, and the jump to one. A section
 * card attaches `watch(id)`; the one in the upper part of the window becomes
 * current, except right after a jump, until the scroll settles.
 */
export class SectionTracker {
	active = $state<string | null>(null);
	#jumpedAt = 0;

	watch(id: string): Attachment {
		return (element) => {
			const observer = new IntersectionObserver(
				(entries) => {
					if (Date.now() - this.#jumpedAt < 1500) return;
					if (entries.some((entry) => entry.isIntersecting)) this.active = id;
				},
				{ rootMargin: '-25% 0px -65% 0px' }
			);
			observer.observe(element);
			return () => observer.disconnect();
		};
	}

	/** scrolls to a section and focuses its first field */
	jump(id: string) {
		this.active = id;
		this.#jumpedAt = Date.now();
		const section = document.getElementById(sectionAnchor(id));
		section?.scrollIntoView({ block: 'start' });
		section
			?.querySelector<HTMLElement>('input:not([type=hidden]), select, textarea, button')
			?.focus({ preventScroll: true });
	}
}
