import { randomUUID } from 'node:crypto';
import { eq, inArray } from 'drizzle-orm';
import { loadEnv } from 'vite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createDb } from './db/client.js';
import { organisations, recordFiles, users } from './db/schema.js';
import { asTenant } from './db/tenant.js';
import { createFileRepository } from './files.js';
import { createRecordRepository } from './records.js';
import { getQuestionnaire, getRecordTool } from '../tools/registry.js';

/** runs as daily_app against the migrated Postgres through `pnpm test:db` */
const url =
	process.env.npm_lifecycle_event === 'test:db'
		? loadEnv('', process.cwd(), '').DATABASE_URL
		: undefined;

const PDF = new TextEncoder().encode('%PDF-1.7\nVertrag Lohnbüro\n%%EOF');

describe.skipIf(!url)('evidence files (Postgres)', () => {
	const db = createDb(url ?? '');
	const records = createRecordRepository(db, getRecordTool, getQuestionnaire);
	const files = createFileRepository(db);
	const userId = randomUUID();
	let a = '';
	let b = '';
	let recordA = '';

	beforeAll(async () => {
		await db
			.insert(users)
			.values({ id: userId, email: `${userId}@test.invalid`, displayName: 'Alex' });
		const rows = await db
			.insert(organisations)
			.values([
				{ name: 'Mandant A', kind: 'mandant' },
				{ name: 'Mandant B', kind: 'mandant' }
			])
			.returning();
		a = rows[0]!.id;
		b = rows[1]!.id;
		const created = await records
			.forOrganisation(a, userId)
			.create('avv-pruefung', { ...getRecordTool('avv-pruefung')!.definition.example, vvt: null });
		if (!created.ok) throw new Error(JSON.stringify(created));
		recordA = created.value.id;
	});

	afterAll(async () => {
		await db.delete(organisations).where(inArray(organisations.id, [a, b]));
		await db.delete(users).where(eq(users.id, userId));
	});

	it('files a document with its checked type, fingerprint and author, and names it in the history', async () => {
		const added = await files.forOrganisation(a, userId).add(recordA, 'AVV signiert.pdf', PDF);
		expect(added).toMatchObject({
			ok: true,
			value: { name: 'AVV signiert.pdf', type: 'application/pdf', size: PDF.length, author: 'Alex' }
		});
		const list = await files.forOrganisation(a, userId).list(recordA);
		expect(list.map((f) => f.name)).toEqual(['AVV signiert.pdf']);
		const file = await files.forOrganisation(a, userId).get(list[0]!.id);
		expect(new TextDecoder().decode(file!.content)).toContain('Vertrag Lohnbüro');
		const detail = await records.forOrganisation(a, userId).get(recordA);
		expect(detail!.events.at(-1)).toMatchObject({
			kind: 'file_added',
			changes: { datei: [null, 'AVV signiert.pdf'] },
			author: 'Alex'
		});
	});

	it('refuses a file whose content is not what its name says', async () => {
		const fake = new TextEncoder().encode('MZ\u0000\u0090 not a pdf');
		expect(await files.forOrganisation(a, userId).add(recordA, 'rechnung.pdf', fake)).toEqual({
			ok: false,
			error: 'content'
		});
	});

	it("never shows, serves or removes a client's file to another client", async () => {
		const [file] = await files.forOrganisation(a, userId).list(recordA);
		const other = files.forOrganisation(b, userId);
		expect(await other.list(recordA)).toEqual([]);
		expect(await other.get(file!.id)).toBeNull();
		expect(await other.remove(file!.id)).toBe(false);
		expect(await other.add(recordA, 'eingeschmuggelt.pdf', PDF)).toEqual({
			ok: false,
			error: 'not-found'
		});
		// a raw insert naming the other client's entry is refused by the database itself
		await expect(
			asTenant(db, [b], (tx) =>
				tx.insert(recordFiles).values({
					organisationId: b,
					recordId: recordA,
					name: 'x.pdf',
					type: 'application/pdf',
					size: 1,
					sha256: 'x',
					content: Buffer.from('%PDF')
				})
			)
		).rejects.toThrow();
		expect(await files.forOrganisation(a, userId).list(recordA)).toHaveLength(1);
	});

	it('removes a file and keeps in the history that it was there', async () => {
		const own = files.forOrganisation(a, userId);
		const [file] = await own.list(recordA);
		expect(await own.remove(file!.id)).toBe(true);
		expect(await own.list(recordA)).toEqual([]);
		const detail = await records.forOrganisation(a, userId).get(recordA);
		expect(detail!.events.at(-1)).toMatchObject({
			kind: 'file_removed',
			changes: { datei: ['AVV signiert.pdf', null] }
		});
	});

	it('takes no new files on an archived entry', async () => {
		const store = records.forOrganisation(a, userId);
		await store.archive(recordA);
		expect(await files.forOrganisation(a, userId).add(recordA, 'spät.pdf', PDF)).toEqual({
			ok: false,
			error: 'archived'
		});
	});
});
