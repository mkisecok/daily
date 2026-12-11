import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { LegalBasis } from '../tools/types.js';
import { lawByCitation } from './laws.js';
import { DOCUMENTS, sourceUrl } from './sources.js';

/** every `law: '…', ref: '…'` written in the tools and records */
function citations(dir: string): LegalBasis[] {
	return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
		const path = join(dir, entry.name);
		if (entry.isDirectory()) return citations(path);
		if (!entry.name.endsWith('.ts') || entry.name.endsWith('.spec.ts')) return [];
		return [...readFileSync(path, 'utf8').matchAll(/law:\s*'([^']+)',\s*ref:\s*'([^']*)'/g)].map(
			([, law, ref]) => ({ law, ref }) as LegalBasis
		);
	});
}

/** sold standards, and the one paper without a public address */
const UNLINKED = (basis: LegalBasis) =>
	basis.law.startsWith('ISO') ||
	basis.law === 'DIN' ||
	/Muster.*DSFA|DSFA.*Muster|Anlage zum Muster/.test(basis.ref);

describe('sources at their publisher', () => {
	it('links a statute to the cited section', () => {
		expect(sourceUrl({ law: 'UWG', ref: '§ 7 Abs. 3 Nr. 4' })).toBe(
			'https://www.gesetze-im-internet.de/uwg_2004/__7.html'
		);
		expect(sourceUrl({ law: 'BGB', ref: '§ 613a Abs. 6' })).toBe(
			'https://www.gesetze-im-internet.de/bgb/__613a.html'
		);
		expect(sourceUrl({ law: 'HinSchG', ref: '§§ 8, 12, 16, 17' })).toBe(
			'https://www.gesetze-im-internet.de/hinschg/__8.html'
		);
	});

	it('links a paper by its number', () => {
		expect(sourceUrl({ law: 'DSK', ref: 'Kurzpapier Nr. 5, Schritt 4' })).toMatch(
			/dsk_kpnr_5\.pdf$/
		);
		expect(sourceUrl({ law: 'DSK', ref: 'SDM V3.1a, D2.6' })).toMatch(/SDM-Methode-V31\.pdf$/);
		expect(sourceUrl({ law: 'BSI', ref: 'ORP.2 Personal' })).toMatch(/Kompendium_Edition2023/);
		expect(sourceUrl({ law: 'ISO 27001', ref: 'Kap. 9.2' })).toBeNull();
	});

	it('finds a public source for every citation outside the Normen', () => {
		const missing = citations('src/lib')
			.filter((basis) => !lawByCitation(basis.law) && !UNLINKED(basis))
			.filter((basis) => !sourceUrl(basis))
			.map((basis) => `${basis.law} ${basis.ref}`);
		expect(missing).toEqual([]);
	});

	it('uses https addresses only', () => {
		for (const document of DOCUMENTS) expect(document.url).toMatch(/^https:\/\//);
	});
});
