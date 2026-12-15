import { loadDetails } from '../organisation/load.js';
import type { Details } from '../organisation/slots.js';
import { getStore } from '../records/store/index.js';
import type { StoredRecord } from '../records/types.js';
import { departmentSlides, type DepartmentSlides } from './lesson-department.js';
import { lessonTools } from './lesson-tools.js';
import { LESSON_REGISTER } from './lesson-entry.js';

export type LoadedSession = {
	record: StoredRecord;
	modules: (typeof lessonTools)[number][];
	bereich: string;
	department: DepartmentSlides;
	details: Details;
};

/**
 * a session from the store with what presenting or printing it needs: its
 * modules in session order, its department's slides and the organisation's
 * details. Null when the id names no Schulungsnachweis entry.
 */
export async function loadSession(id: string, locale: string): Promise<LoadedSession | null> {
	const store = getStore();
	const detail = id ? await store.get(id) : null;
	if (!detail || detail.record.toolSlug !== LESSON_REGISTER) return null;
	const { record } = detail;
	const chosen = Array.isArray(record.data.module) ? record.data.module : [];
	const bereich = typeof record.data.bereich === 'string' ? record.data.bereich.trim() : '';
	const [vvt, ki, details] = await Promise.all([
		bereich ? store.list('vvt') : Promise.resolve([]),
		bereich ? store.list('ki-register') : Promise.resolve([]),
		loadDetails()
	]);
	return {
		record,
		modules: lessonTools.filter((tool) => chosen.includes(tool.manifest.slug)),
		bereich,
		department: bereich ? departmentSlides(bereich, vvt, ki, locale) : { processing: [], ai: [] },
		details: details.details
	};
}
