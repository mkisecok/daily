import { describe, expect, it } from 'vitest';
import { createLimiter } from './limit.js';

describe('report limit', () => {
	it('lets a person report a few times, then waits out the window', () => {
		const limit = createLimiter({ max: 2, windowMs: 1000 });
		expect(limit.allow('a', 0)).toBe(true);
		expect(limit.allow('a', 10)).toBe(true);
		expect(limit.allow('a', 20)).toBe(false);
		expect(limit.allow('b', 20)).toBe(true);
		expect(limit.allow('a', 1011)).toBe(true);
	});
});
