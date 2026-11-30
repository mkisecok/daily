import { describe, expect, it } from 'vitest';
import { summaryFacts } from './summary.js';

const context = { kind: 'Gesamtbericht', from: '2026-01-01', to: '2026-12-31' };

describe('report summary facts', () => {
	it('gives counts, states and ratings with tool names from the registry', () => {
		const facts = summaryFacts(
			{
				sections: [
					{
						slug: 'feststellungen',
						name: { de: 'Erfunden', en: 'Made up' },
						total: 4,
						created: 3,
						updated: 1,
						states: [{ label: 'Offen', count: 2 }],
						outcomes: [
							{
								headline: { de: 'Wesentliche Abweichung offen.', en: 'Major open.' },
								count: 1
							}
						]
					}
				],
				deadlines: {
					overdue: [
						{
							toolSlug: 'feststellungen',
							label: { de: 'Korrekturmaßnahme umsetzen', en: 'Implement' }
						},
						{
							toolSlug: 'feststellungen',
							label: { de: 'Korrekturmaßnahme umsetzen', en: 'Implement' }
						}
					],
					upcoming: []
				},
				runs: []
			},
			context,
			'de'
		)!;
		expect(facts).not.toContain('Erfunden');
		expect(facts).toMatch(/: 4 Einträge, davon im Zeitraum 3 neu und 1 geändert; Stand: Offen 2/);
		expect(facts).toContain('Wesentliche Abweichung offen. 1');
		expect(facts).toContain('Überfällige Fristen: 2 × Korrekturmaßnahme umsetzen');
		expect(facts).toContain('Fristen in den nächsten 90 Tagen: keine');
	});

	it('skips unknown tools and gives nothing for an empty report', () => {
		expect(summaryFacts({ sections: [{ slug: 'nope', total: 3 }] }, context, 'en')).toBeNull();
		expect(summaryFacts('junk', context, 'en')).toBeNull();
	});

	it('never passes record titles on', () => {
		const facts = summaryFacts(
			{
				sections: [{ slug: 'feststellungen', total: 1, items: [{ title: 'Max Mustermann' }] }],
				deadlines: {
					overdue: [
						{ toolSlug: 'feststellungen', recordTitle: 'Max Mustermann', label: { de: 'Frist' } }
					]
				}
			},
			context,
			'de'
		)!;
		expect(facts).not.toContain('Mustermann');
	});
});
