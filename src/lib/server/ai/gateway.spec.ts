import { describe, expect, it } from 'vitest';
import type { Database } from '../db/client.js';
import { AiUnavailableError, aiConfig, complete, pseudonymise, type AiConfig } from './gateway.js';

const config: AiConfig = { url: 'https://model.test/v1/chat/completions', model: 'm', key: 'k' };

/** the two queries the gateway makes: the organisation's switch and the log insert */
function fakeDb(aiEnabled: boolean | undefined) {
	const logged: Record<string, unknown>[] = [];
	const db = {
		select: () => ({
			from: () => ({ where: async () => (aiEnabled === undefined ? [] : [{ aiEnabled }]) })
		}),
		insert: () => ({
			values: async (row: Record<string, unknown>) => {
				logged.push(row);
			}
		}),
		// the log row is written where only its organisation is visible
		execute: async () => [],
		transaction: async (work: (tx: unknown) => unknown) => work(db)
	} as unknown as Database;
	return { db, logged };
}

/** a model that answers with `reply(prompt)` and remembers what it was sent */
function fakeModel(reply: (prompt: string) => string) {
	const sent: { system?: string; prompt: string; auth: string | null }[] = [];
	const fetchFn: typeof fetch = async (_url, init) => {
		const body = JSON.parse(String(init?.body));
		const system = body.messages.find((m: { role: string }) => m.role === 'system')?.content;
		const prompt = body.messages.at(-1).content;
		sent.push({ system, prompt, auth: new Headers(init?.headers).get('authorization') });
		return Response.json({ choices: [{ message: { content: reply(prompt) } }] });
	};
	return { fetchFn, sent };
}

describe('aiConfig', () => {
	it('needs a URL and a model', () => {
		expect(aiConfig({})).toBeNull();
		expect(aiConfig({ AI_URL: 'https://x', AI_MODEL: ' ' })).toBeNull();
		expect(aiConfig({ AI_URL: ' https://x ', AI_MODEL: 'm' })).toEqual({
			url: 'https://x',
			model: 'm',
			key: ''
		});
	});
});

describe('pseudonymise', () => {
	it('replaces e-mail addresses and IBANs with placeholders', () => {
		const run = pseudonymise(
			'Anna schreibt an anna.berg@example.de, IBAN DE89 3704 0044 0532 0130 00.'
		);
		expect(run.text).not.toContain('anna.berg@example.de');
		expect(run.text).not.toContain('DE89');
		expect(run.text).toMatch(/«EMAIL_1»/);
	});
});

describe('complete', () => {
	const personal = 'Beschwerde von anna.berg@example.de wegen Werbung.';

	it('refuses without an endpoint', async () => {
		const { db } = fakeDb(true);
		await expect(
			complete({ db, config: null }, { purpose: 't', system: '', input: 'x' })
		).rejects.toThrow(AiUnavailableError);
	});

	it('refuses text of an organisation that has not switched AI on, without calling the model', async () => {
		const { db, logged } = fakeDb(false);
		const model = fakeModel(() => 'nope');
		await expect(
			complete(
				{ db, config, fetchFn: model.fetchFn },
				{ purpose: 't', system: '', input: personal, organisationId: 'org' }
			)
		).rejects.toThrow(AiUnavailableError);
		expect(model.sent).toHaveLength(0);
		expect(logged).toHaveLength(0);
	});

	it('sends organisation text pseudonymised and writes the real values back', async () => {
		const { db, logged } = fakeDb(true);
		const model = fakeModel((prompt) => `Antwort an ${prompt.match(/«EMAIL_1»/)?.[0]}`);
		const result = await complete(
			{ db, config, fetchFn: model.fetchFn },
			{ purpose: 'test', system: 'Sei knapp.', input: personal, organisationId: 'org', userId: 'u' }
		);

		expect(model.sent[0]!.prompt).not.toContain('anna.berg@example.de');
		expect(model.sent[0]!.system).toContain('Sei knapp.');
		expect(model.sent[0]!.system).toContain('placeholder');
		expect(model.sent[0]!.auth).toBe('Bearer k');
		expect(result.text).toBe('Antwort an anna.berg@example.de');
		expect(result.pseudonymised).toBe(1);
		expect(result.leftover).toEqual([]);

		expect(logged).toHaveLength(1);
		expect(logged[0]).toMatchObject({
			organisationId: 'org',
			userId: 'u',
			purpose: 'test',
			model: 'm',
			pseudonymised: 1,
			leftover: 0,
			ok: true
		});
		// the log holds counts, never the text
		expect(JSON.stringify(logged[0])).not.toContain('anna.berg');
		expect(JSON.stringify(logged[0])).not.toContain('Beschwerde');
	});

	it('reports placeholders the model invented', async () => {
		const { db } = fakeDb(true);
		const model = fakeModel(() => 'Siehe «NAME_7».');
		const result = await complete(
			{ db, config, fetchFn: model.fetchFn },
			{ purpose: 't', system: '', input: personal, organisationId: 'org' }
		);
		expect(result.leftover).toEqual(['«NAME_7»']);
	});

	it('sends public text as it is', async () => {
		const { db, logged } = fakeDb(undefined);
		const model = fakeModel(() => 'Kurz.');
		const input = 'Der EDSA hat am 3. März Leitlinien veröffentlicht.';
		const result = await complete(
			{ db, config, fetchFn: model.fetchFn },
			{ purpose: 'feed-summary', system: 'Fasse zusammen.', input }
		);
		expect(model.sent[0]!.prompt).toBe(input);
		expect(model.sent[0]!.system).toBe('Fasse zusammen.');
		expect(result.text).toBe('Kurz.');
		expect(logged[0]).toMatchObject({ organisationId: null, pseudonymised: 0, ok: true });
	});

	it('logs a failed call with a short reason and rethrows', async () => {
		const { db, logged } = fakeDb(undefined);
		const fetchFn: typeof fetch = async () => new Response('busy', { status: 429 });
		await expect(
			complete({ db, config, fetchFn }, { purpose: 't', system: '', input: 'x' })
		).rejects.toThrow('HTTP 429');
		expect(logged[0]).toMatchObject({ ok: false, error: 'HTTP 429' });
	});
});
