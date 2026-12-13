import type { RecordStore } from './types.js';

type Clearable = RecordStore & { clear?: () => void };

/**
 * the same store, calling `changed` after every write (and after clearing the
 * browser's data), so views outside the page, such as the sidebar's deadline
 * counter, can refresh without a navigation
 */
export function notifying(inner: Clearable, changed: () => void): Clearable {
	const after = <T>(result: Promise<T>) =>
		result.then((value) => {
			changed();
			return value;
		});
	return {
		list: (toolSlug, options) => inner.list(toolSlug, options),
		get: (id) => inner.get(id),
		deadlines: () => inner.deadlines(),
		create: (toolSlug, input, options) => after(inner.create(toolSlug, input, options)),
		update: (id, input, expectedVersion, options) =>
			after(inner.update(id, input, expectedVersion, options)),
		transition: (id, to, expectedVersion) => after(inner.transition(id, to, expectedVersion)),
		attachAssessment: (id, field, answers, expectedVersion) =>
			after(inner.attachAssessment(id, field, answers, expectedVersion)),
		archive: (id) => after(inner.archive(id)),
		unarchive: (id) => after(inner.unarchive(id)),
		backup: () => inner.backup(),
		restore: (backup) => after(inner.restore(backup)),
		clear: inner.clear
			? () => {
					inner.clear?.();
					changed();
				}
			: undefined
	};
}
