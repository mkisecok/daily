import type { Block } from './types.js';

/** what a citation narrows a provision to: "Abs. 1 lit. b" → { abs: '1', lit: 'b' } */
export type Pinpoint = { abs?: string; nr?: string; lit?: string };

/**
 * the paragraph, number and point of the first provision a citation names;
 * stops where a second provision starts ("Art. 6 Abs. 1, Art. 9" → Abs. 1 only)
 */
export function pinpoint(ref: string): Pinpoint {
	const first = ref.split(/,|;|\s+(?:und|and|i\.\s?V\.\s?m\.|iVm)\s+/)[0];
	const abs = /\bAbs\.\s*(\d+[a-z]?)/.exec(first)?.[1];
	const nr = /\bNr\.\s*(\d+[a-z]?)/.exec(first)?.[1];
	const lit = /\b(?:lit\.|Buchst\.)\s*([a-z]{1,2})\b/.exec(first)?.[1];
	return { ...(abs && { abs }), ...(nr && { nr }), ...(lit && { lit }) };
}

/**
 * the part of a provision a preview card shows: the text above the cited
 * unit as a lead-in, the unit itself, and the labels of its siblings left out
 */
export type Excerpt = {
	lead: Block[];
	focus: Block[];
	omitted: string[];
	/** the whole provision, because nothing narrower was cited or found */
	whole: boolean;
};

const absLabel = (n: string) => `(${n})`;
const nrLabel = (n: string) => `${n}.`;
const litLabel = (x: string) => `${x})`;

/** the block with the label among the given ones, ignoring an opening quote */
function find(blocks: Block[], label: string): Block | undefined {
	return blocks.find((b) => b.label?.replace(/^„/, '') === label);
}

/** the block without its children, for a lead-in */
const bare = ({ label, text }: Block): Block => ({ ...(label && { label }), text });

export function excerpt(blocks: Block[], point: Pinpoint): Excerpt {
	const whole: Excerpt = { lead: [], focus: blocks, omitted: [], whole: true };
	const lead: Block[] = [];
	let level = blocks;
	let focus: Block | undefined;

	for (const [key, label] of [
		['abs', point.abs && absLabel(point.abs)],
		['nr', point.nr && nrLabel(point.nr)],
		['lit', point.lit && litLabel(point.lit)]
	] as const) {
		if (!label) continue;
		// a number or point may sit one level lower, under an unlabelled paragraph
		const found =
			find(level, label) ??
			(key === 'abs'
				? undefined
				: find(
						level.filter((b) => !b.label).flatMap((b) => b.children ?? []),
						label
					));
		if (!found) break;
		if (focus) lead.push(bare(focus));
		focus = found;
		level = found.children ?? [];
	}
	if (!focus) return whole;

	const siblings = parentOf(blocks, focus)?.children ?? blocks;
	return {
		lead,
		focus: [focus],
		omitted: siblings.filter((b) => b !== focus && b.label).map((b) => b.label!),
		whole: false
	};
}

function parentOf(blocks: Block[], child: Block): Block | undefined {
	for (const b of blocks) {
		if (b.children?.includes(child)) return b;
		const deeper = b.children && parentOf(b.children, child);
		if (deeper) return deeper;
	}
	return undefined;
}
