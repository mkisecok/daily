import { randomBytes } from 'node:crypto';
import { and, asc, eq, isNull, sql } from 'drizzle-orm';
import { nextNumber } from '../../records/numbering.js';
import { TOOL, toRecord, type Report } from '../../intake/report.js';
import { getQuestionnaire, getRecordTool } from '../../tools/registry.js';
import type { Database } from '../db/client.js';
import { intakeLinks, memberships, users } from '../db/schema.js';
import { asTenant } from '../db/tenant.js';
import { createRecordRepository } from '../records.js';

export const MAX_LABEL = 80;
const TOKEN = /^[A-Za-z0-9_-]{32,64}$/;

export type IntakeLink = {
	id: string;
	token: string;
	label: string;
	createdAt: string;
	revokedAt: string | null;
};

/** a live link as the public page sees it: where reports go, never what is there */
export type PublicLink = {
	id: string;
	organisationId: string;
	organisationName: string;
	label: string;
};

/** the links of one organisation, newest first is not needed: oldest first, as created */
export async function listLinks(db: Database, organisationId: string): Promise<IntakeLink[]> {
	const rows = await asTenant(db, [organisationId], (tx) =>
		tx
			.select()
			.from(intakeLinks)
			.where(eq(intakeLinks.organisationId, organisationId))
			.orderBy(asc(intakeLinks.createdAt))
	);
	return rows.map((row) => ({
		id: row.id,
		token: row.token,
		label: row.label,
		createdAt: row.createdAt.toISOString(),
		revokedAt: row.revokedAt?.toISOString() ?? null
	}));
}

export async function createLink(
	db: Database,
	organisationId: string,
	userId: string,
	label: string
): Promise<void> {
	const token = randomBytes(24).toString('base64url');
	await asTenant(db, [organisationId], (tx) =>
		tx.insert(intakeLinks).values({ organisationId, token, label, createdBy: userId })
	);
}

/** the link stops taking reports; what came in through it stays */
export async function revokeLink(db: Database, organisationId: string, id: string): Promise<void> {
	await asTenant(db, [organisationId], (tx) =>
		tx
			.update(intakeLinks)
			.set({ revokedAt: new Date() })
			.where(and(eq(intakeLinks.id, id), isNull(intakeLinks.revokedAt)))
	);
}

/** the live link behind a token, through the one function that may look across organisations */
export async function findLink(db: Database, token: string): Promise<PublicLink | null> {
	if (!TOKEN.test(token)) return null;
	const [row] = await db.execute<{
		id: string;
		organisation_id: string;
		organisation_name: string;
		label: string;
	}>(sql`select * from intake_link_for(${token})`);
	return row
		? {
				id: row.id,
				organisationId: row.organisation_id,
				organisationName: row.organisation_name,
				label: row.label
			}
		: null;
}

/**
 * files a report as an entry of the link's organisation, with no author:
 * the reporter has no account. Returns the entry's id and tool.
 */
export async function submitReport(
	db: Database,
	link: PublicLink,
	report: Report,
	now = new Date()
): Promise<{ id: string; tool: string }> {
	const store = createRecordRepository(db, getRecordTool, getQuestionnaire).forOrganisation(
		link.organisationId,
		null
	);
	let nummer: string | undefined;
	if (report.kind === 'frage') {
		const [live, archived] = await Promise.all([
			store.list(TOOL.frage),
			store.list(TOOL.frage, { archived: true })
		]);
		nummer = nextNumber([...live, ...archived], 'nummer', now);
	}
	const placed = toRecord(report, { label: link.label, now, nummer });
	const result = await store.create(placed.tool, placed.data);
	if (!result.ok) throw new Error(`report not filed: ${result.error}`);
	return { id: result.value.id, tool: placed.tool };
}

/** whom to tell: the owners of the organisation, with their language */
export async function ownersOf(
	db: Database,
	organisationId: string
): Promise<{ email: string; locale: string }[]> {
	return db
		.select({ email: users.email, locale: users.locale })
		.from(memberships)
		.innerJoin(users, eq(users.id, memberships.userId))
		.where(and(eq(memberships.organisationId, organisationId), eq(memberships.role, 'owner')));
}
