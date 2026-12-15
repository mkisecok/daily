import { describe, expect, it } from 'vitest';
import { groupNames, nameKey } from './names.js';

describe('names written in several places', () => {
	it('share a key when they differ only in case and spaces', () => {
		expect(nameKey('  Personal   und  Recht ')).toBe(nameKey('personal und recht'));
		expect(nameKey('Personal')).not.toBe(nameKey('HR'));
	});

	it('group under the most frequent spelling, a capital one on a tie, sorted', () => {
		expect(
			groupNames(['vertrieb', 'personal', 'Vertrieb', 'Vertrieb ', 'Personal', '', null, 3])
		).toEqual([
			{ name: 'Personal', key: 'personal', count: 2 },
			{ name: 'Vertrieb', key: 'vertrieb', count: 3 }
		]);
	});
});
