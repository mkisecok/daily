import { createHash } from 'node:crypto';
import { and, asc, count, eq, isNull } from 'drizzle-orm';
import { checkFile, cleanFileName, MAX_FILES, type FileProblem } from '../files/rules.js';
import type { FileMeta } from '../files/types.js';
import type { Database } from './db/client.js';
import { recordEvents, recordFiles, records, users } from './db/schema.js';
import { asTenant, type Tx } from './db/tenant.js';

export type AddResult =
	| { ok: true; value: FileMeta }
	| { ok: false; error: FileProblem | 'not-found' | 'archived' | 'full' };

const meta = {
	id: recordFiles.id,
	recordId: recordFiles.recordId,
	name: recordFiles.name,
	type: recordFiles.type,
	size: recordFiles.size,
	sha256: recordFiles.sha256,
	createdAt: recordFiles.createdAt,
	author: users.displayName
};

type MetaRow = {
	id: string;
	recordId: string;
	name: string;
	type: string;
	size: number;
	sha256: string;
	createdAt: Date;
	author: string | null;
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const toMeta = (row: MetaRow): FileMeta => ({ ...row, createdAt: row.createdAt.toISOString() });

/**
 * evidence files of one organisation, acting as one user. Every query runs
 * under the organisation's row-level security; adding and removing a file
 * writes the entry's history in the same transaction.
 */
export function createFileRepository(db: Database) {
	return {
		forOrganisation(organisationId: string, userId: string | null) {
			const scoped = <T>(work: (tx: Tx) => Promise<T>) => asTenant(db, [organisationId], work);

			return {
				/** the files of an entry, oldest first, without their content */
				async list(recordId: string): Promise<FileMeta[]> {
					if (!UUID.test(recordId)) return [];
					return scoped(async (tx) => {
						const rows = await tx
							.select(meta)
							.from(recordFiles)
							.leftJoin(users, eq(users.id, recordFiles.createdBy))
							.where(eq(recordFiles.recordId, recordId))
							.orderBy(asc(recordFiles.createdAt));
						return rows.map(toMeta);
					});
				},

				async add(recordId: string, name: string, bytes: Uint8Array): Promise<AddResult> {
					const clean = cleanFileName(name);
					const check = checkFile(clean, bytes.length, bytes.subarray(0, 8192));
					if (!UUID.test(recordId)) return { ok: false, error: 'not-found' };
					if (!check.ok) return { ok: false, error: check.problem };
					const sha256 = createHash('sha256').update(bytes).digest('hex');
					return scoped(async (tx) => {
						const [record] = await tx
							.select({ archivedAt: records.archivedAt })
							.from(records)
							.where(eq(records.id, recordId))
							.for('update');
						if (!record) return { ok: false, error: 'not-found' } as const;
						if (record.archivedAt) return { ok: false, error: 'archived' } as const;
						const [{ n }] = await tx
							.select({ n: count() })
							.from(recordFiles)
							.where(eq(recordFiles.recordId, recordId));
						if (n >= MAX_FILES) return { ok: false, error: 'full' } as const;
						const [row] = await tx
							.insert(recordFiles)
							.values({
								organisationId,
								recordId,
								name: clean,
								type: check.type,
								size: bytes.length,
								sha256,
								content: Buffer.from(bytes),
								createdBy: userId
							})
							.returning({ id: recordFiles.id, createdAt: recordFiles.createdAt });
						await tx.insert(recordEvents).values({
							recordId,
							userId,
							kind: 'file_added',
							changes: { datei: [null, clean] }
						});
						const [author] = userId
							? await tx.select({ name: users.displayName }).from(users).where(eq(users.id, userId))
							: [];
						return {
							ok: true,
							value: toMeta({
								id: row!.id,
								recordId,
								name: clean,
								type: check.type,
								size: bytes.length,
								sha256,
								createdAt: row!.createdAt,
								author: author?.name ?? null
							})
						} as const;
					});
				},

				/** the file with its content, for download */
				async get(id: string): Promise<(FileMeta & { content: Buffer }) | null> {
					if (!UUID.test(id)) return null;
					return scoped(async (tx) => {
						const [row] = await tx
							.select({ ...meta, content: recordFiles.content })
							.from(recordFiles)
							.leftJoin(users, eq(users.id, recordFiles.createdBy))
							.where(eq(recordFiles.id, id));
						return row ? { ...toMeta(row), content: row.content } : null;
					});
				},

				/** deletes the file; the entry's history keeps that it was there. False when gone or archived */
				async remove(id: string): Promise<boolean> {
					if (!UUID.test(id)) return false;
					return scoped(async (tx) => {
						const [file] = await tx
							.select({ recordId: recordFiles.recordId, name: recordFiles.name })
							.from(recordFiles)
							.innerJoin(records, eq(records.id, recordFiles.recordId))
							.where(and(eq(recordFiles.id, id), isNull(records.archivedAt)));
						if (!file) return false;
						await tx.delete(recordFiles).where(eq(recordFiles.id, id));
						await tx.insert(recordEvents).values({
							recordId: file.recordId,
							userId,
							kind: 'file_removed',
							changes: { datei: [file.name, null] }
						});
						return true;
					});
				}
			};
		}
	};
}
