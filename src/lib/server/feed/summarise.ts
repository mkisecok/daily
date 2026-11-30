/**
 * short AI summaries of news items for two readers: the data protection or
 * AI officer, and the developer. Built from title and excerpt only, since
 * Daily never stores the article body; the page labels them as AI text.
 * Tags stay with the keyword rules in `tagging.ts`.
 */
import { and, desc, eq, gte, isNull, lt } from 'drizzle-orm';
import { complete, type AiConfig } from '../ai/gateway.js';
import type { Database } from '../db/client.js';
import { feedItems, feedSources, type FeedSummary, type FeedSummaryLang } from '../db/schema.js';

/** items per worker pass; the rest follow every 30 minutes */
export const BATCH = 40;
const MAX_ATTEMPTS = 3;
const WINDOW_DAYS = 14;
const MAX_CHARS = 400;

export const SYSTEM = `You summarise one news item for a compliance workplace under the GDPR and the EU AI Act.
You get only its title and excerpt. Write for two readers:
- "dsb": a data protection or AI officer. What happened and what it means for their work.
- "dev": a software developer. What it means for building or running systems.
Rules: one or two short sentences per reader, plain language, no headline repeated.
Use only facts in the title and excerpt; never add articles, dates, fines or names that are not there.
If the item says nothing useful for a reader, use null for that reader.
Answer with JSON only, no code fence:
{"de":{"dsb":"…","dev":"…"},"en":{"dsb":"…","dev":"…"}}
"de" is German, "en" is English, whatever the language of the item.`;

export function promptFor(item: { title: string; excerpt: string | null; source: string }) {
	return `Source: ${item.source}\nTitle: ${item.title}\nExcerpt: ${item.excerpt ?? '(none)'}`;
}

function line(value: unknown): string | undefined {
	if (typeof value !== 'string') return undefined;
	const text = value.trim().replace(/\s+/g, ' ');
	return text && text.length <= MAX_CHARS ? text : undefined;
}

function lang(value: unknown): FeedSummaryLang {
	const v = (value && typeof value === 'object' ? value : {}) as Record<string, unknown>;
	const out: FeedSummaryLang = {};
	const dsb = line(v.dsb);
	const dev = line(v.dev);
	if (dsb) out.dsb = dsb;
	if (dev) out.dev = dev;
	return out;
}

/**
 * the model's answer as a summary, or null when it is no usable JSON.
 * Over-long or empty lines are dropped rather than cut, so nothing half a
 * sentence long reaches the page.
 */
export function parseSummary(reply: string): FeedSummary | null {
	const json = reply
		.trim()
		.replace(/^```(?:json)?\s*/i, '')
		.replace(/\s*```$/, '');
	let data: unknown;
	try {
		data = JSON.parse(json);
	} catch {
		return null;
	}
	if (!data || typeof data !== 'object') return null;
	const d = data as Record<string, unknown>;
	const summary = { de: lang(d.de), en: lang(d.en) };
	const empty = (l: FeedSummaryLang) => !l.dsb && !l.dev;
	// a reply with nothing in either language is a failure, not a summary
	if (empty(summary.de) && empty(summary.en)) return null;
	return summary;
}

/** summarises recent items that have none yet; returns how many got one */
export async function summariseNew(
	db: Database,
	config: AiConfig | null,
	log: (line: string) => void = console.log,
	now = new Date(),
	fetchFn?: typeof fetch
): Promise<number> {
	if (!config) return 0;
	const since = new Date(now.getTime() - WINDOW_DAYS * 24 * 60 * 60 * 1000);
	const pending = await db
		.select({
			id: feedItems.id,
			title: feedItems.title,
			excerpt: feedItems.excerpt,
			source: feedSources.name,
			attempts: feedItems.summaryAttempts
		})
		.from(feedItems)
		.innerJoin(feedSources, eq(feedSources.id, feedItems.sourceId))
		.where(
			and(
				isNull(feedItems.summary),
				lt(feedItems.summaryAttempts, MAX_ATTEMPTS),
				gte(feedItems.publishedAt, since)
			)
		)
		.orderBy(desc(feedItems.publishedAt))
		.limit(BATCH);

	let done = 0;
	for (const item of pending) {
		let summary: FeedSummary | null = null;
		try {
			const result = await complete(
				{ db, config, fetchFn },
				{ purpose: 'feed-summary', system: SYSTEM, input: promptFor(item) }
			);
			summary = parseSummary(result.text);
		} catch (error) {
			log(`summary failed for ${item.id}: ${error instanceof Error ? error.message : error}`);
		}
		await db
			.update(feedItems)
			.set(
				summary ? { summary, summaryModel: config.model } : { summaryAttempts: item.attempts + 1 }
			)
			.where(eq(feedItems.id, item.id));
		if (summary) done++;
	}
	return done;
}
