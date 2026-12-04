/** natural log of the gamma function (Lanczos approximation) */
export function lnGamma(x: number): number {
	const c = [
		76.1800917294715, -86.5053203294168, 24.0140982408309, -1.23173957245015, 0.120865097386618e-2,
		-0.5395239384953e-5
	];
	let y = x;
	let tmp = x + 5.5;
	tmp -= (x + 0.5) * Math.log(tmp);
	let series = 1.00000000019002;
	for (const coefficient of c) series += coefficient / ++y;
	return -tmp + Math.log((Math.sqrt(2 * Math.PI) * series) / x);
}

/** the regularised upper incomplete gamma function Q(a, x) */
export function gammaQ(a: number, x: number): number {
	if (x <= 0) return 1;
	const front = Math.exp(-x + a * Math.log(x) - lnGamma(a));
	if (x < a + 1) {
		// series for P(a, x)
		let term = 1 / a;
		let sum = term;
		for (let n = 1; n < 500; n++) {
			term *= x / (a + n);
			sum += term;
			if (Math.abs(term) < Math.abs(sum) * 1e-15) break;
		}
		return 1 - sum * front;
	}
	// continued fraction for Q(a, x), modified Lentz
	const tiny = 1e-300;
	let b = x + 1 - a;
	let c = 1 / tiny;
	let d = 1 / b;
	let h = d;
	for (let i = 1; i < 500; i++) {
		const an = -i * (i - a);
		b += 2;
		d = an * d + b;
		if (Math.abs(d) < tiny) d = tiny;
		c = b + an / c;
		if (Math.abs(c) < tiny) c = tiny;
		d = 1 / d;
		const delta = d * c;
		h *= delta;
		if (Math.abs(delta - 1) < 1e-15) break;
	}
	return front * h;
}

/** the p-value of a chi-squared statistic: the chance of a value at least this large */
export function chiSquarePValue(chi2: number, df: number): number {
	if (df < 1) return 1;
	return Math.min(1, Math.max(0, gammaQ(df / 2, chi2 / 2)));
}

/** the 95 % Wilson score interval of a share, as fractions */
export function wilson(positive: number, cases: number, z = 1.959964): [number, number] {
	if (cases <= 0) return [0, 1];
	const p = positive / cases;
	const z2 = z * z;
	const denominator = 1 + z2 / cases;
	const centre = (p + z2 / (2 * cases)) / denominator;
	const margin = (z * Math.sqrt((p * (1 - p)) / cases + z2 / (4 * cases * cases))) / denominator;
	return [Math.max(0, centre - margin), Math.min(1, centre + margin)];
}

/** the probability of exactly k successes in n fair coin flips */
function coin(n: number, k: number): number {
	return Math.exp(lnGamma(n + 1) - lnGamma(k + 1) - lnGamma(n - k + 1) - n * Math.LN2);
}

/** two-sided exact sign test: the chance of a split at least this uneven among n differing pairs */
export function signTestP(a: number, b: number): number {
	const n = a + b;
	if (n === 0) return 1;
	const low = Math.min(a, b);
	let tail = 0;
	for (let k = 0; k <= low; k++) tail += coin(n, k);
	return Math.min(1, 2 * tail);
}

export type Independence = {
	chi2: number;
	df: number;
	p: number;
	/** the smallest expected count in the table of groups by outcome */
	minExpected: number;
};

/** chi-squared test of independence for groups with a number of cases and positive outcomes */
export function independence(groups: { cases: number; positive: number }[]): Independence {
	const total = groups.reduce((sum, g) => sum + g.cases, 0);
	const positive = groups.reduce((sum, g) => sum + g.positive, 0);
	const negative = total - positive;
	const df = groups.length - 1;
	if (total === 0 || positive === 0 || negative === 0) {
		return { chi2: 0, df, p: 1, minExpected: positive === 0 || negative === 0 ? 0 : Infinity };
	}
	let chi2 = 0;
	let minExpected = Infinity;
	for (const g of groups) {
		for (const [observed, share] of [
			[g.positive, positive / total],
			[g.cases - g.positive, negative / total]
		] as const) {
			const expected = g.cases * share;
			minExpected = Math.min(minExpected, expected);
			if (expected > 0) chi2 += (observed - expected) ** 2 / expected;
		}
	}
	return { chi2, df, p: chiSquarePValue(chi2, df), minExpected };
}
