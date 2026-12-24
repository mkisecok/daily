import { describe, expect, it } from 'vitest';
import type { RecordData } from '../../records/types.js';
import { adviceTopics } from '../advice.js';
import { definition as contract } from '../avv-pruefung/definition.js';
import { definition as checklist } from '../pruefkatalog/definition.js';
import { GAPS, noteSteps } from './gap-advice.js';

const contractGaps = (data = contract.example!) => adviceTopics['avv-pruefung']!(data, GAPS, 'de');
const checklistGaps = (data = checklist.example!) => adviceTopics.pruefkatalog!(data, GAPS, 'de');

describe('the gaps of a checklist', () => {
	it('lists points not met before those met in part, with their notes as facts', () => {
		const topic = checklistGaps()!;
		expect(topic.options.map(({ key, status }) => [key, status])).toEqual([
			['q_dsgvo_5', 'nicht erfüllt'],
			['q_dsgvo_6', 'teilweise erfüllt']
		]);
		expect(topic.facts).toContain('Notiz zu q_dsgvo_6: Soll: jährliche Schulung');
		expect(topic.facts).toContain('Geprüfter Bereich: Personalabteilung');
	});

	it('takes the clauses of the counterparty’s role, and never names the counterparty', () => {
		const topic = contractGaps()!;
		expect(topic.options.map(({ key }) => key)).toEqual(['lit_d', 'einspruch']);
		expect(topic.facts).not.toContain('Muster GmbH');
		expect(contractGaps({ ...contract.example!, beziehung: 'gemeinsam' })).toBeNull();
	});

	it('counts the points around the contract as the check of the entry does', () => {
		const keys = (data: RecordData) =>
			contractGaps({ ...contract.example!, lit_d: 'ja', ...data })?.options.map(({ key }) => key);
		expect(keys({ einspruch: null })).toEqual(['einspruch']);
		expect(keys({ genehmigung: 'keine', gleiche_pflichten: false })).toBeUndefined();
		expect(keys({ einspruch: true, gleiche_pflichten: false, meldung_pannen: false })).toEqual([
			'gleiche_pflichten',
			'meldung_pannen'
		]);
	});

	it('is empty without a gap or a template', () => {
		expect(contractGaps({ ...contract.example!, lit_d: 'ja', einspruch: true })).toBeNull();
		expect(checklistGaps({ titel: 'Eigene Fragen' })).toBeNull();
	});
});

describe('noteSteps', () => {
	const step = { key: 'lit_d', label: '', why: 'Weil.', how: 'Verlangen Sie eine Liste.' };

	it('adds the step after the note, once', () => {
		const first = noteSteps(contract, { lit_d_notiz: 'Pauschal erlaubt.' }, [step], 'de');
		expect(first).toEqual({
			lit_d_notiz: 'Pauschal erlaubt. · Nächster Schritt: Verlangen Sie eine Liste.'
		});
		expect(noteSteps(contract, first, [step], 'de')).toEqual(first);
		expect(noteSteps(contract, {}, [step], 'en')).toEqual({
			lit_d_notiz: 'Next step: Verlangen Sie eine Liste.'
		});
	});

	it('goes into the notes of the entry for points without a note, one per line', () => {
		const around = [
			{ ...step, key: 'einspruch', label: 'Einspruchsrecht' },
			{ ...step, key: 'meldung_pannen', label: 'Meldung' }
		];
		const first = noteSteps(contract, { notizen: 'Anruf am Montag.' }, around, 'de');
		expect(first).toEqual({
			notizen:
				'Anruf am Montag.\nEinspruchsrecht – Nächster Schritt: Verlangen Sie eine Liste.\nMeldung – Nächster Schritt: Verlangen Sie eine Liste.'
		});
		expect(noteSteps(contract, first, around, 'de')).toEqual(first);
	});
});
