import { describe, expect, it } from 'vitest';
import { fieldById } from '../../records/validate.js';
import { definition as kiDefinition } from '../ki-einfuehrung/definition.js';
import { POINTS as KI, reading as kiReading } from '../ki-einfuehrung/reading.js';
import { definition as softwareDefinition } from '../software-einfuehrung/definition.js';
import { POINTS as SOFTWARE } from '../software-einfuehrung/reading.js';
import { answersIn, type VendorPoint } from './vendor-reading.js';

/** the answers when the model files each sentence under the given statement */
function answers(points: VendorPoint[], ...finds: [text: string, key: string, stand?: string][]) {
	const reply = JSON.stringify({
		funde: finds.map(([, aussage, stand = 'gilt'], index) => ({ satz: index + 1, stand, aussage }))
	});
	const sentences = finds.map(([text]) => text);
	return Object.fromEntries(
		answersIn(reply, sentences, points)!.map(({ field, value }) => [field, value])
	);
}

describe('reading the documents of a provider', () => {
	it('asks only for points of the checklist', () => {
		for (const { id } of KI) expect(fieldById(kiDefinition, id)?.type, id).toBe('check');
		for (const { id } of SOFTWARE) {
			expect(fieldById(softwareDefinition, id)?.type, id).toBe('check');
		}
	});

	it('answers yes only when the document says all of it', () => {
		const transit = 'Alle Verbindungen sind mit TLS 1.3 verschlüsselt.';
		const rest = 'Datenbanken werden mit AES-256 verschlüsselt gespeichert.';
		expect(answers(SOFTWARE, [transit, 's_verschluesselung_1'])).toEqual({});
		expect(
			answers(SOFTWARE, [transit, 's_verschluesselung_1'], [rest, 's_verschluesselung_2'])
		).toEqual({ s_verschluesselung: 'ja' });
	});

	it('sees all parts in one sentence of which the model names only one', () => {
		const text = 'Nach Vertragsende können Sie die Daten exportieren, danach löschen wir sie.';
		expect(answers(SOFTWARE, [text, 's_ausstieg_1'])).toEqual({ s_ausstieg: 'ja' });
	});

	it('lets what speaks against a point outweigh the rest', () => {
		expect(
			answers(
				KI,
				['Wir nutzen Chats, um unsere Modelle zu verbessern.', 'v_training_nein'],
				['Auf Wunsch nutzen wir Chats nicht zum Training.', 'v_training_1']
			)
		).toEqual({ v_training: 'nein' });
	});

	it('takes neither a plan for a yes nor a question for a statement', () => {
		const plan = 'Die Protokollierung der Zugriffe kommt im Frühjahr.';
		expect(answers(SOFTWARE, [plan, 's_protokoll_1', 'offen'])).toEqual({});
		expect(answers(KI, ['Gibt es ein Handbuch?', 'v_anleitung_1'])).toEqual({});
	});

	it('leaves a place outside the EEA to the user, since it needs a basis', () => {
		expect(answers(KI, ['Rechenzentren in Falkenstein und Helsinki.', 'v_standort_1'])).toEqual({
			v_standort: 'ja'
		});
		expect(answers(KI, ['Our servers are in Virginia.', 'v_standort_1'])).toEqual({});
	});

	it('knows a test for bias from a missing one', () => {
		const tested = 'Ein Institut fand 2026 keine wesentliche Benachteiligung nach Geschlecht.';
		const untested = 'The model has not been tested for bias.';
		expect(answers(KI, [tested, 'd_fairness_1'])).toEqual({ d_fairness: 'ja' });
		expect(answers(KI, [untested, 'd_fairness_1'])).toEqual({});
		expect(answers(KI, [untested, 'd_fairness_nein'])).toEqual({ d_fairness: 'nein' });
	});

	it('does not take a promise about customer data for the origin of the training data', () => {
		const promise = 'Customer documents are never used for training.';
		const origin = 'It was trained on images from the public web.';
		expect(answers(KI, [promise, 'd_trainingsdaten_1'])).toEqual({});
		expect(answers(KI, [origin, 'd_trainingsdaten_1'])).toEqual({ d_trainingsdaten: 'ja' });
	});

	it('drops the answer of the model on the server whose quote is not in the document', () => {
		const reply = JSON.stringify({
			v_training: { value: 'ja', quote: 'Your content is never used for training.' }
		});
		const [answer] = kiReading.suggestionsFrom(
			reply,
			'We may change prices.',
			kiReading.pointsFor()!
		)!;
		expect(answer).toMatchObject({ field: 'v_training', backed: false });
	});

	it('has no usable answer when the model breaks off', () => {
		expect(answersIn('{"funde": [{"satz": 1', ['Text.'], KI)).toBeNull();
	});
});
