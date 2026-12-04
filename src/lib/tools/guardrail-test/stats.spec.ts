import { describe, expect, it } from 'vitest';
import { marginOfError, percentWithInterval, sampleSize, wilson } from './stats.js';

describe('Statistik', () => {
	it('computes the Wilson interval', () => {
		const { p, low, high } = wilson(96, 100);
		expect(p).toBe(0.96);
		expect(low).toBeCloseTo(0.9016, 3);
		expect(high).toBeCloseTo(0.984, 3);
	});

	it('keeps the interval inside 0..1 at the edges', () => {
		const none = wilson(0, 10);
		expect(none.low).toBe(0);
		expect(none.high).toBeCloseTo(0.2775, 3);
		const all = wilson(10, 10);
		expect(all.high).toBe(1);
		expect(all.low).toBeCloseTo(0.7225, 3);
	});

	it('gives the whole range without answers', () => {
		expect(wilson(0, 0)).toEqual({ p: 0, low: 0, high: 1 });
	});

	it('needs 601 answers for a margin of 4 %', () => {
		expect(sampleSize(0.04)).toBe(601);
		expect(sampleSize(0.05)).toBe(385);
		expect(sampleSize(0.1)).toBe(97);
		expect(sampleSize(0)).toBe(Infinity);
	});

	it('computes the margin of error', () => {
		expect(marginOfError(0.5, 601)).toBeCloseTo(0.04, 3);
		expect(marginOfError(1, 50)).toBe(0);
		expect(marginOfError(0.5, 0)).toBe(1);
	});

	it('formats a share with its interval', () => {
		expect(percentWithInterval(96, 100)).toBe('96 % (90–98 %)');
		expect(percentWithInterval(0, 0)).toBe('—');
	});
});
