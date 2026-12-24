import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AiRequest } from '#lib/server/ai/gateway.js';
import { POST } from './+server.js';

/** the gateway's model: what it answers, null when it is out of reach, and what it was asked */
const model = vi.hoisted(() => ({ text: null as string | null, asked: [] as AiRequest[] }));

vi.mock('#lib/server/db/index.js', () => ({ db: {} }));
vi.mock('#lib/server/ai/index.js', () => ({ ai: null }));
vi.mock('#lib/server/ai/gateway.js', () => ({
	complete: async (_deps: unknown, request: AiRequest) => {
		model.asked.push(request);
		if (model.text === null) throw new Error('HTTP 500');
		return { text: model.text, pseudonymised: 0, leftover: [] };
	},
	AiUnavailableError: class extends Error {}
}));

function post(body: unknown, locals: object = { user: { id: 'u' }, organisation: { id: 'o' } }) {
	const request = new Request('http://localhost/api/ai/massnahmen', {
		method: 'POST',
		headers: { 'content-type': 'application/json' },
		body: JSON.stringify(body)
	});
	return POST({ request, locals } as unknown as Parameters<typeof POST>[0]);
}

const gap = {
	tool: 'tom-katalog',
	topic: 'datenminimierung_e2',
	data: { system: 'CRM', datenminimierung_e2: 'luecke', erfunden: 'geheim' },
	locale: 'de'
};
const answer = JSON.stringify({
	lage: 'Es fehlt ein Konzept.',
	empfehlungen: [{ massnahme: 'loeschkonzept', warum: 'Es hilft.', schritt: 'Legen Sie los.' }]
});

describe('POST /api/ai/massnahmen', () => {
	beforeEach(() => {
		model.text = null;
		model.asked = [];
	});

	it('sends known fields to the model and answers with its measures', async () => {
		model.text = `Hier ist die Antwort:\n${answer}`;
		const response = await post(gap);
		expect(response.status).toBe(200);
		expect((await response.json()).advice.steps).toEqual([
			expect.objectContaining({ key: 'loeschkonzept', how: 'Legen Sie los.' })
		]);
		const [asked] = model.asked;
		expect(asked).toMatchObject({
			purpose: 'advice-tom-katalog',
			organisationId: 'o',
			userId: 'u'
		});
		expect(asked!.input).toContain('System: CRM');
		expect(asked!.input).not.toContain('geheim');
	});

	it('refuses strangers and tools without advice before asking the model', async () => {
		await expect(post(gap, {})).rejects.toMatchObject({ status: 401 });
		await expect(post(gap, { user: { id: 'u' } })).rejects.toMatchObject({ status: 403 });
		await expect(post({ ...gap, tool: 'vvt' })).rejects.toMatchObject({ status: 404 });
		expect((await post({ ...gap, data: {} })).status).toBe(422);
		expect(model.asked).toEqual([]);
	});

	it('tells a useless answer from a model that is out of reach', async () => {
		await expect(post(gap)).rejects.toMatchObject({ status: 502 });
		model.text = 'Dazu kann ich nichts sagen.';
		expect((await post(gap)).status).toBe(422);
	});
});
