import { describe, expect, it } from 'vitest';
import dsgvo from './data/dsgvo.json';
import kivo from './data/ki-vo.json';
import { excerpt, pinpoint } from './excerpt.js';
import type { Block, LawText } from './types.js';

const blocks = (law: unknown, id: string): Block[] =>
	(law as LawText).provisions.find((p) => p.id === id)!.blocks.de!;

describe('pinpoint', () => {
	it('reads paragraph, number and point of the first provision', () => {
		expect(pinpoint('Art. 32 Abs. 1 lit. b')).toEqual({ abs: '1', lit: 'b' });
		expect(pinpoint('Art. 4 Nr. 7')).toEqual({ nr: '7' });
		expect(pinpoint('§ 26 Abs. 3 Nr. 2')).toEqual({ abs: '3', nr: '2' });
		expect(pinpoint('Art. 6 Abs. 1, Art. 9 Abs. 2 lit. a')).toEqual({ abs: '1' });
		expect(pinpoint('Art. 15–22')).toEqual({});
	});
});

describe('excerpt', () => {
	it('shows the cited point under its paragraph lead-in', () => {
		const result = excerpt(blocks(dsgvo, 'art-32'), { abs: '1', lit: 'b' });
		expect(result.whole).toBe(false);
		expect(result.lead.map((b) => b.label)).toEqual(['(1)']);
		expect(result.lead[0].children).toBeUndefined();
		expect(result.focus[0].text).toMatch(/^die Fähigkeit, die Vertraulichkeit/);
		expect(result.omitted).toEqual(['a)', 'c)', 'd)']);
	});

	it('shows a whole paragraph with its points', () => {
		const result = excerpt(blocks(dsgvo, 'art-32'), { abs: '1' });
		expect(result.lead).toEqual([]);
		expect(result.focus[0].children).toHaveLength(4);
		expect(result.omitted).toEqual(['(2)', '(3)', '(4)']);
	});

	it('finds one definition in a long list', () => {
		const result = excerpt(blocks(dsgvo, 'art-4'), { nr: '7' });
		expect(result.focus[0].text).toMatch(/Verantwortlicher/);
		expect(result.omitted.length).toBeGreaterThan(20);
		const ai = excerpt(blocks(kivo, 'art-3'), { nr: '1' });
		expect(ai.focus[0].text).toMatch(/KI-System/);
	});

	it('falls back to the whole provision when nothing narrower is cited or found', () => {
		const all = blocks(dsgvo, 'art-32');
		expect(excerpt(all, {})).toMatchObject({ whole: true, focus: all });
		expect(excerpt(all, { abs: '9' })).toMatchObject({ whole: true });
	});
});
