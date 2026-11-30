import { describe, expect, it } from 'vitest';
import type { Database } from '../db/client.js';
import { readContract } from './contract.js';

const config = { url: 'https://model.test', model: 'm', key: '' };
const scope = { organisationId: 'org', userId: 'u' };

function fakeDb(aiEnabled: boolean) {
	return {
		select: () => ({ from: () => ({ where: async () => [{ aiEnabled }] }) }),
		insert: () => ({ values: async () => {} })
	} as unknown as Database;
}

const CONTRACT =
	'Vertrag zur Auftragsverarbeitung. Ansprechpartnerin ist anna.berg@example.de. ' +
	'§ 3 Der Auftragnehmer verarbeitet Daten ausschließlich auf dokumentierte Weisung des Auftraggebers. '.repeat(
		3
	);

describe('readContract', () => {
	it('refuses text too short or too long without calling the model', async () => {
		let called = false;
		const fetchFn: typeof fetch = async () => {
			called = true;
			return new Response('');
		};
		const deps = { db: fakeDb(true), config, fetchFn };
		expect(await readContract(deps, scope, 'kurz')).toEqual({ ok: false, error: 'empty' });
		expect(await readContract(deps, scope, 'x'.repeat(120_001))).toEqual({
			ok: false,
			error: 'too-long'
		});
		expect(called).toBe(false);
	});

	it('sends the contract pseudonymised and checks quotes against the original', async () => {
		let sent = '';
		const fetchFn: typeof fetch = async (_url, init) => {
			sent = JSON.parse(String(init?.body)).messages.at(-1).content;
			return Response.json({
				choices: [
					{
						message: {
							content: JSON.stringify({
								lit_a: {
									value: 'ja',
									where: '§ 3',
									quote: 'ausschließlich auf dokumentierte Weisung des Auftraggebers'
								}
							})
						}
					}
				]
			});
		};
		const result = await readContract({ db: fakeDb(true), config, fetchFn }, scope, CONTRACT);
		expect(sent).not.toContain('anna.berg@example.de');
		expect(sent).toContain('lit_a:');
		expect(result).toMatchObject({
			ok: true,
			pseudonymised: 1,
			suggestions: [{ field: 'lit_a', value: 'ja', backed: true }]
		});
	});

	it('reports an answer that is not JSON', async () => {
		const fetchFn: typeof fetch = async () =>
			Response.json({ choices: [{ message: { content: 'Looks fine to me.' } }] });
		expect(await readContract({ db: fakeDb(true), config, fetchFn }, scope, CONTRACT)).toEqual({
			ok: false,
			error: 'unreadable'
		});
	});
});
