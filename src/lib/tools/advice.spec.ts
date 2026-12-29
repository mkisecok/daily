import { describe, expect, it } from 'vitest';
import { cellTopic, planSteps } from './tom-katalog/advice.js';
import { gapTopic, recommendSteps } from './tom-pruefung/advice.js';
import { questionId } from './tom-pruefung/definition.js';
import { adviceTopics } from './advice.js';
import { riskTopic } from './dsfa/advice.js';

const step = { key: 'x', label: 'Löschkonzept', why: 'Hilft.', how: 'Legen Sie Fristen fest.' };

describe('a risk of a DPIA', () => {
	const data = { vertraulichkeit_w: '3', vertraulichkeit_s: '4' };
	const keys = (...args: Parameters<typeof riskTopic>) =>
		riskTopic(...args)?.options.map(({ key }) => key);

	it('offers what is neither in place nor named already', () => {
		const all = keys(data, 'vertraulichkeit', 'de')!;
		expect(all).toContain('vertraulichkeit:mfa');
		expect(keys(data, 'vertraulichkeit', 'de', ['vertraulichkeit:mfa'])).toEqual(
			all.filter((k) => k !== 'vertraulichkeit:mfa')
		);

		const named = { ...data, vertraulichkeit_massnahmen: 'mehr-faktor-authentisierung, seit Mai' };
		expect(keys(named, 'vertraulichkeit', 'de')).not.toContain('vertraulichkeit:mfa');
	});

	it('has nothing to advise on a low, unrated or unknown risk', () => {
		const low = { vertraulichkeit_w: '1', vertraulichkeit_s: '1' };
		expect(riskTopic(low, 'vertraulichkeit', 'de')).toBeNull();
		expect(riskTopic({}, 'vertraulichkeit', 'de')).toBeNull();
		expect(riskTopic(data, 'erfunden', 'de')).toBeNull();
	});
});

describe('a cell of the SDM cube', () => {
	it('is advised on where the level is weak', () => {
		const topic = cellTopic(
			{ system: 'CRM', datenminimierung_e2: 'luecke' },
			'datenminimierung_e2',
			'de'
		);
		expect(topic?.facts).toContain('System: CRM');
		expect(topic?.options.length).toBeGreaterThan(0);
		expect(cellTopic({ datenminimierung_e2: 'umgesetzt' }, 'datenminimierung_e2', 'de')).toBeNull();
		expect(cellTopic({}, 'erfunden_e2', 'de')).toBeNull();
	});

	it('adds steps to the planned measures once', () => {
		const first = planSteps({ offene_massnahmen: 'MFA bis Mai' }, [step]);
		expect(first.offene_massnahmen).toBe('MFA bis Mai\nLöschkonzept: Legen Sie Fristen fest.');
		expect(planSteps(first, [step])).toEqual(first);
	});
});

describe('a gap of a TOM review', () => {
	const data = { [questionId('301.3')]: 'nein', [questionId('301.2')]: 'teilweise' };

	it('offers the unmet questions, those not met first, for a section and a sub-area', () => {
		const options = gapTopic(data, '03', 'de')!.options;
		expect(options.map(({ key, status }) => [key, status])).toEqual([
			['301.3', 'nicht erfüllt'],
			['301.2', 'teilweise erfüllt']
		]);
		expect(gapTopic(data, '301', 'de')?.options).toHaveLength(2);
		expect(gapTopic(data, '04', 'de')).toBeNull();
	});

	it('writes the steps into the section’s recommendation, each with its question', () => {
		const [text] = Object.values(recommendSteps({}, '03', [{ ...step, key: '301.3' }], 'de'));
		expect(text).toBe('Zu 301.3: Legen Sie Fristen fest.');
	});
});

it('every tool with advice is looked up by its id', () => {
	expect(Object.keys(adviceTopics).sort()).toEqual([
		'auditvorbereitung',
		'avv-pruefung',
		'bestandsaufnahme',
		'dsfa',
		'pruefkatalog',
		'tom-katalog',
		'tom-pruefung'
	]);
});
