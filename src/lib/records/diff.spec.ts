import { describe, expect, it } from 'vitest';
import { diffRecord } from './diff.js';
import type { AssessmentSnapshot } from './types.js';

const check: AssessmentSnapshot = {
	tool: 'demo',
	catalogVersion: 1,
	verdict: 'positive',
	headline: { de: 'Ja', en: 'Yes' },
	at: '2026-10-14T08:00:00.000Z',
	answers: { q1: 'yes', q2: 'no' }
};

describe('diffRecord', () => {
	it('does not count another key order as a change, as jsonb returns it', () => {
		const stored = JSON.parse(
			'{"at":"2026-10-14T08:00:00.000Z","tool":"demo","answers":{"q2":"no","q1":"yes"},"verdict":"positive","headline":{"en":"Yes","de":"Ja"},"catalogVersion":1}'
		);
		expect(diffRecord({ check: stored }, { check })).toEqual({});
	});

	it('reports a changed answer and the order of a list', () => {
		const changed = { ...check, answers: { q1: 'yes', q2: 'yes' } } as AssessmentSnapshot;
		expect(diffRecord({ check }, { check: changed })).toEqual({ check: [check, changed] });
		expect(diffRecord({ tags: ['a', 'b'] }, { tags: ['b', 'a'] })).toEqual({
			tags: [
				['a', 'b'],
				['b', 'a']
			]
		});
	});
});
