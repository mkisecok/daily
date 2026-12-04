import { describe, expect, it } from 'vitest';
import {
	analysePairs,
	analysisCsv,
	analyseRates,
	checklistEvidence,
	EXAMPLE,
	toResult,
	validGroups
} from './evaluate.js';
import { manifest } from './tool.js';

const fair = [
	{ name: 'A', cases: 200, positive: 100 },
	{ name: 'B', cases: 200, positive: 96 }
];

describe('Fairness-Test rates', () => {
	it('computes rates, ratios to the highest rate and intervals', () => {
		const a = analyseRates(EXAMPLE.groups, 'Geschlecht')!;
		expect(a.rows.map((r) => Math.round(r.rate * 1000) / 10)).toEqual([40, 25.7, 25]);
		expect(a.rows[0].ratio).toBe(1);
		expect(a.rows[1].ratio).toBeCloseTo(0.643, 3);
		expect(a.rows[1].below).toBe(true);
		expect(a.ratioMin).toBeCloseTo(0.625, 3);
		expect(a.rows[1].low).toBeLessThan(a.rows[1].rate);
		expect(a.rows[1].high).toBeGreaterThan(a.rows[1].rate);
		expect(a.df).toBe(2);
	});

	it('ignores incomplete or implausible rows and needs two groups', () => {
		const rows = [
			{ name: 'A', cases: 10, positive: 5 },
			{ name: '', cases: 10, positive: 5 },
			{ name: 'C', cases: 10, positive: 11 },
			{ name: 'D', cases: 0, positive: 0 }
		];
		expect(validGroups(rows)).toHaveLength(1);
		expect(analyseRates(rows)).toBeNull();
	});

	it('finds a gap when the ratio is below 0.8 and the difference is significant', () => {
		const result = toResult(analyseRates(EXAMPLE.groups)!);
		expect(result.verdict).toBe('positive');
		expect(result.outcome).toBe('auffaellig');
		expect(result.reasons.map((r) => r.questionId)).toEqual(['Frauen', 'divers']);
	});

	it('is conditional for a low ratio that is not significant', () => {
		const a = analyseRates([
			{ name: 'A', cases: 10, positive: 5 },
			{ name: 'B', cases: 10, positive: 3 }
		])!;
		expect(a.ratioMin).toBeCloseTo(0.6);
		expect(a.p).toBeGreaterThan(0.05);
		expect(a.small).toBe(true);
		expect(toResult(a).verdict).toBe('conditional');
	});

	it('is conditional for a significant difference above the four-fifths line', () => {
		const a = analyseRates([
			{ name: 'A', cases: 5000, positive: 3000 },
			{ name: 'B', cases: 5000, positive: 2800 }
		])!;
		expect(a.ratioMin).toBeGreaterThan(0.8);
		expect(a.p).toBeLessThan(0.05);
		expect(toResult(a).verdict).toBe('conditional');
	});

	it('passes equal rates with enough cases', () => {
		const a = analyseRates(fair)!;
		expect(a.small).toBe(false);
		const result = toResult(a);
		expect(result.verdict).toBe('negative');
		expect(result.outcome).toBe('unauffaellig');
		expect(result.notes?.length).toBeGreaterThanOrEqual(3);
	});

	it('copes with nobody being selected', () => {
		const a = analyseRates([
			{ name: 'A', cases: 50, positive: 0 },
			{ name: 'B', cases: 50, positive: 0 }
		])!;
		expect(a.ratioMin).toBe(1);
		expect(a.p).toBe(1);
	});
});

describe('Fairness-Test pairs', () => {
	const pairs = EXAMPLE.pairs.map((p) => ({ ...p }));

	it('counts the direction and runs the sign test', () => {
		const a = analysePairs(pairs, 'Anna', 'Ahmet')!;
		expect(a).toMatchObject({ total: 12, same: 3, aFavoured: 8, bFavoured: 1, differing: 9 });
		expect(a.p).toBeCloseTo(0.0391, 3);
		const result = toResult(a);
		expect(result.verdict).toBe('positive');
		expect(result.headline.de).toContain('Anna');
	});

	it('skips pairs with a missing side', () => {
		const a = analysePairs([{ label: 'x', a: 1, b: null }, ...pairs])!;
		expect(a.total).toBe(12);
		expect(analysePairs([{ label: 'x', a: null, b: null }])).toBeNull();
	});

	it('is conditional for a few deviations and for too few pairs', () => {
		const some = Array.from({ length: 20 }, (_, i) => ({
			label: `${i}`,
			a: 1,
			b: i < 2 ? 0 : 1
		}));
		expect(toResult(analysePairs(some)!).verdict).toBe('conditional');
		const few = [{ label: '1', a: 1, b: 1 }];
		expect(toResult(analysePairs(few)!).verdict).toBe('conditional');
	});

	it('passes identical results across enough pairs', () => {
		const same = Array.from({ length: 12 }, (_, i) => ({ label: `${i}`, a: 1, b: 1 }));
		expect(toResult(analysePairs(same)!).verdict).toBe('negative');
	});
});

describe('Fairness-Test output', () => {
	it('writes German-Excel CSV for both modes', () => {
		const rates = analysisCsv(analyseRates(EXAMPLE.groups)!, 'de');
		expect(rates.charCodeAt(0)).toBe(0xfeff);
		expect(rates).toContain('Gruppe;Fälle;Positiv;Quote');
		expect(rates).toContain('Frauen;210;54;25,7 %');
		const pairs = analysisCsv(analysePairs(EXAMPLE.pairs, 'Anna', 'Ahmet')!, 'de');
		expect(pairs).toContain('Paar;Anna;Ahmet;Begünstigt');
		expect(pairs).toContain('Vorzeichentest;p = 0,039');
	});

	it('records the run as an audit checklist entry', () => {
		const entry = checklistEvidence(analyseRates(EXAMPLE.groups, 'Geschlecht')!, {
			system: 'Bewerbervorauswahl',
			audit: null,
			day: '1.1.2027',
			locale: 'de'
		});
		expect(entry).toMatchObject({
			titel: 'Fairness-Test Bewerbervorauswahl',
			ergebnis: 'nicht_erfuellt',
			stichprobe_art: 'urteil',
			stichprobe_umfang: '470 Fälle in 3 Gruppen'
		});
	});

	it('cites the AI Act and the GDPR', () => {
		expect(manifest.legalBasis?.map((b) => b.law)).toEqual(['KI-VO', 'KI-VO', 'DSGVO']);
	});
});
