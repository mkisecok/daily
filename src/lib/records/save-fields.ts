import { invalidate } from '$app/navigation';
import { getStore } from './store/index.js';
import type { RecordView, StoredRecord } from './types.js';

/** an entry shown by a dashboard; one that is not stored has no id */
export type ShownRecord = RecordView &
	Partial<Pick<StoredRecord, 'id' | 'version' | 'archivedAt' | 'draft'>>;

export const isSavable = (record: ShownRecord) =>
	!!record.id && !!record.version && !record.archivedAt;

/**
 * writes changed fields into a stored entry at the version shown and loads
 * the page's records again. `conflict`: someone changed the entry meanwhile.
 */
export async function saveFields(
	record: ShownRecord,
	change: Record<string, unknown>
): Promise<'saved' | 'conflict' | 'failed'> {
	if (!record.id || !record.version) return 'failed';
	try {
		const result = await getStore().update(
			record.id,
			{ ...record.data, ...change },
			record.version,
			{ draft: record.draft === true }
		);
		if (!result.ok) return result.error === 'conflict' ? 'conflict' : 'failed';

		await invalidate('records:data');
		return 'saved';
	} catch {
		return 'failed';
	}
}
