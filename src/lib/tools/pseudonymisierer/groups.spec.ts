import { describe, expect, it } from 'vitest';
import { buildRun, detect } from './detect.js';
import { groupOf, withChoices, withDates, type FindingGroup } from './groups.js';
import { DEFAULT_OFF, RULE_KEYS } from './rules.js';

const RULES = new Set(RULE_KEYS.filter((key) => !DEFAULT_OFF.has(key)));
const TEXT = 'Am 12.11.2026 kam Frau Brandt, geb. 03.07.1984, Tel. 0221 5550143.';

const outgoing = (off: FindingGroup[], choices: [string, boolean][] = []) => {
	const spans = withDates(TEXT, detect(TEXT, RULES, new Map(), new Set()));
	return buildRun(TEXT, withChoices(spans, new Set(off), new Map(choices))).text;
};

describe('finding groups', () => {
	it('counts a date of birth to the person, other dates apart', () => {
		const spans = withDates(TEXT, detect(TEXT, RULES, new Map(), new Set()));
		expect(spans.map((span) => [span.value, groupOf(span)])).toEqual([
			['12.11.2026', 'date'],
			['Brandt', 'person'],
			['03.07.1984', 'person'],
			['0221 5550143', 'contact']
		]);
	});

	it('leaves a whole group readable and the others replaced', () => {
		expect(outgoing(['date'])).toBe(
			'Am 12.11.2026 kam Frau «NAME_1», geb. «DATE_1», Tel. «PHONE_1».'
		);
		expect(outgoing(['contact'])).toBe(
			'Am «DATE_1» kam Frau «NAME_1», geb. «DATE_2», Tel. 0221 5550143.'
		);
	});

	it('puts the choice for one value above its group', () => {
		expect(
			outgoing(
				['date', 'person'],
				[
					['Brandt', true],
					['0221 5550143', false]
				]
			)
		).toBe('Am 12.11.2026 kam Frau «NAME_1», geb. 03.07.1984, Tel. 0221 5550143.');
	});

	it('never lets a readable date hide a finding it overlaps', () => {
		const text = 'Aktenzeichen 03.07.1984-55 liegt vor.';
		const marks = new Map([['03.07.1984-55', 'NUMBER']]);
		const spans = withDates(text, detect(text, RULES, marks, new Set()));
		expect(spans.map((span) => span.value)).toEqual(['03.07.1984-55']);
	});
});
