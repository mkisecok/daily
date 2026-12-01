import { describe, expect, it } from 'vitest';
import type { AiConfig } from '../ai/gateway.js';
import type { Database } from '../db/client.js';
import { parseSummary, promptFor, summariseNew } from './summarise.js';

describe('parseSummary', () => {
	it('reads both languages and both readers', () => {
		const reply = JSON.stringify({
			de: { dsb: 'Neue Leitlinien zu Art. 6.', dev: 'Logging prüfen.' },
			en: { dsb: 'New guidelines on Art. 6.', dev: 'Check logging.' }
		});
		expect(parseSummary(reply)).toEqual({
			de: { dsb: 'Neue Leitlinien zu Art. 6.', dev: 'Logging prüfen.' },
			en: { dsb: 'New guidelines on Art. 6.', dev: 'Check logging.' }
		});
	});

	it('accepts a code fence and drops null, empty or over-long lines', () => {
		const reply =
			'```json\n' +
			JSON.stringify({
				de: { dsb: '  Bußgeld   gegen eine Bank. ', dev: null },
				en: { dsb: 'x'.repeat(401), dev: '' }
			}) +
			'\n```';
		expect(parseSummary(reply)).toEqual({ de: { dsb: 'Bußgeld gegen eine Bank.' }, en: {} });
	});

	it('rejects prose and empty answers', () => {
		expect(parseSummary('Here is a summary: …')).toBeNull();
		expect(parseSummary('{"de":{"dsb":null},"en":{}}')).toBeNull();
		expect(parseSummary('[]')).toBeNull();
	});
});

describe('promptFor', () => {
	it('carries source, title and excerpt, and says when there is no excerpt', () => {
		expect(promptFor({ source: 'EDSA', title: 'T', excerpt: null })).toBe(
			'Source: EDSA\nTitle: T\nExcerpt: (none)'
		);
	});
});

/** the select of pending items, the gateway's log insert, and the item updates */
function fakeDb(
	pending: { id: string; title: string; excerpt: string | null; attempts: number }[]
) {
	const updates: Record<string, unknown>[] = [];
	const chain = {
		from: () => chain,
		innerJoin: () => chain,
		where: () => chain,
		orderBy: () => chain,
		limit: async () => pending.map((p) => ({ ...p, source: 'EDSA' }))
	};
	const db = {
		select: () => chain,
		insert: () => ({ values: async () => {} }),
		update: () => ({
			set: (values: Record<string, unknown>) => ({
				where: async () => {
					updates.push(values);
				}
			})
		}),
		execute: async () => [],
		transaction: async (work: (tx: unknown) => unknown) => work(db)
	} as unknown as Database;
	return { db, updates };
}

const config: AiConfig = { url: 'https://model.test', model: 'm', key: '' };
const answer =
	(content: string): typeof fetch =>
	async () =>
		Response.json({ choices: [{ message: { content } }] });

describe('summariseNew', () => {
	it('does nothing without an endpoint', async () => {
		const { db, updates } = fakeDb([{ id: 'a', title: 'T', excerpt: null, attempts: 0 }]);
		expect(await summariseNew(db, null, () => {})).toBe(0);
		expect(updates).toEqual([]);
	});

	it('stores a usable summary with the model name', async () => {
		const { db, updates } = fakeDb([{ id: 'a', title: 'T', excerpt: 'E', attempts: 0 }]);
		const reply = JSON.stringify({ de: { dsb: 'Kurz.' }, en: { dsb: 'Short.' } });
		expect(await summariseNew(db, config, () => {}, new Date(), answer(reply))).toBe(1);
		expect(updates).toEqual([
			{ summary: { de: { dsb: 'Kurz.' }, en: { dsb: 'Short.' } }, summaryModel: 'm' }
		]);
	});

	it('counts an unusable answer or a failed call as an attempt and goes on', async () => {
		const { db, updates } = fakeDb([
			{ id: 'a', title: 'T', excerpt: null, attempts: 0 },
			{ id: 'b', title: 'U', excerpt: null, attempts: 2 }
		]);
		const logged: string[] = [];
		let call = 0;
		const fetchFn: typeof fetch = async () =>
			++call === 1
				? Response.json({ choices: [{ message: { content: 'not json' } }] })
				: new Response('down', { status: 503 });
		expect(await summariseNew(db, config, (l) => logged.push(l), new Date(), fetchFn)).toBe(0);
		expect(updates).toEqual([{ summaryAttempts: 1 }, { summaryAttempts: 3 }]);
		expect(logged).toEqual(['summary failed for b: HTTP 503']);
	});
});
