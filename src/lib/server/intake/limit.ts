/**
 * how often one sender may report through one link: enough for a real
 * person, too few for a script. Kept in memory; a restart forgets it.
 */
export function createLimiter({ max = 5, windowMs = 10 * 60 * 1000 } = {}) {
	const hits = new Map<string, number[]>();
	return {
		/** true when this key may go ahead, and counts it */
		allow(key: string, now = Date.now()): boolean {
			const recent = (hits.get(key) ?? []).filter((at) => now - at < windowMs);
			if (recent.length >= max) {
				hits.set(key, recent);
				return false;
			}
			recent.push(now);
			hits.set(key, recent);
			// keep the map from growing with keys that went quiet
			if (hits.size > 10_000) {
				for (const [k, times] of hits)
					if (times.every((at) => now - at >= windowMs)) hits.delete(k);
			}
			return true;
		}
	};
}
