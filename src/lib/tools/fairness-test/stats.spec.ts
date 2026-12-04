import { describe, expect, it } from 'vitest';
import { chiSquarePValue, independence, signTestP, wilson } from './stats.js';

describe('Fairness-Test statistics', () => {
	it('gives the chi-squared p-value at the known critical values', () => {
		expect(chiSquarePValue(3.841, 1)).toBeCloseTo(0.05, 3);
		expect(chiSquarePValue(5.991, 2)).toBeCloseTo(0.05, 3);
		expect(chiSquarePValue(7.815, 3)).toBeCloseTo(0.05, 3);
		expect(chiSquarePValue(11.07, 5)).toBeCloseTo(0.05, 3);
		expect(chiSquarePValue(6.635, 1)).toBeCloseTo(0.01, 3);
		expect(chiSquarePValue(0, 2)).toBe(1);
		expect(chiSquarePValue(40, 1)).toBeLessThan(1e-8);
	});

	it('computes the Wilson interval', () => {
		const [low, high] = wilson(50, 100);
		expect(low).toBeCloseTo(0.4038, 3);
		expect(high).toBeCloseTo(0.5962, 3);
		expect(wilson(0, 20)[0]).toBe(0);
		expect(wilson(0, 20)[1]).toBeCloseTo(0.1612, 3);
		expect(wilson(20, 20)[1]).toBe(1);
		expect(wilson(0, 0)).toEqual([0, 1]);
	});

	it('runs the sign test with an exact binomial p-value', () => {
		expect(signTestP(0, 0)).toBe(1);
		expect(signTestP(5, 5)).toBe(1);
		expect(signTestP(9, 1)).toBeCloseTo(0.0215, 3);
		expect(signTestP(1, 9)).toBeCloseTo(0.0215, 3);
		expect(signTestP(5, 0)).toBeCloseTo(0.0625, 4);
		expect(signTestP(6, 0)).toBeCloseTo(0.03125, 5);
	});

	it('tests two groups for independence', () => {
		// 2x2 table 30/100 vs 50/100: chi2 = 8.333 (no continuity correction)
		const result = independence([
			{ cases: 100, positive: 30 },
			{ cases: 100, positive: 50 }
		]);
		expect(result.df).toBe(1);
		expect(result.chi2).toBeCloseTo(8.333, 2);
		expect(result.p).toBeCloseTo(0.0039, 3);
		expect(result.minExpected).toBeCloseTo(40, 5);
	});

	it('handles tables without variation', () => {
		const none = independence([
			{ cases: 10, positive: 0 },
			{ cases: 12, positive: 0 }
		]);
		expect(none.p).toBe(1);
		expect(none.minExpected).toBe(0);
	});
});
