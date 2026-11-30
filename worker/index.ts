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
 * Reads DATABASE_URL from the environment. `--once` exits after one pass.
 */
import cron from 'node-cron';
import { createDb } from '#lib/server/db/client.js';
import { aiConfig, purgeAiCalls } from '#lib/server/ai/gateway.js';
import { purgeExpiredSessions } from '#lib/server/auth/purge.js';
import { runIngest, syncSources } from '#lib/server/feed/ingest.js';
import { summariseNew } from '#lib/server/feed/summarise.js';

const url = process.env.DATABASE_URL;
if (!url) {
	console.error('DATABASE_URL is not set');
	process.exit(1);
}
const db = createDb(url);
/** null without AI_URL and AI_MODEL: the feed then runs without summaries */
const ai = aiConfig(process.env);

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
log('scheduled: ingest every 30 minutes, session purge daily at 03:15');
