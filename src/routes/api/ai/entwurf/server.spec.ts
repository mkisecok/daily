import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AiRequest } from '#lib/server/ai/gateway.js';
import { POST } from './+server.js';

type Entry = { toolSlug: string; data: Record<string, unknown> };

/** the model's replies in turn and what it was asked; the organisation's records */
const world = vi.hoisted(() => ({
	replies: [] as string[],
	asked: [] as AiRequest[],
	records: {} as Record<string, Entry>
}));

vi.mock('#lib/server/db/index.js', () => ({ db: {} }));
vi.mock('#lib/server/ai/index.js', () => ({ ai: null }));
vi.mock('#lib/server/ai/gateway.js', () => ({
	complete: async (_deps: unknown, request: AiRequest) => {
		world.asked.push(request);
		return { text: world.replies.shift() ?? '', pseudonymised: 0, leftover: [] };
	},
	AiUnavailableError: class extends Error {}
}));
vi.mock('#lib/server/record-api.js', () => ({
	readBody: (request: Request) => request.json(),
	storeFor: async () => ({
		get: async (id: string) => (world.records[id] ? { record: world.records[id] } : null),
		list: async (slug: string) =>
			Object.values(world.records).filter(({ toolSlug }) => toolSlug === slug)
	})
}));

async function post(tool: string, draft: string, data: Record<string, unknown>) {
	const request = new Request('http://localhost/api/ai/entwurf', {
		method: 'POST',
		headers: { 'content-type': 'application/json' },
		body: JSON.stringify({ tool, draft, data, locale: 'de' })
	});
	const locals = { user: { id: 'u' }, organisation: { id: 'o' } };
	const response = await POST({ request, locals } as unknown as Parameters<typeof POST>[0]);
	return { status: response.status, body: await response.json() };
}

const AUDIT = '11111111-1111-4111-8111-111111111111';
const OTHER = '22222222-2222-4222-8222-222222222222';

beforeEach(() => {
	world.replies = [];
	world.asked = [];
	world.records = {
		[AUDIT]: { toolSlug: 'auditprogramm', data: { ziele: 'Löschfristen prüfen.' } },
		note: {
			toolSlug: 'feststellungen',
			data: { audit: AUDIT, kategorie: 'hinweis', titel: 'Konzept ohne Datum' }
		},
		major: {
			toolSlug: 'feststellungen',
			data: { audit: AUDIT, kategorie: 'wesentlich', titel: 'Bewerbungen nicht gelöscht' }
		},
		foreign: {
			toolSlug: 'feststellungen',
			data: { audit: OTHER, kategorie: 'gering', titel: 'Fremdes Audit' }
		}
	};
});

describe('the summary of an audit report', () => {
	const report = { audit: AUDIT, gesamturteil: 'abweichungen' };

	it('rests on the findings of its own audit, counted and the most serious first', async () => {
		world.replies = ['**Zwei** Feststellungen.'];
		const { body } = await post('auditbericht', 'zusammenfassung', report);
		expect(body.text).toBe('Zwei Feststellungen.');
		const input = world.asked[0]!.input;
		expect(input).toContain('Löschfristen prüfen.');
		expect(input).toContain('Anzahl der Feststellungen: 2 (Wesentliche Abweichung: 1;');
		expect(input.indexOf('Bewerbungen nicht')).toBeLessThan(input.indexOf('Konzept ohne'));
		expect(input).not.toContain('Fremdes Audit');
	});

	it('reports figures the facts do not hold', async () => {
		world.replies = ['Von 40 Bewerbungen waren 2 zu alt, 30 % davon.'];
		const { body } = await post('auditbericht', 'zusammenfassung', report);
		expect(body.stray).toEqual(['40', '30']);
	});

	it('is not written before the auditor has judged, or for an unknown audit', async () => {
		expect((await post('auditbericht', 'zusammenfassung', { audit: AUDIT })).status).toBe(422);
		const unknown = await post('auditbericht', 'zusammenfassung', { ...report, audit: OTHER });
		expect(unknown.status).toBe(422);
		expect(world.asked).toEqual([]);
	});
});

describe('the recommendation of a matter', () => {
	const matter = { frage: 'Ein Laptop mit Kundendaten wurde gestohlen. Was ist zu tun?' };

	it('gets the text of the provisions the model named and cites them', async () => {
		const answer = 'Melden Sie den Verlust nach Art. 33 DSGVO binnen 72 Stunden.';
		world.replies = ['Art. 33 DSGVO\nArt. 34 DSGVO', answer];
		const { body } = await post('vorgang', 'empfehlung', matter);
		expect(body).toMatchObject({ ok: true, text: answer, unbacked: [], stray: [] });
		expect(body.cites).toEqual([expect.objectContaining({ law: 'dsgvo', id: 'art-33' })]);
		expect(world.asked[1]!.input).toContain('[dsgvo/art-33] Art. 33 DSGVO');
		expect(world.asked.every(({ organisationId }) => organisationId === 'o')).toBe(true);
	});

	it('flags a section of a law Daily does not have', async () => {
		world.replies = ['§ 4 BDSG', 'Prüfen Sie § 4 BDSG und § 4 Nr. 11 UWG.'];
		const { body } = await post('vorgang', 'empfehlung', matter);
		expect(body.cites).toEqual([expect.objectContaining({ law: 'bdsg', id: 'p-4' })]);
		expect(body.unbacked).toEqual(['§ 4 UWG']);
	});

	it('is refused without a provision behind it', async () => {
		world.replies = ['Art. 33 DSGVO', 'Melden Sie es.'];
		expect((await post('vorgang', 'empfehlung', matter)).status).toBe(422);
	});
});
