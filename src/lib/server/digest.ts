import { and, eq, isNull, lt, or } from 'drizzle-orm';
import { getQuestionnaire, getRecordTool, getTool } from '../tools/registry.js';
import { composeDigest } from '../workspace/digest.js';
import type { Database } from './db/client.js';
import { users } from './db/schema.js';
import type { Mail } from './mail.js';
import { listOrganisations } from './org.js';
import { clientOverview } from './overview.js';
import { createRecordRepository } from './records.js';

/** a week less a day: a worker restarted on Monday does not send twice */
const RESEND_AFTER = 6 * 24 * 60 * 60 * 1000;

export type DigestRun = { sent: number; quiet: number; failed: number };

/**
 * the weekly email to every user who asked for it and has not had one this
 * week: what is due across the user's organisations. A user with nothing
 * due gets no email but counts as done for the week. Returns counts only;
 * addresses stay out of the logs.
 */
export async function sendDigests(
	db: Database,
	send: (mail: Mail) => Promise<void>,
	origin: string,
	now = new Date()
): Promise<DigestRun> {
	const repository = createRecordRepository(db, getRecordTool, getQuestionnaire);
	const due = await db
		.select({
			id: users.id,
			email: users.email,
			displayName: users.displayName,
			locale: users.locale
		})
		.from(users)
		.where(
			and(
				eq(users.weeklyDigest, true),
				or(
					isNull(users.digestSentAt),
					lt(users.digestSentAt, new Date(now.getTime() - RESEND_AFTER))
				)
			)
		);
	const run: DigestRun = { sent: 0, quiet: 0, failed: 0 };
	for (const user of due) {
		try {
			const organisations = await listOrganisations(db, user.id);
			const overview = await clientOverview(
				organisations,
				(id) => repository.forOrganisation(id, user.id),
				now
			);
			const digest = composeDigest({
				overview,
				name: user.displayName,
				locale: user.locale,
				origin,
				now,
				toolName: (slug) => getTool(slug)?.name ?? getRecordTool(slug)?.manifest.name
			});
			if (digest) await send({ to: user.email, ...digest });
			await db.update(users).set({ digestSentAt: now }).where(eq(users.id, user.id));
			if (digest) run.sent++;
			else run.quiet++;
		} catch {
			// the next run tries again; one failing address does not stop the others
			run.failed++;
		}
	}
	return run;
}
