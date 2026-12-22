import type { FieldChanges, RecordData } from './types.js';

/** objects with their keys in one order: Postgres returns `jsonb` keys in an order of its own */
function sorted(_key: string, value: unknown): unknown {
	if (!value || typeof value !== 'object' || Array.isArray(value)) return value;
	return Object.fromEntries(Object.entries(value).sort(([a], [b]) => (a < b ? -1 : 1)));
}

function same(a: unknown, b: unknown): boolean {
	return JSON.stringify(a ?? null, sorted) === JSON.stringify(b ?? null, sorted);
}

/** field-level changes between two versions of a record, for the history */
export function diffRecord(before: RecordData, after: RecordData): FieldChanges {
	const changes: FieldChanges = {};
	for (const key of new Set([...Object.keys(before), ...Object.keys(after)])) {
		if (!same(before[key], after[key])) changes[key] = [before[key], after[key]];
	}
	return changes;
}
