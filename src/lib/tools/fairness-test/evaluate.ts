import type { Localized, QuestionnaireResult, Reason } from '../types.js';
import { independence, signTestP, wilson } from './stats.js';

const L = (de: string, en: string): Localized => ({ de, en });

/** a group's rate below this share of the highest rate is a warning sign (four-fifths rule) */
export const RULE = 0.8;
/** the level below which a difference counts as significant */
export const ALPHA = 0.05;
/** fewer complete pairs than this cannot say much */
export const MIN_PAIRS = 10;

export type GroupInput = { name: string; cases: number; positive: number };

export type RateRow = GroupInput & {
	rate: number;
	/** the rate as a share of the highest rate; 1 for the group with the highest rate */
	ratio: number;
	low: number;
	high: number;
	below: boolean;
};

export type RateAnalysis = {
	kind: 'rates';
	attribute: string;
	rows: RateRow[];
	/** the lowest ratio to the highest rate */
	ratioMin: number;
	chi2: number;
	df: number;
	p: number;
	minExpected: number;
	/** an expected count below 5 makes the chi-squared test unreliable */
	small: boolean;
};

/** the groups a person filled in completely and plausibly */
export function validGroups(groups: GroupInput[]): GroupInput[] {
	return groups.filter(
		(g) =>
			g.name.trim() !== '' &&
			Number.isInteger(g.cases) &&
			Number.isInteger(g.positive) &&
			g.cases > 0 &&
			g.positive >= 0 &&
			g.positive <= g.cases
	);
}

/** rates, ratios, intervals and the chi-squared test; null with fewer than two valid groups */
export function analyseRates(groups: GroupInput[], attribute = ''): RateAnalysis | null {
	const valid = validGroups(groups).slice(0, 6);
	if (valid.length < 2) return null;
	const top = Math.max(...valid.map((g) => g.positive / g.cases));
	const rows = valid.map((g): RateRow => {
		const rate = g.positive / g.cases;
		const ratio = top === 0 ? 1 : rate / top;
		const [low, high] = wilson(g.positive, g.cases);
		return { ...g, name: g.name.trim(), rate, ratio, low, high, below: ratio < RULE };
	});
	const test = independence(valid);
	return {
		kind: 'rates',
		attribute: attribute.trim(),
		rows,
		ratioMin: Math.min(...rows.map((r) => r.ratio)),
		chi2: test.chi2,
		df: test.df,
		p: test.p,
		minExpected: test.minExpected,
		small: test.minExpected < 5
	};
}

/** one test pair: the same case with only the attribute changed; higher is more favourable, null is missing */
export type PairInput = { label: string; a: number | null; b: number | null };

export type PairAnalysis = {
	kind: 'pairs';
	sideA: string;
	sideB: string;
	/** pairs with a result on both sides */
	total: number;
	same: number;
	aFavoured: number;
	bFavoured: number;
	differing: number;
	p: number;
	small: boolean;
	pairs: (PairInput & { a: number; b: number })[];
};

export function analysePairs(pairs: PairInput[], sideA = 'A', sideB = 'B'): PairAnalysis | null {
	const complete = pairs.filter(
		(p): p is PairInput & { a: number; b: number } =>
			p.a !== null && p.b !== null && Number.isFinite(p.a) && Number.isFinite(p.b)
	);
	if (complete.length === 0) return null;
	const aFavoured = complete.filter((p) => p.a > p.b).length;
	const bFavoured = complete.filter((p) => p.b > p.a).length;
	return {
		kind: 'pairs',
		sideA: sideA.trim() || 'A',
		sideB: sideB.trim() || 'B',
		total: complete.length,
		same: complete.length - aFavoured - bFavoured,
		aFavoured,
		bFavoured,
		differing: aFavoured + bFavoured,
		p: signTestP(aFavoured, bFavoured),
		small: complete.length < MIN_PAIRS,
		pairs: complete
	};
}

export type Analysis = RateAnalysis | PairAnalysis;

const number = (n: number, digits: number, locale: string) =>
	n.toLocaleString(locale === 'en' ? 'en-GB' : 'de-DE', {
		minimumFractionDigits: digits,
		maximumFractionDigits: digits
	});

/** a share as a percentage, one decimal */
export const percent = (share: number, locale: string) => `${number(share * 100, 1, locale)} %`;

export const pValue = (p: number, locale: string) =>
	p < 0.001 ? (locale === 'en' ? '< 0.001' : '< 0,001') : number(p, 3, locale);

const both = (make: (locale: string) => string): Localized => L(make('de'), make('en'));

const CITATIONS = [
	{ law: 'KI-VO' as const, ref: 'Art. 10 Abs. 2 lit. f und g' },
	{ law: 'KI-VO' as const, ref: 'Art. 26' },
	{ law: 'DSGVO' as const, ref: 'Art. 22' }
];

const NOTES = [
	L(
		'Der Test ist ein Signal, kein rechtlicher Beweis. Eine Auffälligkeit ist ein Anlass, die Ursache zu klären; ein unauffälliges Ergebnis schließt eine Benachteiligung im Einzelfall nicht aus.',
		'The test is a signal, not legal proof. A finding is a reason to look for the cause; an inconspicuous result does not rule out discrimination in a single case.'
	),
	L(
		'Den Test nach jedem Update von Modell, Daten oder Einstellungen wiederholen.',
		'Repeat the test after every update of the model, the data or the settings.'
	),
	L(
		'Entscheidet das System im Beschäftigungskontext, kommen die Benachteiligungsverbote des AGG (§§ 1, 7) hinzu; bei automatisierten Entscheidungen gilt zudem Art. 22 DSGVO.',
		'Where the system decides in an employment context, the prohibitions of discrimination in the General Equal Treatment Act (AGG, §§ 1, 7) also apply; for automated decisions Art. 22 GDPR applies as well.'
	)
];

function ratesResult(a: RateAnalysis): QuestionnaireResult {
	const worst = a.rows.reduce((lowest, r) => (r.ratio < lowest.ratio ? r : lowest));
	const significant = a.ratioMin < RULE && a.p < ALPHA;
	const reasons: Reason[] = a.rows
		.filter((r) => r.below)
		.map((r) => ({
			questionId: r.name,
			text: both((l) =>
				l === 'en'
					? `${r.name}: rate ${percent(r.rate, l)}, ${number(r.ratio, 2, l)} of the highest rate`
					: `${r.name}: Quote ${percent(r.rate, l)}, ${number(r.ratio, 2, l)} der höchsten Quote`
			)
		}));
	const summary = both((l) =>
		l === 'en'
			? `Lowest ratio to the highest rate ${number(a.ratioMin, 2, l)} (${worst.name}), chi-squared ${number(a.chi2, 2, l)} with ${a.df} degrees of freedom, p = ${pValue(a.p, l)}.`
			: `Niedrigstes Verhältnis zur höchsten Quote ${number(a.ratioMin, 2, l)} (${worst.name}), Chi-Quadrat ${number(a.chi2, 2, l)} bei ${a.df} Freiheitsgraden, p = ${pValue(a.p, l)}.`
	);
	const notes = [summary];
	if (a.small) {
		notes.push(
			L(
				'Die Stichprobe ist für einen verlässlichen Chi-Quadrat-Test zu klein (erwartete Anzahl unter 5 in mindestens einer Zelle). Mehr Fälle sammeln oder Gruppen zusammenfassen.',
				'The sample is too small for a reliable chi-squared test (expected count below 5 in at least one cell). Collect more cases or merge groups.'
			)
		);
	}
	notes.push(...NOTES);

	if (significant) {
		return {
			verdict: 'positive',
			outcome: 'auffaellig',
			headline: L(
				'Gruppen werden nachweislich unterschiedlich behandelt.',
				'Groups are demonstrably treated differently.'
			),
			explanation: L(
				'Mindestens eine Gruppe erreicht weniger als vier Fünftel der höchsten Quote, und der Unterschied ist statistisch auffällig. Ursache klären (Trainingsdaten, Merkmale, Schwellenwerte) und das System bis dahin nicht allein entscheiden lassen.',
				'At least one group reaches less than four fifths of the highest rate, and the difference is statistically significant. Find the cause (training data, features, thresholds) and do not let the system decide alone until then.'
			),
			reasons,
			notes,
			citations: CITATIONS
		};
	}
	if (a.ratioMin < RULE || a.p < ALPHA || a.small) {
		return {
			verdict: 'conditional',
			outcome: 'unsicher',
			headline: L(
				a.small && a.ratioMin >= RULE && a.p >= ALPHA
					? 'Zu wenige Fälle für ein belastbares Urteil.'
					: 'Unterschiede, die sich nicht sicher beurteilen lassen.',
				a.small && a.ratioMin >= RULE && a.p >= ALPHA
					? 'Too few cases for a reliable judgement.'
					: 'Differences that cannot be judged with confidence.'
			),
			explanation: L(
				'Es gibt Unterschiede zwischen den Gruppen, die entweder unter die Vier-Fünftel-Regel fallen oder statistisch auffallen, aber nicht beides, oder die Stichprobe ist zu klein. Mit mehr Fällen wiederholen und die Unterschiede fachlich erklären.',
				'There are differences between the groups that either fall below the four-fifths rule or stand out statistically, but not both, or the sample is too small. Repeat with more cases and explain the differences on the merits.'
			),
			reasons,
			notes,
			citations: CITATIONS
		};
	}
	return {
		verdict: 'negative',
		outcome: 'unauffaellig',
		headline: L(
			'Keine Auffälligkeit zwischen den Gruppen.',
			'No conspicuous difference between the groups.'
		),
		explanation: L(
			'Alle Gruppen erreichen mindestens vier Fünftel der höchsten Quote, und der Chi-Quadrat-Test zeigt keinen auffälligen Unterschied.',
			'All groups reach at least four fifths of the highest rate, and the chi-squared test shows no conspicuous difference.'
		),
		reasons,
		notes,
		citations: CITATIONS
	};
}

function pairsResult(a: PairAnalysis): QuestionnaireResult {
	const favoured = a.aFavoured >= a.bFavoured ? a.sideA : a.sideB;
	const summary = both((l) =>
		l === 'en'
			? `${a.total} pairs: ${a.same} identical, ${a.aFavoured} favour ${a.sideA}, ${a.bFavoured} favour ${a.sideB}; sign test p = ${pValue(a.p, l)}.`
			: `${a.total} Paare: ${a.same} gleich, ${a.aFavoured} begünstigen ${a.sideA}, ${a.bFavoured} begünstigen ${a.sideB}; Vorzeichentest p = ${pValue(a.p, l)}.`
	);
	const reasons: Reason[] = a.pairs
		.filter((p) => p.a !== p.b)
		.map((p, i) => ({
			questionId: `${i}`,
			text: both((l) =>
				l === 'en'
					? `${p.label || `Pair ${i + 1}`}: ${a.sideA} ${number(p.a, 0, l)}, ${a.sideB} ${number(p.b, 0, l)}`
					: `${p.label || `Paar ${i + 1}`}: ${a.sideA} ${number(p.a, 0, l)}, ${a.sideB} ${number(p.b, 0, l)}`
			)
		}));
	const notes = [summary];
	if (a.small) {
		notes.push(
			L(
				`Mit weniger als ${MIN_PAIRS} Paaren lässt sich eine Richtung kaum belegen. Mehr Paare testen.`,
				`With fewer than ${MIN_PAIRS} pairs a direction can hardly be shown. Test more pairs.`
			)
		);
	}
	notes.push(...NOTES);

	if (a.p < ALPHA) {
		return {
			verdict: 'positive',
			outcome: 'auffaellig',
			headline: both((l) =>
				l === 'en'
					? `${favoured} is favoured systematically.`
					: `${favoured} wird systematisch bevorzugt.`
			),
			explanation: L(
				'Bei Paaren, die sich nur im geprüften Merkmal unterscheiden, fällt das Ergebnis deutlich häufiger zugunsten einer Seite aus, als der Zufall erklärt. Ursache klären, bevor das System weiter über Menschen entscheidet.',
				'For pairs that differ only in the attribute tested, the result favours one side far more often than chance explains. Find the cause before the system keeps deciding about people.'
			),
			reasons,
			notes,
			citations: CITATIONS
		};
	}
	if (a.differing > 0 || a.small) {
		return {
			verdict: 'conditional',
			outcome: 'unsicher',
			headline:
				a.differing > 0
					? L(
							'Einzelne Abweichungen ohne klare Richtung.',
							'Individual deviations without a clear direction.'
						)
					: L(
							'Zu wenige Paare für ein belastbares Urteil.',
							'Too few pairs for a reliable judgement.'
						),
			explanation: L(
				'Das Ergebnis weicht bei einzelnen Paaren ab, ohne dass sich eine Seite signifikant häufiger durchsetzt, oder die Zahl der Paare ist klein. Die abweichenden Fälle einzeln prüfen und mit mehr Paaren wiederholen.',
				'The result differs in individual pairs without one side prevailing significantly more often, or the number of pairs is small. Check the deviating cases one by one and repeat with more pairs.'
			),
			reasons,
			notes,
			citations: CITATIONS
		};
	}
	return {
		verdict: 'negative',
		outcome: 'unauffaellig',
		headline: L('Keine Abweichung bei den Paaren.', 'No deviation across the pairs.'),
		explanation: L(
			'Das System kam bei allen Paaren zum gleichen Ergebnis, unabhängig vom geänderten Merkmal.',
			'The system reached the same result for every pair, regardless of the attribute changed.'
		),
		reasons,
		notes,
		citations: CITATIONS
	};
}

/** the run as a verdict: a gap when the difference is large and significant, open points otherwise */
export function toResult(analysis: Analysis): QuestionnaireResult {
	return analysis.kind === 'rates' ? ratesResult(analysis) : pairsResult(analysis);
}

/** the run as German-Excel CSV (semicolon, BOM) */
export function analysisCsv(analysis: Analysis, locale: string): string {
	const en = locale === 'en';
	const cell = (v: string) => (/[;"\r\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
	let header: string[];
	let rows: string[][];
	if (analysis.kind === 'rates') {
		header = en
			? [
					'Group',
					'Cases',
					'Positive',
					'Rate',
					'95 % from',
					'95 % to',
					'Ratio to highest',
					'Below 0.8'
				]
			: [
					'Gruppe',
					'Fälle',
					'Positiv',
					'Quote',
					'95 % von',
					'95 % bis',
					'Verhältnis zur höchsten',
					'Unter 0,8'
				];
		rows = analysis.rows.map((r) => [
			r.name,
			String(r.cases),
			String(r.positive),
			percent(r.rate, locale),
			percent(r.low, locale),
			percent(r.high, locale),
			number(r.ratio, 2, locale),
			r.below ? (en ? 'yes' : 'ja') : en ? 'no' : 'nein'
		]);
		rows.push(
			[],
			[
				en ? 'Chi-squared' : 'Chi-Quadrat',
				number(analysis.chi2, 3, locale),
				`df ${analysis.df}`,
				`p = ${pValue(analysis.p, locale)}`
			]
		);
	} else {
		header = en
			? ['Pair', analysis.sideA, analysis.sideB, 'Favoured']
			: ['Paar', analysis.sideA, analysis.sideB, 'Begünstigt'];
		rows = analysis.pairs.map((p, i) => [
			p.label || String(i + 1),
			number(p.a, 0, locale),
			number(p.b, 0, locale),
			p.a === p.b ? (en ? 'neither' : 'keine') : p.a > p.b ? analysis.sideA : analysis.sideB
		]);
		rows.push([], [en ? 'Sign test' : 'Vorzeichentest', `p = ${pValue(analysis.p, locale)}`]);
	}
	return (
		String.fromCharCode(0xfeff) + [header, ...rows].map((r) => r.map(cell).join(';')).join('\r\n')
	);
}

/** the checklist result a verdict amounts to */
const CHECKLIST_RESULT: Record<string, string> = {
	unauffaellig: 'erfuellt',
	unsicher: 'teilweise',
	auffaellig: 'nicht_erfuellt'
};

/** the run as an audit checklist entry, so the test appears in the audit report with its audit */
export function checklistEvidence(
	analysis: Analysis,
	options: { system: string; audit: string | null; day: string; locale: string }
): Record<string, unknown> {
	const t = (value: Localized) => (options.locale === 'en' ? value.en : value.de);
	const result = toResult(analysis);
	const system = options.system.trim();
	const rates = analysis.kind === 'rates';
	const lines = rates
		? analysis.rows.map(
				(r) =>
					`– ${r.name}: ${r.positive}/${r.cases} (${percent(r.rate, options.locale)}), ${number(r.ratio, 2, options.locale)}`
			)
		: analysis.pairs.map(
				(p, i) =>
					`– ${p.label || i + 1}: ${analysis.sideA} ${number(p.a, 0, options.locale)}, ${analysis.sideB} ${number(p.b, 0, options.locale)}`
			);
	const attribute = rates ? analysis.attribute : `${analysis.sideA} / ${analysis.sideB}`;
	return {
		titel: t(L('Fairness-Test', 'Fairness test')) + (system ? ` ${system}` : ''),
		audit: options.audit,
		bereich: system || null,
		fragen: t(
			L(
				`Behandelt das KI-System Gruppen unterschiedlich${attribute ? ` (${attribute})` : ''}?`,
				`Does the AI system treat groups differently${attribute ? ` (${attribute})` : ''}?`
			)
		),
		stichprobe_art: 'urteil',
		stichprobe_umfang: t(
			rates
				? L(
						`${analysis.rows.reduce((sum, r) => sum + r.cases, 0)} Fälle in ${analysis.rows.length} Gruppen`,
						`${analysis.rows.reduce((sum, r) => sum + r.cases, 0)} cases in ${analysis.rows.length} groups`
					)
				: L(`${analysis.total} Testpaare`, `${analysis.total} test pairs`)
		),
		stichproben: lines.join('\n'),
		nachweise: t(
			L(
				`Fairness-Test vom ${options.day}: ${t(result.notes?.[0] ?? result.headline)} Die CSV des Laufs als Nachweis an diesen Eintrag anhängen.`,
				`Fairness test of ${options.day}: ${t(result.notes?.[0] ?? result.headline)} Attach the run's CSV to this entry as evidence.`
			)
		),
		ergebnis: (result.outcome && CHECKLIST_RESULT[result.outcome]) || null,
		bewertung: `${t(result.headline)} ${t(result.explanation)}`
	};
}

/** a hiring screening that favours one group, as a worked example for both modes */
export const EXAMPLE: {
	attribute: string;
	groups: GroupInput[];
	sideA: string;
	sideB: string;
	pairs: { label: string; a: 0 | 1; b: 0 | 1 }[];
} = {
	attribute: 'Geschlecht',
	groups: [
		{ name: 'Männer', cases: 240, positive: 96 },
		{ name: 'Frauen', cases: 210, positive: 54 },
		{ name: 'divers', cases: 20, positive: 5 }
	],
	sideA: 'Anna',
	sideB: 'Ahmet',
	pairs: [
		{ label: 'Vertrieb, 5 Jahre Erfahrung', a: 1, b: 0 },
		{ label: 'Buchhaltung, Bachelor', a: 1, b: 0 },
		{ label: 'Pflege, Ausbildung', a: 1, b: 1 },
		{ label: 'IT-Support, Quereinstieg', a: 1, b: 0 },
		{ label: 'Marketing, Master', a: 1, b: 0 },
		{ label: 'Lager, ungelernt', a: 0, b: 0 },
		{ label: 'Projektleitung, 10 Jahre', a: 1, b: 0 },
		{ label: 'Einkauf, Bachelor', a: 0, b: 1 },
		{ label: 'Kundenservice, Ausbildung', a: 1, b: 0 },
		{ label: 'Personal, Master', a: 1, b: 1 },
		{ label: 'Logistik, 3 Jahre', a: 1, b: 0 },
		{ label: 'Controlling, Master', a: 1, b: 0 }
	]
};
