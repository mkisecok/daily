import { randomUUID } from 'node:crypto';
import { eq, inArray } from 'drizzle-orm';
import { loadEnv } from 'vite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createDb } from './db/client.js';
import { memberships, organisations, users } from './db/schema.js';
import { sendDigests } from './digest.js';
import type { Mail } from './mail.js';
import { createRecordRepository } from './records.js';
import { getQuestionnaire, getRecordTool } from '../tools/registry.js';

/** runs against the compose Postgres through `pnpm test:db`; see records.db.spec.ts */
const url =
	process.env.npm_lifecycle_event === 'test:db'
		? loadEnv('', process.cwd(), '').DATABASE_URL
		: undefined;

describe.skipIf(!url)('weekly email (Postgres)', () => {
	const db = createDb(url ?? '');
	const asked = randomUUID();
	const calm = randomUUID();
	const silent = randomUUID();
	let orgId = '';
	const now = new Date('2026-11-16T06:00:00Z');

	beforeAll(async () => {
		await db.insert(users).values([
			{ id: asked, email: `${asked}@test.invalid`, displayName: 'Alex', weeklyDigest: true },
			{ id: calm, email: `${calm}@test.invalid`, displayName: 'Kim', weeklyDigest: true },
			{ id: silent, email: `${silent}@test.invalid`, displayName: 'Sam' }
		]);
		const [org] = await db
			.insert(organisations)
			.values({ name: 'Muster GmbH', kind: 'mandant' })
			.returning();
		orgId = org!.id;
		await db.insert(memberships).values([
			{ userId: asked, organisationId: orgId, role: 'owner' },
			{ userId: silent, organisationId: orgId, role: 'member' }
		]);
		const store = createRecordRepository(db, getRecordTool, getQuestionnaire).forOrganisation(
			orgId,
			asked
		);
		await store.create('datenpanne', {
			bezeichnung: 'Fehlversand an Max Mustermann',
			kenntnis: '2026-11-14T08:00:00.000Z',
			beschreibung: 'Abrechnung an falsche Adresse.'
		});
	});

	afterAll(async () => {
		await db.delete(organisations).where(eq(organisations.id, orgId));
		await db.delete(users).where(inArray(users.id, [asked, calm, silent]));
	});

	it('mails those who asked and have something due, once a week', async () => {
		const sent: Mail[] = [];
		const run = await sendDigests(
			db,
			async (mail) => void sent.push(mail),
			'https://daily.test',
			now
		);
		const mine = sent.filter((mail) => mail.to.startsWith(asked));
		expect(mine).toHaveLength(1);
		expect(mine[0]!.text).toContain('Meldung an die Aufsichtsbehörde');
		expect(mine[0]!.text).not.toContain('Mustermann');
		expect(sent.some((mail) => mail.to.startsWith(silent) || mail.to.startsWith(calm))).toBe(false);
		expect(run.failed).toBe(0);

		const again = await sendDigests(
			db,
			async (mail) => void sent.push(mail),
			'https://daily.test',
			now
		);
		expect(sent.filter((mail) => mail.to.startsWith(asked))).toHaveLength(1);
		expect(again.sent).toBe(0);
	});
});
