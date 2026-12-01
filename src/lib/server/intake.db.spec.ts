import { randomUUID } from 'node:crypto';
import { eq, inArray } from 'drizzle-orm';
import { loadEnv } from 'vite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Report } from '../intake/report.js';
import { createDb } from './db/client.js';
import { intakeLinks, memberships, organisations, users } from './db/schema.js';
import {
	createLink,
	findLink,
	listLinks,
	ownersOf,
	revokeLink,
	submitReport
} from './intake/links.js';
import { createRecordRepository } from './records.js';
import { getQuestionnaire, getRecordTool } from '../tools/registry.js';

/** runs as daily_app against the migrated Postgres through `pnpm test:db` */
const url =
	process.env.npm_lifecycle_event === 'test:db'
		? loadEnv('', process.cwd(), '').DATABASE_URL
		: undefined;

const report = (over: Partial<Report>): Report => ({
	kind: 'frage',
	name: 'Jana Beispiel',
	kontakt: 'jana@krume.test',
	abteilung: 'Lohn',
	was: 'Dürfen wir Teams-Meetings aufzeichnen?',
	wann: '',
	daten: '',
	person: '',
	kanal: '',
	rechte: [],
	...over
});

describe.skipIf(!url)('Meldelinks (Postgres)', () => {
	const db = createDb(url ?? '');
	const records = createRecordRepository(db, getRecordTool, getQuestionnaire);
	const userId = randomUUID();
	let a = '';
	let b = '';

	beforeAll(async () => {
		await db
			.insert(users)
			.values({ id: userId, email: `${userId}@test.invalid`, displayName: 'DSB', locale: 'de' });
		const rows = await db
			.insert(organisations)
			.values([
				{ name: 'Bäckerei Krume GmbH', kind: 'mandant' },
				{ name: 'Andere GmbH', kind: 'mandant' }
			])
			.returning();
		a = rows[0]!.id;
		b = rows[1]!.id;
		await db.insert(memberships).values({ userId, organisationId: a, role: 'owner' });
	});

	afterAll(async () => {
		await db.delete(organisations).where(inArray(organisations.id, [a, b]));
		await db.delete(users).where(eq(users.id, userId));
	});

	it('creates a link the public page finds by its token, and only its own client sees', async () => {
		await createLink(db, a, userId, 'Intranet');
		const [link] = await listLinks(db, a);
		expect(link).toMatchObject({ label: 'Intranet', revokedAt: null });
		expect(link!.token).toMatch(/^[A-Za-z0-9_-]{32}$/);
		expect(await listLinks(db, b)).toEqual([]);
		// without any organisation named, the table itself shows nothing
		expect(await db.select().from(intakeLinks)).toEqual([]);
		expect(await findLink(db, link!.token)).toMatchObject({
			organisationId: a,
			organisationName: 'Bäckerei Krume GmbH',
			label: 'Intranet'
		});
		expect(await findLink(db, 'x'.repeat(32))).toBeNull();
		expect(await findLink(db, "' or 1=1 --")).toBeNull();
	});

	it("files a breach in the link's client, with its 72 hours running", async () => {
		const [link] = await listLinks(db, a);
		const found = (await findLink(db, link!.token))!;
		const filed = await submitReport(
			db,
			found,
			report({
				kind: 'panne',
				was: 'Gehaltsabrechnung an falsche Adresse',
				wann: '2026-12-01T08:30'
			}),
			new Date('2026-12-01T09:00:00Z')
		);
		expect(filed.tool).toBe('datenpanne');
		const store = records.forOrganisation(a, userId);
		const detail = await store.get(filed.id);
		expect(detail!.record.title).toBe('Gemeldet: Gehaltsabrechnung an falsche Adresse');
		expect(detail!.events[0]).toMatchObject({ kind: 'created', author: null });
		expect((await store.deadlines()).some((d) => d.recordId === filed.id)).toBe(true);
		expect(await records.forOrganisation(b, userId).get(filed.id)).toBeNull();
	});

	it('gives a question the next running number of the Vorgänge', async () => {
		const [link] = await listLinks(db, a);
		const found = (await findLink(db, link!.token))!;
		const now = new Date('2026-12-01T09:00:00Z');
		const first = await submitReport(db, found, report({}), now);
		const second = await submitReport(db, found, report({ was: 'Neue Software?' }), now);
		const store = records.forOrganisation(a, userId);
		expect((await store.get(first.id))!.record.data.nummer).toBe('2026-12-001');
		expect((await store.get(second.id))!.record.data.nummer).toBe('2026-12-002');
	});

	it('stops taking reports once switched off, and names the owners to tell', async () => {
		const [link] = await listLinks(db, a);
		await revokeLink(db, a, link!.id);
		expect(await findLink(db, link!.token)).toBeNull();
		expect((await listLinks(db, a))[0]!.revokedAt).not.toBeNull();
		expect(await ownersOf(db, a)).toEqual([{ email: `${userId}@test.invalid`, locale: 'de' }]);
	});
});
