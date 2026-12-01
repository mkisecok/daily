import { randomUUID } from 'node:crypto';
import { eq, inArray, sql } from 'drizzle-orm';
import { loadEnv } from 'vite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { makeBackup } from '../records/backup.js';
import { purgeAiCalls } from './ai/gateway.js';
import { createDb } from './db/client.js';
import { aiCalls, organisations, recordEvents, records, toolRuns, users } from './db/schema.js';
import { asTenant, roleBypassesTenants } from './db/tenant.js';
import { createRecordRepository } from './records.js';
import { getQuestionnaire, getRecordTool } from '../tools/registry.js';

/**
 * tenant isolation in Postgres itself (drizzle/0008_tenant_isolation.sql),
 * tried the way a bug would: plain queries without the organisation filter.
 * Runs as daily_app through `pnpm test:db`; the owner check needs
 * MIGRATION_DATABASE_URL as well.
 */
const env =
	process.env.npm_lifecycle_event === 'test:db' ? loadEnv('', process.cwd(), '') : undefined;
const url = env?.DATABASE_URL;
const ownerUrl = env?.MIGRATION_DATABASE_URL;

describe.skipIf(!url)('tenant isolation (Postgres)', () => {
	const db = createDb(url ?? '');
	const repo = createRecordRepository(db, getRecordTool, getQuestionnaire);
	const userId = randomUUID();
	let a = '';
	let b = '';
	let recordA = '';

	beforeAll(async () => {
		await db
			.insert(users)
			.values({ id: userId, email: `${userId}@test.invalid`, displayName: 'Trennung' });
		const rows = await db
			.insert(organisations)
			.values([
				{ name: 'Mandant A', kind: 'mandant' },
				{ name: 'Mandant B', kind: 'mandant' }
			])
			.returning();
		a = rows[0]!.id;
		b = rows[1]!.id;
		const created = await repo.forOrganisation(a, userId).create('vvt', {
			bezeichnung: 'Lohnabrechnung A',
			rolle: 'verantwortlicher',
			zwecke: 'Gehälter zahlen',
			betroffene: ['beschaeftigte'],
			datenkategorien: ['kontakt'],
			status: 'aktiv'
		});
		if (!created.ok) throw new Error(JSON.stringify(created));
		recordA = created.value.id;
	});

	afterAll(async () => {
		await db.delete(organisations).where(inArray(organisations.id, [a, b]));
		await db.delete(users).where(eq(users.id, userId));
	});

	it('connects as a role the policies bind', async () => {
		expect(await roleBypassesTenants(db)).toBeNull();
	});

	it.skipIf(!ownerUrl)('names the owner as a role that would bypass them', async () => {
		expect(await roleBypassesTenants(createDb(ownerUrl ?? ''))).toMatch(/superuser|owns/);
	});

	it('shows nothing to a query that names no organisation', async () => {
		expect(await db.select().from(records).where(eq(records.id, recordA))).toEqual([]);
		expect(await db.select().from(recordEvents).where(eq(recordEvents.recordId, recordA))).toEqual(
			[]
		);
	});

	it("hides one client's entries and history from the other, even without a filter", async () => {
		const seenByB = await asTenant(db, [b], (tx) => tx.select().from(records));
		expect(seenByB.map((row) => row.id)).not.toContain(recordA);
		const historyByB = await asTenant(db, [b], (tx) =>
			tx.select().from(recordEvents).where(eq(recordEvents.recordId, recordA))
		);
		expect(historyByB).toEqual([]);
		expect(await repo.forOrganisation(b, userId).get(recordA)).toBeNull();
		const seenByA = await asTenant(db, [a], (tx) =>
			tx.select().from(records).where(eq(records.id, recordA))
		);
		expect(seenByA).toHaveLength(1);
	});

	it('refuses to write into another client or move an entry there', async () => {
		await expect(
			asTenant(db, [a], (tx) =>
				tx.insert(toolRuns).values({
					organisationId: b,
					userId,
					toolSlug: 'dsfa-schwellwert',
					shape: 'questionnaire',
					catalogVersion: 1,
					input: {},
					result: {}
				})
			)
		).rejects.toThrow();
		await expect(
			asTenant(db, [a], (tx) =>
				tx.update(records).set({ organisationId: b }).where(eq(records.id, recordA))
			)
		).rejects.toThrow();
		const untouched = await asTenant(db, [b], (tx) =>
			tx.update(records).set({ title: 'übernommen' }).where(eq(records.id, recordA)).returning()
		);
		expect(untouched).toEqual([]);
	});

	it('restores a backup of one client into another under new ids', async () => {
		const backup = makeBackup(await repo.forOrganisation(a, userId).backup(), new Date());
		const restored = await repo.forOrganisation(b, userId).restore(backup);
		expect(restored.added).toBe(1);
		const inB = await repo.forOrganisation(b, userId).list('vvt');
		expect(inB.map((r) => r.title)).toEqual(['Lohnabrechnung A']);
		expect(inB[0]!.id).not.toBe(recordA);
	});

	it('purges old AI calls of every client through the owner function', async () => {
		await asTenant(db, [a], (tx) =>
			tx.insert(aiCalls).values({
				organisationId: a,
				purpose: 'test',
				model: 'm',
				inputChars: 1,
				ok: true,
				createdAt: new Date('2020-01-01T00:00:00Z')
			})
		);
		expect(await purgeAiCalls(db)).toBeGreaterThanOrEqual(1);
		const left = await asTenant(db, [a], (tx) =>
			tx.select().from(aiCalls).where(eq(aiCalls.organisationId, a))
		);
		expect(left).toEqual([]);
	});

	it('never lets the app role touch the migrations table', async () => {
		await expect(db.execute(sql`select * from drizzle.__drizzle_migrations`)).rejects.toThrow();
	});
});
