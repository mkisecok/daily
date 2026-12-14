import { describe, expect, it } from 'vitest';
import type { Database } from '../db/client.js';
import { documentReadings } from '#lib/tools/readings.js';
import { readDocument } from './reading.js';

const avv = documentReadings['avv-pruefung']!;
const readContract = (deps: Parameters<typeof readDocument>[0], s: typeof scope, text: string) =>
	readDocument(deps, s, avv, text);

const config = { url: 'https://model.test', model: 'm', key: '' };
const scope = { organisationId: 'org', userId: 'u' };

function fakeDb(aiEnabled: boolean) {
	const db = {
		select: () => ({ from: () => ({ where: async () => [{ aiEnabled }] }) }),
		insert: () => ({ values: async () => {} }),
		execute: async () => [],
		transaction: async (work: (tx: unknown) => unknown) => work(db)
	} as unknown as Database;
	return db;
}

const CONTRACT =
	'Vertrag zur Auftragsverarbeitung. Ansprechpartnerin ist anna.berg@example.de. ' +
	'§ 3 Der Auftragnehmer verarbeitet Daten ausschließlich auf dokumentierte Weisung des Auftraggebers. '.repeat(
		3
	);

describe('readDocument, with the AVV contract', () => {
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

describe('readDocument, with an AI system description', () => {
	const ki = documentReadings['ki-register']!;
	const DOC =
		'Produktblatt Schreibassistent Pro. Der Assistent beruht auf einem großen Sprachmodell und formuliert E-Mails für den Kundenservice. ';

	it('needs a quote for a "no" too: a description may just not say', async () => {
		const fetchFn: typeof fetch = async () =>
			Response.json({
				choices: [
					{
						message: {
							content: JSON.stringify({
								gpai: { value: 'ja', quote: 'beruht auf einem großen Sprachmodell' },
								personenbezug: { value: 'nein', quote: null },
								datenkategorien: {
									value: ['kunden', 'erfunden'],
									quote: 'E-Mails für den Kundenservice'
								}
							})
						}
					}
				]
			});
		const result = await readDocument({ db: fakeDb(true), config, fetchFn }, scope, ki, DOC);
		expect(result).toMatchObject({
			ok: true,
			suggestions: [
				{ field: 'gpai', value: 'true', backed: true },
				{ field: 'personenbezug', value: 'false', backed: false },
				{ field: 'datenkategorien', value: ['kunden'], backed: true }
			]
		});
	});
});

describe('readDocument, with evidence for a checklist', () => {
	const evidence = documentReadings.pruefkatalog!;
	const POLICY =
		'Löschkonzept der Muster GmbH, Version 2, Stand 03/2026. ' +
		'Kapitel 4: Personaldaten werden zehn Jahre nach Austritt gelöscht; die Löschläufe werden jährlich protokolliert. '.repeat(
			3
		);

	it('asks the questions of the chosen template, and none without one', async () => {
		let sent = '';
		const fetchFn: typeof fetch = async (_url, init) => {
			sent = String(init?.body);
			return Response.json({
				choices: [
					{
						message: {
							content: JSON.stringify({
								q_dsgvo_5: {
									value: 'teilweise',
									where: 'Kapitel 4',
									quote: 'die Löschläufe werden jährlich protokolliert'
								},
								q_dsgvo_6: { value: 'nein', quote: null },
								q_kivo_1: { value: 'ja', quote: 'die Löschläufe werden jährlich protokolliert' }
							})
						}
					}
				]
			});
		};
		const deps = { db: fakeDb(true), config, fetchFn };
		expect(await readDocument(deps, scope, evidence, POLICY)).toEqual({
			ok: false,
			error: 'no-questions'
		});
		const result = await readDocument(deps, scope, evidence, POLICY, 'dsgvo');
		expect(sent).toContain('q_dsgvo_5: Is there a retention schedule');
		expect(sent).toContain('Values: ja, teilweise, nein.');
		expect(sent).not.toContain('q_kivo_1');
		// a question of another template is dropped; silence is no evidence, so a bare "no" is not backed
		expect(result).toMatchObject({
			ok: true,
			suggestions: [
				{ field: 'q_dsgvo_5', value: 'teilweise', where: 'Kapitel 4', backed: true },
				{ field: 'q_dsgvo_6', value: 'nein', backed: false }
			]
		});
	});
});

describe('readDocument, with a TOM annex', () => {
	const tom = documentReadings['tom-pruefung']!;
	const ANNEX =
		'Anlage 2 zum AV-Vertrag: Technische und organisatorische Maßnahmen. ' +
		'5.1 Der Zutritt zu den Serverräumen ist durch ein elektronisches Schließsystem mit Protokollierung gesichert. '.repeat(
			3
		);

	it('asks the questions of one section only and drops answers to others', async () => {
		let sent = '';
		const fetchFn: typeof fetch = async (_url, init) => {
			sent = String(init?.body);
			return Response.json({
				choices: [
					{
						message: {
							content: JSON.stringify({
								q_501_1: {
									value: 'ja',
									where: '5.1',
									quote: 'elektronisches Schließsystem mit Protokollierung'
								},
								q_101_1: { value: 'ja', quote: 'elektronisches Schließsystem mit Protokollierung' }
							})
						}
					}
				]
			});
		};
		const result = await readDocument(
			{ db: fakeDb(true), config, fetchFn },
			scope,
			tom,
			ANNEX,
			'05'
		);
		expect(sent).toContain('q_501_1: 501.1 ');
		expect(sent).not.toContain('q_101_1');
		expect(result).toMatchObject({
			ok: true,
			suggestions: [{ field: 'q_501_1', value: 'ja', where: '5.1', backed: true }]
		});
		expect(result.ok && result.suggestions).toHaveLength(1);
	});
});
