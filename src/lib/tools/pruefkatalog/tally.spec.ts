import { describe, expect, it } from 'vitest';
import { rate, sum, tally } from './tally.js';

describe('Erfüllungsgrad', () => {
	it('counts met out of rated, leaving out not applicable and open questions', () => {
		const count = tally({
			vorlage: 'tom',
			q_tom_1: 'ja',
			q_tom_2: 'ja',
			q_tom_3: 'ja',
			q_tom_4: 'nein',
			q_tom_5: 'entfaellt'
		});
		expect(count).toEqual({ ja: 3, nein: 1, entfaellt: 1, offen: 2 });
		expect(rate(count)).toBe(75);
	});

	it('never shows 100 % while a question is not met, and nothing before any is rated', () => {
		expect(rate({ ja: 199, nein: 1, entfaellt: 0, offen: 0 })).toBe(99);
		expect(rate(tally({ vorlage: 'tom' }))).toBeNull();
		expect(rate(tally({}))).toBeNull();
	});

	it('adds up the checklists of one audit', () => {
		const total = sum([
			{ ja: 4, nein: 1, entfaellt: 0, offen: 0 },
			{ ja: 3, nein: 2, entfaellt: 1, offen: 1 }
		]);
		expect(total).toEqual({ ja: 7, nein: 3, entfaellt: 1, offen: 1 });
		expect(rate(total)).toBe(70);
	});
});
