/** two-sided 95 % */
export const Z95 = 1.96;

export type Interval = { p: number; low: number; high: number };

/**
 * the Wilson score interval for `successes` out of `n`; stays inside 0..1
 * and is usable for small samples and shares near 0 or 1, unlike the
 * normal approximation. No trials: the whole range.
 */
export function wilson(successes: number, n: number, z = Z95): Interval {
	if (n <= 0) return { p: 0, low: 0, high: 1 };
	const p = Math.min(Math.max(successes, 0), n) / n;
	const z2 = z * z;
	const denominator = 1 + z2 / n;
	const centre = (p + z2 / (2 * n)) / denominator;
	const spread = (z * Math.sqrt((p * (1 - p)) / n + z2 / (4 * n * n))) / denominator;
	return { p, low: Math.max(0, centre - spread), high: Math.min(1, centre + spread) };
}

/** answers needed for a margin of error `moe` (e.g. 0.04) at the confidence of `z`, worst case p = 0.5 */
export function sampleSize(moe: number, z = Z95, p = 0.5): number {
	if (!(moe > 0)) return Infinity;
	// round first: 600.25 stays 601, but 0.9604 / 0.0016 must not become 601 by float noise
	return Math.ceil(Math.round(((z * z * p * (1 - p)) / (moe * moe)) * 1e6) / 1e6);
}

/** half-width of the normal-approximation interval for a share `p` out of `n` answers */
export function marginOfError(p: number, n: number, z = Z95): number {
	if (!(n > 0)) return 1;
	return z * Math.sqrt((p * (1 - p)) / n);
}

/** "96 % (89–99 %)"; without answers a dash */
export function percentWithInterval(successes: number, n: number): string {
	if (n <= 0) return '—';
	const { p, low, high } = wilson(successes, n);
	const pct = (v: number) => Math.round(v * 100);
	return `${pct(p)} % (${pct(low)}–${pct(high)} %)`;
}
