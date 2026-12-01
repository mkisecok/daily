/**
 * background worker: polls the news sources every 30 minutes and on start,
 * and deletes expired sessions and old AI call logs on start and every night
 * at 03:15.
 *
 *   pnpm worker            (development, via tsx)
 *   node build-worker/index.js   (production bundle via pnpm build:worker)
 *
 * After each poll it writes AI summaries for new items when AI_URL and
 * AI_MODEL are set.
 *
 * On Monday at 07:00 German time it sends the weekly email of what is due
 * to users who asked for it, when SMTP is configured (SMTP_* or KC_SMTP_*).
 *
 * Reads DATABASE_URL from the environment. `--once` exits after one pass.
 */
import cron from 'node-cron';
import { createDb } from '#lib/server/db/client.js';
import { roleBypassesTenants } from '#lib/server/db/tenant.js';
import { aiConfig, purgeAiCalls } from '#lib/server/ai/gateway.js';
import { purgeExpiredSessions } from '#lib/server/auth/purge.js';
import { runIngest, syncSources } from '#lib/server/feed/ingest.js';
import { summariseNew } from '#lib/server/feed/summarise.js';
import { sendDigests } from '#lib/server/digest.js';
import { createMailer, mailConfig } from '#lib/server/mail.js';

const url = process.env.DATABASE_URL;
if (!url) {
	console.error('DATABASE_URL is not set');
	process.exit(1);
}
const db = createDb(url);
// the worker reads client data too, so the same rule as the app: never as the owner
const bypass = await roleBypassesTenants(db);
if (bypass) {
	console.error(`worker does not start: ${bypass}. Connect as daily_app in DATABASE_URL.`);
	process.exit(1);
}
/** null without AI_URL and AI_MODEL: the feed then runs without summaries */
const ai = aiConfig(process.env);
/** null without SMTP: no weekly email then */
const mail = mailConfig(process.env);
const origin = process.env.APP_ORIGIN ?? process.env.ORIGIN;

function log(line: string) {
	console.log(`[${new Date().toISOString()}] ${line}`);
}

async function pass() {
	log('ingest start');
	await syncSources(db);
	const stats = await runIngest(db, log);
	const inserted = stats.reduce((sum, s) => sum + s.inserted, 0);
	const failed = stats.filter((s) => s.error).length;
	log(`ingest done: ${inserted} new items, ${failed} source(s) failed`);
	if (ai) {
		const summarised = await summariseNew(db, ai, log);
		log(`summaries written: ${summarised}`);
	}
}

/** logs only the count: session rows identify people */
async function purge() {
	const deleted = await purgeExpiredSessions(db);
	log(`expired sessions deleted: ${deleted}`);
	const calls = await purgeAiCalls(db);
	log(`old AI call log rows deleted: ${calls}`);
}

await purge().catch((error) => log(`session purge failed: ${error}`));
await pass();

if (process.argv.includes('--once')) {
	process.exit(0);
}

cron.schedule('*/30 * * * *', () => {
	pass().catch((error) => log(`ingest crashed: ${error}`));
});
cron.schedule('15 3 * * *', () => {
	purge().catch((error) => log(`session purge failed: ${error}`));
});
if (mail && origin) {
	const send = createMailer(mail);
	cron.schedule(
		'0 7 * * 1',
		() => {
			sendDigests(db, send, origin)
				.then((run) =>
					log(`weekly email: ${run.sent} sent, ${run.quiet} with nothing due, ${run.failed} failed`)
				)
				.catch((error) => log(`weekly email crashed: ${error}`));
		},
		{ timezone: 'Europe/Berlin' }
	);
	log('scheduled: weekly email on Mondays at 07:00 Europe/Berlin');
} else {
	log('weekly email off: SMTP or APP_ORIGIN not set');
}
log('scheduled: ingest every 30 minutes, session purge daily at 03:15');
