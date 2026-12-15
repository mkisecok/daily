/**
 * free-text names people write in several places, such as a department in
 * the VVT and the AI system register. "Personal", " personal " and
 * "Personal  " are one name; "Personal" and "HR" stay two, since no list of
 * synonyms could know an organisation's own words.
 */

/** the form two spellings share when they name the same thing: trimmed, single spaces, lower case */
export function nameKey(name: string): string {
	return name.trim().replace(/\s+/g, ' ').toLocaleLowerCase('de');
}

/**
 * one spelling per name, the most frequent, with how often the name occurs;
 * sorted alphabetically. On a tie a spelling with a capital first letter
 * wins, as German writes its departments, so the order of the entries does
 * not decide. Empty values are left out.
 */
export function groupNames(values: unknown[]): { name: string; key: string; count: number }[] {
	const groups = new Map<string, Map<string, number>>();
	for (const value of values) {
		if (typeof value !== 'string' || !value.trim()) continue;

		const spelling = value.trim().replace(/\s+/g, ' ');
		const spellings = groups.get(nameKey(spelling)) ?? new Map<string, number>();
		spellings.set(spelling, (spellings.get(spelling) ?? 0) + 1);
		groups.set(nameKey(spelling), spellings);
	}
	return [...groups]
		.map(([key, spellings]) => {
			const capital = (spelling: string) => spelling[0] !== spelling[0].toLocaleLowerCase('de');
			const [name] = [...spellings].reduce((best, next) =>
				next[1] > best[1] || (next[1] === best[1] && capital(next[0]) && !capital(best[0]))
					? next
					: best
			);
			const count = [...spellings.values()].reduce((sum, n) => sum + n, 0);
			return { name, key, count };
		})
		.sort((a, b) => a.name.localeCompare(b.name, 'de'));
}

/** where an organisation names its departments; each such field suggests the names of all of them */
export const DEPARTMENT_SOURCES = [
	{ tool: 'vvt', field: 'fachbereich' },
	{ tool: 'ki-register', field: 'abteilung' }
];
